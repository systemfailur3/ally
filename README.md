# Ally

A desktop assistant that runs on your own machine: chat, push-to-talk voice, and a memory
of what you told it before. It talks to a local model through Ollama and, if you add keys,
to cloud models, switching between them on its own when one is down.

![Chat](docs/chat.png)

*Demo mode, no model needed. The first answer came from the local model because the cloud
one did not respond; the second one never tried the cloud model again, because it is on cooldown.
The answer about German comes from memory.*

## What is interesting here

**Failover that does not make you wait twice.** Each message is classified (code, analysis
or a long question → strongest model first; small talk → fastest first). If a model fails
before its first token, the next one is tried and the reply says so. A model that failed
goes on a cooldown that grows (60 s, 120 s, 240 s…), so the next messages skip it instead of
waiting for the same timeout. If a model dies halfway through an answer, Ally reports it
rather than gluing a second model's text onto the first.

<img src="docs/models.png" width="320" alt="model picker with health">

**Memory you can see and edit.** After each answer a small extraction call pulls out durable
facts ("works in application support", "prefers short answers"). They are recalled by meaning
(Chroma + multilingual-e5) and added to the system prompt as information, not instructions.

**Local first.** Speech recognition runs on your machine (faster-whisper, CUDA if available),
and the UI bundles its fonts instead of loading them from Google. Cloud models are optional.
Spoken replies use edge-tts, which is an online Microsoft service; turn them off and nothing
leaves the machine when you use a local model.

## The security hole in the first version

The core is a FastAPI server on `127.0.0.1:8765`. The first version had `CORS: *` and no
check on who connects. "Only localhost" sounds safe, but your browser is on localhost too:
any website you open could connect to `ws://127.0.0.1:8765` and read the assistant's memory,
replace your API keys, or start the microphone. That is cross-site WebSocket hijacking,
and CORS does not protect WebSockets at all.

The fix uses two independent checks:

| Check | Why a malicious page fails |
|---|---|
| **Origin allow-list** on the WebSocket handshake and REST | the browser sets `Origin` itself; a page cannot forge it |
| **Per-install token** in `~/.ally/token` (mode 0600), handed to the UI by Electron's main process | a web page cannot read files on your disk |

Other things that changed for the same reason:

- API keys moved from the UI's `localStorage` to the OS keychain (Credential Manager,
  Keychain, Secret Service). The UI never sees them again.
- `/health` tells an unauthenticated caller nothing except "ok".
- The microphone stops by itself after 60 seconds and whenever the socket closes.
- Memory refuses text that reads like a prompt injection ("ignore previous instructions…"),
  because memory ends up in every future system prompt.
- The Electron renderer is sandboxed, has a strict CSP and only gets three functions through
  the preload bridge.

All of this is covered by tests (`core/tests/test_security.py`).

## Architecture

```mermaid
flowchart LR
    subgraph app [Electron app]
      UI[React UI] -- preload: token --- Main[Electron main]
    end
    UI -- "ws://127.0.0.1:8765/ws?token=…" --> Core
    Main -. reads .-> Token[(~/.ally/token)]
    subgraph Core [Python core · FastAPI]
      WS[WebSocket handlers] --> Router[LLM router]
      WS --> Mem[(Memory)]
      WS --> Voice[STT / TTS]
    end
    Router --> Ollama[Ollama, local]
    Router --> Cloud[Anthropic · Gemini · Groq · Cerebras · OpenRouter]
    Keys[(OS keychain)] -.-> Router
```

| Part | Stack |
|---|---|
| UI | Electron, React, TypeScript, Tailwind, Web Audio (voice effect) |
| Core | Python, FastAPI, WebSocket streaming, asyncio |
| Models | Ollama, Anthropic SDK, any OpenAI-compatible API |
| Memory | Chroma + multilingual-e5-small, or a dependency-free JSON fallback |
| Voice | faster-whisper, sounddevice, edge-tts |

<table>
  <tr>
    <td><img src="docs/memory.png" alt="Memory"></td>
    <td><img src="docs/settings.png" alt="Settings"></td>
  </tr>
</table>

## Run it

Try it without any model:

```bash
cd core && pip install -r requirements.txt
ALLY_TOKEN=demo python -m ally_core --demo

cd app && npm install
VITE_ALLY_TOKEN=demo npm run dev:web    # UI in the browser at localhost:5173
```

For real use:

```bash
cd core && pip install -r requirements-full.txt
ollama pull qwen2.5:14b                 # or set a cloud key in Settings
python -m ally_core

cd app && npm run dev                   # Electron window; reads the token itself
```

## Tests

```bash
cd core && pip install -r requirements-dev.txt && pytest
```

35 tests: routing and classification, failover, growing cooldown, mid-answer failures,
origin and token checks, CORS, token file permissions, memory recall in answers, the
prompt-injection filter, API key handling and malformed messages. CI also builds the app.

## Not done yet

- Wake word ("Ally, …"): push-to-talk only for now.
- Memory is per machine; there is no sync.
- Built on Windows 11; the core and its tests also run on Linux. macOS is untested.

## License

MIT
