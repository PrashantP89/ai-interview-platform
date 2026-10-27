import { Link, useBeforeUnload, useBlocker, useNavigate, useSearchParams } from 'react-router'
import { ordersApiChallenge } from '../data/ordersApiChallenge'
import { TaskPanel } from './TaskPanel'
import { getCatalogReturnTo } from '../catalogNavigation'
import { useCallback, useEffect, useState } from 'react'
import { getAttempt } from '../api/attempts'
import type { AttemptResponse } from '../api/attempts'
import { Badge, Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Popover, PopoverSurface, PopoverTrigger, Spinner, Tab, TabList } from '@fluentui/react-components'
import { ChevronLeftRegular, InfoRegular } from '@fluentui/react-icons'
import { RepositoryExplorer } from './RepositoryExplorer'
import { FileViewer } from './FileViewer'
import type { FileStatus } from './FileViewer'
import { EditorTabs } from './EditorTabs'
import { TestResultsPanel } from './TestResultsPanel'
import { SplitPane } from './SplitPane'
import {AssistantPanel} from './AssistantPanel'

export function PracticeWorkspace({ isDark }: { isDark: boolean }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const attemptId = searchParams.get('attemptId')

const [attempt, setAttempt] = useState<AttemptResponse | null>(null)
const [error, setError] = useState<string | null>(null)
const [selectedPath, setSelectedPath] = useState<string | null>(null)
const [openPaths, setOpenPaths] = useState<string[]>([])
const [fileStatuses, setFileStatuses] = useState<Record<string, FileStatus>>({})
const [pendingClosePath, setPendingClosePath] = useState<string | null>(null)
const [savedRevision, setSavedRevision] = useState(0)
const [sidebarTab, setSidebarTab] = useState<'question' | 'explorer'>('question')
const markFileSaved = useCallback(() => setSavedRevision((revision) => revision + 1), [])
const hasPendingSave = Object.values(fileStatuses).some((status) => status.isSaving)
const hasUnsavedWork = Object.values(fileStatuses).some((status) => status.isDirty || status.isSaving)
const blocker = useBlocker(hasUnsavedWork)

useBeforeUnload(useCallback((event) => {
  if (hasUnsavedWork) {
    event.preventDefault()
    event.returnValue = ''
  }
}, [hasUnsavedWork]))

const updateFileStatus = useCallback((path: string, status: FileStatus) => {
  setFileStatuses((current) => {
    if (current[path]?.isDirty === status.isDirty && current[path]?.isSaving === status.isSaving) return current
    return { ...current, [path]: status }
  })
}, [])

function openFile(path: string) {
  setOpenPaths((current) => current.includes(path) ? current : [...current, path])
  setSelectedPath(path)
}

function closeFile(path: string) {
  if (fileStatuses[path]?.isSaving) return
  if (fileStatuses[path]?.isDirty) {
    setPendingClosePath(path)
    return
  }
  discardAndCloseFile(path)
}

function discardAndCloseFile(path: string) {
  const remaining = openPaths.filter((item) => item !== path)
  setOpenPaths(remaining)
  setFileStatuses((current) => {
    const next = { ...current }
    delete next[path]
    return next
  })
  setPendingClosePath(null)
  if (selectedPath === path) {
    const index = openPaths.indexOf(path)
    setSelectedPath(remaining[Math.min(index, remaining.length - 1)] ?? null)
  }
  requestAnimationFrame(() => {
    document.querySelector<HTMLButtonElement>('.editor-tabs [aria-selected="true"]')?.focus()
  })
}

useEffect(() => {
  if (!attemptId) return

  const abortController = new AbortController()

  getAttempt(attemptId, abortController.signal)
    .then((result) => {
      if (abortController.signal.aborted) return

      if (
        result.id !== attemptId ||
        result.problemId !== 'orders-api' ||
        result.framework !== 'ASP.NET Core'
      ) {
        setError('This attempt does not match this workspace.')
        return
      }

      setAttempt(result)
    })
    .catch(() => {
      if (!abortController.signal.aborted) {
        setError('Could not load the attempt. Check the backend and try again.')
      }
    })

  return () => abortController.abort()
}, [attemptId])
  const returnTo = getCatalogReturnTo(searchParams.get('returnTo'))
  const framework = searchParams.get('framework') ?? ordersApiChallenge.framework

  if (framework !== ordersApiChallenge.framework) {
    return (
      <section>
        <h1>Workspace variant not available yet</h1>
        <p>This preview currently supports the Orders API challenge in ASP.NET Core.</p>
        <Link to={returnTo}>Back to problems</Link>
      </section>
    )
  }
  if (!attemptId || error) {
    return (
      <section>
        <h1>Unable to open workspace</h1>
        <p role="alert">{error ?? 'No attempt ID was provided.'}</p>
        <Link to={returnTo}>Back to problems</Link>
      </section>
    )
  }

  if (!attempt) {
    return <Spinner label="Loading your workspace…" />
  }

  return (
    <section className="practice-workspace" aria-labelledby="workspace-heading">
      <div className="workspace-toolbar">
        <Button className="workspace-back-button" appearance="subtle" size="small" icon={<ChevronLeftRegular />} onClick={() => navigate(returnTo)}>Problems</Button>
        <Popover>
          <PopoverTrigger disableButtonEnhancement>
            <Button appearance="subtle" size="small" icon={<InfoRegular />} className="workspace-preview-info">Local preview</Button>
          </PopoverTrigger>
          <PopoverSurface className="workspace-preview-details">
            <strong>Local practice workspace</strong>
            <p>Save your changes before running tests. Autosave is off.</p>
            <p>AI assistance is available in Ask mode. Your practice timer has not started.</p>
          </PopoverSurface>
        </Popover>
        <div className="workspace-title-row">
          <h1 id="workspace-heading">Fix the Orders API</h1>
          <Badge appearance="tint" color="subtle">ASP.NET Core</Badge>
        </div>
      </div>

      <SplitPane className="workspace-layout" direction="horizontal" storageKey="workspace-explorer-width" initial={20} label="Resize question and explorer panel">
        <aside className="workspace-sidebar" aria-label="Repository and instructions">
          <TabList selectedValue={sidebarTab} onTabSelect={(_event, data) => {
            if (data.value === 'question' || data.value === 'explorer') setSidebarTab(data.value)
          }} aria-label="Workspace left panel" className="workspace-sidebar-tabs">
            <Tab id="question-tab" value="question" aria-controls="question-panel">Question</Tab>
            <Tab id="explorer-tab" value="explorer" aria-controls="explorer-panel">Explorer</Tab>
          </TabList>
          <div id="question-panel" role="tabpanel" aria-labelledby="question-tab"
            hidden={sidebarTab !== 'question'} className="workspace-sidebar-panel" tabIndex={0}>
            <TaskPanel challenge={ordersApiChallenge} />
          </div>
          <div id="explorer-panel" role="tabpanel" aria-labelledby="explorer-tab"
            hidden={sidebarTab !== 'explorer'} className="workspace-sidebar-panel" tabIndex={0}>
            <RepositoryExplorer key={attempt.id} attemptId={attempt.id}
              selectedPath={selectedPath} onSelectFile={openFile} />
          </div>
        </aside>
        <SplitPane
          className="workspace-assistant-split"
          direction="horizontal"
          storageKey="workspace-assistant-width"
          initial={70}
          label="Resize editor and assistant"
        >
        <div className="workspace-editor">
          <SplitPane className="workspace-editor-split" direction="vertical" storageKey="workspace-editor-height" initial={78} label="Resize editor and test output">
          <div className="workspace-editor-main">
          {openPaths.length > 0 && (
            <EditorTabs paths={openPaths} selectedPath={selectedPath}
              onSelect={setSelectedPath} onClose={closeFile} statuses={fileStatuses} />
          )}
          {openPaths.map((path) => (
            <div key={`${attempt.id}:${path}`} id={`editor-panel-${encodeURIComponent(path)}`}
              role="tabpanel" aria-labelledby={`editor-tab-${encodeURIComponent(path)}`}
              hidden={selectedPath !== path}>
              <FileViewer attemptId={attempt.id} path={path} isDark={isDark}
                onStatusChange={updateFileStatus} onSaved={markFileSaved} />
            </div>
          ))}
          {openPaths.length === 0 && (
            <section className="file-viewer file-viewer-empty">
              <h2>Select a file</h2>
              <p>Open a file from the explorer. Your open files will appear as tabs here.</p>
            </section>
          )}
          </div>
          <TestResultsPanel key={attempt.id} attemptId={attempt.id}
            hasUnsavedWork={hasUnsavedWork} savedRevision={savedRevision} />
          </SplitPane>
        </div>
          <AssistantPanel
            key={attempt.id}
            attemptId={attempt.id}
            selectedPath={selectedPath}
          />
        </SplitPane>
      </SplitPane>
      <Dialog open={pendingClosePath !== null && blocker.state !== 'blocked'}
        onOpenChange={(_event, data) => { if (!data.open) setPendingClosePath(null) }}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogContent>Your edits to {pendingClosePath} have not been saved.</DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => setPendingClosePath(null)}>Keep editing</Button>
              <Button appearance="primary" onClick={() => {
                if (pendingClosePath && !fileStatuses[pendingClosePath]?.isSaving) discardAndCloseFile(pendingClosePath)
              }}>Discard and close</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog open={blocker.state === 'blocked'}
        onOpenChange={(_event, data) => {
          if (!data.open && blocker.state === 'blocked') blocker.reset()
        }}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{hasPendingSave ? 'Save in progress' : 'Leave workspace?'}</DialogTitle>
            <DialogContent>
              {hasPendingSave ? 'Wait for the save to finish before leaving.'
                : 'Unsaved changes will be discarded. Stay here to save your files first.'}
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => {
                if (blocker.state === 'blocked') blocker.reset()
              }}>Stay in workspace</Button>
              <Button appearance="primary" disabled={hasPendingSave} onClick={() => {
                if (blocker.state === 'blocked') blocker.proceed()
              }}>Leave workspace</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </section>
  )
}
