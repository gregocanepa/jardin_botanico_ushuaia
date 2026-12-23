export const MIN_SCALE = 1
export const MAX_SCALE = 4
export const ZOOM_STEP = 1.5

export const INITIAL_VIEW = { scale: 1, x: 0, y: 0 }

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

export function clampView({ scale, x, y }, { width, height }) {
  const s = clamp(scale, MIN_SCALE, MAX_SCALE)
  return {
    scale: s,
    x: clamp(x, width - width * s, 0),
    y: clamp(y, height - height * s, 0)
  }
}

export function zoomAround(view, nextScale, point, size) {
  const s = clamp(nextScale, MIN_SCALE, MAX_SCALE)
  const contentX = (point.x - view.x) / view.scale
  const contentY = (point.y - view.y) / view.scale
  return clampView({ scale: s, x: point.x - contentX * s, y: point.y - contentY * s }, size)
}

export function panBy(view, dx, dy, size) {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, size)
}

export function pinch(startView, start, current, size) {
  const scale = startView.scale * (current.distance / start.distance)
  const contentX = (start.mid.x - startView.x) / startView.scale
  const contentY = (start.mid.y - startView.y) / startView.scale
  const s = clamp(scale, MIN_SCALE, MAX_SCALE)
  return clampView({ scale: s, x: current.mid.x - contentX * s, y: current.mid.y - contentY * s }, size)
}
