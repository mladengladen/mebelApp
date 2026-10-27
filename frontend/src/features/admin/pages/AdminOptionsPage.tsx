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
  createOption,
  deleteOption,
  listOptions,
  updateOption,
  type AdminOption,
  type UpsertOption,
} from '../api/adminCatalogApi'
import { errorCodeOf, fieldOfErrorCode, useDuplicateCheck } from '../hooks/useDuplicateCheck'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

const HEX = /^#[0-9a-fA-F]{6}$/
const DEFAULT_HEX = '#CCCCCC'

const emptyForm = (): UpsertOption => ({
  nameMk: '',
  nameEn: '',
  hexCode: DEFAULT_HEX,
  sortOrder: 0,
  isActive: true,
})

/** Colors: the list used by article variants, fabrics and the shop color filter. */
export function AdminColorsPage() {
  const { t } = useTranslation(['admin', 'common'])
  const { authFetch } = useAuth()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const duplicate = useDuplicateCheck('Colors')
  const [items, setItems] = useState<AdminOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [hexError, setHexError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<UpsertOption>(emptyForm())

  async function reload() {
    setItems(await listOptions('Colors', authFetch))
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await listOptions('Colors', authFetch)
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
  }, [authFetch, t])

  function startEdit(item: AdminOption) {
    setEditingId(item.id)
    setForm({
      nameMk: item.nameMk,
      nameEn: item.nameEn ?? '',
      hexCode: item.hexCode ?? DEFAULT_HEX,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setError(null)
    setNameError(null)
    setHexError(null)
  }

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm())
    setError(null)
    setNameError(null)
    setHexError(null)
  }

  const hex = form.hexCode ?? ''
  const pickerValue = HEX.test(hex) ? hex.toLowerCase() : DEFAULT_HEX.toLowerCase()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.nameMk.trim()) {
      setNameError(t('admin:errors.NameRequired'))
      return
    }
    if (!HEX.test(hex)) {
      setHexError(t('admin:errors.InvalidHex'))
      return
    }
    setSaving(true)
    try {
      const body: UpsertOption = {
        ...form,
        nameMk: form.nameMk.trim(),
        nameEn: form.nameEn?.trim() || null,
        hexCode: hex.toUpperCase(),
      }
      if (editingId == null) await createOption('Colors', body, authFetch)
      else await updateOption('Colors', editingId, body, authFetch)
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

  async function onDelete(item: AdminOption) {
    if (item.inUse) {
      setError(t('admin:errors.OptionInUse'))
      return
    }
    if (!window.confirm(t('admin:confirmDeleteOption'))) return
    setSaving(true)
    try {
      await deleteOption('Colors', item.id, authFetch)
      await reload()
    } catch (err) {
      const code = errorCodeOf(err)
      setError(t(`admin:errors.${code ?? 'generic'}`, { defaultValue: t('admin:errors.generic') }))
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
        <h1 className="text-2xl font-semibold">{t('admin:colorsTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:optionsHint')}</p>
      </div>

      <form
        className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4"
        onSubmit={(e) => void onSubmit(e)}
        noValidate
      >
        <h2 className="font-medium">{editingId == null ? t('admin:createOption') : t('admin:editOption')}</h2>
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

        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-2 block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">{t('admin:colorPicker')}</span>
            <input
              type="color"
              value={pickerValue}
              onChange={(e) => {
                setHexError(null)
                setForm((f) => ({ ...f, hexCode: e.target.value.toUpperCase() }))
              }}
              className="size-12 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-transparent p-1"
            />
          </label>
          <FormField label={t('admin:hexCode')} required error={hexError} className="w-40">
            {(control) => (
              <Input
                {...control}
                value={hex}
                maxLength={7}
                placeholder="#AABBCC"
                autoCapitalize="characters"
                spellCheck={false}
                onChange={(e) => {
                  setHexError(null)
                  const raw = e.target.value.trim()
                  setForm((f) => ({ ...f, hexCode: raw && !raw.startsWith('#') ? `#${raw}` : raw }))
                }}
              />
            )}
          </FormField>
        </div>

        <FormField label={t('admin:sortOrder')} className="max-w-40">
          {(control) => (
            <Input
              {...control}
              type="number"
              value={String(form.sortOrder)}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
            />
          )}
        </FormField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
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
            {item.hexCode ? (
              <span
                className="inline-block size-6 rounded-full border border-[var(--color-border)]"
                style={{ backgroundColor: item.hexCode }}
                aria-hidden
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {item.nameMk}
                {item.nameEn ? <span className="text-[var(--color-text-muted)]"> / {item.nameEn}</span> : null}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {item.hexCode ? `${item.hexCode} · ` : ''}#{item.sortOrder} · {item.isActive ? t('admin:active') : t('admin:inactive')}
                {item.inUse ? ` · ${t('admin:inUse')}` : ''}
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={() => startEdit(item)}>
              {t('admin:edit')}
            </Button>
            <Button type="button" variant="ghost" disabled={item.inUse || saving} onClick={() => void onDelete(item)}>
              {t('admin:delete')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
