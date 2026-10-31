import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Icon } from '../../../components/ui/Icon'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Spinner } from '../../../components/ui/Spinner'
import { Toast, type ToastMessage } from '../../../components/ui/Toast'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createNamedOption,
  createOption,
  deleteNamedOption,
  deleteOption,
  listNamedOptions,
  listOptions,
  updateNamedOption,
  updateOption,
  uploadFabricImage,
  type AdminNamedOption,
  type AdminOption,
} from '../api/adminCatalogApi'
import { AdminPage } from '../components/AdminPage'
import { ImageCropPicker } from '../components/ImageCropPicker'
import { StatusSwitch } from '../components/StatusSwitch'
import { errorCodeOf, useDuplicateCheck } from '../hooks/useDuplicateCheck'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'
import '../components/adminOps.css'
import '../components/adminOptionCatalog.css'

type CatalogKind = 'Colors' | 'Materials' | 'FabricMaterials' | 'Fabrics'
type LangTab = 'mk' | 'en'

type CatalogItem = {
  id: number
  nameMk: string
  nameEn: string | null
  hexCode?: string | null
  thumbUrl?: string | null
  sortOrder: number
  isActive: boolean
  inUse: boolean
}

const DEFAULT_HEX = '#CCCCCC'
const HEX6 = /^#[0-9A-F]{6}$/

function normalizeHex(raw: string): string | null {
  let v = raw.trim().toUpperCase()
  if (!v) return null
  if (!v.startsWith('#')) v = `#${v}`
  if (/^#[0-9A-F]{3}$/.test(v)) {
    v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  }
  return HEX6.test(v) ? v : null
}

function toItem(o: AdminOption | AdminNamedOption): CatalogItem {
  return {
    id: o.id,
    nameMk: o.nameMk,
    nameEn: o.nameEn,
    hexCode: 'hexCode' in o ? o.hexCode : null,
    thumbUrl: 'thumbUrl' in o ? o.thumbUrl ?? null : null,
    sortOrder: o.sortOrder,
    isActive: o.isActive,
    inUse: o.inUse,
  }
}

const config = {
  Colors: {
    titleKey: 'colorsTitle',
    hintKey: 'optionsHintColors',
    searchKey: 'searchColors',
    newKey: 'newColor',
    editKey: 'editColor',
    headerKey: 'colorColumn',
    hasHex: true,
    hasImage: false,
  },
  Fabrics: {
    titleKey: 'fabricsTitle',
    hintKey: 'optionsHintFabrics',
    searchKey: 'searchFabrics',
    newKey: 'newFabric',
    editKey: 'editFabric',
    headerKey: 'colorColumn',
    hasHex: true,
    hasImage: true,
  },
  Materials: {
    titleKey: 'materialsTitle',
    hintKey: 'optionsHintMaterials',
    searchKey: 'searchMaterials',
    newKey: 'newMaterial',
    editKey: 'editMaterial',
    headerKey: 'materialColumn',
    hasHex: false,
    hasImage: false,
  },
  FabricMaterials: {
    titleKey: 'fabricMaterialsTitle',
    hintKey: 'optionsHintFabricMaterials',
    searchKey: 'searchFabricMaterials',
    newKey: 'newFabricMaterial',
    editKey: 'editFabricMaterial',
    headerKey: 'materialColumn',
    hasHex: false,
    hasImage: false,
  },
} as const

export function AdminOptionCatalogPage({ kind }: { kind: CatalogKind }) {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const cfg = config[kind]
  const duplicate = useDuplicateCheck(kind === 'Colors' ? 'Colors' : kind)
  const { onMkBlur } = useTranslateOnBlur()

  const [items, setItems] = useState<CatalogItem[]>([])
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [lang, setLang] = useState<LangTab>('en')
  const [nameMk, setNameMk] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [hex, setHex] = useState(DEFAULT_HEX)
  const [isActive, setIsActive] = useState(true)
  const [pendingImage, setPendingImage] = useState<File | null>(null)
  const [pendingPreview, setPendingPreview] = useState<string | null>(null)
  const [existingImage, setExistingImage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastTimer = useRef<number | null>(null)
  const colorInputRef = useRef<HTMLInputElement>(null)

  const showToast = useCallback((message: ToastMessage) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(search.trim().toLowerCase()), 300)
    return () => window.clearTimeout(id)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data =
        kind === 'Colors'
          ? (await listOptions('Colors', authFetch)).map(toItem)
          : (await listNamedOptions(kind, authFetch)).map(toItem)
      setItems(data)
      setError(null)
    } catch {
      setError(t('errors.catalogLoadFailed'))
    } finally {
      setLoading(false)
    }
  }, [kind, authFetch, t])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    if (!debounced) return items
    return items.filter((i) => {
      const mk = i.nameMk.toLowerCase()
      const en = (i.nameEn ?? '').toLowerCase()
      const hx = (i.hexCode ?? '').toLowerCase()
      return mk.includes(debounced) || en.includes(debounced) || hx.includes(debounced)
    })
  }, [items, debounced])

  function resetForm() {
    setEditingId(null)
    setNameMk('')
    setNameEn('')
    setHex(DEFAULT_HEX)
    setIsActive(true)
    setPendingImage(null)
    setPendingPreview(null)
    setExistingImage(null)
    setFieldErrors({})
    setFormError(null)
    setLang('en')
    window.setTimeout(() => document.getElementById('aoc-name')?.focus(), 0)
  }

  function startEdit(item: CatalogItem) {
    setEditingId(item.id)
    setNameMk(item.nameMk)
    setNameEn(item.nameEn ?? '')
    setHex(item.hexCode || DEFAULT_HEX)
    setIsActive(item.isActive)
    setPendingImage(null)
    setPendingPreview(null)
    setExistingImage(item.thumbUrl ?? null)
    setFieldErrors({})
    setFormError(null)
    setLang(item.nameEn?.trim() ? 'en' : 'mk')
    window.setTimeout(() => document.getElementById('aoc-name')?.focus(), 0)
  }

  async function onToggleActive(item: CatalogItem, next: boolean) {
    const prev = item.isActive
    setItems((list) => list.map((x) => (x.id === item.id ? { ...x, isActive: next } : x)))
    setBusyId(item.id)
    const body = {
      nameMk: item.nameMk,
      nameEn: item.nameEn,
      hexCode: item.hexCode ?? null,
      sortOrder: item.sortOrder,
      isActive: next,
    }
    try {
      const updated =
        kind === 'Colors'
          ? toItem(await updateOption('Colors', item.id, body, authFetch))
          : toItem(await updateNamedOption(kind, item.id, body, authFetch))
      setItems((list) => list.map((x) => (x.id === updated.id ? updated : x)))
    } catch {
      setItems((list) => list.map((x) => (x.id === item.id ? { ...x, isActive: prev } : x)))
      showToast({ kind: 'error', text: t('errors.optionActiveToggleFailed') })
    } finally {
      setBusyId(null)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!nameEn.trim()) errs.nameEn = t('optionNameEnRequired')
    let hexNorm: string | null = null
    if (cfg.hasHex) {
      hexNorm = normalizeHex(hex)
      if (!hexNorm) errs.hex = t('errors.InvalidHex')
    }
    setFieldErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    setFormError(null)
    const body = {
      nameMk: nameMk.trim(),
      nameEn: nameEn.trim(),
      hexCode: cfg.hasHex ? hexNorm : null,
      sortOrder: 0,
      isActive,
    }
    try {
      const wasEdit = editingId != null
      let saved: CatalogItem
      if (wasEdit) {
        saved =
          kind === 'Colors'
            ? toItem(await updateOption('Colors', editingId, body, authFetch))
            : toItem(await updateNamedOption(kind, editingId, body, authFetch))
      } else {
        saved =
          kind === 'Colors'
            ? toItem(await createOption('Colors', body, authFetch))
            : toItem(await createNamedOption(kind, body, authFetch))
      }
      if (kind === 'Fabrics' && pendingImage) {
        saved = toItem(await uploadFabricImage(saved.id, pendingImage, authFetch))
      }
      setItems((list) => {
        const idx = list.findIndex((x) => x.id === saved.id)
        if (idx >= 0) {
          const next = [...list]
          next[idx] = saved
          return next
        }
        return [saved, ...list]
      })
      showToast({ kind: 'success', text: wasEdit ? t('optionSaved') : t('optionCreated') })
      resetForm()
    } catch (err) {
      const code = errorCodeOf(err) ?? (err as { code?: string }).code
      if (code === 'NameAlreadyExists') {
        setFieldErrors((f) => ({ ...f, nameEn: t('errors.NameAlreadyExists') }))
      }
      setFormError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    if (deleteTarget.inUse) {
      setFormError(t('errors.OptionInUse'))
      showToast({ kind: 'error', text: t('errors.OptionInUse') })
      setDeleteTarget(null)
      return
    }
    const id = deleteTarget.id
    setBusyId(id)
    try {
      if (kind === 'Colors') await deleteOption('Colors', id, authFetch)
      else await deleteNamedOption(kind, id, authFetch)
      setItems((list) => list.filter((x) => x.id !== id))
      if (editingId === id) resetForm()
      setDeleteTarget(null)
      showToast({ kind: 'success', text: t('optionDeleted') })
    } catch (err) {
      const code = (err as { code?: string }).code
      showToast({
        kind: 'error',
        text: t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }),
      })
      setDeleteTarget(null)
    } finally {
      setBusyId(null)
    }
  }

  const activeName = lang === 'mk' ? nameMk : nameEn
  const setActiveName = (v: string) => (lang === 'mk' ? setNameMk(v) : setNameEn(v))

  return (
    <AdminPage title={t(cfg.titleKey)} description={t(cfg.hintKey)}>
      <div className="admin-ops aoc admin-split">
        <div className="min-w-0 space-y-4">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(cfg.searchKey)}
            aria-label={t(cfg.searchKey)}
            className="admin-filter-row__control max-w-xl"
          />

          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : error ? (
            <p className="text-sm text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : filtered.length === 0 ? (
            <EmptyState title={t('optionsEmpty')} description={t('optionsEmptyHint')} />
          ) : (
            <div className="admin-flex-list">
              <div className="admin-flex-list__head">
                <span className="admin-flex-list__grow">{t(cfg.headerKey)}</span>
                <span className="w-[78px]">{t('usageColumn')}</span>
                <span className="w-[104px]">{t('userStatus')}</span>
                <span className="w-[6.5rem]" aria-hidden />
              </div>
              {filtered.map((item) => {
                const display = `${item.nameMk || '—'}`
                return (
                  <div key={item.id} className="aoc-row">
                    <div className="aoc-row__name">
                      {cfg.hasHex ? (
                        item.thumbUrl && kind === 'Fabrics' ? (
                          <img className="aoc-swatch" src={item.thumbUrl} alt="" />
                        ) : (
                          <span
                            className="aoc-swatch"
                            style={{ background: item.hexCode || '#ccc' }}
                            aria-hidden
                          />
                        )
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate">
                          <span className="aoc-name-mk">{item.nameMk || '—'}</span>
                          {item.nameEn ? (
                            <span className="aoc-name-en">
                              {' '}
                              / {item.nameEn}
                            </span>
                          ) : null}
                        </p>
                        {cfg.hasHex && item.hexCode ? <p className="aoc-hex">{item.hexCode}</p> : null}
                      </div>
                    </div>
                    <span className={clsx('aoc-pill-use', item.inUse ? 'aoc-pill-use--yes' : 'aoc-pill-use--no')}>
                      {item.inUse ? t('inUse') : t('unused')}
                    </span>
                    <div className="w-[104px] shrink-0">
                      <StatusSwitch
                        checked={item.isActive}
                        disabled={busyId === item.id}
                        ariaLabel={t('optionActiveAria', { name: display })}
                        activeLabel={t('active')}
                        inactiveLabel={t('inactive')}
                        onChange={(next) => void onToggleActive(item, next)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="admin-icon-btn"
                        title={t('edit')}
                        aria-label={t('optionEditAria', { name: display })}
                        onClick={() => startEdit(item)}
                      >
                        <Icon name="pencil" size={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn admin-icon-btn--danger"
                        title={t('delete')}
                        aria-label={t('optionDeleteAria', { name: display })}
                        disabled={busyId === item.id}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <form className="admin-side-card" onSubmit={(e) => void onSubmit(e)}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="admin-side-card__title">
              {editingId != null ? t(cfg.editKey) : t(cfg.newKey)}
            </h2>
            <div className="aoc-lang" role="group" aria-label={t('languageToggle')}>
              {(['mk', 'en'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className="aoc-lang__btn"
                  aria-pressed={lang === tab}
                  onClick={() => setLang(tab)}
                >
                  {tab.toUpperCase()}
                  {(tab === 'mk' ? !nameMk.trim() : !nameEn.trim()) ? (
                    <span className="aoc-lang__dot" aria-hidden />
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <label className="admin-side-card__field">
            <span>
              {lang === 'mk' ? t('nameMk') : t('nameEn')}
              {lang === 'en' ? ' *' : ''}
            </span>
            <Input
              id="aoc-name"
              value={activeName}
              onChange={(e) => setActiveName(e.target.value)}
              onBlur={() => {
                if (lang === 'mk') {
                  void onMkBlur(nameMk, nameEn, setNameEn)
                  void duplicate.check('name', nameMk, { excludeId: editingId ?? undefined })
                }
              }}
              placeholder={lang === 'mk' ? t('optionNameMkPlaceholder') : t('optionNameEnPlaceholder')}
            />
            {fieldErrors.nameEn ? <p className="admin-side-card__error">{fieldErrors.nameEn}</p> : null}
          </label>

          {cfg.hasHex ? (
            <label className="admin-side-card__field">
              <span>{t('hexCode')}</span>
              <div className="aoc-hex-row">
                <button
                  type="button"
                  className="aoc-hex-preview"
                  style={{ background: normalizeHex(hex) ?? hex }}
                  aria-label={t('colorPicker')}
                  onClick={() => colorInputRef.current?.click()}
                >
                  <input
                    ref={colorInputRef}
                    type="color"
                    value={normalizeHex(hex) ?? DEFAULT_HEX}
                    onChange={(e) => setHex(e.target.value.toUpperCase())}
                  />
                </button>
                <Input
                  value={hex}
                  onChange={(e) => setHex(e.target.value.toUpperCase())}
                  placeholder="#CCCCCC"
                />
              </div>
              {fieldErrors.hex ? <p className="admin-side-card__error">{fieldErrors.hex}</p> : null}
            </label>
          ) : null}

              {cfg.hasImage ? (
            <div className="admin-side-card__field">
              <span>{t('fabricSwatchImage')}</span>
              <p className="mb-2 text-xs text-[#8a8379]">{t('fabricSwatchHint')}</p>
              {pendingPreview || existingImage ? (
                <div className="aoc-drop__preview">
                  <img src={pendingPreview ?? existingImage!} alt="" />
                  <div className="mt-2 flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-11"
                      onClick={() => {
                        setPendingImage(null)
                        setPendingPreview(null)
                        setExistingImage(null)
                      }}
                    >
                      {t('removeImage')}
                    </Button>
                    <ImageCropPicker
                      preset="article"
                      label={t('replaceBanner')}
                      onPick={(file) => {
                        setPendingImage(file)
                        setPendingPreview(URL.createObjectURL(file))
                      }}
                    />
                  </div>
                </div>
              ) : (
                <ImageCropPicker
                  preset="article"
                  label={t('addImage')}
                  onPick={(file) => {
                    setPendingImage(file)
                    setPendingPreview(URL.createObjectURL(file))
                  }}
                />
              )}
            </div>
          ) : null}

          <div className="mb-2">
            <StatusSwitch
              checked={isActive}
              ariaLabel={t('isActive')}
              activeLabel={t('active')}
              inactiveLabel={t('inactive')}
              onChange={setIsActive}
            />
          </div>

          {formError ? (
            <p className="admin-side-card__error mb-2" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="admin-side-card__actions">
            <Button type="submit" className="admin-primary-btn" disabled={saving}>
              {saving ? t('saving') : editingId != null ? t('saveChanges') : t('save')}
            </Button>
            {editingId != null ? (
              <Button type="button" variant="secondary" className="h-11" disabled={saving} onClick={resetForm}>
                {t('cancelEdit')}
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      <Modal
        open={deleteTarget != null}
        title={t('confirmDeleteOption')}
        onClose={() => setDeleteTarget(null)}
      >
        {deleteTarget ? (
          <div className="space-y-4">
            {deleteTarget.inUse ? (
              <p className="text-sm text-[var(--color-danger)]">{t('errors.OptionInUse')}</p>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">
                {t('confirmDeleteOptionBody', { name: deleteTarget.nameMk })}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {!deleteTarget.inUse ? (
                <Button type="button" disabled={busyId != null} onClick={() => void confirmDelete()}>
                  {t('delete')}
                </Button>
              ) : null}
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
                {t('cancelEdit')}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Toast toast={toast} />
    </AdminPage>
  )
}

export function AdminColorsPage() {
  return <AdminOptionCatalogPage kind="Colors" />
}

export function AdminMaterialsPage() {
  return <AdminOptionCatalogPage kind="Materials" />
}

export function AdminFabricMaterialsPage() {
  return <AdminOptionCatalogPage kind="FabricMaterials" />
}

export function AdminFabricsPage() {
  return <AdminOptionCatalogPage kind="Fabrics" />
}
