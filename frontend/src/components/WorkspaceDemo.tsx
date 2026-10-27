import { useState } from 'react'
import { Button } from '@fluentui/react-components'
import { CodeRegular, DocumentRegular, FolderOpenRegular, PauseRegular, PlayRegular, SparkleRegular } from '@fluentui/react-icons'

export function WorkspaceDemo() {
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [playId, setPlayId] = useState(0)

  return (
    <figure key={playId} className="home-preview workspace-demo" data-paused={paused}>
      <figcaption>
        <span><CodeRegular aria-hidden="true" /> OrdersController.cs</span>
        <span>Illustrative demo</span>
      </figcaption>
      <div className="demo-body" aria-hidden="true">
        <div className="demo-project">
          <div className="demo-pane-label">YOUR TASK</div>
          <div className="demo-task">
            <h3>Fix the Orders API</h3>
            <p>An endpoint accepts invalid quantities. Fix validation and add regression tests.</p>
            <ul>
              <li>Reject zero or negative quantities.</li>
              <li>Return 404 for missing products.</li>
              <li>Preserve valid order creation.</li>
            </ul>
          </div>
          <div className="demo-pane-label">EXPLORER</div>
          <ul className="demo-tree">
            <li><FolderOpenRegular /> orders-api
              <ul><li><FolderOpenRegular /> src / Orders.Api
                <ul><li><FolderOpenRegular /> Controllers
                  <ul><li className="demo-selected-file"><CodeRegular /> OrdersController.cs</li></ul>
                </li></ul>
              </li>
              <li><FolderOpenRegular /> tests
                <ul><li><CodeRegular /> OrdersControllerTests.cs</li></ul>
              </li>
              <li><DocumentRegular /> README.md</li></ul>
            </li>
          </ul>
        </div>
        <div className="demo-code">
          <div className="demo-pane-label">EDITOR · YOUR CHANGES</div>
          <pre><code><span className="home-code-keyword">public</span>{' IActionResult Create(\n    CreateOrderRequest request)\n{\n    '}<span className="home-code-keyword">if</span>{' (request.Quantity '}
            <span className="demo-boundary"><span className="demo-before">&lt;</span><span className="demo-after">&lt;=</span><span className="demo-typing-caret" /></span>
            {' 0)\n        '}<span className="home-code-keyword">return</span>{' BadRequest();\n\n    '}<span className="home-code-comment">{'// Create a valid order…'}</span>{'\n}'}</code></pre>
          <div className="demo-edit-label"><span className="demo-edit-pending">Find the failing boundary case</span><span className="demo-edit-complete">✓ You updated the validation</span></div>
          <div className="demo-test-toolbar">
            <span>Tests / Output</span>
            <span className="demo-run-button"><PlayRegular /><span className="demo-run-idle">Run tests</span><span className="demo-run-busy">Running…</span></span>
          </div>
          <div className="demo-test-output">
            <div className="demo-output-running">Running saved code…</div>
            <div className="demo-output-failed"><strong>✕ 1 failed · 7 passed</strong><span>Zero quantity should return HTTP 400.</span><code>Expected: 400 · Actual: 201</code></div>
            <div className="demo-output-passed"><strong>✓ 8 passed · 0 failed</strong><span>Zero-quantity regression test passed.</span></div>
          </div>
        </div>
        <div className="demo-assistant">
          <div className="demo-pane-label"><SparkleRegular /> ASSISTANT <span>Ask only</span></div>
          <div className="demo-question"><small>You</small>Why does the zero-quantity test fail?</div>
          <div className="demo-reply"><small><SparkleRegular /> Assistant</small>The check rejects negative values, but still accepts zero. Which boundary should your validation include?</div>
          <div className="demo-assistant-note">You write the code. AI helps you reason.</div>
          <div className="demo-prompt"><small>Ask about your task or code</small><div className="demo-prompt-input"><span className="demo-prompt-text">Why does the zero-quantity test fail?</span><span className="demo-prompt-placeholder">Ask a follow-up question…</span></div><span className="demo-prompt-send">Send ↑</span></div>
        </div>
      </div>
      <div className="demo-explanation">Demo: run tests and see one failure. Ask the AI assistant why zero quantity is accepted. Review its guidance, update the quantity check, and run tests again. All eight example tests pass.</div>
      <div className="demo-bottom">
        <div className="demo-stages" aria-hidden="true">
          <span className="demo-stage demo-stage-first-run">01 · Run the tests</span>
          <span className="demo-stage demo-stage-failure">02 · Inspect the failing test</span>
          <span className="demo-stage demo-stage-ask">03 · Ask AI for help</span>
          <span className="demo-stage demo-stage-review">04 · Review the suggestion</span>
          <span className="demo-stage demo-stage-edit">05 · Make your change</span>
          <span className="demo-stage demo-stage-test">06 · Run tests again…</span>
          <span className="demo-stage demo-stage-pass">✓ 8 passed · 0 failed</span>
        </div>
        <Button className="demo-playback" appearance="subtle" size="small" icon={paused || finished ? <PlayRegular /> : <PauseRegular />} onClick={() => {
          if (finished) {
            setFinished(false)
            setPaused(false)
            setPlayId((current) => current + 1)
          } else {
            setPaused(!paused)
          }
        }} aria-label={finished ? 'Replay workspace demo' : paused ? 'Play workspace demo' : 'Pause workspace demo'}>
          {finished ? 'Replay' : paused ? 'Play' : 'Pause'}
        </Button>
      </div>
      <div className="demo-progress" aria-hidden="true"><span onAnimationEnd={() => setFinished(true)} /></div>
    </figure>
  )
}
