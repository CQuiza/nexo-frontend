import { usePublicPortal } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'

export function PublicLegalPage() {
  const portal = usePublicPortal()
  const name = portal.data?.tenant.name ?? 'NEXO'
  const legal = portal.data?.legal
  useSeo({
    title: `Privacidad y términos · ${name}`,
    description: 'Aviso de privacidad, términos de uso y licencias del portal de datos abiertos.',
  })

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-3xl px-5 pb-14 pt-7 sm:px-8 lg:pb-20">
        <header className="border-b border-ink-900/25 pb-5">
          <p className="micro">Legal</p>
          <h1 className="mt-2 font-display text-[clamp(30px,4vw,46px)] font-bold leading-[1.04] tracking-[-0.025em] text-ink-900">
            Privacidad y términos
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-ink-600">
            Condiciones de uso de los datos publicados por {name}.
          </p>
        </header>

        <div className="mt-6 space-y-5">
          <section className="border border-line border-t-2 border-t-ink-900 bg-surface p-6">
            <p className="micro">Datos personales</p>
            <h2 className="mt-1 text-[16px] font-bold text-ink-900">Aviso de privacidad</h2>
            <p className="mt-3 whitespace-pre-line border-t border-line pt-3 text-[12.5px] leading-6 text-ink-600">
              {legal?.privacy ??
                'Los datos publicados son de carácter público. No se publican campos restringidos.'}
            </p>
          </section>

          <section className="border border-line bg-surface p-6">
            <p className="micro">Uso</p>
            <h2 className="mt-1 text-[16px] font-bold text-ink-900">Términos de uso</h2>
            <p className="mt-3 whitespace-pre-line border-t border-line pt-3 text-[12.5px] leading-6 text-ink-600">
              {legal?.terms ?? 'Uso libre con atribución. Consulta la licencia de cada dataset.'}
            </p>
          </section>

          <section className="border border-line bg-surface p-6">
            <p className="micro">Contacto</p>
            <h2 className="mt-1 text-[16px] font-bold text-ink-900">Contacto</h2>
            <p className="mt-3 border-t border-line pt-3 text-[12.5px] leading-relaxed text-ink-600">
              {legal?.contact ?? 'Datos abiertos de la organización.'}
            </p>
          </section>
        </div>

        <p className="mt-6 border-l-2 border-gold pl-3 text-[11.5px] leading-relaxed text-ink-500">
          Los campos declarados restringidos no se incluyen en la API, el visor, los tableros ni las
          descargas.
        </p>
      </div>
    </div>
  )
}
