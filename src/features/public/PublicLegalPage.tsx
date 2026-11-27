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
    <div className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <header>
        <p className="text-xs uppercase tracking-widest text-navy-400">Legal</p>
        <h1 className="text-3xl font-bold text-navy-900">Privacidad y términos</h1>
        <p className="mt-2 text-sm text-navy-500">
          Condiciones de uso de los datos publicados por {name}.
        </p>
      </header>

      <section className="rounded-xl bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy-900">Aviso de privacidad</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-navy-600">
          {legal?.privacy ??
            'Los datos publicados son de carácter público. No se publican campos restringidos.'}
        </p>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy-900">Términos de uso</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-navy-600">
          {legal?.terms ?? 'Uso libre con atribución. Consulta la licencia de cada dataset.'}
        </p>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy-900">Contacto</h2>
        <p className="mt-2 text-sm text-navy-600">
          {legal?.contact ?? 'Datos abiertos de la organización.'}
        </p>
      </section>
    </div>
  )
}
