export type ExplorerKind =
  | 'graduated'
  | 'categorical'
  | 'bivariate'
  | 'proportional'
  | 'color_size'
  | 'heatmap'

export type ExplorerMethod =
  | 'equal'
  | 'quantile'
  | 'jenks'
  | 'stddev'
  | 'manual'
  | 'continuous'

export type DerivedKind = 'ratio' | 'diff' | 'per_area' | 'per_capita'

export interface DerivedValueRef {
  k: DerivedKind
  a: string
  b?: string
}

export type ValueRef = string | DerivedValueRef

export type SourceOp = 'count' | 'sum' | 'avg' | 'min' | 'max'

export interface SourceSpec {
  dataset_id: string
  op: SourceOp
  field?: string
  filters?: string[]
}

export interface SizeSpec {
  min_px?: number
  max_px?: number
}

export interface ThematicSpec {
  v: 1
  kind: ExplorerKind
  field?: ValueRef
  field_x?: ValueRef
  field_y?: ValueRef
  size_field?: ValueRef
  method?: ExplorerMethod
  classes?: number
  breaks?: number[]
  breaks_x?: number[]
  breaks_y?: number[]
  palette?: string
  size?: SizeSpec
  opacity?: number
  filters?: string[]
  source?: SourceSpec
  invert?: boolean
}

export interface PaletteCatalog {
  id: string
  label: string
  type: 'sequential' | 'diverging' | 'categorical' | 'bivariate' | 'heat'
  stops?: { offset: number; color: string }[]
  colors?: string[]
  size?: number
}

export interface ExplorerCatalog {
  spec_version: number
  kinds: {
    id: ExplorerKind
    label: string
    palette_types: string[]
    geometry?: string[]
  }[]
  methods: { id: ExplorerMethod; label: string }[]
  derived_kinds?: string[]
  palettes: PaletteCatalog[]
  limits: {
    max_filters: number
    min_classes: number
    max_classes: number
    histogram_bins: number
    max_categorical_distinct: number
    max_spec_bytes: number
    max_datasets: number
    jenks_exact_max_values: number
  }
}

export interface ExplorerField {
  name: string
  label: string
  type: string
  role: 'numeric' | 'categorical'
}

export interface ExplorerFilterField {
  name: string
  label: string
  type: string
}

export interface ExplorerMetadata {
  dataset: {
    id: string
    name: string
    slug: string
    version: number
    geometry_role: string
    bbox: [number, number, number, number] | null
    attribution: string
    visibility: string
  }
  fields: ExplorerField[]
  filter_fields: ExplorerFilterField[]
}

export interface SteppedClass {
  index: number
  lower: number | null
  upper: number | null
  count: number
  color: string
}

export interface SteppedClassification {
  type: 'stepped'
  classes: SteppedClass[]
  sampled: boolean
}

export interface ContinuousClassification {
  type: 'continuous'
  min: number
  max: number
  stops: { offset: number; color: string }[]
  sampled: boolean
}

export interface CategoricalClassification {
  type: 'categorical'
  categories: { value: string; label: string; count: number; color: string }[]
  sampled: boolean
}

export interface BivariateClassification {
  type: 'bivariate'
  x: { classes: SteppedClass[] }
  y: { classes: SteppedClass[] }
  matrix: { ix: number; iy: number; count: number; color: string }[]
  sampled: boolean
}

export interface ProportionalClassification {
  type: 'proportional'
  min: number
  max: number
  stops: { offset: number; color: string }[]
  sampled: boolean
}

export interface HeatmapClassification {
  type: 'heatmap'
  stops: { offset: number; color: string }[]
  sampled: boolean
}

export type ExplorerClassification =
  | SteppedClassification
  | ContinuousClassification
  | CategoricalClassification
  | BivariateClassification
  | ProportionalClassification
  | HeatmapClassification

export type ResolvedSlot = 'field' | 'field_x' | 'field_y' | 'size_field'

export interface ResolvedField {
  slot: ResolvedSlot
  ref: string
  label: string
  type: string
  property: string
}

export interface ExplorerAnalysis {
  spec: ThematicSpec
  dataset: ExplorerMetadata['dataset']
  fields: { ref: string; label: string; type: string }[]
  resolved?: ResolvedField[]
  stats: {
    count: number
    nulls: number
    min: number | null
    max: number | null
    mean: number | null
    stddev: number | null
  }
  stats_y?: {
    count: number
    nulls: number
    min: number | null
    max: number | null
    mean: number | null
    stddev: number | null
  }
  histogram: {
    bin_count: number
    min: number
    max: number
    bins: number[]
  } | null
  histogram_y?: {
    bin_count: number
    min: number
    max: number
    bins: number[]
  } | null
  classification: ExplorerClassification
  no_data: { count: number; color: string }
  palette: PaletteCatalog
  size?: { min: number; max: number; min_px: number; max_px: number }
  cached: boolean
}

export interface MapWidgetView {
  bbox: [number, number, number, number]
  basemap: 'osm' | 'satellite'
  aspect: 'auto' | '4:3' | '16:9'
  legend: boolean
  grid_m?: number
}

export interface MapWidgetConfig {
  v: 1
  theme: ThematicSpec
  view: MapWidgetView
}

export interface MapWidgetPayload {
  spec_version: number
  dataset: {
    id: string
    name: string
    slug: string
    version: number
    geometry_role: string
    attribution: string
  }
  tiles_url: string
  bbox: [number, number, number, number] | null
  view: MapWidgetView
  analysis: ExplorerAnalysis
}

export const NO_DATA_COLOR = '#9ca3af'
export const MAX_SPEC_BYTES = 4096

const KINDS: ExplorerKind[] = [
  'graduated',
  'categorical',
  'bivariate',
  'proportional',
  'color_size',
  'heatmap',
]
const METHODS: ExplorerMethod[] = [
  'equal',
  'quantile',
  'jenks',
  'stddev',
  'manual',
  'continuous',
]
const DERIVED_KINDS: DerivedKind[] = ['ratio', 'diff', 'per_area', 'per_capita']
const SOURCE_OPS: SourceOp[] = ['count', 'sum', 'avg', 'min', 'max']

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export function encodeSpec(spec: ThematicSpec): string {
  const bytes = new TextEncoder().encode(JSON.stringify(spec))
  return bytesToBase64(bytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

export function decodeSpec(raw: string | null | undefined): ThematicSpec | null {
  if (!raw) return null
  try {
    const normalized = raw.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
    const bytes = base64ToBytes(padded)
    if (bytes.byteLength > MAX_SPEC_BYTES) return null
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return sanitizeSpec(parsed)
  } catch {
    return null
  }
}

export function sanitizeValueRef(raw: unknown): ValueRef | null {
  if (typeof raw === 'string') return raw || null
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  if (!DERIVED_KINDS.includes(item.k as DerivedKind)) return null
  if (typeof item.a !== 'string' || !item.a) return null
  if (item.k === 'per_area') {
    if (item.b !== undefined && item.b !== null) return null
    return { k: 'per_area', a: item.a }
  }
  if (typeof item.b !== 'string' || !item.b) return null
  return { k: item.k as DerivedKind, a: item.a, b: item.b }
}

function sanitizeNumberArray(raw: unknown): number[] | null {
  if (!Array.isArray(raw)) return null
  if (!raw.every((item) => typeof item === 'number' && Number.isFinite(item))) return null
  return raw as number[]
}

function sanitizeSource(raw: unknown): SourceSpec | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  if (typeof item.dataset_id !== 'string' || !item.dataset_id) return null
  if (!SOURCE_OPS.includes(item.op as SourceOp)) return null
  const source: SourceSpec = {
    dataset_id: item.dataset_id,
    op: item.op as SourceOp,
  }
  if (item.field !== undefined && item.field !== null) {
    if (typeof item.field !== 'string' || !item.field) return null
    source.field = item.field
  }
  if (source.op === 'count') {
    if (source.field !== undefined) return null
  } else if (!source.field) {
    return null
  }
  if (item.filters !== undefined) {
    if (
      !Array.isArray(item.filters) ||
      item.filters.length > 10 ||
      !item.filters.every((filter) => typeof filter === 'string')
    ) {
      return null
    }
    source.filters = item.filters as string[]
  }
  return source
}

export function sanitizeSpec(value: unknown): ThematicSpec | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (raw.v !== 1) return null
  if (!KINDS.includes(raw.kind as ExplorerKind)) return null
  const kind = raw.kind as ExplorerKind
  const spec: ThematicSpec = { v: 1, kind }

  if (raw.field !== undefined) {
    const field = sanitizeValueRef(raw.field)
    if (!field) return null
    spec.field = field
  }
  for (const key of ['field_x', 'field_y', 'size_field'] as const) {
    if (raw[key] !== undefined) {
      const field = sanitizeValueRef(raw[key])
      if (!field) return null
      spec[key] = field
    }
  }
  if (raw.source !== undefined) {
    const source = sanitizeSource(raw.source)
    if (!source) return null
    if (kind !== 'graduated') return null
    spec.source = source
  }
  if (kind === 'categorical' || kind === 'proportional') {
    if (spec.field === undefined) return null
  }
  if (kind === 'graduated') {
    if ((spec.field === undefined) === (spec.source === undefined)) return null
  }
  if (kind === 'bivariate' && (spec.field_x === undefined || spec.field_y === undefined)) {
    return null
  }
  if (kind === 'color_size' && (spec.field === undefined || spec.size_field === undefined)) {
    return null
  }

  if (raw.method !== undefined) {
    if (!METHODS.includes(raw.method as ExplorerMethod)) return null
    spec.method = raw.method as ExplorerMethod
  }
  if (raw.classes !== undefined) {
    if (
      typeof raw.classes !== 'number' ||
      !Number.isInteger(raw.classes) ||
      raw.classes < 2 ||
      raw.classes > 10
    ) {
      return null
    }
    spec.classes = raw.classes
  }
  for (const key of ['breaks', 'breaks_x', 'breaks_y'] as const) {
    if (raw[key] !== undefined) {
      const breaks = sanitizeNumberArray(raw[key])
      if (!breaks) return null
      spec[key] = breaks
    }
  }
  if (raw.size !== undefined) {
    if (!raw.size || typeof raw.size !== 'object') return null
    const size = raw.size as Record<string, unknown>
    const next: SizeSpec = {}
    for (const key of ['min_px', 'max_px'] as const) {
      if (size[key] !== undefined) {
        if (typeof size[key] !== 'number' || !Number.isFinite(size[key])) return null
        next[key] = size[key] as number
      }
    }
    spec.size = next
  }
  if (raw.palette !== undefined) {
    if (typeof raw.palette !== 'string') return null
    spec.palette = raw.palette
  }
  if (raw.opacity !== undefined) {
    if (
      typeof raw.opacity !== 'number' ||
      !Number.isFinite(raw.opacity) ||
      raw.opacity < 0.1 ||
      raw.opacity > 1
    ) {
      return null
    }
    spec.opacity = raw.opacity
  }
  if (raw.filters !== undefined) {
    if (
      !Array.isArray(raw.filters) ||
      raw.filters.length > 10 ||
      !raw.filters.every((item) => typeof item === 'string')
    ) {
      return null
    }
    spec.filters = raw.filters as string[]
  }
  if (raw.invert !== undefined) {
    if (typeof raw.invert !== 'boolean') return null
    if (
      !['graduated', 'proportional', 'color_size', 'heatmap'].includes(kind)
    ) {
      return null
    }
    spec.invert = raw.invert
  }
  return spec
}

export function valueRefs(spec: ThematicSpec): { slot: ResolvedSlot; ref: ValueRef }[] {
  const refs: { slot: ResolvedSlot; ref: ValueRef }[] = []
  if (spec.field !== undefined) refs.push({ slot: 'field', ref: spec.field })
  if (spec.field_x !== undefined) refs.push({ slot: 'field_x', ref: spec.field_x })
  if (spec.field_y !== undefined) refs.push({ slot: 'field_y', ref: spec.field_y })
  if (spec.size_field !== undefined) refs.push({ slot: 'size_field', ref: spec.size_field })
  return refs
}

export function valueRefFields(ref: ValueRef): string[] {
  if (typeof ref === 'string') return [ref]
  return ref.b ? [ref.a, ref.b] : [ref.a]
}

export function specIsSupported(
  spec: ThematicSpec,
  fields: ExplorerField[],
): boolean {
  const byName = new Map(fields.map((field) => [field.name, field]))
  for (const { slot, ref } of valueRefs(spec)) {
    if (typeof ref === 'string') {
      const field = byName.get(ref)
      if (!field) return false
      if (spec.kind === 'categorical' && slot === 'field') {
        if (field.role !== 'categorical') return false
      } else if (field.role !== 'numeric') {
        return false
      }
      continue
    }
    for (const name of valueRefFields(ref)) {
      if (byName.get(name)?.role !== 'numeric') return false
    }
  }
  return true
}

export function defaultSpec(fields: ExplorerField[]): ThematicSpec | null {
  const numeric = fields.find((field) => field.role === 'numeric')
  if (numeric) {
    return {
      v: 1,
      kind: 'graduated',
      field: numeric.name,
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
    }
  }
  const categorical = fields.find((field) => field.role === 'categorical')
  if (categorical) {
    return {
      v: 1,
      kind: 'categorical',
      field: categorical.name,
      palette: 'cat:default',
      opacity: 0.8,
      filters: [],
    }
  }
  return null
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)
}
