import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor/editor.api'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'

// Register syntax highlighting for our initial challenge files.
import 'monaco-editor/languages/definitions/csharp/register'
import 'monaco-editor/languages/definitions/javascript/register'
import 'monaco-editor/languages/definitions/typescript/register'
import 'monaco-editor/languages/definitions/python/register'
import 'monaco-editor/languages/definitions/markdown/register'
import 'monaco-editor/languages/definitions/xml/register'

self.MonacoEnvironment = {
  getWorker() {
    return new EditorWorker()
  },
}

monaco.editor.defineTheme('with-ai-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#202835',
    'editor.foreground': '#e2e7ef',
    'editorLineNumber.foreground': '#78869a',
    'editorLineNumber.activeForeground': '#e2e7ef',
    'editor.selectionBackground': '#344268',
    'editor.lineHighlightBackground': '#293545',
  },
})

loader.config({ monaco })
