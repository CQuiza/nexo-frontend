import { useState } from 'react'
import { ArrowLeft, Copy, Download, ExternalLink, MapPinned } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { downloadPublicDataset, usePublicDataset } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'
import { Badge } from '@/shared/ui/Badge'
import { Table } from '@/shared/ui/Table'

const TYPE_LABELS: Record<string, string> = {
  string: 'Texto',
  text: 'Texto largo',
  integer: 'Entero',
  number: 'Número',
  boolean: 'Booleano',
  date: 'Fecha',
  datetime: 'Fecha y hora',
  select: 'Selección',
  multiselect: 'Selección múltiple',
  relation: 'Relación',
  file: 'Archivo',
  geo: 'Geometría',
}

const FORMATS = [
  ['csv', 'CSV'],
  ['geojson', 'GeoJSON'],
  ['kml', 'KML'],
  ['shapefile', 'Shapefile'],
] as const

export function PublicDatasetPage() {
  const { datasetId } = useParams<{ datasetId: string }>()
  const detail = usePublicDataset(datasetId)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dataset = detail.data?.dataset
  const dcat = (dataset?.dcat ?? {}) as Record<string, unknown>
  const citation = dataset
    ? `${dataset.name}. ${dcat.publisher || 'Organización'}, ${new Date(
        dataset.updated_at || Date.now(),
      ).getFullYear()}. ${dataset.license || 'Datos abiertos'}.`
    : ''

  useSeo({
    title: dataset ? `${dataset.name} · Datos abiertos` : 'Dataset',
    description: dataset?.description || 'Detalle de dataset público.',
    canonical: dataset ? `${window.location.origin}/catalogo/${dataset.id}` : undefined,
    jsonLd: dataset
      ? {
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name: dataset.name,
          description: dataset.description,
          license: dataset.license || undefined,
          keywords: dataset.tags,
          dateModified: dataset.updated_at || undefined,
          distribution: FORMATS.map(([format]) => ({
            '@type': 'DataDownload',
            encodingFormat:
              format === 'csv'
                ? 'text/csv'
                : format === 'geojson'
                  ? 'application/geo+json'
                  : format === 'kml'
                    ? 'application/vnd.google-earth.kml+xml'
                    : 'application/zip',
          })),
        }
      : undefined,
  })

  if (detail.isLoading) {
    return (
      <div className="mx-auto max-w-shell px-5 py-10 text-[13px] text-ink-500">
        Cargando dataset…
      </div>
    )
  }
  if (detail.error || !detail.data || !dataset) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="micro">Dataset</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">
          Dataset no encontrado
        </h1>
        <p className="mt-2 text-[13px] text-ink-500">
          El dataset no existe o no está publicado.
        </p>
        <Link
          to="/catalogo"
          className="mt-5 inline-flex h-10 items-center gap-2 border border-ink-900 bg-ink-900 px-4 text-[10.5px] font-bold uppercase tracking-[0.1em] text-canvas"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Volver al catálogo
        </Link>
      </div>
    )
  }

  async function copyCitation() {
    await navigator.clipboard.writeText(citation)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  async function download(format: string) {
    if (!datasetId) return
    setError(null)
    try {
      await downloadPublicDataset(datasetId, format)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo descargar.')
    }
  }

  const fields = detail.data.schema.fields ?? []
  const hasGeo = fields.some((field) => field.type === 'geo')
  const formats = hasGeo ? FORMATS : FORMATS.filter(([format]) => format !== 'shapefile')
  const metadata: [string, unknown][] = [
    ['Tema', dcat.theme],
    ['Cobertura', dcat.spatial],
    ['Periodicidad', dcat.frequency],
    ['Contacto', dcat.contact],
    ['Editor', dcat.publisher],
    ['Inicio temporal', dcat.temporal_start],
    ['Fin temporal', dcat.temporal_end],
    ['Licencia', dataset.license],
  ]

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-shell px-5 pb-14 pt-7 sm:px-8 lg:pb-20">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-500 transition-colors hover:text-ink-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Catálogo
        </Link>

        <header className="mt-4 border border-line border-t-2 border-t-ink-900 bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-3xl">
              <p className="micro">Dataset · v{detail.data.version}</p>
              <h1 className="mt-2 font-display text-[clamp(28px,4vw,44px)] font-bold leading-[1.05] tracking-[-0.025em] text-ink-900">
                {dataset.name}
              </h1>
              <p className="measure mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-600">
                {dataset.description || 'Sin descripción.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge tone="sand" shape="square">
                  {dataset.license || 'Datos abiertos'}
                </Badge>
                <Badge tone="neutral" shape="square">
                  {detail.data.record_count.toLocaleString('es-MX')} registros
                </Badge>
                <span className="text-[10.5px] uppercase tracking-[0.1em] text-ink-400">
                  Actualizado{' '}
                  {dataset.updated_at
                    ? new Date(dataset.updated_at).toLocaleDateString('es-MX')
                    : '—'}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/mapa?dataset=${dataset.id}`}
                className="inline-flex h-10 items-center gap-2 border border-ink-900 bg-ink-900 px-3.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-canvas transition-colors hover:bg-ink-950"
              >
                <MapPinned className="h-3.5 w-3.5" aria-hidden />
                Ver en el mapa
              </Link>
              <a
                href="#api"
                className="inline-flex h-10 items-center gap-2 border border-ink-900/40 px-3.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 transition-colors hover:border-ink-900"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                API
              </a>
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="space-y-6">
            <div className="border border-line bg-surface p-6">
              <p className="micro">Archivos</p>
              <h2 className="mt-1 text-[16px] font-bold text-ink-900">Descargas</h2>
              <p className="mt-1 text-[12.5px] text-ink-500">
                Se aplican masking y solo se incluyen campos públicos.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {formats.map(([format, label]) => (
                  <button
                    key={format}
                    onClick={() => void download(format)}
                    className="inline-flex h-10 items-center gap-2 border border-ink-900 bg-ink-900 px-3.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-canvas transition-colors hover:bg-ink-950"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>
              {error ? <p className="mt-2 text-[12px] text-danger">{error}</p> : null}
            </div>

            <div className="border border-line bg-surface p-6">
              <p className="micro">Ficha</p>
              <h2 className="mt-1 text-[16px] font-bold text-ink-900">Metadatos</h2>
              <dl className="mt-4 grid gap-x-8 gap-y-4 text-[12.5px] sm:grid-cols-2">
                {metadata.map(([label, value]) => (
                  <div key={String(label)} className="border-t border-line pt-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                      {label}
                    </dt>
                    <dd className="mt-1 text-ink-700">{value ? String(value) : 'No especificado'}</dd>
                  </div>
                ))}
              </dl>
              <button
                onClick={() => void copyCitation()}
                className="mt-5 inline-flex h-9 items-center gap-2 border border-ink-900/40 px-3 text-[10px] font-bold uppercase tracking-[0.08em] text-ink-900 transition-colors hover:border-ink-900"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
                {copied ? 'Cita copiada' : 'Copiar cita'}
              </button>
              <p className="mt-2 border-l-2 border-gold pl-3 text-[11.5px] leading-relaxed text-ink-500">
                {citation}
              </p>
            </div>

            <div className="border border-line bg-surface p-6">
              <p className="micro">Esquema público</p>
              <h2 className="mt-1 text-[16px] font-bold text-ink-900">Campos públicos</h2>
              <div className="mt-4">
                <Table>
                  <thead>
                    <tr className="text-[9.5px] uppercase tracking-[0.12em] text-ink-500">
                      <th className="px-3 py-2.5 font-bold">Campo</th>
                      <th className="px-3 py-2.5 font-bold">Tipo</th>
                      <th className="px-3 py-2.5 font-bold">Nombre técnico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {fields.map((field) => (
                      <tr key={field.name} className="hover:bg-ink-50">
                        <td className="px-3 py-2.5 text-ink-800">{field.label}</td>
                        <td className="px-3 py-2.5 text-ink-500">
                          {TYPE_LABELS[field.type] ?? field.type}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11.5px] text-ink-500">
                          {field.name}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          </section>

          <aside className="space-y-5">
            <div className="border border-line bg-surface p-5">
              <p className="micro">Etiquetas</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {dataset.tags.length ? (
                  dataset.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/catalogo?etiqueta=${encodeURIComponent(tag)}`}
                      className="border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500 transition-colors hover:border-ink-900 hover:text-ink-900"
                    >
                      {tag}
                    </Link>
                  ))
                ) : (
                  <span className="text-[12px] text-ink-400">Sin etiquetas.</span>
                )}
              </div>
            </div>

            <div id="api" className="border border-line bg-surface p-5">
              <p className="micro">API pública</p>
              <code className="mt-2 block break-all border border-ink-900/20 bg-ink-900 p-3 text-[11px] leading-relaxed text-canvas/80">
                <span className="font-bold text-sand">GET</span>{' '}
                /api/v1/public/datasets/{dataset.id}
              </code>
              <Link
                to="/desarrolladores"
                className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 underline decoration-ink-900/30 underline-offset-4 hover:decoration-ink-900"
              >
                Documentación de API
                <ExternalLink className="h-3 w-3" aria-hidden />
              </Link>
            </div>

            <div className="border border-line bg-surface p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
                Privacidad
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink-500">
                Este dataset solo expone campos declarados públicos. Los campos restringidos no se
                incluyen en la API, el mapa ni las descargas.
              </p>
              <Link
                to="/legal"
                className="mt-2 inline-block text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 underline decoration-ink-900/30 underline-offset-4 hover:decoration-ink-900"
              >
                Aviso de privacidad
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
