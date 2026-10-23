import type { FileStatus } from './FileViewer'

type EditorTabsProps = {
  paths: string[]
  selectedPath: string | null
  onSelect: (path: string) => void
  onClose: (path: string) => void
  statuses: Record<string, FileStatus>
}

function editorTabId(path: string) {
  return `editor-tab-${encodeURIComponent(path)}`
}

export function EditorTabs({ paths, selectedPath, onSelect, onClose, statuses }: EditorTabsProps) {
  return (
    <div className="editor-tabs" role="tablist" aria-label="Open files">
      {paths.map((path, index) => (
        <div className="editor-tab-container" key={path} data-active={selectedPath === path} role="presentation">
          <button type="button" role="tab" id={editorTabId(path)}
            aria-selected={selectedPath === path} aria-controls={`editor-panel-${encodeURIComponent(path)}`}
            aria-label={`${path}${statuses[path]?.isDirty ? ', unsaved changes' : ''}`}
            tabIndex={selectedPath === path ? 0 : -1} title={path}
            onClick={() => onSelect(path)}
            onKeyDown={(event) => {
              if (event.key === 'Delete') {
                event.preventDefault()
                onClose(path)
                return
              }
              let target: string | undefined
              if (event.key === 'ArrowRight') target = paths[(index + 1) % paths.length]
              if (event.key === 'ArrowLeft') target = paths[(index - 1 + paths.length) % paths.length]
              if (event.key === 'Home') target = paths[0]
              if (event.key === 'End') target = paths[paths.length - 1]
              if (target) {
                event.preventDefault()
                onSelect(target)
                document.getElementById(editorTabId(target))?.focus()
              }
            }}>
            {path.split('/').pop()}
            {statuses[path]?.isDirty && <span className="tab-dirty-marker" aria-hidden="true"> ●</span>}
          </button>
          <button type="button" className="editor-tab-close" aria-label={`Close ${path}`}
            disabled={statuses[path]?.isSaving}
            title="Close file" onClick={() => onClose(path)}>×</button>
        </div>
      ))}
    </div>
  )
}
