import { NavLink } from 'react-router'
import { HomeRegular, CodeRegular } from '@fluentui/react-icons'

export function Sidebar() {
  return (
    <aside className="app-sidebar">
      <NavLink to="/" className="brand"><span className="brand-mark">[ / ]</span> With AI</NavLink>

      <nav aria-label="Main navigation" className="sidebar-nav">
        <NavLink to="/" end className="sidebar-item"><HomeRegular aria-hidden="true" /> Home</NavLink>
        <NavLink to="/practice" className="sidebar-item">
          <CodeRegular aria-hidden="true" /> Practice
        </NavLink>
      </nav>

      <div className="sidebar-settings sidebar-tip">Built for better interviews.<br />Practice with AI, at your pace.</div>
    </aside>
  )
}
