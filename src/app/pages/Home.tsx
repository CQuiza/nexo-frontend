import { useRef } from 'react'
import { ArrowRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import nexoTerritorio from '@/assets/nexo-territorio.jpg'
import { usePublicPortal } from '@/features/public/api'
import { NexoWordmark } from '@/features/public/NexoWordmark'
import { useSeo } from '@/features/public/seo'
import { BrandMark } from '@/shared/ui/BrandMark'
import { useRevealOnScroll } from '@/shared/motion/useRevealOnScroll'

const problemas = [
  {
    title: 'Datos dispersos',
    detail:
      'Cada dependencia conserva su copia. El mismo territorio se describe con nombres, claves y cortes distintos.',
  },
  {
    title: 'Versiones en conflicto',
    detail:
      'El visor, el tablero y la descarga muestran fechas diferentes aunque hablen del mismo dataset.',
  },
  {
    title: 'Publicación sin control',
    detail:
      'Un cambio llega a producción sin autor identificable, sin revisor y sin forma de revertirlo.',
  },
  {
    title: 'Integración costosa',
    detail:
      'Cada consumidor reconstruye la misma capa, el mismo catálogo y las mismas reglas de acceso.',
  },
]

const pasos = [
  {
    number: '01',
    title: 'Ingesta',
    detail:
      'Archivos y conectores entran con validación de esquema, tipos y geometría en SRID 4326.',
  },
  {
    number: '02',
    title: 'Catálogo y esquema',
    detail:
      'Cada dataset declara dependencia responsable, campos públicos y campos restringidos.',
  },
  {
    number: '03',
    title: 'Gobernanza',
    detail:
      'Toda modificación es un changeset con diff por campo, autor y revisor separados. Sin autoaprobación.',
  },
  {
    number: '04',
    title: 'Publicación',
    detail:
      'Una versión inmutable alimenta al mismo tiempo el portal, el visor, los tableros y la API.',
  },
]

const salidas = [
  { title: 'Catálogo', to: '/catalogo' },
  { title: 'Visor', to: '/mapa' },
  { title: 'Tableros', to: '/tableros' },
  { title: 'API', to: '/desarrolladores' },
]

const roles = [
  {
    key: 'org_admin',
    name: 'Administrador de organización',
    description: 'Control total del tenant, sus roles y sus datos.',
    capabilities: [
      'Configuración, dominio y branding',
      'Roles, miembros y API keys',
      'Todo el ciclo de datos y la auditoría',
    ],
    limit: 'Sin límites dentro del tenant.',
    scope: 'toda la organización',
  },
  {
    key: 'reviewer',
    name: 'Revisor',
    description: 'Revisa y aprueba cambios, sin editar el contenido.',
    capabilities: [
      'Revisa y aprueba changesets',
      'Aprueba datasets y publica tableros',
      'Consulta auditoría y exporta',
    ],
    limit: 'No crea ni edita datasets o registros.',
    scope: 'organización o dependencia',
  },
  {
    key: 'editor',
    name: 'Editor',
    description: 'Crea y modifica datos dentro de su ámbito.',
    capabilities: [
      'Crea y edita datasets y registros',
      'Envía changesets a revisión',
      'Crea y edita tableros',
    ],
    limit: 'No aprueba ni publica.',
    scope: 'dependencia',
  },
  {
    key: 'viewer',
    name: 'Consulta',
    description: 'Lectura de datasets y registros publicados.',
    capabilities: [
      'Lee datasets y registros publicados',
      'Consulta el visor y los tableros',
      'Exporta CSV y PDF',
    ],
    limit: 'Sin escritura ni aprobación.',
    scope: 'toda la organización',
  },
]

const beneficios = [
  {
    title: 'Reutilización real',
    detail: 'Las áreas consumen datos ajenos en lugar de reconstruir la misma capa.',
  },
  {
    title: 'Acceso por rol',
    detail: 'Cada persona ve y hace lo que le corresponde, con roles de sistema o propios.',
  },
  {
    title: 'Metadatos y licencia',
    detail: 'Cada ficha incluye cobertura, periodicidad, contacto y licencia de uso.',
  },
  {
    title: 'Continuidad y rollback',
    detail: 'Revertir publica una versión nueva; la anterior no se reescribe.',
  },
]

const faqs = [
  {
    question: '¿Qué pasa con los campos restringidos?',
    answer:
      'No aparecen en la ficha, la descarga, el visor ni la API. El esquema declara qué campos son públicos y cuáles quedan fuera de toda salida.',
  },
  {
    question: '¿Cómo accedo a la API?',
    answer:
      'El catálogo y el visor son abiertos. La API de consumo requiere una llave con scopes y cuota, que se solicita al equipo de datos de la organización.',
  },
  {
    question: '¿Puedo reutilizar los datos?',
    answer:
      'Cada dataset declara su licencia y metadatos DCAT: tema, cobertura, periodicidad, contacto y editor. La atribución debe respetarse al reutilizar.',
  },
  {
    question: '¿Qué ocurre si dos áreas editan el mismo dataset?',
    answer:
      'El changeset se calcula contra la versión publicada. Si la base cambió durante la revisión, se rebasa o se rechaza; un rollback publica una versión nueva sin reescribir la anterior.',
  },
  {
    question: '¿Puedo agregar roles personalizados?',
    answer:
      'Sí. Cada tenant puede crear los roles que necesite, definir su matriz de permisos y asignarlos por dependencia, además de los cuatro roles de sistema.',
  },
]

export function Home() {
  const portal = usePublicPortal()
  const rootRef = useRef<HTMLDivElement>(null)
  useRevealOnScroll(rootRef)
  const name = portal.data?.tenant.branding.name ?? 'NEXO'
  const datasetTotal = portal.data?.dataset_total ?? 0
  const contact = portal.data?.legal.contact ?? ''
  const isEmail = /\S+@\S+\.\S+/.test(contact)
  const agenda = isEmail
    ? `mailto:${contact}?subject=${encodeURIComponent('Reunión NEXO')}`
    : '/legal'
  const count = (value: number) => (portal.data ? new Intl.NumberFormat('es-MX').format(value) : '—')

  useSeo({
    title: `${name} · Datos abiertos`,
    tabTitle: '',
    description:
      portal.data?.tenant.branding.name
        ? `Catálogo, visor y tableros de datos abiertos de ${name}.`
        : 'Portal de datos abiertos de NEXO.',
  })

  return (
    <div ref={rootRef} className="bg-canvas">
      {/* Hero */}
      <section className="border-b border-ink-900/25 bg-canvas">
        <div className="mx-auto max-w-shell px-5 pb-12 pt-7 sm:px-8 lg:pb-16 lg:pt-9">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-900/25 pb-3.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-500">
              Nodo Estratégico para la Integración de Información Operativa
            </span>
            <Link
              to="/catalogo"
              className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-700 underline decoration-ink-900/30 underline-offset-4 transition-colors hover:decoration-ink-900"
            >
              Explorar datos
            </Link>
          </div>

          <div className="grid items-end gap-10 pt-8 xl:grid-cols-[minmax(0,1fr)_430px] xl:gap-14">
            <div>
              <p
                className="hero-rise text-[10.5px] font-bold uppercase tracking-[0.18em] text-gold"
                style={{ animationDelay: '40ms' }}
              >
                Datos territoriales · gobernanza · publicación
              </p>
              <h1
                className="hero-rise mt-2 font-display text-[clamp(84px,11.5vw,150px)] font-bold leading-[0.8] tracking-[-0.045em] text-ink-900"
                style={{ animationDelay: '90ms' }}
                aria-label="NEXO"
              >
                <NexoWordmark />
              </h1>
              <div
                aria-hidden="true"
                className="hero-rise mt-5 h-[3px] w-full bg-gold"
                style={{ animationDelay: '170ms' }}
              />

              <p
                className="hero-rise mt-5 max-w-[560px] text-[19px] font-semibold leading-[1.45] text-ink-900"
                style={{ animationDelay: '230ms' }}
              >
                Datos públicos para entender y transformar el territorio.
              </p>
              <p
                className="hero-rise measure mt-3 text-[15px] leading-relaxed text-ink-600"
                style={{ animationDelay: '290ms' }}
              >
                NEXO conecta a las dependencias de una organización entre sí y con su público
                interesado: un catálogo común, cada cambio revisado y una sola versión publicada.
              </p>

              <div
                className="hero-rise mt-6 flex flex-wrap gap-2.5"
                style={{ animationDelay: '350ms' }}
              >
                <Link
                  to="/catalogo"
                  className="inline-flex h-12 items-center justify-center gap-2 border border-sand bg-sand px-6 text-[12px] font-bold uppercase tracking-[0.1em] text-ink-900 transition-colors hover:border-sand-deep hover:bg-sand-deep"
                >
                  Explorar catálogo
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  to="/mapa"
                  className="inline-flex h-12 items-center justify-center gap-2 border border-ink-900/40 px-6 text-[12px] font-bold uppercase tracking-[0.1em] text-ink-900 transition-colors hover:border-ink-900 hover:bg-ink-900/[0.05]"
                >
                  Abrir el visor
                </Link>
              </div>

              <p
                className="hero-rise mt-4 text-[10.5px] uppercase tracking-[0.14em] text-ink-500"
                style={{ animationDelay: '410ms' }}
              >
                Integración de datos · Consulta abierta · datos con licencia · API pública
              </p>
            </div>

            <figure
              className="hero-rise chamfer-tl group relative overflow-hidden border border-ink-900/20 bg-ink-900 shadow-plate"
              style={{ animationDelay: '220ms' }}
            >
              <img
                src={nexoTerritorio}
                alt="Vista aérea de un nodo vial que conecta barrios, áreas verdes y flujos de tránsito"
                className="h-[320px] w-full object-cover grayscale contrast-[1.05] transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none sm:h-[380px] xl:h-[470px]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-sand/25 mix-blend-multiply"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/15 to-transparent"
              />
              <figcaption className="absolute inset-x-0 bottom-0 p-4 text-canvas">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-sand">
                  Territorio · nodos · flujos
                </p>
                <p className="mt-1 max-w-[24ch] font-display text-lg font-bold leading-tight">
                  La información también es infraestructura.
                </p>
                <p className="mt-2 text-[8.5px] uppercase tracking-[0.1em] text-canvas/45">
                  Foto: Denys Nevozhai / Unsplash
                </p>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Problema */}
      <section id="problema" className="border-b border-ink-900/25 bg-surface">
        <div className="mx-auto max-w-shell px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <div data-reveal>
              <p className="micro">El punto de partida</p>
              <h2 className="mt-2 max-w-[18ch] font-display text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.06] tracking-[-0.02em] text-ink-900">
                Cuando cada área publica por su cuenta, el territorio no coincide.
              </h2>
              <p className="measure mt-4 text-[14.5px] leading-relaxed text-ink-600">
                La información existe, pero llega tarde, duplicada y sin una versión que todos
                reconozcan como vigente. NEXO resuelve esa raíz, no solo la presentación.
              </p>
            </div>

            <div data-reveal data-delay={100} className="border-t border-ink-900/30">
              {problemas.map((problema, index) => (
                <div
                  key={problema.title}
                  className="grid grid-cols-[36px_minmax(0,1fr)] gap-4 border-b border-ink-900/15 py-4"
                >
                  <span className="font-display text-lg font-bold leading-none text-gold">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-[13.5px] font-bold text-ink-900">{problema.title}</h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">
                      {problema.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Catálogo / Qué es NEXO */}
      <section id="catalogo" className="border-b border-ink-900/25 bg-ink-50">
        <div className="mx-auto max-w-shell px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-14">
            <div data-reveal>
              <p className="micro">Qué es NEXO</p>
              <h2 className="mt-2 font-display text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.06] tracking-[-0.02em] text-ink-900">
                Todo lo que se publica pasa por el mismo nodo.
              </h2>
              <p className="measure mt-4 text-[14px] leading-relaxed text-ink-600">
                No es un repositorio más ni un visor aislado. Es la capa común donde las
                dependencias proponen, revisan y publican; y donde el público consume lo aprobado.
              </p>
              <p className="measure mt-3 text-[13px] leading-relaxed text-ink-500">
                El catálogo es la fuente. El visor, los tableros y la API son sus salidas.
              </p>
              <Link
                to="/catalogo"
                className="mt-6 inline-flex h-10 items-center gap-2 border border-ink-900 bg-ink-900 px-4 text-[10.5px] font-bold uppercase tracking-[0.1em] text-canvas transition-colors hover:bg-ink-950"
              >
                Abrir catálogo
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            <figure
              data-reveal
              data-delay={120}
              className="chamfer-tl border border-ink-900/20 bg-sand p-5 text-ink-900 shadow-plate sm:p-6"
            >
              <div className="flex items-baseline justify-between gap-3 border-b border-ink-900/25 pb-3">
                <span className="text-[12.5px] font-bold">Catálogo de la organización</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-900/60">
                  {datasetTotal > 0 ? `${count(datasetTotal)} datasets` : 'Catálogo'}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_38px_minmax(0,1fr)] items-stretch gap-4">
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-900/55">
                    Entra
                  </p>
                  <ul className="mt-2 border-t border-ink-900/20">
                    {['Dependencias', 'Archivos y conectores', 'Revisión'].map((item) => (
                      <li
                        key={item}
                        className="border-b border-ink-900/15 py-2.5 text-[12px] leading-snug"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col items-center" aria-hidden="true">
                  <span className="w-px flex-1 bg-gold" />
                  <span className="my-1.5 grid h-9 w-9 place-items-center bg-ink-900 text-sand">
                    <BrandMark size={16} />
                  </span>
                  <span className="w-px flex-1 bg-gold" />
                </div>

                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-900/55">
                    Sale
                  </p>
                  <ul className="mt-2 border-t border-ink-900/20">
                    {salidas.map((salida) => (
                      <li key={salida.title} className="border-b border-ink-900/15 py-1.5">
                        <Link
                          to={salida.to}
                          className="block text-[12px] font-semibold leading-snug hover:underline"
                        >
                          {salida.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <figcaption className="mt-3 border-t border-ink-900/25 pt-3 text-[10.5px] leading-relaxed text-ink-900/70">
                Las dependencias no publican por su cuenta: publican a través del nodo.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="border-b border-ink-900/25 bg-canvas">
        <div className="mx-auto max-w-shell px-5 py-14 sm:px-8 lg:py-20">
          <div data-reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="micro">Workflow</p>
              <h2 className="mt-2 font-display text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.06] tracking-[-0.02em] text-ink-900">
                De la dependencia al dato publicado, sin atajos.
              </h2>
            </div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">
              Ingesta · revisión · publicación
            </p>
          </div>

          <div className="mt-9 grid gap-px border border-ink-900/20 bg-ink-900/15 sm:grid-cols-2">
            {pasos.map((paso, index) => (
              <article
                key={paso.number}
                data-reveal
                data-delay={index * 80}
                className="group bg-surface p-6 sm:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="grid h-12 w-12 place-items-center bg-sand font-display text-[20px] font-bold text-ink-900">
                    {paso.number}
                  </span>
                  <span className="pt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-ink-400">
                    Paso {index + 1} de 4
                  </span>
                </div>
                <h3 className="mt-6 font-display text-[22px] font-bold leading-tight text-ink-900">
                  {paso.title}
                </h3>
                <p className="mt-2 max-w-[44ch] text-[12.5px] leading-relaxed text-ink-500">
                  {paso.detail}
                </p>
                <div className="mt-5 h-px w-10 bg-gold transition-all duration-300 group-hover:w-16" />
              </article>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-900/25 pt-4">
            <p className="text-[12px] leading-relaxed text-ink-600">
              Un registro rechazado por geometría fuera del SRID 4326 no entra al changeset ni al
              staging publicado.
            </p>
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-900 underline decoration-ink-900/30 underline-offset-4 hover:decoration-ink-900"
            >
              Ver un dataset publicado
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="border-b border-ink-900/25 bg-surface">
        <div className="mx-auto max-w-shell px-5 py-14 sm:px-8 lg:py-20">
          <div data-reveal className="max-w-[720px]">
            <p className="micro">Roles por defecto</p>
            <h2 className="mt-2 font-display text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.06] tracking-[-0.02em] text-ink-900">
              Cada persona ve y hace lo que le corresponde.
            </h2>
            <p className="measure mt-4 text-[14px] leading-relaxed text-ink-600">
              Cuatro roles de sistema se crean con cada organización. Editor y Revisor pueden
              acotarse a una dependencia, y siempre puedes crear roles personalizados con su propia
              matriz de permisos.
            </p>
          </div>

          <div className="mt-9 grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
            {roles.map((role, index) => (
              <article
                key={role.key}
                data-reveal
                data-delay={index * 70}
                className="border-t-2 border-ink-900 pt-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="micro">{String(index + 1).padStart(2, '0')}</span>
                  <code className="text-[10px] text-ink-400">{role.key}</code>
                </div>
                <h3 className="mt-3 font-display text-[20px] font-bold leading-tight text-ink-900">
                  {role.name}
                </h3>
                <p className="mt-2 text-[12px] leading-relaxed text-ink-500">{role.description}</p>
                <ul className="mt-4 space-y-2 border-t border-ink-900/15 pt-3">
                  {role.capabilities.map((capability) => (
                    <li
                      key={capability}
                      className="flex gap-2 text-[11.5px] leading-relaxed text-ink-700"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-sand-deep"
                      />
                      {capability}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[10.5px] leading-relaxed text-ink-400">
                  Límite: {role.limit}
                </p>
                <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  Ámbito: {role.scope}
                </p>
              </article>
            ))}
          </div>

          <p className="mt-7 border-t border-ink-900/25 pt-4 text-[11.5px] leading-relaxed text-ink-500">
            La matriz completa se administra en Ajustes → Roles, con alcance por dependencia.
          </p>
        </div>
      </section>

      {/* Beneficios */}
      <section id="beneficios" className="border-b border-ink-900/25 bg-ink-50">
        <div className="mx-auto max-w-shell px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div data-reveal>
              <p className="micro">Beneficios</p>
              <h2 className="mt-2 font-display text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.06] tracking-[-0.02em] text-ink-900">
                Menos copias, menos dudas, más confianza.
              </h2>
              <p className="measure mt-4 text-[14px] leading-relaxed text-ink-600">
                El resultado no es solo un portal más ordenado: es una organización que puede
                sostener lo que publica.
              </p>
            </div>

            <dl data-reveal data-delay={100} className="grid gap-x-10 sm:grid-cols-2">
              {beneficios.map((beneficio) => (
                <div key={beneficio.title} className="border-t border-ink-900/30 py-4">
                  <dt className="flex items-start gap-2 text-[13px] font-bold text-ink-900">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-sand-deep"
                    />
                    {beneficio.title}
                  </dt>
                  <dd className="mt-1.5 pl-5 text-[12.5px] leading-relaxed text-ink-500">
                    {beneficio.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b border-ink-900/25 bg-surface">
        <div className="mx-auto max-w-shell px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div data-reveal>
              <p className="micro">Preguntas frecuentes</p>
              <h2 className="mt-2 max-w-[18ch] font-display text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.06] tracking-[-0.02em] text-ink-900">
                Lo que se pregunta antes de publicar.
              </h2>
              <p className="measure mt-4 text-[14px] leading-relaxed text-ink-600">
                Privacidad, acceso y reutilización. Si tu duda no está aquí, el equipo de datos
                puede responderla.
              </p>
              <a
                href="#contacto"
                className="mt-5 inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-900 underline decoration-ink-900/30 underline-offset-4 transition-colors hover:decoration-ink-900"
              >
                Ir al contacto
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>

            <div data-reveal data-delay={80} className="border-t border-ink-900/30">
              {faqs.map((faq) => (
                <details key={faq.question} className="group border-b border-ink-900/15">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-5 py-4 text-[13.5px] font-bold text-ink-900 [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <Plus
                      className="mt-0.5 h-4 w-4 shrink-0 text-gold transition-transform duration-150 group-open:rotate-45"
                      aria-hidden
                    />
                  </summary>
                  <p className="max-w-[52ch] pb-4 pr-6 text-[12.5px] leading-relaxed text-ink-500">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contacto */}
      <section id="contacto" aria-labelledby="contacto-title" className="bg-canvas">
        <div className="mx-auto max-w-shell overflow-hidden px-5 pb-4 pt-12 sm:px-8">
          <span
            aria-hidden="true"
            data-reveal
            className="block select-none whitespace-nowrap font-display text-[clamp(56px,13vw,170px)] font-bold leading-[0.8] tracking-[-0.03em] text-ink-900/[0.12]"
          >
            CONTACTO
          </span>
        </div>

        <div className="bg-sand px-5 pb-14 pt-0 sm:px-8">
          <div className="mx-auto max-w-shell">
            <div
              data-reveal
              data-delay={100}
              className="chamfer grid gap-8 bg-ink-900 p-7 text-canvas sm:p-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end lg:gap-10"
            >
              <div>
                <h2
                  id="contacto-title"
                  className="max-w-[460px] font-display text-[clamp(26px,2.8vw,38px)] font-bold leading-[1.1] text-canvas"
                >
                  Integra los datos. Conéctalos al territorio.
                </h2>

                {contact ? (
                  isEmail ? (
                    <a
                      href={agenda}
                      className="mt-4 inline-block border-b border-sand/50 pb-1 text-[clamp(18px,2vw,26px)] font-bold text-sand transition-colors hover:border-sand"
                    >
                      {contact}
                    </a>
                  ) : (
                    <p className="mt-4 text-[clamp(18px,2vw,26px)] font-bold text-sand">
                      {contact}
                    </p>
                  )
                ) : (
                  <Link
                    to="/legal"
                    className="mt-4 inline-block border-b border-sand/50 pb-1 text-[clamp(18px,2vw,26px)] font-bold text-sand transition-colors hover:border-sand"
                  >
                    Solicita una sesión de diagnóstico
                  </Link>
                )}

                <p className="mt-3 max-w-[420px] text-[13.5px] leading-relaxed text-canvas/70">
                  Cuéntanos qué necesitas publicar y revisamos el catálogo, las dependencias y el
                  esquema de publicación en una sesión de diagnóstico.
                </p>
              </div>

              <div>
                <a
                  href={agenda}
                  className="inline-flex h-12 w-full items-center justify-center border border-sand bg-sand px-6 text-[12px] font-bold uppercase tracking-[0.1em] text-ink-900 transition-colors hover:border-sand-deep hover:bg-sand-deep"
                >
                  Agendar reunión
                </a>
                <p className="mt-3 text-center text-[10.5px] uppercase tracking-[0.14em] text-canvas/55">
                  Respuesta en un día hábil
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
