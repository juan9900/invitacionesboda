import { notFound, redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  deleteGuest,
  setRsvpManual,
  updateGuest,
} from '@/app/actions/guests'
import { SubmitButton } from '@/app/admin/_components/submit-button'
import { PasesCortesiaFields } from '@/app/admin/_components/pases-cortesia-fields'

type Guest = {
  id: string
  slug: string
  nombres: string
  pases: number
  telefono: string | null
  confirmado: boolean | null
  pases_confirmados: number | null
  confirmado_at: string | null
  lado: 'novio' | 'novia' | null
  cortesia: boolean
  idioma: 'es' | 'en' | 'it'
}

const FILTER_KEYS = ['orden', 'dir', 'sin_cortesia']

// Reconstruye la URL de la lista con el orden/filtro con que se entró aquí.
function listaUrl(volver: string | undefined) {
  const src = new URLSearchParams(volver ?? '')
  const out = new URLSearchParams()
  for (const k of FILTER_KEYS) {
    const v = src.get(k)
    if (v) out.set(k, v)
  }
  const qs = out.toString()
  return qs ? `/admin?${qs}` : '/admin'
}

export default async function EditarInvitado({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ volver?: string }>
}) {
  const { id } = await params
  const { volver } = await searchParams
  const destino = listaUrl(volver)
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('guests')
    .select('*')
    .eq('id', id)
    .maybeSingle<Guest>()
  if (!data) notFound()

  const onUpdate = async (formData: FormData) => {
    'use server'
    await updateGuest(id, formData)
    redirect(destino)
  }

  const onDelete = async () => {
    'use server'
    await deleteGuest(id)
    redirect(destino)
  }

  const onRsvp = async (formData: FormData) => {
    'use server'
    await setRsvpManual(id, formData)
  }

  return (
    <div className="grid max-w-3xl gap-8 md:grid-cols-2">
      <section>
        <h1 className="mb-4 text-2xl font-semibold">Editar invitado</h1>
        <p className="mb-4 text-sm text-gray-600">
          Slug: <code>{data.slug}</code>
        </p>
        <form action={onUpdate} className="flex flex-col gap-3">
          <Field label="Nombres" name="nombres" defaultValue={data.nombres} required />
          <PasesCortesiaFields
            defaultPases={data.pases}
            defaultCortesia={data.cortesia}
            labelClassName="flex flex-col gap-1 text-sm"
            inputClassName="rounded border border-gray-300 px-3 py-2"
          />
          <Field
            label="Teléfono"
            name="telefono"
            type="tel"
            defaultValue={data.telefono ?? ''}
            placeholder="+34..."
            pattern="\+[\d\s\-().]{6,25}"
            title="Debe empezar por + y el código de país, ej. +34 666 123 456"
          />
          <SelectField label="Lado" name="lado" defaultValue={data.lado ?? ''}>
            <option value="">— Sin asignar —</option>
            <option value="novio">Del novio</option>
            <option value="novia">De la novia</option>
          </SelectField>
          <SelectField label="Idioma" name="idioma" defaultValue={data.idioma}>
            <option value="es">Español</option>
            <option value="en">English</option>
            <option value="it">Italiano</option>
          </SelectField>
          <SubmitButton className="rounded bg-black px-4 py-2 text-white">
            Guardar
          </SubmitButton>
        </form>

        <form action={onDelete} className="mt-6">
          <SubmitButton className="text-sm text-red-700 underline">
            Borrar invitado
          </SubmitButton>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Confirmación manual</h2>
        {data.cortesia ? (
          <p className="text-sm text-gray-600">
            Este invitado es de cortesía: no confirma asistencia ni cuenta en
            los totales de pases.
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-gray-600">
              Estado actual:{' '}
              {data.confirmado === true
                ? `Confirmado (${data.pases_confirmados ?? 0} pases)`
                : data.confirmado === false
                  ? 'Rechazó'
                  : 'Pendiente'}
            </p>
            <form action={onRsvp} className="flex flex-col gap-2 rounded border bg-white p-4">
              <label className="flex items-center gap-2">
                <input type="radio" name="confirmado" value="si" defaultChecked />
                Marcar como confirmado
              </label>
              <label className="flex flex-col gap-1 pl-6 text-sm">
                Pases confirmados (máx {data.pases})
                <input
                  type="number"
                  name="pases_confirmados"
                  min={0}
                  max={data.pases}
                  defaultValue={data.pases_confirmados ?? data.pases}
                  className="rounded border border-gray-300 px-2 py-1"
                />
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="confirmado" value="no" />
                Marcar como rechazado
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="confirmado" value="reset" />
                Devolver a pendiente
              </label>
              <SubmitButton className="mt-2 rounded bg-black px-4 py-2 text-white">
                Aplicar
              </SubmitButton>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

function Field({
  label,
  ...rest
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <input
        {...rest}
        className="rounded border border-gray-300 px-3 py-2"
      />
    </label>
  )
}

function SelectField({
  label,
  children,
  ...rest
}: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <select {...rest} className="rounded border border-gray-300 px-3 py-2">
        {children}
      </select>
    </label>
  )
}
