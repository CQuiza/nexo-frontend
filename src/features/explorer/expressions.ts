import {
  NO_DATA_COLOR,
  valueRefs,
  type ExplorerAnalysis,
  type SteppedClass,
  type ThematicSpec,
  type ValueRef,
} from './spec'

type Expression = unknown

function canonicalRef(ref: ValueRef): string {
  return typeof ref === 'string' ? ref : JSON.stringify(ref)
}

function fallbackProperties(spec: ThematicSpec): Map<string, string> {
  const result = new Map<string, string>()
  let derivedIndex = 0
  for (const { ref } of valueRefs(spec)) {
    if (typeof ref === 'string') {
      result.set(ref, ref)
      continue
    }
    const key = canonicalRef(ref)
    if (!result.has(key)) {
      result.set(key, `__d${derivedIndex}`)
      derivedIndex += 1
    }
  }
  return result
}

export function slotProperty(analysis: ExplorerAnalysis, slot: string): string {
  const resolved = analysis.resolved?.find((item) => item.slot === slot)
  if (resolved) return resolved.property
  const entry = valueRefs(analysis.spec).find((item) => item.slot === slot)
  if (!entry) return ''
  if (typeof entry.ref === 'string') return entry.ref
  return fallbackProperties(analysis.spec).get(canonicalRef(entry.ref)) ?? '__d0'
}

function steppedIndexExpression(property: string, classes: SteppedClass[]): Expression {
  const breaks = classes
    .slice(0, -1)
    .map((item) => item.upper)
    .filter((item): item is number => item !== null && item !== undefined)
  if (!breaks.length) return 0
  const step: unknown[] = ['step', ['to-number', ['get', property], 0], 0]
  breaks.forEach((upper, index) => {
    step.push(upper, index + 1)
  })
  return step
}

function colorExpression(analysis: ExplorerAnalysis): Expression {
  const classification = analysis.classification
  const property = slotProperty(analysis, 'field')

  if (classification.type === 'categorical') {
    if (!classification.categories.length) return NO_DATA_COLOR
    const match: unknown[] = ['match', ['to-string', ['get', property]]]
    for (const category of classification.categories) {
      match.push(category.value, category.color)
    }
    match.push(NO_DATA_COLOR)
    return ['case', ['has', property], match, NO_DATA_COLOR]
  }

  if (classification.type === 'bivariate') {
    const propertyX = slotProperty(analysis, 'field_x')
    const propertyY = slotProperty(analysis, 'field_y')
    const classesX = classification.x.classes
    const classesY = classification.y.classes
    const countX = classesX.length
    const countY = classesY.length
    const colors: string[] = []
    for (let iy = 0; iy < countY; iy += 1) {
      for (let ix = 0; ix < countX; ix += 1) {
        const cell = classification.matrix.find(
          (item) => item.ix === ix && item.iy === iy,
        )
        colors.push(cell?.color ?? NO_DATA_COLOR)
      }
    }
    const combined: Expression = [
      '+',
      ['*', steppedIndexExpression(propertyY, classesY), countX],
      steppedIndexExpression(propertyX, classesX),
    ]
    if (!colors.length) return NO_DATA_COLOR
    const match: unknown[] = ['match', combined]
    colors.forEach((color, index) => match.push(index, color))
    match.push(NO_DATA_COLOR)
    return [
      'case',
      ['all', ['has', propertyX], ['has', propertyY]],
      match,
      NO_DATA_COLOR,
    ]
  }

  if (classification.type === 'heatmap') {
    return classification.stops[0]?.color ?? NO_DATA_COLOR
  }

  if (classification.type === 'continuous' || classification.type === 'proportional') {
    const { min, max, stops } = classification
    const usableStops = stops.length ? stops : [{ offset: 0, color: NO_DATA_COLOR }]
    if (min === max) {
      const middle = usableStops[Math.floor(usableStops.length / 2)]
      return ['case', ['has', property], middle.color, NO_DATA_COLOR]
    }
    const interpolation: unknown[] = [
      'interpolate',
      ['linear'],
      ['to-number', ['get', property], min],
    ]
    for (const stop of usableStops) {
      interpolation.push(min + stop.offset * (max - min), stop.color)
    }
    return ['case', ['has', property], interpolation, NO_DATA_COLOR]
  }

  const classes = classification.classes
  if (!classes.length) return NO_DATA_COLOR
  const step: unknown[] = [
    'step',
    ['to-number', ['get', property], 0],
    classes[0].color,
  ]
  for (let index = 0; index < classes.length - 1; index += 1) {
    const upper = classes[index].upper
    if (upper === null) continue
    step.push(upper, classes[index + 1].color)
  }
  return ['case', ['has', property], step, NO_DATA_COLOR]
}

export function paintExpression(analysis: ExplorerAnalysis): Expression {
  return colorExpression(analysis)
}

function sizeExpression(analysis: ExplorerAnalysis): Expression {
  const size = analysis.size
  if (!size) return 5
  const slot = analysis.spec.kind === 'color_size' ? 'size_field' : 'field'
  const property = slotProperty(analysis, slot)
  if (!property) return size.min_px
  if (size.max <= size.min) {
    return ['case', ['has', property], Math.round((size.min_px + size.max_px) / 2), size.min_px]
  }
  return [
    'case',
    ['has', property],
    [
      'interpolate',
      ['linear'],
      ['to-number', ['get', property], size.min],
      size.min,
      size.min_px,
      size.max,
      size.max_px,
    ],
    size.min_px,
  ]
}

function heatmapColorExpression(stops: { offset: number; color: string }[]): Expression {
  if (!stops.length) return NO_DATA_COLOR
  const interpolation: unknown[] = ['interpolate', ['linear'], ['heatmap-density']]
  for (const stop of stops) {
    interpolation.push(stop.offset, stop.color)
  }
  return interpolation
}

function heatmapWeightExpression(analysis: ExplorerAnalysis): Expression {
  const property = slotProperty(analysis, 'field')
  if (!property) return 1
  return ['case', ['has', property], ['to-number', ['get', property], 1], 0]
}

export function thematicLayers(
  analysis: ExplorerAnalysis,
  sourceId: string,
  datasetId: string,
  opacity: number,
): Record<string, unknown>[] {
  const classification = analysis.classification
  const common = { source: sourceId, 'source-layer': 'layer' }
  const role = analysis.dataset.geometry_role

  if (analysis.spec.kind === 'heatmap' || classification.type === 'heatmap') {
    const stops =
      classification.type === 'heatmap'
        ? classification.stops
        : (analysis.palette.stops ?? [])
    return [
      {
        id: `${datasetId}-theme-heat`,
        type: 'heatmap',
        ...common,
        paint: {
          'heatmap-color': heatmapColorExpression(stops),
          'heatmap-opacity': opacity,
          'heatmap-weight': heatmapWeightExpression(analysis),
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 9, 20, 14, 60],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 3],
        },
      },
    ]
  }

  const color = colorExpression(analysis)
  if (role === 'point') {
    const radius =
      analysis.spec.kind === 'proportional' || analysis.spec.kind === 'color_size'
        ? sizeExpression(analysis)
        : 5
    return [
      {
        id: `${datasetId}-theme-points`,
        type: 'circle',
        ...common,
        paint: {
          'circle-color': color,
          'circle-opacity': opacity,
          'circle-radius': radius,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1,
        },
      },
    ]
  }
  if (role === 'line') {
    return [
      {
        id: `${datasetId}-theme-line`,
        type: 'line',
        ...common,
        paint: {
          'line-color': color,
          'line-opacity': opacity,
          'line-width': 2.5,
        },
      },
    ]
  }
  return [
    {
      id: `${datasetId}-theme-fill`,
      type: 'fill',
      ...common,
      paint: {
        'fill-color': color,
        'fill-opacity': opacity,
      },
    },
    {
      id: `${datasetId}-theme-outline`,
      type: 'line',
      ...common,
      paint: {
        'line-color': '#ffffff',
        'line-opacity': Math.min(0.85, Math.max(0.35, opacity)),
        'line-width': 0.8,
      },
    },
  ]
}

export function tileUrlWithFilters(tilesUrl: string, filters: string[]): string {
  if (!filters.length) return tilesUrl
  const separator = tilesUrl.includes('?') ? '&' : '?'
  const params = filters
    .map((filter) => `filter=${encodeURIComponent(filter)}`)
    .join('&')
  return `${tilesUrl}${separator}${params}`
}
