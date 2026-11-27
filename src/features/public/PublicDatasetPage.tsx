import { useState } from 'react'
import { ArrowLeft, Copy, Download, ExternalLink, MapPinned } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { downloadPublicDataset, usePublicDataset } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'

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
    return <div className="mx-auto max-w-7xl px-5 py-10 text-sm text-navy-500">Cargando dataset…</div>
  }
  if (detail.error || !detail.data || !dataset) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center">
        <h1 className="text-2xl font-bold text-navy-900">Dataset no encontrado</h1>
        <p className="mt-2 text-sm text-navy-500">
          El dataset no existe o no está publicado.
        </p>
        <Link to="/catalogo" className="mt-4 inline-block text-sm font-semibold text-plaza-700 underline">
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
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-10">
      <Link to="/catalogo" className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Catálogo
      </Link>

      <header className="rounded-xl bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs uppercase tracking-widest text-navy-400">
              Dataset · v{detail.data.version}
            </p>
            <h1 className="mt-1 text-3xl font-bold text-navy-900">{dataset.name}</h1>
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-navy-600">
              {dataset.description || 'Sin descripción.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-plaza-50 px-3 py-1 text-xs font-semibold text-plaza-700">
                {dataset.license || 'Datos abiertos'}
              </span>
              <span className="rounded-full bg-navy-50 px-3 py-1 text-xs text-navy-600">
                {detail.data.record_count.toLocaleString('es-MX')} registros
              </span>
              <span className="rounded-full bg-navy-50 px-3 py-1 text-xs text-navy-600">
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
              className="inline-flex items-center gap-2 rounded-md border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
            >
              <MapPinned className="h-4 w-4" aria-hidden />
              Ver en el mapa
            </Link>
            <a
              href="#api"
              className="inline-flex items-center gap-2 rounded-md border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              API
            </a>
          </div>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="space-y-5">
          <div className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-navy-900">Descargas</h2>
            <p className="mt-1 text-sm text-navy-500">
              Se aplican masking y solo se incluyen campos públicos.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {formats.map(([format, label]) => (
                <button
                  key={format}
                  onClick={() => void download(format)}
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--tenant-primary)] px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
          </div>

          <div className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-navy-900">Metadatos</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              {metadata.map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-[11px] uppercase tracking-wide text-navy-400">{label}</dt>
                  <dd className="text-navy-700">{value ? String(value) : 'No especificado'}</dd>
                </div>
              ))}
            </dl>
            <button
              onClick={() => void copyCitation()}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
            >
              <Copy className="h-4 w-4" aria-hidden />
              {copied ? 'Cita copiada' : 'Copiar cita'}
            </button>
            <p className="mt-2 text-xs text-navy-400">{citation}</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-navy-900">Campos públicos</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-navy-100 text-[11px] uppercase text-navy-400">
                  <tr>
                    <th className="py-2 pr-3">Campo</th>
                    <th className="py-2 pr-3">Tipo</th>
                    <th className="py-2">Nombre técnico</th>
                  </tr>
                </thead>
                <tbody>
                  {fields.map((field) => (
                    <tr key={field.name} className="border-b border-navy-50">
                      <td className="py-2 pr-3 text-navy-700">{field.label}</td>
                      <td className="py-2 pr-3 text-navy-500">
                        {TYPE_LABELS[field.type] ?? field.type}
                      </td>
                      <td className="py-2 font-mono text-xs text-navy-500">{field.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-navy-900">Etiquetas</h2>
            <div className="mt-2 flex flex-wrap gap-1">
              {dataset.tags.length ? (
                dataset.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/catalogo?etiqueta=${encodeURIComponent(tag)}`}
                    className="rounded-full bg-navy-50 px-2 py-0.5 text-xs text-navy-600 hover:bg-navy-100"
                  >
                    {tag}
                  </Link>
                ))
              ) : (
                <span className="text-sm text-navy-400">Sin etiquetas.</span>
              )}
            </div>
          </div>
          <div id="api" className="rounded-xl bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-navy-900">API pública</h2>
            <code className="mt-2 block break-all rounded bg-navy-900 p-3 text-xs text-navy-100">
              GET /api/v1/public/datasets/{dataset.id}
            </code>
            <a
              href="/desarrolladores"
              className="mt-3 inline-block text-sm font-semibold text-plaza-700 hover:underline"
            >
              Ver documentación de API
            </a>
          </div>
          <div className="rounded-xl bg-white p-5 text-xs text-navy-500 shadow-card">
            <p className="font-semibold text-navy-800">Privacidad</p>
            <p className="mt-1">
              Este dataset solo expone campos declarados públicos. Los campos restringidos no se
              incluyen en la API, el mapa ni las descargas.
            </p>
            <Link to="/legal" className="mt-2 inline-block font-semibold text-plaza-700 hover:underline">
              Aviso de privacidad
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
