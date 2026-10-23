import { useEffect, useState } from 'react'
import { Button, Spinner } from '@fluentui/react-components'
import { getAttemptFiles } from '../api/attempts'
import type { AttemptFileResponse } from '../api/attempts'
import { buildFileTree } from '../fileTree'
import type { FileTreeNode } from '../fileTree'

type RepositoryExplorerProps = {
  attemptId: string
  selectedPath: string | null
  onSelectFile: (path: string) => void
}

function FileTree({ nodes, selectedPath, onSelectFile, depth = 0 }: {
  nodes: FileTreeNode[]
  selectedPath: string | null
  onSelectFile: (path: string) => void
  depth?: number
}) {
  return (
    <ul className="file-tree">
      {nodes.map((node) => (
        <li key={node.path}>
          {node.children ? (
            <details open={depth < 2}>
              <summary title={node.path}><span className="folder-icon" aria-hidden="true">▱</span> {node.name}</summary>
              <FileTree nodes={node.children} selectedPath={selectedPath}
                onSelectFile={onSelectFile} depth={depth + 1} />
            </details>
          ) : (
            <Button className="repository-file" appearance="subtle" title={node.path}
              aria-pressed={selectedPath === node.path} onClick={() => onSelectFile(node.path)}>
              <span className="file-type-icon" aria-hidden="true">{node.name.endsWith('.cs') ? 'C#' : '≡'}</span>
              <span className="file-name">{node.name}</span>
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

export function RepositoryExplorer({ attemptId, selectedPath, onSelectFile }: RepositoryExplorerProps) {
  const [files, setFiles] = useState<AttemptFileResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const abortController = new AbortController()

    getAttemptFiles(attemptId, abortController.signal)
      .then((result) => {
        if (!abortController.signal.aborted) setFiles(result)
      })
      .catch(() => {
        if (!abortController.signal.aborted) {
          setError('Could not load repository files.')
        }
      })

    return () => abortController.abort()
  }, [attemptId])

  return (
    <section className="repository-explorer" aria-labelledby="files-heading">
      <h2 id="files-heading">Explorer</h2>
      {error ? (
        <p role="alert">{error}</p>
      ) : files === null ? (
        <Spinner label="Loading files…" />
      ) : files.length === 0 ? (
        <p>This workspace has no files.</p>
      ) : (
        <>
          <p className="repository-root">orders-api</p>
          <FileTree nodes={buildFileTree(files.map((file) => file.path))}
            selectedPath={selectedPath} onSelectFile={onSelectFile} />
        </>
      )}
    </section>
  )
}
