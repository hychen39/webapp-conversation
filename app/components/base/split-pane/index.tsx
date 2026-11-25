import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useRef, useState } from 'react'

interface SplitPaneProps {
  direction: 'row' | 'column'
  label: string
  initialPercent: number
  minPercent: number
  maxPercent: number
  first: ReactNode
  second: ReactNode
}

export default function SplitPane({ direction, label, initialPercent, minPercent, maxPercent, first, second }: SplitPaneProps) {
  const [percent, setPercent] = useState(initialPercent)
  const containerRef = useRef<HTMLDivElement>(null)
  const grabOffset = useRef(0)
  const isRow = direction === 'row'

  const resize = (nextPercent: number) => {
    setPercent(Math.min(maxPercent, Math.max(minPercent, Math.round(nextPercent))))
  }

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) { return }

    const handle = event.currentTarget
    const bounds = handle.getBoundingClientRect()
    grabOffset.current = isRow ? event.clientX - bounds.left : event.clientY - bounds.top
    handle.focus({ preventScroll: true })
    handle.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const handle = event.currentTarget
    if (!containerRef.current || !handle.hasPointerCapture(event.pointerId)) { return }

    const bounds = containerRef.current.getBoundingClientRect()
    const handleBounds = handle.getBoundingClientRect()
    const availableSpace = isRow ? bounds.width - handleBounds.width : bounds.height - handleBounds.height
    const position = isRow ? event.clientX - bounds.left : event.clientY - bounds.top
    resize((position - grabOffset.current) / availableSpace * 100)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case isRow ? 'ArrowLeft' : 'ArrowUp':
        resize(percent - 5)
        break
      case isRow ? 'ArrowRight' : 'ArrowDown':
        resize(percent + 5)
        break
      case 'Home':
        resize(minPercent)
        break
      case 'End':
        resize(maxPercent)
        break
      default:
        return
    }
    event.preventDefault()
  }

  const tracks = {
    '--first-pane': `${percent}fr`,
    '--second-pane': `${100 - percent}fr`,
  } as CSSProperties

  return (
    <div
      ref={containerRef}
      className={isRow
        ? 'flex flex-col pc:grid pc:h-full pc:min-h-[26rem] pc:grid-cols-[minmax(0,var(--first-pane))_0.75rem_minmax(0,var(--second-pane))]'
        : 'flex flex-col gap-3 pc:grid pc:h-full pc:grid-rows-[minmax(0,var(--first-pane))_0.75rem_minmax(0,var(--second-pane))] pc:gap-0'}
      style={tracks}
    >
      <div className="min-h-0 min-w-0">{first}</div>
      <div
        role="separator"
        aria-label={label}
        aria-orientation={isRow ? 'vertical' : 'horizontal'}
        aria-valuemin={minPercent}
        aria-valuemax={maxPercent}
        aria-valuenow={percent}
        tabIndex={0}
        className={`hidden touch-none select-none items-center justify-center bg-gray-100 hover:bg-primary-100 focus-visible:bg-primary-100 focus-visible:outline-none pc:flex ${isRow ? 'cursor-col-resize' : 'cursor-row-resize'}`}
        onPointerDown={startDrag}
        onPointerMove={drag}
        onKeyDown={handleKeyDown}
      >
        <span aria-hidden="true" className={`pointer-events-none rounded-full bg-gray-400 ${isRow ? 'h-8 w-1' : 'h-1 w-8'}`} />
      </div>
      <div className="min-h-0 min-w-0">{second}</div>
    </div>
  )
}
