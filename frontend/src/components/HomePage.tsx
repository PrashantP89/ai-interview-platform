import { Button } from '@fluentui/react-components'
import { ArrowRightRegular } from '@fluentui/react-icons'
import { Link, useNavigate } from 'react-router'
import { WorkspaceDemo } from './WorkspaceDemo'

export function HomePage() {
  const navigate = useNavigate()
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-heading">
        <p className="home-eyebrow">AI-ASSISTED INTERVIEW PRACTICE</p>
        <h1 id="home-heading">Build with AI.<br />Show your engineering judgment.</h1>
        <p className="home-description">Practice real coding tasks with an AI assistant. Explore a repository,
          test your changes, and build confidence in your decisions.</p>
        <div className="home-actions">
          <Button onClick={() => navigate('/practice')} appearance="primary" size="large" icon={<ArrowRightRegular />} iconPosition="after">Explore practice</Button>
          <a href="#how-it-works">How it works ↓</a>
        </div>
        <p className="home-duration">45 minutes recommended. Keep practicing at your own pace.</p>
      </section>

      <section className="home-introduction" aria-labelledby="workflow-heading">
        <WorkspaceDemo />
        <div className="home-workflow" id="how-it-works">
          <h2 id="workflow-heading">A familiar workflow.</h2>
          <ol>
            <li><span>01</span><div><h3>Open a real project</h3><p>Read the task and explore the code.</p></div></li>
            <li><span>02</span><div><h3>Work alongside AI</h3><p>Ask questions, reason through the problem, and write your changes.</p></div></li>
            <li><span>03</span><div><h3>Run tests and verify</h3><p>Inspect failures and check your work.</p></div></li>
          </ol>
        </div>
      </section>
      <footer className="home-footer"><strong>With AI</strong><span>Real projects. AI collaboration. Engineering judgment.</span><Link to="/practice">Browse problems →</Link></footer>
    </div>
  )
}
