import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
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
import { CombinationSection } from '../components/CombinationSection'
import { SpecificationsField } from '../components/SpecificationsField'
import { VariantEditor } from '../components/VariantEditor'
import { OptionPoolPicker } from '../components/article/OptionPoolPicker'
import '../components/article/articleForm.css'
import {
  applyCombinationDiff,
  cartesianCombos,
  comboKey,
  draftFromVariant,
  emptyCombination,
  newKey,
  parseNumber,
  variantToApi,
  type CombinationDraft,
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

const EMPTY_BASICS: BasicsForm = {
  name: '',
  nameEn: '',
  slug: '',
  description: '',
  descriptionEn: '',
  isActive: true,
  categoryId: 0,
}
const EMPTY_DEFAULTS: DefaultsForm = { width: '', height: '', depth: '', price: '' }

function withSingleDefault(list: VariantDraft[]): VariantDraft[] {
  const live = list.filter((v) => !v.removed)
  const chosen = live.find((v) => v.isDefault && v.isActive) ?? live.find((v) => v.isDefault) ?? live[0]
  return list.map((v) => ({ ...v, isDefault: !v.removed && v === chosen }))
}

function toNamed(
  list: { id: number; nameMk: string; nameEn: string | null; hexCode?: string | null }[],
  lang: string,
): NamedOption[] {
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
  const [variants, setVariants] = useState<VariantDraft[]>(() => [])
  const [combinations, setCombinations] = useState<CombinationDraft[]>(() => [emptyCombination()])
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const [uiLang, setUiLang] = useState<'mk' | 'en'>(i18n.language.startsWith('mk') ? 'mk' : 'en')
  const blobUrls = useRef(new Set<string>())

  useEffect(() => {
    const urls = blobUrls.current
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])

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
  const materialOptions = useMemo(
    () => toNamed(allMaterials.filter((m) => m.isActive), lang),
    [allMaterials, lang],
  )
  const fabricMaterialOptions = useMemo(
    () => toNamed(allFabricMaterials.filter((m) => m.isActive), lang),
    [allFabricMaterials, lang],
  )
  const fabricOptions = useMemo(
    () => toNamed(allFabrics.filter((f) => f.isActive), lang),
    [allFabrics, lang],
  )
  const colorOptions = useMemo(
    () => toNamed(allColors.filter((c) => c.isActive), lang),
    [allColors, lang],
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
    setSpecs(
      (detail.specifications ?? []).map((a) => ({
        rowKey: newKey('spec'),
        key: a.key,
        keyEn: a.keyEn ?? '',
        value: a.value,
        valueEn: a.valueEn ?? '',
      })),
    )
    const drafts = detail.variants.map(draftFromVariant)
    setVariants(withSingleDefault(drafts))
    setCombinations(drafts.length ? [] : [emptyCombination()])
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
    setVariants((list) => list.map((v) => ({ ...v, imageKeys: v.imageKeys.filter((k) => k !== key) })))
  }

  function setCover(key: string) {
    setGallery((g) => {
      const item = g.find((x) => x.key === key)
      if (!item) return g
      return [item, ...g.filter((x) => x.key !== key)]
    })
  }

  function applyCombination(combinationId: string) {
    const combo = combinations.find((c) => c.id === combinationId)
    if (!combo) return
    const products = cartesianCombos(combo.fabricMaterialIds, combo.fabricIds, combo.colorIds, {
      showFabricMaterial: selectedFabricMaterials.length > 0,
      showFabric: selectedFabrics.length > 0,
      showColor: selectedColors.length > 0,
    })
    setCombinations((list) => list.map((c) => (c.id === combinationId ? { ...c, applied: true } : c)))
    setVariants((list) => withSingleDefault(applyCombinationDiff(list, combinationId, products)))
  }

  function removeCombination(combinationId: string) {
    setCombinations((list) => list.filter((c) => c.id !== combinationId))
    setVariants((list) =>
      withSingleDefault(
        list.flatMap((v) => {
          if (v.combinationId !== combinationId) return [v]
          return v.id != null ? [{ ...v, removed: true, combinationId: null }] : []
        }),
      ),
    )
  }

  function patchVariant(rowKey: string, patch: Partial<VariantDraft>) {
    setVariants((list) => withSingleDefault(list.map((v) => (v.rowKey === rowKey ? { ...v, ...patch } : v))))
  }

  function makeDefault(rowKey: string) {
    setVariants((list) => list.map((v) => ({ ...v, isDefault: v.rowKey === rowKey })))
  }

  function removeVariant(rowKey: string) {
    setVariants((list) =>
      withSingleDefault(list.flatMap((v) => (v.rowKey !== rowKey ? [v] : v.id != null ? [{ ...v, removed: true }] : []))),
    )
  }

  const liveVariants = variants.filter((v) => !v.removed)
  const doneCombos = combinations.filter((c) => c.applied).length

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)
    const errors: typeof fieldErrors = {}
    if (!basics.name.trim()) errors.name = t('errors.NameRequired')
    else if (!basics.nameEn.trim()) errors.name = t('errors.NameEnRequired')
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
        nameEn: basics.nameEn.trim(),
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
        specifications: specs
          .filter((s) => s.key.trim() && s.value.trim())
          .map((s) => ({
            key: s.key.trim(),
            keyEn: s.keyEn.trim() || null,
            value: s.value.trim(),
            valueEn: s.valueEn.trim() || null,
          })),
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
    void duplicate.check(field, value, { excludeId: articleId }).then((msg) => msg && setFieldErrors((f) => ({ ...f, [field]: msg })))

  const nameValue = uiLang === 'mk' ? basics.name : basics.nameEn
  const descValue = uiLang === 'mk' ? basics.description : basics.descriptionEn

  function variantBlock(combinationId: string | null) {
    const owned = liveVariants.filter((v) => v.combinationId === combinationId)
    return owned.map((v, index) => (
      <VariantEditor
        key={v.rowKey}
        draft={v}
        index={index}
        fabricMaterials={selectedFabricMaterials}
        fabrics={selectedFabrics}
        colors={selectedColors}
        gallery={gallery}
        disabled={saving}
        skuError={fieldErrors.sku && v.customSku.trim() ? fieldErrors.sku : null}
        onChange={(patch) => patchVariant(v.rowKey, patch)}
        onMakeDefault={() => makeDefault(v.rowKey)}
        onRemove={() => removeVariant(v.rowKey)}
        onUploadImage={(file) => {
          const prev = v.imageKeys[0]
          const key = addGalleryFile(file)
          patchVariant(v.rowKey, { imageKeys: [key] })
          // Drop a previous unsaved, unused upload so replace does not leave orphans.
          if (!prev || prev === key) return
          const prevItem = gallery.find((g) => g.key === prev)
          const usedElsewhere = liveVariants.some(
            (x) => x.rowKey !== v.rowKey && x.imageKeys.includes(prev),
          )
          if (prevItem?.id == null && !usedElsewhere) removeGalleryItem(prev)
        }}
        onDeleteImage={(key) => {
          const item = gallery.find((g) => g.key === key)
          const usedElsewhere = liveVariants.some(
            (x) => x.rowKey !== v.rowKey && x.imageKeys.includes(key),
          )
          if (item?.id == null && !usedElsewhere) {
            removeGalleryItem(key)
            return
          }
          patchVariant(v.rowKey, { imageKeys: [] })
        }}
        onCustomSkuBlur={() => {
          if (!v.customSku.trim()) return
          void duplicate
            .check('sku', v.customSku, { excludeId: articleId })
            .then((msg) => msg && setFieldErrors((f) => ({ ...f, sku: msg })))
        }}
      />
    ))
  }

  return (
    <div className="article-form">
      <Link to="/admin/articles" className="af-back">
        ← {t('articlesTitle')}
      </Link>
      <h1 className="af-title">{isNew ? t('createArticle') : t('editArticle')}</h1>

      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <section className="af-card">
          <div className="af-ct">
            <h2>{t('articleBasics')}</h2>
            <div className="af-tabs" role="group" aria-label={t('languageToggle')}>
              {(['mk', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={uiLang === code}
                  onClick={() => setUiLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="af-f">
            <label className="af-l" htmlFor="article-name">
              {t('name')} ({uiLang.toUpperCase()}) *
            </label>
            <input
              id="article-name"
              className="af-inp"
              value={nameValue}
              aria-invalid={fieldErrors.name ? true : undefined}
              onChange={(e) => {
                setFieldErrors((f) => ({ ...f, name: undefined }))
                const v = e.target.value
                setBasics((b) => (uiLang === 'mk' ? { ...b, name: v } : { ...b, nameEn: v }))
              }}
              onBlur={() => {
                if (uiLang === 'mk') {
                  void onMkBlur(basics.name, basics.nameEn, (v) => setBasics((b) => ({ ...b, nameEn: v })))
                  check('name', basics.name)
                }
              }}
            />
            {fieldErrors.name ? <p className="af-err">{fieldErrors.name}</p> : null}
            {translating ? <p className="af-hint">{t('translating')}</p> : null}
            {translateNote ? <p className="af-hint">{t('translateUnavailable')}</p> : null}
          </div>

          <div className="af-g2 af-f">
            <div>
              <label className="af-l" htmlFor="article-slug">
                {t('slug')}
              </label>
              <input
                id="article-slug"
                className="af-inp"
                value={basics.slug}
                aria-invalid={fieldErrors.slug ? true : undefined}
                onChange={(e) => {
                  setFieldErrors((f) => ({ ...f, slug: undefined }))
                  setBasics((b) => ({ ...b, slug: e.target.value }))
                }}
                onBlur={() => check('slug', basics.slug)}
              />
              <div className="af-hint">{t('slugHint')}</div>
              {fieldErrors.slug ? <p className="af-err">{fieldErrors.slug}</p> : null}
            </div>
            <div className="af-cat-wrap">
              <CategoryPicker
                categories={categories}
                value={basics.categoryId}
                error={fieldErrors.category}
                onChange={(categoryId) => {
                  setFieldErrors((f) => ({ ...f, category: undefined }))
                  setBasics((b) => ({ ...b, categoryId }))
                }}
              />
            </div>
          </div>

          <div className="af-f">
            <label className="af-l" htmlFor="article-desc">
              {t('description')} ({uiLang.toUpperCase()})
            </label>
            <textarea
              id="article-desc"
              className="af-inp"
              value={descValue}
              onChange={(e) => {
                const v = e.target.value
                setBasics((b) => (uiLang === 'mk' ? { ...b, description: v } : { ...b, descriptionEn: v }))
              }}
              onBlur={() => {
                if (uiLang === 'mk') {
                  void onMkBlur(basics.description, basics.descriptionEn, (v) =>
                    setBasics((b) => ({ ...b, descriptionEn: v })),
                  )
                }
              }}
            />
          </div>

          <label className="af-sw">
            <input
              type="checkbox"
              role="switch"
              checked={basics.isActive}
              onChange={(e) => setBasics((b) => ({ ...b, isActive: e.target.checked }))}
            />
            <i />
            {t('isActive')}
          </label>
        </section>

        <section className="af-card">
          <div className="af-ct">
            <div>
              <h2>{t('articleDefaults')}</h2>
              <p>{t('articleDefaultsHint')}</p>
            </div>
          </div>
          <div className="af-g4">
            <div className="af-unit">
              <label className="af-l" htmlFor="article-price">
                {t('price')} *
              </label>
              <input
                id="article-price"
                className="af-inp"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                required
                value={defaults.price}
                aria-invalid={fieldErrors.price ? true : undefined}
                onChange={(e) => {
                  setFieldErrors((f) => ({ ...f, price: undefined }))
                  setDefaults((d) => ({ ...d, price: e.target.value }))
                }}
              />
              <span className="af-unit-suffix">MKD</span>
              {fieldErrors.price ? <p className="af-err">{fieldErrors.price}</p> : null}
            </div>
            {(
              [
                ['width', t('width')],
                ['height', t('height')],
                ['depth', t('depth')],
              ] as const
            ).map(([key, label]) => (
              <div className="af-unit" key={key}>
                <label className="af-l" htmlFor={`article-${key}`}>
                  {label}
                </label>
                <input
                  id={`article-${key}`}
                  className="af-inp"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={defaults[key]}
                  onChange={(e) => setDefaults((d) => ({ ...d, [key]: e.target.value }))}
                />
                <span className="af-unit-suffix">cm</span>
              </div>
            ))}
          </div>
        </section>

        <OptionPoolPicker
          disabled={saving}
          note={t('materialHint')}
          rows={[
            {
              key: 'materials',
              label: t('materialsTitle'),
              options: materialOptions,
              value: materialIds,
              onChange: setMaterialIds,
            },
            {
              key: 'fabricMaterials',
              label: t('fabricMaterialsTitle'),
              options: fabricMaterialOptions,
              value: fabricMaterialIds,
              onChange: setFabricMaterialIds,
            },
            {
              key: 'fabricColors',
              label: t('fabricColorsTitle'),
              options: fabricOptions,
              value: fabricIds,
              onChange: setFabricIds,
            },
            {
              key: 'colors',
              label: t('articleColors'),
              options: colorOptions,
              value: colorIds,
              onChange: setColorIds,
            },
          ]}
        />

        <ArticleGalleryField
          items={gallery}
          onAdd={(file) => void addGalleryFile(file)}
          onRemove={removeGalleryItem}
          onSetCover={setCover}
          disabled={saving}
        />

        <SpecificationsField
          rows={specs}
          onChange={setSpecs}
          lang={uiLang}
          onLangChange={setUiLang}
          onMkBlur={onMkBlur}
          disabled={saving}
        />

        {fieldErrors.variants || fieldErrors.combo ? (
          <p role="alert" className="af-err" style={{ marginBottom: 12 }}>
            {fieldErrors.combo ?? fieldErrors.variants}
          </p>
        ) : null}

        <CombinationSection
          combinations={combinations}
          fabricMaterials={selectedFabricMaterials}
          fabrics={selectedFabrics}
          colors={selectedColors}
          variantCounts={Object.fromEntries(
            combinations.map((c) => [c.id, liveVariants.filter((v) => v.combinationId === c.id).length]),
          )}
          disabled={saving}
          onChange={(id, patch) => setCombinations((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)))}
          onApply={applyCombination}
          onAdd={() => setCombinations((list) => [...list, emptyCombination()])}
          onRemove={removeCombination}
          renderVariants={(combinationId) => variantBlock(combinationId)}
          orphanVariants={
            liveVariants.some((v) => v.combinationId == null) ? variantBlock(null) : undefined
          }
        />

        {error ? (
          <p role="alert" className="af-err">
            {error}
          </p>
        ) : null}
        {saved ? <p className="af-hint">{t('savedOk')}</p> : null}

        <div className="af-bar">
          <div className="af-in">
            <p className="af-sum" aria-live="polite">
              <b>{doneCombos}</b> {t('articleFormSummaryCombos')} · <b>{liveVariants.length}</b>{' '}
              {t('articleFormSummaryVariants')}
            </p>
            <button
              type="button"
              className="af-btn"
              disabled={saving}
              onClick={() => navigate('/admin/articles')}
            >
              {t('cancelEdit')}
            </button>
            {!isNew ? (
              <button type="button" className="af-btn t r" disabled={saving} onClick={() => void onSoftDelete()}>
                {t('deleteArticle')}
              </button>
            ) : null}
            <button type="submit" className="af-save" disabled={saving}>
              {saving ? t('saving') : t('save')}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
