import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { usePublicPortal } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'

const examples = [
  {
    title: 'Catálogo con API key',
    code: 'curl -H "X-API-Key: $NEXO_API_KEY" "https://tu-dominio/api/v1/public-api/datasets?q=predios&limit=12"',
  },
  {
    title: 'Detalle y campos públicos',
    code: 'curl -H "X-API-Key: $NEXO_API_KEY" "https://tu-dominio/api/v1/public-api/datasets/predios"',
  },
  {
    title: 'Registros CSV',
    code: 'curl -H "X-API-Key: $NEXO_API_KEY" "https://tu-dominio/api/v1/public-api/datasets/predios/records?format=csv" -o datos.csv',
  },
  {
    title: 'Catálogo DCAT JSON-LD',
    code: 'curl -H "X-API-Key: $NEXO_API_KEY" "https://tu-dominio/api/v1/public-api/catalog.jsonld"',
  },
  {
    title: 'Capas del visor (portal abierto)',
    code: 'curl "https://tu-dominio/api/v1/public/gis/layers"',
  },
  {
    title: 'Tableros publicados (portal abierto)',
    code: 'curl "https://tu-dominio/api/v1/public/analytics/dashboards"',
  },
]

function CopyBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-lg bg-navy-900 p-4 pr-12 text-xs text-navy-100">
        <code>{code}</code>
      </pre>
      <button
        onClick={() => void copy()}
        className="absolute right-2 top-2 rounded-md bg-white/10 p-1.5 text-white hover:bg-white/20"
        aria-label="Copiar ejemplo"
      >
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  )
}

export function PublicApiPage() {
  const portal = usePublicPortal()
  const contact = portal.data?.legal.contact ?? 'el equipo de datos abiertos'
  useSeo({
    title: 'Documentación de API',
    description: 'Endpoints públicos, autenticación, filtros, paginación y errores.',
  })

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-10">
      <header>
        <p className="text-xs uppercase tracking-widest text-navy-400">Desarrolladores</p>
        <h1 className="text-3xl font-bold text-navy-900">API pública</h1>
        <p className="mt-2 max-w-3xl text-sm text-navy-500">
          Accede al catálogo, metadatos, descargas, capas y tableros publicados. Los datos
          restringidos nunca se exponen.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="/redoc"
            className="inline-flex items-center gap-2 rounded-md bg-[var(--tenant-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Abrir OpenAPI
            <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
          <a
            href={`mailto:${contact}`}
            className="rounded-md border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
          >
            Solicitar API key
          </a>
        </div>
      </header>

      <section className="rounded-xl bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy-900">Autenticación</h2>
        <p className="mt-2 text-sm text-navy-600">
          El portal y sus endpoints de navegación son abiertos. La API para consumidores usa una
          API key en el encabezado <code>X-API-Key</code>, con scopes{' '}
          <code>catalog:read</code>, <code>records:read</code> y <code>stats:read</code>.
          Solicítala a {contact}. Nunca publiques llaves en el frontend.
        </p>
        <CopyBlock code={'curl -H "X-API-Key: $NEXO_API_KEY" "https://tu-dominio/api/v1/catalog/datasets"'} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Ejemplos públicos</h2>
        {examples.map((example) => (
          <div key={example.title} className="rounded-xl bg-white p-5 shadow-card">
            <h3 className="mb-2 text-sm font-bold text-navy-800">{example.title}</h3>
            <CopyBlock code={example.code} />
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-navy-900">Paginación y filtros</h2>
          <ul className="mt-2 space-y-1 text-sm text-navy-600">
            <li>
              <code>limit</code> y <code>offset</code> para catálogo.
            </li>
            <li>
              <code>q</code> busca en nombre, slug y descripción.
            </li>
            <li>
              <code>tag</code> y <code>category_id</code> filtran metadatos.
            </li>
            <li>
              Las descargas aceptan <code>filter=campo:op:valor</code> y <code>bbox</code>.
            </li>
          </ul>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-navy-900">Errores</h2>
          <p className="mt-2 text-sm text-navy-600">
            Los errores usan <code>application/problem+json</code> con <code>detail</code>,{' '}
            <code>status</code> y <code>errors[]</code>. Un dataset privado, inexistente o sin
            versión publicada responde <code>404</code>.
          </p>
        </div>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy-900">DCAT y licencias</h2>
        <p className="mt-2 text-sm text-navy-600">
          Cada dataset incluye metadatos DCAT: tema, cobertura, periodicidad, contacto, editor,
          rango temporal y licencia. La licencia se muestra en la ficha y debe respetarse al
          reutilizar los datos. Los campos con <code>masking</code> se enmascaran o se excluyen de
          las descargas.
        </p>
      </section>
    </div>
  )
}
