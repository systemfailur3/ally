"""Long-term memory: facts about the user, recalled by meaning.

`ChromaStore` does semantic search with a small multilingual embedding model.
`KeywordStore` is a dependency-free fallback (a JSON file and word overlap), used
when chromadb is not installed, in the demo mode and in tests.
"""
from __future__ import annotations

import json
import logging
import re
import threading
import time
import uuid
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Protocol

log = logging.getLogger("ally.memory")
KINDS = {"fact", "pref", "project", "note", "event"}


@dataclass
class MemoryItem:
    id: str
    text: str
    kind: str
    ts: float
    meta: dict = field(default_factory=dict)


class MemoryStore(Protocol):
    def add(self, text: str, kind: str = "fact", meta: dict | None = None) -> MemoryItem: ...
    def recall(self, query: str, k: int = 5) -> list[MemoryItem]: ...
    def list_all(self, limit: int = 200) -> list[MemoryItem]: ...
    def delete(self, item_id: str) -> None: ...
    def count(self) -> int: ...


def _new_item(text: str, kind: str, meta: dict | None) -> MemoryItem:
    return MemoryItem(uuid.uuid4().hex, text.strip(), kind if kind in KINDS else "fact", time.time(), meta or {})


_WORD = re.compile(r"\w{3,}", re.UNICODE)


class KeywordStore:
    """JSON file + word overlap. Good enough for a few hundred facts."""

    def __init__(self, path: Path | None = None):
        self.path = path
        self._lock = threading.Lock()
        self._items: dict[str, MemoryItem] = {}
        if path and path.exists():
            for raw in json.loads(path.read_text(encoding="utf-8")):
                self._items[raw["id"]] = MemoryItem(**raw)

    def _save(self) -> None:
        if self.path:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            tmp = self.path.with_suffix(".tmp")
            tmp.write_text(json.dumps([asdict(i) for i in self._items.values()], ensure_ascii=False),
                           encoding="utf-8")
            tmp.replace(self.path)  # atomic on the same filesystem

    def add(self, text: str, kind: str = "fact", meta: dict | None = None) -> MemoryItem:
        item = _new_item(text, kind, meta)
        with self._lock:
            self._items[item.id] = item
            self._save()
        return item

    def recall(self, query: str, k: int = 5) -> list[MemoryItem]:
        q = {w.lower() for w in _WORD.findall(query)}
        if not q:
            return []
        scored = []
        for item in self._items.values():
            words = {w.lower() for w in _WORD.findall(item.text)}
            overlap = len(q & words)
            if overlap:
                scored.append((overlap, item.ts, item))
        scored.sort(key=lambda s: (s[0], s[1]), reverse=True)
        return [s[2] for s in scored[:k]]

    def list_all(self, limit: int = 200) -> list[MemoryItem]:
        return sorted(self._items.values(), key=lambda i: i.ts, reverse=True)[:limit]

    def delete(self, item_id: str) -> None:
        with self._lock:
            self._items.pop(item_id, None)
            self._save()

    def count(self) -> int:
        return len(self._items)


class ChromaStore:
    """Persistent Chroma collection with multilingual-e5-small embeddings (lazy-loaded)."""

    COLLECTION = "ally_memory"

    def __init__(self, path: Path):
        import chromadb
        from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

        path.mkdir(parents=True, exist_ok=True)
        self._client = chromadb.PersistentClient(path=str(path))
        embed = SentenceTransformerEmbeddingFunction(
            model_name="intfloat/multilingual-e5-small", device="cpu", normalize_embeddings=True)
        self._coll = self._client.get_or_create_collection(
            self.COLLECTION, embedding_function=embed, metadata={"hnsw:space": "cosine"})

    @staticmethod
    def _item(id_: str, doc: str, meta: dict | None) -> MemoryItem:
        m = dict(meta or {})
        return MemoryItem(id_, doc, m.pop("kind", "fact"), float(m.pop("ts", 0.0)), m)

    def add(self, text: str, kind: str = "fact", meta: dict | None = None) -> MemoryItem:
        item = _new_item(text, kind, meta)
        self._coll.add(ids=[item.id], documents=[item.text],
                       metadatas=[{"kind": item.kind, "ts": item.ts, **item.meta}])
        return item

    def recall(self, query: str, k: int = 5) -> list[MemoryItem]:
        if not query.strip() or self._coll.count() == 0:
            return []
        res = self._coll.query(query_texts=[query], n_results=min(k, self._coll.count()))
        return [self._item(i, d, m) for i, d, m in
                zip(res["ids"][0], res["documents"][0], res["metadatas"][0], strict=False)]

    def list_all(self, limit: int = 200) -> list[MemoryItem]:
        res = self._coll.get(limit=limit)
        items = [self._item(i, d, m) for i, d, m in
                 zip(res["ids"], res["documents"], res["metadatas"] or [], strict=False)]
        return sorted(items, key=lambda x: x.ts, reverse=True)

    def delete(self, item_id: str) -> None:
        self._coll.delete(ids=[item_id])

    def count(self) -> int:
        return self._coll.count()


def open_store(home: Path, prefer: str = "auto") -> MemoryStore:
    if prefer in ("auto", "chroma"):
        try:
            return ChromaStore(home / "chroma")
        except ImportError:
            if prefer == "chroma":
                raise
            log.info("chromadb not installed, using keyword memory")
    return KeywordStore(home / "memory.json")
