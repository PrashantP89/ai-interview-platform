import { useEffect, useId, useRef, useState } from 'react'
import { Button, Spinner } from '@fluentui/react-components'
import { getAttemptFile, saveAttemptFile } from '../api/attempts'
import type { AttemptFileContentResponse } from '../api/attempts'
import Editor from '@monaco-editor/react'

export type FileStatus = { isDirty: boolean; isSaving: boolean }

type FileViewerProps = {
  attemptId: string
  path: string
  isDark: boolean
  onStatusChange: (path: string, status: FileStatus) => void
  onSaved: () => void
}

function getLanguage(path: string): string {
  switch (path.split('.').pop()?.toLowerCase()) {
    case 'cs': return 'csharp'
    case 'js':
    case 'jsx': return 'javascript'
    case 'ts':
    case 'tsx': return 'typescript'
    case 'py': return 'python'
    case 'md': return 'markdown'
    case 'xml':
    case 'csproj':
    case 'props':
    case 'targets':
    case 'slnx': return 'xml'
    default: return 'plaintext'
  }
}

export function FileViewer({ attemptId, path, isDark, onStatusChange, onSaved }: FileViewerProps) {
  const headingId = useId()
  const savingRef = useRef(false)
  const [file, setFile] = useState<AttemptFileContentResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const isDirty = file !== null && draft !== file.content

  useEffect(() => {
    const abortController = new AbortController()
    getAttemptFile(attemptId, path, abortController.signal)
      .then((result) => {
        if (!abortController.signal.aborted) {
          setFile(result)
          setDraft(result.content)
        }
      })
      .catch(() => {
        if (!abortController.signal.aborted) setError('Could not read this file.')
      })
    return () => abortController.abort()
  }, [attemptId, path])

  async function handleSave() {
    if (!file || !isDirty || savingRef.current) return
    savingRef.current = true
    setIsSaving(true)
    onStatusChange(path, { isDirty: true, isSaving: true })
    setSaveError(null)
    try {
      const saved = await saveAttemptFile(attemptId, { path, content: draft })
      setFile(saved)
      onSaved()
      onStatusChange(path, { isDirty: false, isSaving: false })
    } catch {
      setSaveError('Save failed. Your changes are still in the editor.')
      onStatusChange(path, { isDirty: true, isSaving: false })
    } finally {
      setIsSaving(false)
      savingRef.current = false
    }
  }

  return (
    <section className="file-viewer" aria-labelledby={headingId}>
      <h2 id={headingId}>{path}</h2>
      {file && (
        <div className="file-save-toolbar">
          <Button appearance="primary" disabled={!isDirty || isSaving} onClick={handleSave}>
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
          <span role="status">{isSaving ? 'Saving file…' : isDirty ? 'Unsaved changes' : 'No unsaved changes'}</span>
          <span className="file-readonly-note">Manual save · Autosave off</span>
        </div>
      )}
      {saveError && <p role="alert">{saveError}</p>}
      {error ? <p role="alert">{error}</p> : file === null ? (
        <Spinner label="Loading file…" />
      ) : (
        <Editor
          height="600px"
          path={`${attemptId}/${path}`}
          language={getLanguage(path)}
          value={draft}
          onChange={(value) => {
            const next = value ?? ''
            setDraft(next)
            setSaveError(null)
            onStatusChange(path, { isDirty: next !== file.content, isSaving: savingRef.current })
          }}
          theme={isDark ? 'with-ai-dark' : 'vs'}
          loading={<Spinner label="Loading editor…" />}
          options={{
            readOnly: isSaving,
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            padding: { top: 16 },
            tabSize: 4,
            ariaLabel: `Contents of ${path}`,
          }}
        />
      )}
    </section>
  )
}
