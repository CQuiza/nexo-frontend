import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Database } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCreateDataset } from './api'
import { useCategories } from './api'
import { useDependencies } from '@/features/settings/api'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'

const selectClass =
  'h-10 rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

export function DatasetCreatePage() {
  const navigate = useNavigate()
  const create = useCreateDataset()
  const { pushToast } = useToast()
  const dependencies = useDependencies()
  const categories = useCategories()

  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [dependencyId, setDependencyId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [visibility, setVisibility] = useState('internal')
  const [license, setLicense] = useState('')
  const [tags, setTags] = useState('')
  const [theme, setTheme] = useState('')
  const [spatial, setSpatial] = useState('')
  const [frequency, setFrequency] = useState('irregular')
  const [contact, setContact] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      const created = await create.mutateAsync({
        slug: slug.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim(),
        dependency_id: dependencyId || null,
        category_id: categoryId || null,
        visibility,
        license: license.trim(),
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        dcat: {
          theme: theme.trim(),
          spatial: spatial.trim(),
          frequency,
          contact: contact.trim(),
        },
      })
      pushToast({ title: 'Dataset creado', variant: 'success' })
      navigate(`/gestion/catalogo/${created.dataset.id}/esquema`)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo crear el dataset.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/gestion/catalogo"
        className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver al catálogo
      </Link>

      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Catálogo</p>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
          <Database className="h-5 w-5 text-gold" aria-hidden />
          Nuevo dataset
        </h2>
        <p className="mt-1 text-sm text-navy-500">
          Define el activo y después su esquema de campos.
        </p>
      </header>

      <form className="space-y-6" onSubmit={submit}>
        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="mb-4 text-base font-bold text-navy-900">Identificación</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="predios-municipales"
              hint="Inmutable después de crear el dataset."
              required
              minLength={3}
            />
            <Input
              label="Nombre"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Predios municipales"
              required
              minLength={2}
            />
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-navy-700">
                Descripción
              </label>
              <textarea
                className="w-full rounded-md border border-navy-200 px-3 py-2 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="mb-4 text-base font-bold text-navy-900">Gobierno</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-navy-700">Dependencia</span>
              <select
                className={selectClass}
                value={dependencyId}
                onChange={(event) => setDependencyId(event.target.value)}
              >
                <option value="">Sin dependencia</option>
                {(dependencies.data ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-navy-700">Categoría</span>
              <select
                className={selectClass}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">Sin categoría</option>
                {(categories.data ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-navy-700">Visibilidad</span>
              <select
                className={selectClass}
                value={visibility}
                onChange={(event) => setVisibility(event.target.value)}
              >
                <option value="private">Privado</option>
                <option value="internal">Interno</option>
                <option value="public">Público</option>
              </select>
            </label>
            <Input
              label="Licencia"
              value={license}
              onChange={(event) => setLicense(event.target.value)}
              placeholder="CC-BY-4.0"
            />
            <div className="md:col-span-2">
              <Input
                label="Etiquetas"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="predios, catastro, municipio"
                hint="Separadas por coma."
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="mb-4 text-base font-bold text-navy-900">DCAT</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Tema"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
              placeholder="Planificación urbana"
            />
            <Input
              label="Cobertura espacial"
              value={spatial}
              onChange={(event) => setSpatial(event.target.value)}
              placeholder="Municipio de ACME"
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-navy-700">Periodicidad</span>
              <select
                className={selectClass}
                value={frequency}
                onChange={(event) => setFrequency(event.target.value)}
              >
                <option value="irregular">Irregular</option>
                <option value="daily">Diaria</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensual</option>
                <option value="quarterly">Trimestral</option>
                <option value="annual">Anual</option>
                <option value="continual">Continua</option>
              </select>
            </label>
            <Input
              label="Contacto"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder="datos@acme.example.org"
            />
          </div>
        </section>

        {error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{error}</p>
        ) : null}

        <div className="flex justify-end gap-3">
          <Link
            to="/gestion/catalogo"
            className="rounded-md border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
          >
            Cancelar
          </Link>
          <Button type="submit" loading={create.isPending}>
            Crear y definir esquema
          </Button>
        </div>
      </form>
    </div>
  )
}
