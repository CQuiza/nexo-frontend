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
      <pre className="overflow-x-auto border border-ink-900/20 bg-ink-900 p-4 pr-12 text-[11.5px] leading-relaxed text-canvas/80">
        <code>{code}</code>
      </pre>
      <button
        onClick={() => void copy()}
        className="absolute right-2 top-2 grid h-8 w-8 place-items-center border border-canvas/20 text-canvas transition-colors hover:border-sand hover:text-sand"
        aria-label="Copiar ejemplo"
      >
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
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
    <div className="bg-canvas">
      <div className="mx-auto max-w-5xl px-5 pb-14 pt-7 sm:px-8 lg:pb-20">
        <header className="border-b border-ink-900/25 pb-5">
          <p className="micro">Desarrolladores</p>
          <h1 className="mt-2 font-display text-[clamp(30px,4vw,46px)] font-bold leading-[1.04] tracking-[-0.025em] text-ink-900">
            API pública
          </h1>
          <p className="measure mt-2 text-[13.5px] leading-relaxed text-ink-600">
            Accede al catálogo, metadatos, descargas, capas y tableros publicados. Los datos
            restringidos nunca se exponen.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/redoc"
              className="inline-flex h-10 items-center gap-2 border border-ink-900 bg-ink-900 px-4 text-[10.5px] font-bold uppercase tracking-[0.08em] text-canvas transition-colors hover:bg-ink-950"
            >
              Abrir OpenAPI
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
            <a
              href={`mailto:${contact}`}
              className="inline-flex h-10 items-center gap-2 border border-ink-900/40 px-4 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 transition-colors hover:border-ink-900"
            >
              Solicitar API key
            </a>
          </div>
        </header>

        <section className="mt-6 border border-line border-t-2 border-t-ink-900 bg-surface p-6">
          <p className="micro">Acceso</p>
          <h2 className="mt-1 text-[16px] font-bold text-ink-900">Autenticación</h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-600">
            El portal y sus endpoints de navegación son abiertos. La API para consumidores usa una
            API key en el encabezado <code className="code-inline">X-API-Key</code>, con scopes{' '}
            <code className="code-inline">catalog:read</code>,{' '}
            <code className="code-inline">records:read</code> y{' '}
            <code className="code-inline">stats:read</code>. Solicítala a {contact}. Nunca publiques
            llaves en el frontend.
          </p>
          <div className="mt-4">
            <CopyBlock code={'curl -H "X-API-Key: $NEXO_API_KEY" "https://tu-dominio/api/v1/catalog/datasets"'} />
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-end justify-between gap-3 border-b border-ink-900/25 pb-3">
            <div>
              <p className="micro">Referencia</p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink-900">Ejemplos públicos</h2>
            </div>
            <span className="text-[10px] uppercase tracking-[0.12em] text-ink-400">
              curl · JSON
            </span>
          </div>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {examples.map((example) => (
              <div key={example.title} className="border border-line bg-surface p-4">
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-700">
                  {example.title}
                </h3>
                <CopyBlock code={example.code} />
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="border border-line border-t-2 border-t-ink-900 bg-surface p-6">
            <p className="micro">Consulta</p>
            <h2 className="mt-1 text-[16px] font-bold text-ink-900">Paginación y filtros</h2>
            <ul className="mt-3 space-y-2 border-t border-line pt-3 text-[12.5px] leading-relaxed text-ink-600">
              <li>
                <code className="code-inline">limit</code> y <code className="code-inline">offset</code>{' '}
                para catálogo.
              </li>
              <li>
                <code className="code-inline">q</code> busca en nombre, slug y descripción.
              </li>
              <li>
                <code className="code-inline">tag</code> y{' '}
                <code className="code-inline">category_id</code> filtran metadatos.
              </li>
              <li>
                Las descargas aceptan <code className="code-inline">filter=campo:op:valor</code> y{' '}
                <code className="code-inline">bbox</code>.
              </li>
            </ul>
          </div>
          <div className="border border-line border-t-2 border-t-ink-900 bg-surface p-6">
            <p className="micro">Contrato</p>
            <h2 className="mt-1 text-[16px] font-bold text-ink-900">Errores</h2>
            <p className="mt-3 border-t border-line pt-3 text-[12.5px] leading-relaxed text-ink-600">
              Los errores usan <code className="code-inline">application/problem+json</code> con{' '}
              <code className="code-inline">detail</code>, <code className="code-inline">status</code>{' '}
              y <code className="code-inline">errors[]</code>. Un dataset privado, inexistente o sin
              versión publicada responde <code className="code-inline">404</code>.
            </p>
          </div>
        </section>

        <section className="mt-8 border border-line bg-surface p-6">
          <p className="micro">Metadatos</p>
          <h2 className="mt-1 text-[16px] font-bold text-ink-900">DCAT y licencias</h2>
          <p className="mt-3 border-t border-line pt-3 text-[12.5px] leading-relaxed text-ink-600">
            Cada dataset incluye metadatos DCAT: tema, cobertura, periodicidad, contacto, editor,
            rango temporal y licencia. La licencia se muestra en la ficha y debe respetarse al
            reutilizar los datos. Los campos con <code className="code-inline">masking</code> se
            enmascaran o se excluyen de las descargas.
          </p>
        </section>
      </div>
    </div>
  )
}
