import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type SplitPaneProps = {
  children: [ReactNode, ReactNode]
  direction: 'horizontal' | 'vertical'
  storageKey: string
  initial: number
  label: string
  className?: string
}

export function SplitPane({ children, direction, storageKey, initial, label, className = '' }: SplitPaneProps) {
  const container = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const [ratio, setRatio] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      const value = saved === null ? initial : Number(saved)
      return Number.isFinite(value) ? Math.max(15, Math.min(85, value)) : initial
    } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(storageKey, String(ratio)) } catch { /* Resizing works without storage. */ }
  }, [ratio, storageKey])
  const horizontal = direction === 'horizontal'
  const clamp = (value: number) => Math.max(15, Math.min(85, value))

  return (
    <div ref={container} className={`split-pane split-pane-${direction} ${className}`}
      style={{ [horizontal ? 'gridTemplateColumns' : 'gridTemplateRows']: `minmax(0, ${ratio}fr) 6px minmax(0, ${100 - ratio}fr)` }}>
      <div className="split-pane-content">{children[0]}</div>
      <div className="split-handle" role="separator" tabIndex={0} aria-label={label}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'} aria-valuemin={15} aria-valuemax={85} aria-valuenow={Math.round(ratio)}
        title={`${label}: drag or use arrow keys. Double-click to reset.`}
        onDoubleClick={() => setRatio(initial)}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          dragging.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
          event.preventDefault()
          event.currentTarget.focus()
        }}
        onPointerMove={(event) => {
          if (!dragging.current || !container.current) return
          const bounds = container.current.getBoundingClientRect()
          const size = horizontal ? bounds.width : bounds.height
          if (size <= 0) return
          const offset = horizontal ? event.clientX - bounds.left : event.clientY - bounds.top
          setRatio(clamp(offset / size * 100))
        }}
        onPointerUp={() => { dragging.current = false }}
        onPointerCancel={() => { dragging.current = false }}
        onLostPointerCapture={() => { dragging.current = false }}
        onKeyDown={(event) => {
          const decrease = horizontal ? 'ArrowLeft' : 'ArrowUp'
          const increase = horizontal ? 'ArrowRight' : 'ArrowDown'
          if (![decrease, increase, 'Home', 'End', 'Enter'].includes(event.key)) return
          event.preventDefault()
          if (event.key === 'Home') setRatio(15)
          else if (event.key === 'End') setRatio(85)
          else if (event.key === 'Enter') setRatio(initial)
          else setRatio((current) => clamp(current + (event.key === decrease ? -2 : 2)))
        }} />
      <div className="split-pane-content">{children[1]}</div>
    </div>
  )
}
