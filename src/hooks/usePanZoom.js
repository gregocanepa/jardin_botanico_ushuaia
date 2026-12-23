import { useCallback, useEffect, useRef, useState } from 'react'
import { INITIAL_VIEW, ZOOM_STEP, panBy, pinch, zoomAround } from '../map/panZoom.js'

const DRAG_THRESHOLD_PX = 6

function localPoint(element, event) {
  const rect = element.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function sizeOf(element) {
  const rect = element.getBoundingClientRect()
  return { width: rect.width, height: rect.height }
}

function twoFingers(pointers) {
  const [a, b] = [...pointers.values()]
  return {
    distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
}

export function usePanZoom() {
  const ref = useRef(null)
  const [view, setView] = useState(INITIAL_VIEW)
  const viewRef = useRef(view)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const dragged = useRef(false)

  const update = useCallback((next) => {
    viewRef.current = next
    setView(next)
  }, [])

  const startGesture = useCallback(() => {
    const active = pointers.current
    if (active.size === 1) {
      const [point] = active.values()
      gesture.current = { type: 'pan', last: point }
    } else if (active.size === 2) {
      gesture.current = { type: 'pinch', start: twoFingers(active), startView: viewRef.current }
    } else {
      gesture.current = null
    }
  }, [])

  const onPointerDown = useCallback((event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const point = localPoint(ref.current, event)
    pointers.current.set(event.pointerId, { ...point, origin: point })
    if (pointers.current.size === 1) dragged.current = false
    startGesture()
  }, [startGesture])

  const onPointerMove = useCallback((event) => {
    const pointer = pointers.current.get(event.pointerId)
    if (!pointer || !gesture.current) return
    const point = localPoint(ref.current, event)
    pointers.current.set(event.pointerId, { ...point, origin: pointer.origin })

    if (!dragged.current) {
      const distance = Math.hypot(point.x - pointer.origin.x, point.y - pointer.origin.y)
      if (distance < DRAG_THRESHOLD_PX && pointers.current.size === 1) return
      dragged.current = true
      ref.current.setPointerCapture?.(event.pointerId)
    }

    const size = sizeOf(ref.current)
    if (gesture.current.type === 'pan') {
      const { last } = gesture.current
      gesture.current.last = point
      update(panBy(viewRef.current, point.x - last.x, point.y - last.y, size))
    } else {
      const { start, startView } = gesture.current
      update(pinch(startView, start, twoFingers(pointers.current), size))
    }
  }, [update])

  const onPointerEnd = useCallback((event) => {
    if (!pointers.current.delete(event.pointerId)) return
    startGesture()
  }, [startGesture])

  const onClickCapture = useCallback((event) => {
    if (!dragged.current) return
    dragged.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  const zoomBy = useCallback((factor) => {
    const size = sizeOf(ref.current)
    const center = { x: size.width / 2, y: size.height / 2 }
    update(zoomAround(viewRef.current, viewRef.current.scale * factor, center, size))
  }, [update])

  const zoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy])
  const zoomOut = useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy])
  const reset = useCallback(() => update(INITIAL_VIEW), [update])

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const onWheel = (event) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.01)
      update(zoomAround(viewRef.current, viewRef.current.scale * factor, localPoint(element, event), sizeOf(element)))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [update])

  return {
    ref,
    view,
    zoomIn,
    zoomOut,
    reset,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClickCapture
    }
  }
}
