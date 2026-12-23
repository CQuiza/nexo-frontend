import type { MetricGridResult } from './metricGrid'
import type { ScaleBarData } from './scale'
import type { MapChromeState } from './mapChromeConfig'

export interface DrawChromeOptions {
  canvasWidth: number
  canvasHeight: number
  mapWidth: number
  mapHeight: number
  offsetX?: number
  offsetY?: number
  chrome: MapChromeState
}

function drawBackgroundLabel(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign,
): void {
  const metrics = context.measureText(text)
  const padding = 2
  const width = metrics.width + padding * 2
  const height = 12
  let left = x - padding
  if (align === 'center') left = x - width / 2
  if (align === 'right') left = x - width + padding
  context.fillStyle = 'rgba(255,255,255,0.82)'
  context.fillRect(left, y - height + 3, width, height)
  context.fillStyle = '#4b5563'
  context.textAlign = align
  context.textBaseline = 'alphabetic'
  context.fillText(text, x, y)
}

function drawGridLabels(
  context: CanvasRenderingContext2D,
  grid: MetricGridResult,
  options: DrawChromeOptions,
  sx: number,
  sy: number,
): void {
  const offsetX = options.offsetX ?? 0
  const offsetY = options.offsetY ?? 0
  const fontSize = Math.max(7, 9 * Math.min(sx, sy, 2))
  context.font = `${fontSize}px system-ui, sans-serif`
  for (const label of grid.labels.x) {
    const x = offsetX + label.positionPx * sx
    if (x < 12 || x > offsetX + options.canvasWidth - 12) continue
    drawBackgroundLabel(context, label.label, x, offsetY + fontSize + 3, 'center')
  }
  for (const label of grid.labels.y) {
    const y = offsetY + label.positionPx * sy
    if (y < 12 || y > offsetY + options.canvasHeight - 8) continue
    drawBackgroundLabel(context, label.label, offsetX + 4, y, 'left')
  }
}

function drawNorthArrow(
  context: CanvasRenderingContext2D,
  bearing: number,
  options: DrawChromeOptions,
  sx: number,
  sy: number,
): void {
  const scale = Math.min(sx, sy, 2.5)
  const offsetX = options.offsetX ?? 0
  const offsetY = options.offsetY ?? 0
  const cx = offsetX + 24 * sx
  const cy = offsetY + 24 * sy
  const radius = 13 * scale
  context.save()
  context.translate(cx, cy)
  context.beginPath()
  context.arc(0, 0, radius, 0, Math.PI * 2)
  context.fillStyle = 'rgba(255,255,255,0.9)'
  context.fill()
  context.lineWidth = Math.max(1, scale)
  context.strokeStyle = '#d2d1ce'
  context.stroke()
  context.rotate((-(bearing || 0) * Math.PI) / 180)
  context.beginPath()
  context.moveTo(0, -radius * 0.72)
  context.lineTo(radius * 0.36, radius * 0.58)
  context.lineTo(0, radius * 0.32)
  context.closePath()
  context.fillStyle = '#2a292b'
  context.fill()
  context.beginPath()
  context.moveTo(0, -radius * 0.72)
  context.lineTo(0, radius * 0.32)
  context.lineTo(-radius * 0.36, radius * 0.58)
  context.closePath()
  context.fillStyle = '#b8912f'
  context.fill()
  context.restore()
  context.fillStyle = '#374151'
  context.font = `bold ${Math.max(7, 8 * scale)}px system-ui, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  context.fillText('N', cx, cy + radius + Math.max(7, 8 * scale))
}

function drawScaleBar(
  context: CanvasRenderingContext2D,
  scale: ScaleBarData | null,
  options: DrawChromeOptions,
  sx: number,
  sy: number,
): void {
  if (!scale?.widthPx) return
  const offsetX = options.offsetX ?? 0
  const offsetY = options.offsetY ?? 0
  const barWidth = Math.max(18, scale.widthPx * sx)
  const barHeight = Math.max(4, 6 * sy)
  const x = offsetX + 12 * sx
  const y = offsetY + options.canvasHeight - 14 * sy
  context.save()
  context.fillStyle = 'rgba(255,255,255,0.78)'
  context.fillRect(x - 4, y - barHeight - 13 * sy, barWidth + 8, barHeight + 17 * sy)
  context.fillStyle = '#1f2937'
  context.fillRect(x, y, barWidth, barHeight)
  context.fillRect(x, y - 3 * sy, Math.max(1, sx), barHeight + 4 * sy)
  context.fillRect(x + barWidth - Math.max(1, sx), y - 3 * sy, Math.max(1, sx), barHeight + 4 * sy)
  context.font = `600 ${Math.max(7, 9 * sy)}px system-ui, sans-serif`
  context.textAlign = 'left'
  context.textBaseline = 'alphabetic'
  context.fillText(scale.label, x, y - 4 * sy)
  context.restore()
}

export function drawMapChromeToCanvas(
  context: CanvasRenderingContext2D,
  options: DrawChromeOptions,
): void {
  if (options.mapWidth <= 0 || options.mapHeight <= 0) return
  const sx = options.canvasWidth / options.mapWidth
  const sy = options.canvasHeight / options.mapHeight
  const { chrome } = options
  if (chrome.grid) drawGridLabels(context, chrome.grid, options, sx, sy)
  drawNorthArrow(context, chrome.bearing, options, sx, sy)
  drawScaleBar(context, chrome.scale, options, sx, sy)
}
