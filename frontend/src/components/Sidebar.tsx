import { NavLink } from 'react-router'

export function Sidebar() {
  return (
    <aside className="app-sidebar">
      <span className="brand">[ / ] With AI</span>

      <nav aria-label="Main navigation" className="sidebar-nav">
        <span className="sidebar-item">Overview</span>

        <NavLink to="/practice" className="sidebar-item">
          Practice
        </NavLink>

        <span className="sidebar-item">My sessions</span>
      </nav>

      <span className="sidebar-item sidebar-settings">
        Settings
      </span>
    </aside>
  )
}
