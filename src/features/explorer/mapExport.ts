import { BASE_ATTRIBUTION } from './baseStyle'
import { drawMapChromeToCanvas } from '@/shared/map/exportChrome'
import type { MapChromeState } from '@/shared/map/mapChromeConfig'
import { formatNumber, NO_DATA_COLOR, type ExplorerAnalysis, type MapWidgetPayload } from './spec'

export interface MapExportOptions {
  description?: string
  chrome?: MapChromeState
}

function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = []
  const paragraphs = text.trim().split(/\n+/)
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean)
    let current = ''
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word
      if (context.measureText(candidate).width <= maxWidth || !current) {
        current = candidate
      } else {
        lines.push(current)
        current = word
      }
    }
    if (current) lines.push(current)
  }
  return lines
}

function composeMapCanvas(
  canvas: HTMLCanvasElement,
  chrome: MapChromeState | undefined,
): HTMLCanvasElement {
  if (!chrome) return canvas
  const output = document.createElement('canvas')
  output.width = canvas.width
  output.height = canvas.height
  const context = output.getContext('2d')
  if (!context) return canvas
  context.drawImage(canvas, 0, 0)
  const grid = chrome.grid
  drawMapChromeToCanvas(context, {
    canvasWidth: output.width,
    canvasHeight: output.height,
    mapWidth: grid?.width || output.width,
    mapHeight: grid?.height || output.height,
    chrome,
  })
  return output
}

export interface LegendEntry {
  color?: string
  text: string
}

export interface MapLegendData {
  title: string
  kind:
    | 'stepped'
    | 'continuous'
    | 'categorical'
    | 'bivariate'
    | 'proportional'
    | 'heatmap'
  entries: LegendEntry[]
  gradient?: { stops: { offset: number; color: string }[]; min: number; max: number }
  noData: string
  note: string | null
}

export function buildLegendData(analysis: ExplorerAnalysis): MapLegendData {
  const title = analysis.fields[0]?.label ?? analysis.spec.field ?? ''
  const classification = analysis.classification
  const noData = `Sin dato (${formatNumber(analysis.no_data.count)})`
  const note = classification.sampled
    ? 'Cortes calculados sobre una muestra determinista.'
    : null
  if (classification.type === 'stepped') {
    return {
      title,
      kind: 'stepped',
      entries: classification.classes.map((item) => {
        const singleClass = item.lower === null && item.upper === null
        const range = singleClass
          ? analysis.stats.min !== null && analysis.stats.max !== null
            ? analysis.stats.min === analysis.stats.max
              ? formatNumber(analysis.stats.min)
              : `${formatNumber(analysis.stats.min)} – ${formatNumber(analysis.stats.max)}`
            : 'Todos los valores'
          : item.lower === null
            ? `< ${formatNumber(item.upper ?? 0)}`
            : item.upper === null
              ? `≥ ${formatNumber(item.lower)}`
              : `${formatNumber(item.lower)} – ${formatNumber(item.upper)}`
        return {
          color: item.color,
          text: `${range} (${formatNumber(item.count)})`,
        }
      }),
      noData,
      note,
    }
  }
  if (classification.type === 'continuous') {
    return {
      title,
      kind: 'continuous',
      entries: [],
      gradient: {
        stops: classification.stops,
        min: classification.min,
        max: classification.max,
      },
      noData,
      note,
    }
  }
  if (classification.type === 'proportional') {
    const sizeNote = analysis.size
      ? `Tamaño de símbolo: ${analysis.size.min_px}–${analysis.size.max_px} px`
      : null
    return {
      title,
      kind: 'proportional',
      entries: [],
      gradient: {
        stops: classification.stops,
        min: classification.min,
        max: classification.max,
      },
      noData,
      note: [note, sizeNote].filter(Boolean).join(' ') || null,
    }
  }
  if (classification.type === 'heatmap') {
    return {
      title,
      kind: 'heatmap',
      entries: [],
      gradient: {
        stops: classification.stops,
        min: 0,
        max: 1,
      },
      noData: 'Densidad relativa',
      note,
    }
  }
  if (classification.type === 'bivariate') {
    const xLabel = analysis.resolved?.find((item) => item.slot === 'field_x')?.label ?? 'X'
    const yLabel = analysis.resolved?.find((item) => item.slot === 'field_y')?.label ?? 'Y'
    return {
      title: `${xLabel} · ${yLabel}`,
      kind: 'bivariate',
      entries: classification.matrix.map((cell) => ({
        color: cell.color,
        text: `X${cell.ix + 1}·Y${cell.iy + 1} (${formatNumber(cell.count)})`,
      })),
      noData,
      note,
    }
  }
  return {
    title,
    kind: 'categorical',
    entries: classification.categories.map((item) => ({
      color: item.color,
      text: `${item.label} (${formatNumber(item.count)})`,
    })),
    noData,
    note,
  }
}

function attributionText(payload: MapWidgetPayload): string {
  const base = BASE_ATTRIBUTION[payload.view.basemap] ?? 'Mapa'
  return `${base} · ${payload.analysis.dataset.attribution}`
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return [120, 120, 120]
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ]
}

function downloadLink(href: string, filename: string): void {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
}

function safeFilename(slug: string): string {
  return `${slug.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'dataset'}-mapa`
}

export function downloadMapPng(
  canvas: HTMLCanvasElement,
  payload: MapWidgetPayload,
  title: string,
  options: MapExportOptions = {},
): void {
  const legend = buildLegendData(payload.analysis)
  const output = document.createElement('canvas')
  output.width = canvas.width
  const unit = Math.max(1, Math.round(output.width / 900))
  const pad = 18 * unit
  const lineHeight = 20 * unit
  const cols = legend.entries.length > 10 ? 2 : 1
  const rows = Math.ceil(legend.entries.length / cols)
  const headerHeight = pad + lineHeight * 2 + 6 * unit
  const gradientHeight = legend.gradient ? 34 * unit : 0
  const description = (options.description ?? '').trim()
  const descriptionUnitHeight = Math.round(16 * unit)
  const composedCanvas = composeMapCanvas(canvas, options.chrome)
  const descriptionProbe = document.createElement('canvas').getContext('2d')
  let descriptionLines: string[] = []
  if (description && descriptionProbe) {
    descriptionProbe.font = `${11 * unit}px system-ui, sans-serif`
    descriptionLines = wrapCanvasText(
      descriptionProbe,
      description,
      output.width - pad * 2,
    )
  }
  const descriptionHeight = descriptionLines.length
    ? descriptionLines.length * descriptionUnitHeight + 8 * unit
    : 0
  const legendHeight =
    pad +
    descriptionHeight +
    lineHeight * (rows + 1) +
    gradientHeight +
    (legend.note ? lineHeight : 0) +
    lineHeight * 2
  output.height = canvas.height + headerHeight + legendHeight

  const context = output.getContext('2d')
  if (!context) return
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, output.width, output.height)
  context.drawImage(composedCanvas, 0, headerHeight, output.width, canvas.height)

  let y = pad
  context.fillStyle = '#111827'
  context.font = `600 ${18 * unit}px system-ui, sans-serif`
  context.fillText(title, pad, y + 12 * unit, output.width - pad * 2)
  y += lineHeight + 2 * unit
  context.fillStyle = '#6b7280'
  context.font = `${11 * unit}px system-ui, sans-serif`
  context.fillText(
    `${payload.dataset.name} · v${payload.dataset.version} · ${new Date().toLocaleString('es-MX')}`,
    pad,
    y + 8 * unit,
    output.width - pad * 2,
  )

  y = headerHeight + canvas.height + pad
  if (descriptionLines.length) {
    context.fillStyle = '#4b5563'
    context.font = `${11 * unit}px system-ui, sans-serif`
    descriptionLines.forEach((line, index) => {
      context.fillText(line, pad, y + 10 * unit + index * descriptionUnitHeight)
    })
    y += descriptionHeight
  }
  context.fillStyle = '#111827'
  context.font = `600 ${12 * unit}px system-ui, sans-serif`
  context.fillText(legend.title, pad, y + 8 * unit)
  y += lineHeight

  if (legend.gradient) {
    const barWidth = Math.min(output.width - pad * 2, 260 * unit)
    const gradient = context.createLinearGradient(pad, 0, pad + barWidth, 0)
    for (const stop of legend.gradient.stops) {
      gradient.addColorStop(stop.offset, stop.color)
    }
    context.fillStyle = gradient
    context.fillRect(pad, y, barWidth, 10 * unit)
    context.fillStyle = '#6b7280'
    context.font = `${10 * unit}px system-ui, sans-serif`
    context.fillText(formatNumber(legend.gradient.min), pad, y + 24 * unit)
    context.fillText(
      formatNumber(legend.gradient.max),
      pad + barWidth - 40 * unit,
      y + 24 * unit,
    )
    y += gradientHeight
  }

  const columnWidth = (output.width - pad * 2) / cols
  context.font = `${11 * unit}px system-ui, sans-serif`
  legend.entries.forEach((entry, index) => {
    const col = Math.floor(index / Math.max(1, rows))
    const row = index % Math.max(1, rows)
    const x = pad + col * columnWidth
    const rowY = y + row * lineHeight
    if (entry.color) {
      context.fillStyle = entry.color
      context.fillRect(x, rowY, 11 * unit, 11 * unit)
    }
    context.fillStyle = '#374151'
    context.fillText(entry.text, x + 16 * unit, rowY + 10 * unit, columnWidth - 20 * unit)
  })
  y += rows * lineHeight
  context.fillStyle = NO_DATA_COLOR
  context.fillRect(pad, y, 11 * unit, 11 * unit)
  context.fillStyle = '#6b7280'
  context.fillText(legend.noData, pad + 16 * unit, y + 10 * unit)
  y += lineHeight
  if (legend.note) {
    context.fillStyle = '#9ca3af'
    context.fillText(legend.note, pad, y + 8 * unit)
    y += lineHeight
  }
  context.fillStyle = '#9ca3af'
  context.font = `${10 * unit}px system-ui, sans-serif`
  context.fillText(attributionText(payload), pad, y + 10 * unit)
  downloadLink(output.toDataURL('image/png'), `${safeFilename(payload.dataset.slug)}.png`)
}

export async function downloadMapPdf(
  canvas: HTMLCanvasElement,
  payload: MapWidgetPayload,
  title: string,
  options: MapExportOptions = {},
): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const legend = buildLegendData(payload.analysis)
  const composedCanvas = composeMapCanvas(canvas, options.chrome)
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const margin = 14
  const pageWidth = 297
  const imageWidth = pageWidth - margin * 2
  const description = (options.description ?? '').trim()
  pdf.setFontSize(16)
  pdf.text(title, margin, 16)
  pdf.setFontSize(9)
  pdf.setTextColor(90, 90, 90)
  pdf.text(
    `${payload.dataset.name} · v${payload.dataset.version} · ${new Date().toLocaleString('es-MX')}`,
    margin,
    22,
  )
  let imageTop = 27
  if (description) {
    pdf.setFontSize(7.5)
    pdf.setTextColor(75, 85, 99)
    const lines: string[] = pdf
      .splitTextToSize(description, imageWidth)
      .slice(0, 4)
    lines.forEach((line: string, index: number) => {
      pdf.text(line, margin, 26 + index * 3.4)
    })
    imageTop = 27 + lines.length * 3.4 + 1
  }
  const imageHeight = Math.min(
    description ? 118 : 150,
    (imageWidth * composedCanvas.height) / Math.max(1, composedCanvas.width),
  )
  pdf.addImage(
    composedCanvas.toDataURL('image/png'),
    'PNG',
    margin,
    imageTop,
    imageWidth,
    imageHeight,
  )
  let y = imageTop + imageHeight + 8
  pdf.setTextColor(20, 20, 20)
  pdf.setFontSize(10)
  pdf.text(legend.title, margin, y)
  y += 5
  if (legend.gradient) {
    const barWidth = 80
    const stops = legend.gradient.stops
    for (let index = 0; index < 40; index += 1) {
      const offset = index / 39
      const next = stops.find((stop) => stop.offset >= offset) ?? stops[stops.length - 1]
      const [r, g, b] = hexToRgb(next.color)
      pdf.setFillColor(r, g, b)
      pdf.rect(margin + (barWidth * index) / 40, y - 3, barWidth / 40 + 0.2, 3, 'F')
    }
    pdf.setFontSize(8)
    pdf.text(`${formatNumber(legend.gradient.min)} — ${formatNumber(legend.gradient.max)}`, margin + barWidth + 2, y)
    y += 7
  }
  pdf.setFontSize(8)
  const maxEntries = Math.min(legend.entries.length, 16)
  for (let index = 0; index < maxEntries; index += 1) {
    const entry = legend.entries[index]
    if (entry.color) {
      const [r, g, b] = hexToRgb(entry.color)
      pdf.setFillColor(r, g, b)
      pdf.rect(margin, y - 2.5, 3, 3, 'F')
    }
    pdf.setTextColor(55, 65, 81)
    pdf.text(entry.text, margin + 5, y, { maxWidth: 120 })
    y += 4
    if (y > 188) break
  }
  const [nr, ng, nb] = hexToRgb(NO_DATA_COLOR)
  pdf.setFillColor(nr, ng, nb)
  pdf.rect(margin, y - 2.5, 3, 3, 'F')
  pdf.setTextColor(80, 80, 80)
  pdf.text(legend.noData, margin + 5, y)
  if (legend.note) {
    y += 4
    pdf.text(legend.note, margin + 5, y)
  }
  pdf.setFontSize(7.5)
  pdf.setTextColor(140, 140, 140)
  pdf.text(attributionText(payload), margin, 204)
  pdf.save(`${safeFilename(payload.dataset.slug)}.pdf`)
}
