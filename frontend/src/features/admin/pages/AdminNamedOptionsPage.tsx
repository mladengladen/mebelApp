import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BilingualField } from '../../../components/ui/BilingualField'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createNamedOption,
  createOption,
  deleteNamedOption,
  listNamedOptions,
  updateNamedOption,
  uploadFabricImage,
  type AdminNamedOption,
  type UpsertNamedOption,
  type UpsertOption,
} from '../api/adminCatalogApi'
import { ImageCropPicker } from '../components/ImageCropPicker'
import { errorCodeOf, fieldOfErrorCode, useDuplicateCheck } from '../hooks/useDuplicateCheck'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

const HEX = /^#[0-9a-fA-F]{6}$/
const DEFAULT_HEX = '#CCCCCC'

type Kind = 'Materials' | 'FabricMaterials' | 'Fabrics'

const emptyForm = (kind: Kind): UpsertNamedOption => ({
  nameMk: '',
  nameEn: '',
  hexCode: kind === 'Fabrics' ? DEFAULT_HEX : null,
  sortOrder: 0,
  isActive: true,
})

const titleKeyFor = (kind: Kind) =>
  kind === 'Materials' ? 'materialsTitle' : kind === 'FabricMaterials' ? 'fabricMaterialsTitle' : 'fabricsTitle'
const createKeyFor = (kind: Kind) =>
  kind === 'Materials' ? 'createMaterial' : kind === 'FabricMaterials' ? 'createFabricMaterial' : 'createFabric'
const editKeyFor = (kind: Kind) =>
  kind === 'Materials' ? 'editMaterial' : kind === 'FabricMaterials' ? 'editFabricMaterial' : 'editFabric'

/** Shared CRUD list for Materials, FabricMaterials, or Fabrics. */
export function AdminNamedOptionsPage({ kind }: { kind: Kind }) {
  const { t } = useTranslation(['admin', 'common'])
  const { authFetch } = useAuth()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const duplicate = useDuplicateCheck(kind)
  const [items, setItems] = useState<AdminNamedOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [hexError, setHexError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<UpsertNamedOption>(emptyForm(kind))
  const [pendingImage, setPendingImage] = useState<File | null>(null)

  const titleKey = titleKeyFor(kind)
  const createKey = createKeyFor(kind)
  const editKey = editKeyFor(kind)

  async function reload() {
    setItems(await listNamedOptions(kind, authFetch))
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await listNamedOptions(kind, authFetch)
        if (!cancelled) setItems(data)
      } catch {
        if (!cancelled) setError(t('admin:errors.catalogLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authFetch, kind, t])

  function startEdit(item: AdminNamedOption) {
    setEditingId(item.id)
    setForm({
      nameMk: item.nameMk,
      nameEn: item.nameEn ?? '',
      hexCode: item.hexCode ?? (kind === 'Fabrics' ? DEFAULT_HEX : null),
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setPendingImage(null)
    setError(null)
    setNameError(null)
    setHexError(null)
  }

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm(kind))
    setPendingImage(null)
    setError(null)
    setNameError(null)
    setHexError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setNameError(null)
    setHexError(null)
    if (kind === 'Fabrics' && form.hexCode && !HEX.test(form.hexCode)) {
      setHexError(t('admin:errors.InvalidHex'))
      setSaving(false)
      return
    }
    try {
      const body: UpsertNamedOption = {
        ...form,
        nameEn: form.nameEn?.trim() || null,
        hexCode: kind === 'Fabrics' ? form.hexCode || null : null,
      }
      const saved =
        editingId == null
          ? await createNamedOption(kind, body, authFetch)
          : await updateNamedOption(kind, editingId, body, authFetch)
      if (kind === 'Fabrics' && pendingImage) {
        await uploadFabricImage(saved.id, pendingImage, authFetch)
      }
      await reload()
      startCreate()
    } catch (err) {
      const code = errorCodeOf(err)
      if (fieldOfErrorCode(code) === 'name') setNameError(duplicate.message('name'))
      else setError(t(`admin:errors.${code ?? 'generic'}`, { defaultValue: t('admin:errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: AdminNamedOption) {
    if (item.inUse) {
      setError(t('admin:errors.OptionInUse'))
      return
    }
    if (!window.confirm(t('admin:confirmDeleteOption'))) return
    setSaving(true)
    try {
      await deleteNamedOption(kind, item.id, authFetch)
      await reload()
      if (editingId === item.id) startCreate()
    } catch (err) {
      setError(t(`admin:errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('admin:errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('admin:adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t(`admin:${titleKey}`)}</h1>
      </div>

      {kind === 'Fabrics' ? <FabricColorQuickCreate /> : null}

      <form className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4" onSubmit={(e) => void onSubmit(e)}>
        <h2 className="font-medium">{editingId == null ? t(`admin:${createKey}`) : t(`admin:${editKey}`)}</h2>
        <BilingualField
          label={t('admin:name')}
          required
          mk={form.nameMk}
          en={form.nameEn ?? ''}
          error={nameError}
          onMkChange={(v) => {
            setNameError(null)
            setForm((f) => ({ ...f, nameMk: v }))
          }}
          onEnChange={(v) => setForm((f) => ({ ...f, nameEn: v }))}
          onMkBlur={() => {
            void onMkBlur(form.nameMk, form.nameEn ?? '', (v) => setForm((f) => ({ ...f, nameEn: v })))
            void duplicate.check('name', form.nameMk, { excludeId: editingId }).then((msg) => msg && setNameError(msg))
          }}
        />
        {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('admin:translating')}</p> : null}
        {translateNote ? <p className="text-xs text-[var(--color-text-muted)]">{t('admin:translateUnavailable')}</p> : null}

        {kind === 'Fabrics' ? (
          <>
            <FormField label={t('admin:hexCode')} error={hexError}>
              {(control) => (
                <div className="flex gap-2">
                  <input
                    type="color"
                    aria-label={t('admin:colorPicker')}
                    value={form.hexCode && HEX.test(form.hexCode) ? form.hexCode : DEFAULT_HEX}
                    onChange={(e) => {
                      setHexError(null)
                      setForm((f) => ({ ...f, hexCode: e.target.value.toUpperCase() }))
                    }}
                    className="size-11 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] bg-transparent p-1"
                  />
                  <Input
                    {...control}
                    value={form.hexCode ?? ''}
                    onChange={(e) => {
                      setHexError(null)
                      setForm((f) => ({ ...f, hexCode: e.target.value }))
                    }}
                  />
                </div>
              )}
            </FormField>
            <div className="space-y-2">
              <p className="text-sm text-[var(--color-text-muted)]">{t('admin:fabricImageHint', { defaultValue: 'Optional fabric swatch image (3:2).' })}</p>
              <ImageCropPicker
                preset="article"
                label={pendingImage ? t('admin:replaceBanner') : t('admin:addImage')}
                onPick={setPendingImage}
                disabled={saving}
              />
              {pendingImage ? <p className="text-xs text-[var(--color-text-muted)]">{pendingImage.name}</p> : null}
            </div>
          </>
        ) : null}

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
          {t('admin:isActive')}
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? t('admin:saving') : t('admin:save')}
          </Button>
          {editingId != null ? (
            <Button type="button" variant="secondary" onClick={startCreate}>
              {t('admin:cancelEdit')}
            </Button>
          ) : null}
        </div>
      </form>

      <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            {kind === 'Fabrics' && (item.thumbUrl || item.hexCode) ? (
              item.thumbUrl ? (
                <img src={item.thumbUrl} alt="" className="size-10 rounded object-cover" />
              ) : (
                <span className="size-10 rounded border border-[var(--color-border)]" style={{ backgroundColor: item.hexCode ?? undefined }} />
              )
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {item.nameMk}
                {item.nameEn ? <span className="text-[var(--color-text-muted)]"> / {item.nameEn}</span> : null}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {item.isActive ? t('admin:active') : t('admin:inactive')}
                {item.inUse ? ` · ${t('admin:inUse')}` : ''}
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={() => startEdit(item)}>
              {t('admin:edit')}
            </Button>
            <Button type="button" variant="ghost" disabled={saving} onClick={() => void onDelete(item)}>
              {t('admin:delete')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Quick-create product colors from the Fabric colors CRUD page. */
function FabricColorQuickCreate() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const { onMkBlur, translating } = useTranslateOnBlur()
  const [open, setOpen] = useState(false)
  const [nameMk, setNameMk] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [hexCode, setHexCode] = useState(DEFAULT_HEX)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  function reset() {
    setNameMk('')
    setNameEn('')
    setHexCode(DEFAULT_HEX)
    setError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!nameMk.trim()) return
    if (!HEX.test(hexCode)) {
      setError(t('errors.InvalidHex'))
      return
    }
    setSaving(true)
    setError(null)
    setStatus(null)
    try {
      const body: UpsertOption = {
        nameMk: nameMk.trim(),
        nameEn: nameEn.trim() || null,
        hexCode,
        sortOrder: 0,
        isActive: true,
      }
      await createOption('Colors', body, authFetch)
      setStatus(t('fabricPageCreateColor'))
      reset()
      setOpen(false)
    } catch (err) {
      setError(t(`errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
      <div className="space-y-1">
        <h2 className="font-medium">{t('fabricPageQuickCreate')}</h2>
        <p className="text-sm text-[var(--color-text-muted)]">{t('fabricPageQuickCreateHint')}</p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => {
          reset()
          setStatus(null)
          setOpen(true)
        }}
      >
        {t('fabricPageCreateColor')}
      </Button>
      {status ? (
        <p role="status" className="text-sm text-[var(--color-text-soft)]">
          {status}
        </p>
      ) : null}
      {open ? (
        <form className="space-y-3 border-t border-[var(--color-border)] pt-3" onSubmit={(e) => void onSubmit(e)}>
          <BilingualField
            label={t('name')}
            required
            mk={nameMk}
            en={nameEn}
            onMkChange={setNameMk}
            onEnChange={setNameEn}
            onMkBlur={() => {
              void onMkBlur(nameMk, nameEn, setNameEn)
            }}
          />
          {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('translating')}</p> : null}
          <FormField label={t('hexCode')}>
            {(control) => (
              <div className="flex gap-2">
                <input
                  type="color"
                  aria-label={t('colorPicker')}
                  value={HEX.test(hexCode) ? hexCode : DEFAULT_HEX}
                  onChange={(e) => setHexCode(e.target.value.toUpperCase())}
                  className="size-11 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] bg-transparent p-1"
                />
                <Input {...control} value={hexCode} onChange={(e) => setHexCode(e.target.value)} />
              </div>
            )}
          </FormField>
          {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saving || !nameMk.trim()}>
              {saving ? t('saving') : t('save')}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              {t('cancelEdit')}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

export function AdminMaterialsPage() {
  return <AdminNamedOptionsPage kind="Materials" />
}

export function AdminFabricMaterialsPage() {
  return <AdminNamedOptionsPage kind="FabricMaterials" />
}

export function AdminFabricsPage() {
  return <AdminNamedOptionsPage kind="Fabrics" />
}
