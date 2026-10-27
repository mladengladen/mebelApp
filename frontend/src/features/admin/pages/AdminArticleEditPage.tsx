import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BilingualField } from '../../../components/ui/BilingualField'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { SearchableMultiSelect } from '../../../components/ui/SearchableMultiSelect'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createArticle,
  deleteArticle,
  getArticle,
  listCategories,
  listNamedOptions,
  listOptions,
  stageArticleImage,
  updateArticle,
  type AdminArticleDetail,
  type AdminCategory,
  type AdminNamedOption,
  type AdminOption,
  type UpsertArticle,
} from '../api/adminCatalogApi'
import { ArticleGalleryField } from '../components/ArticleGalleryField'
import { CategoryPicker } from '../components/CategoryPicker'
import { DimensionInputs } from '../components/DimensionInputs'
import { SpecificationsField } from '../components/SpecificationsField'
import { VariantEditor } from '../components/VariantEditor'
import {
  comboKey,
  draftFromVariant,
  emptyVariant,
  newKey,
  parseNumber,
  variantToApi,
  type GalleryItem,
  type NamedOption,
  type SpecRow,
  type VariantDraft,
} from '../components/articleFormTypes'
import { errorCodeOf, fieldOfErrorCode, useDuplicateCheck } from '../hooks/useDuplicateCheck'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

type BasicsForm = {
  name: string
  nameEn: string
  slug: string
  description: string
  descriptionEn: string
  isActive: boolean
  categoryId: number
}

type DefaultsForm = { width: string; height: string; depth: string; price: string }

const EMPTY_BASICS: BasicsForm = { name: '', nameEn: '', slug: '', description: '', descriptionEn: '', isActive: true, categoryId: 0 }
const EMPTY_DEFAULTS: DefaultsForm = { width: '', height: '', depth: '', price: '' }

function withSingleDefault(list: VariantDraft[]): VariantDraft[] {
  const live = list.filter((v) => !v.removed)
  const chosen = live.find((v) => v.isDefault && v.isActive) ?? live.find((v) => v.isDefault) ?? live[0]
  return list.map((v) => ({ ...v, isDefault: !v.removed && v === chosen }))
}

function toNamed(list: { id: number; nameMk: string; nameEn: string | null; hexCode?: string | null }[], lang: string): NamedOption[] {
  return list.map((o) => ({
    id: o.id,
    name: lang.startsWith('mk') ? o.nameMk || o.nameEn || '' : o.nameEn?.trim() || o.nameMk,
    hexCode: o.hexCode,
  }))
}

/** Create / edit an article: defaults, materials/fabrics/colors, gallery, specs, combination variants. */
export function AdminArticleEditPage() {
  const { id } = useParams()
  const isNew = id === 'new' || !id
  const articleId = isNew ? null : Number(id)
  const { t, i18n } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const duplicate = useDuplicateCheck('Articles')
  const lang = i18n.language

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(
    (location.state as { imageError?: boolean } | null)?.imageError ? t('errors.imageUploadFailedAfterSave') : null,
  )
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    slug?: string
    category?: string
    sku?: string
    variants?: string
    price?: string
    combo?: string
  }>({})
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [allColors, setAllColors] = useState<AdminOption[]>([])
  const [allMaterials, setAllMaterials] = useState<AdminNamedOption[]>([])
  const [allFabricMaterials, setAllFabricMaterials] = useState<AdminNamedOption[]>([])
  const [allFabrics, setAllFabrics] = useState<AdminNamedOption[]>([])
  const [basics, setBasics] = useState<BasicsForm>(EMPTY_BASICS)
  const [defaults, setDefaults] = useState<DefaultsForm>(EMPTY_DEFAULTS)
  const [materialIds, setMaterialIds] = useState<number[]>([])
  const [fabricMaterialIds, setFabricMaterialIds] = useState<number[]>([])
  const [fabricIds, setFabricIds] = useState<number[]>([])
  const [colorIds, setColorIds] = useState<number[]>([])
  const [specs, setSpecs] = useState<SpecRow[]>([])
  const [variants, setVariants] = useState<VariantDraft[]>(() => [emptyVariant(true)])
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const blobUrls = useRef(new Set<string>())
  const serverImageIds = useRef<number[]>([])

  useEffect(() => {
    const urls = blobUrls.current
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const colorMulti = useMemo(
    () => allColors.filter((c) => c.isActive).map((c) => ({ value: c.id, labelMk: c.nameMk, labelEn: c.nameEn, hexCode: c.hexCode })),
    [allColors],
  )
  const materialMulti = useMemo(
    () => allMaterials.filter((m) => m.isActive).map((m) => ({ value: m.id, labelMk: m.nameMk, labelEn: m.nameEn })),
    [allMaterials],
  )
  const fabricMaterialMulti = useMemo(
    () =>
      allFabricMaterials
        .filter((m) => m.isActive)
        .map((m) => ({ value: m.id, labelMk: m.nameMk, labelEn: m.nameEn })),
    [allFabricMaterials],
  )
  const fabricMulti = useMemo(
    () => allFabrics.filter((f) => f.isActive).map((f) => ({ value: f.id, labelMk: f.nameMk, labelEn: f.nameEn, hexCode: f.hexCode })),
    [allFabrics],
  )

  const selectedColors = useMemo(
    () => toNamed(allColors.filter((c) => colorIds.includes(c.id)), lang),
    [allColors, colorIds, lang],
  )
  const selectedFabricMaterials = useMemo(
    () => toNamed(allFabricMaterials.filter((m) => fabricMaterialIds.includes(m.id)), lang),
    [allFabricMaterials, fabricMaterialIds, lang],
  )
  const selectedFabrics = useMemo(
    () => toNamed(allFabrics.filter((f) => fabricIds.includes(f.id)), lang),
    [allFabrics, fabricIds, lang],
  )

  function applyDetail(detail: AdminArticleDetail) {
    setBasics({
      name: detail.name,
      nameEn: detail.nameEn ?? '',
      slug: detail.slug,
      description: detail.description ?? '',
      descriptionEn: detail.descriptionEn ?? '',
      isActive: detail.isActive,
      categoryId: detail.categoryId,
    })
    setDefaults({
      width: detail.width != null ? String(detail.width) : '',
      height: detail.height != null ? String(detail.height) : '',
      depth: detail.depth != null ? String(detail.depth) : '',
      price: detail.price != null ? String(detail.price) : '',
    })
    setMaterialIds(detail.materialIds ?? [])
    setFabricMaterialIds(detail.fabricMaterialIds ?? [])
    setFabricIds(detail.fabricIds ?? [])
    setColorIds(detail.colorIds ?? [])
    setSpecs((detail.specifications ?? []).map((a) => ({ rowKey: newKey('spec'), key: a.key, value: a.value })))
    const drafts = detail.variants.map(draftFromVariant)
    setVariants(withSingleDefault(drafts.length ? drafts : [emptyVariant(true)]))
    serverImageIds.current = (detail.images ?? []).map((img) => img.id)
    setGallery(
      (detail.images ?? []).map((img) => ({
        key: `img-${img.id}`,
        id: img.id,
        stagingId: null,
        file: null,
        url: img.cardUrl ?? img.thumbUrl ?? img.fullUrl,
        fillColor: img.fillColor ?? null,
      })),
    )
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const [cats, cl, mats, fabricMats, fabs] = await Promise.all([
          listCategories(authFetch),
          listOptions('Colors', authFetch),
          listNamedOptions('Materials', authFetch).catch(() => [] as AdminNamedOption[]),
          listNamedOptions('FabricMaterials', authFetch).catch(() => [] as AdminNamedOption[]),
          listNamedOptions('Fabrics', authFetch).catch(() => [] as AdminNamedOption[]),
        ])
        if (cancelled) return
        setCategories(cats)
        setAllColors(cl)
        setAllMaterials(mats)
        setAllFabricMaterials(fabricMats)
        setAllFabrics(fabs)
        if (!isNew && articleId) {
          const detail = await getArticle(articleId, authFetch)
          if (!cancelled) applyDetail(detail)
        }
      } catch {
        if (!cancelled) setError(t('errors.catalogLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId, authFetch, isNew, t])

  function addGalleryFile(file: File): string {
    const url = URL.createObjectURL(file)
    blobUrls.current.add(url)
    const key = newKey('new-img')
    setGallery((g) => [...g, { key, id: null, stagingId: null, file, url }])
    return key
  }

  function removeGalleryItem(key: string) {
    setGallery((g) => {
      const item = g.find((x) => x.key === key)
      if (item?.file && item.url) {
        URL.revokeObjectURL(item.url)
        blobUrls.current.delete(item.url)
      }
      return g.filter((x) => x.key !== key)
    })
    setVariants((list) => list.map((v) => (v.imageKey === key ? { ...v, imageKey: null } : v)))
  }

  function patchVariant(rowKey: string, patch: Partial<VariantDraft>) {
    setVariants((list) => withSingleDefault(list.map((v) => (v.rowKey === rowKey ? { ...v, ...patch } : v))))
  }

  function makeDefault(rowKey: string) {
    setVariants((list) => list.map((v) => ({ ...v, isDefault: v.rowKey === rowKey })))
  }

  function removeVariant(rowKey: string) {
    setVariants((list) => withSingleDefault(list.flatMap((v) => (v.rowKey !== rowKey ? [v] : v.id != null ? [{ ...v, removed: true }] : []))))
  }

  const liveVariants = variants.filter((v) => !v.removed)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)
    const errors: typeof fieldErrors = {}
    if (!basics.name.trim()) errors.name = t('errors.NameRequired')
    if (!basics.categoryId) errors.category = t('errors.CategoryRequired')
    if (parseNumber(defaults.price) == null) errors.price = t('errors.PriceRequired')
    if (liveVariants.length === 0) errors.variants = t('errors.VariantRequired')
    const keys = liveVariants.map(comboKey)
    if (new Set(keys).size !== keys.length) errors.combo = t('errors.CombinationAlreadyExists')
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    setSaving(true)
    let savedId: number | null = articleId
    try {
      const prepared = withSingleDefault(variants)
      const known = new Map<string, number>(gallery.filter((g) => g.id != null).map((g) => [g.key, g.id as number]))
      const staging = new Map<string, string>()

      for (const g of gallery) {
        if (!g.file) continue
        const staged = await stageArticleImage(g.file, authFetch)
        staging.set(g.key, staged.stagingId)
      }

      const body: UpsertArticle = {
        categoryId: basics.categoryId,
        name: basics.name.trim(),
        nameEn: basics.nameEn.trim() || null,
        slug: basics.slug.trim() || null,
        description: basics.description.trim() || null,
        descriptionEn: basics.descriptionEn.trim() || null,
        isActive: basics.isActive,
        width: parseNumber(defaults.width),
        height: parseNumber(defaults.height),
        depth: parseNumber(defaults.depth),
        price: parseNumber(defaults.price) ?? 0,
        materialIds,
        fabricMaterialIds,
        fabricIds,
        colorIds,
        specifications: specs.filter((s) => s.key.trim() && s.value.trim()).map((s) => ({ key: s.key.trim(), value: s.value.trim() })),
        images: gallery.map((g) => ({
          id: g.id,
          stagingId: staging.get(g.key) ?? g.stagingId ?? null,
          fillColor: g.fillColor ?? null,
        })),
        variants: prepared.map((v) => variantToApi(v, known, staging)),
      }

      const first = savedId == null ? await createArticle(body, authFetch) : await updateArticle(savedId, body, authFetch)
      savedId = first.id

      if (isNew) {
        navigate(`/admin/articles/${first.id}`, { replace: true })
        return
      }
      applyDetail(await getArticle(first.id, authFetch))
      setSaved(true)
    } catch (err) {
      const code = errorCodeOf(err)
      const field = fieldOfErrorCode(code)
      if (savedId != null && isNew) {
        navigate(`/admin/articles/${savedId}`, { replace: true, state: { imageError: true } })
        return
      }
      if (field === 'name') setFieldErrors((f) => ({ ...f, name: duplicate.message('name') }))
      else if (field === 'slug') setFieldErrors((f) => ({ ...f, slug: duplicate.message('slug') }))
      else if (field === 'sku') setFieldErrors((f) => ({ ...f, sku: duplicate.message('sku') }))
      else if (code === 'CombinationAlreadyExists' || code === 'VariantAlreadyExists') {
        setFieldErrors((f) => ({ ...f, combo: t(`errors.${code}`) }))
      } else setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onSoftDelete() {
    if (!articleId || !window.confirm(t('confirmDeleteArticle'))) return
    setSaving(true)
    try {
      await deleteArticle(articleId, authFetch)
      navigate('/admin/articles')
    } catch (err) {
      setError(t(`errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('errors.generic') }))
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

  const check = (field: 'name' | 'slug', value: string) =>
    void duplicate
      .check(field, value, { excludeId: articleId })
      .then((msg) => msg && setFieldErrors((f) => ({ ...f, [field]: msg })))

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin/articles" className="text-sm text-[var(--color-accent)]">
          ← {t('articlesTitle')}
        </Link>
        <h1 className="text-2xl font-semibold">{isNew ? t('createArticle') : t('editArticle')}</h1>
      </div>

      <form className="space-y-8" onSubmit={(e) => void onSubmit(e)} noValidate>
        <fieldset className="space-y-4">
          <legend className="font-medium">{t('articleBasics')}</legend>
          <BilingualField
            label={t('name')}
            required
            mk={basics.name}
            en={basics.nameEn}
            error={fieldErrors.name}
            onMkChange={(v) => {
              setFieldErrors((f) => ({ ...f, name: undefined }))
              setBasics((b) => ({ ...b, name: v }))
            }}
            onEnChange={(v) => setBasics((b) => ({ ...b, nameEn: v }))}
            onMkBlur={() => {
              void onMkBlur(basics.name, basics.nameEn, (v) => setBasics((b) => ({ ...b, nameEn: v })))
              check('name', basics.name)
            }}
          />
          {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('translating')}</p> : null}
          {translateNote ? <p className="text-xs text-[var(--color-text-muted)]">{t('translateUnavailable')}</p> : null}
          <FormField label={t('slug')} hint={t('slugHint')} error={fieldErrors.slug}>
            {(control) => (
              <Input
                {...control}
                value={basics.slug}
                onChange={(e) => {
                  setFieldErrors((f) => ({ ...f, slug: undefined }))
                  setBasics((b) => ({ ...b, slug: e.target.value }))
                }}
                onBlur={() => check('slug', basics.slug)}
              />
            )}
          </FormField>
          <CategoryPicker
            categories={categories}
            value={basics.categoryId}
            error={fieldErrors.category}
            onChange={(categoryId) => {
              setFieldErrors((f) => ({ ...f, category: undefined }))
              setBasics((b) => ({ ...b, categoryId }))
            }}
          />
          <BilingualField
            label={t('description')}
            multiline
            mk={basics.description}
            en={basics.descriptionEn}
            onMkChange={(v) => setBasics((b) => ({ ...b, description: v }))}
            onEnChange={(v) => setBasics((b) => ({ ...b, descriptionEn: v }))}
            onMkBlur={() => void onMkBlur(basics.description, basics.descriptionEn, (v) => setBasics((b) => ({ ...b, descriptionEn: v })))}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={basics.isActive} onChange={(e) => setBasics((b) => ({ ...b, isActive: e.target.checked }))} />
            {t('isActive')}
          </label>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('articleDefaults')}</legend>
          <p className="text-sm text-[var(--color-text-muted)]">{t('articleDefaultsHint')}</p>
          <FormField label={t('price')} required error={fieldErrors.price}>
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                required
                value={defaults.price}
                onChange={(e) => {
                  setFieldErrors((f) => ({ ...f, price: undefined }))
                  setDefaults((d) => ({ ...d, price: e.target.value }))
                }}
              />
            )}
          </FormField>
          <DimensionInputs idPrefix="article-dim" value={defaults} onChange={(patch) => setDefaults((d) => ({ ...d, ...patch }))} />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('materialsTitle')}</legend>
          <p className="text-sm text-[var(--color-text-muted)]">{t('materialHint')}</p>
          <SearchableMultiSelect label={t('materialsTitle')} options={materialMulti} value={materialIds} onChange={setMaterialIds} disabled={saving} />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('fabricMaterialsTitle')}</legend>
          <p className="text-sm text-[var(--color-text-muted)]">{t('fabricMaterialHint')}</p>
          <SearchableMultiSelect
            label={t('fabricMaterialsTitle')}
            options={fabricMaterialMulti}
            value={fabricMaterialIds}
            onChange={setFabricMaterialIds}
            disabled={saving}
          />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('fabricColorsTitle')}</legend>
          <p className="text-sm text-[var(--color-text-muted)]">{t('fabricColorHint')}</p>
          <SearchableMultiSelect
            label={t('fabricColorsTitle')}
            options={fabricMulti}
            value={fabricIds}
            onChange={setFabricIds}
            disabled={saving}
          />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('articleColors')}</legend>
          <p className="text-sm text-[var(--color-text-muted)]">{t('articleColorsHint')}</p>
          <SearchableMultiSelect label={t('articleColors')} options={colorMulti} value={colorIds} onChange={setColorIds} disabled={saving} />
        </fieldset>

        <ArticleGalleryField items={gallery} onAdd={(file) => void addGalleryFile(file)} onRemove={removeGalleryItem} disabled={saving} />

        <SpecificationsField rows={specs} onChange={setSpecs} disabled={saving} />

        <fieldset className="space-y-4">
          <legend className="font-medium">{t('variants')}</legend>
          {fieldErrors.variants || fieldErrors.combo ? (
            <p role="alert" className="text-sm text-[var(--color-danger)]">
              {fieldErrors.combo ?? fieldErrors.variants}
            </p>
          ) : null}
          {liveVariants.map((v, index) => (
            <VariantEditor
              key={v.rowKey}
              draft={v}
              index={index}
              fabricMaterials={selectedFabricMaterials}
              fabrics={selectedFabrics}
              colors={selectedColors}
              siblings={liveVariants.filter((s) => s.rowKey !== v.rowKey)}
              gallery={gallery}
              disabled={saving}
              skuError={fieldErrors.sku && v.customSku.trim() ? fieldErrors.sku : null}
              onChange={(patch) => patchVariant(v.rowKey, patch)}
              onSpawnCombos={(combos) =>
                setVariants((list) =>
                  withSingleDefault([...list, ...combos.map((c) => ({ ...emptyVariant(), ...c }))]),
                )
              }
              onMakeDefault={() => makeDefault(v.rowKey)}
              onRemove={() => removeVariant(v.rowKey)}
              onUploadImage={(file) => patchVariant(v.rowKey, { imageKey: addGalleryFile(file) })}
              onCustomSkuBlur={() => {
                if (!v.customSku.trim()) return
                void duplicate
                  .check('sku', v.customSku, { excludeId: articleId })
                  .then((msg) => msg && setFieldErrors((f) => ({ ...f, sku: msg })))
              }}
            />
          ))}
          <Button type="button" variant="secondary" disabled={saving} onClick={() => setVariants((list) => withSingleDefault([...list, emptyVariant()]))}>
            {t('addVariant')}
          </Button>
        </fieldset>

        {error ? (
          <p role="alert" className="text-sm text-[var(--color-danger)]">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p role="status" className="text-sm text-[var(--color-text-soft)]">
            {t('savedOk')}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? t('saving') : t('save')}
          </Button>
          {!isNew ? (
            <Button type="button" variant="ghost" disabled={saving} onClick={() => void onSoftDelete()}>
              {t('deleteArticle')}
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  )
}
