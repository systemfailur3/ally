import { MinIcon, CloseIcon } from './icons'

export function WindowControls() {
  return (
    <div className="flex items-center gap-1 no-drag">
      <button
        type="button"
        onClick={() => window.ally?.minimize()}
        className="px-win-btn"
        title="Minimize"
        aria-label="Minimize"
      >
        <MinIcon size={12} />
      </button>
      <button
        type="button"
        onClick={() => window.ally?.close()}
        className="px-win-btn danger"
        title="Close"
        aria-label="Close"
      >
        <CloseIcon size={12} />
      </button>
    </div>
  )
}
