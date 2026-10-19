import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createArticle,
  deleteArticle,
  getArticle,
  listCategories,
  listOptions,
  updateArticle,
  uploadArticleImage,
  type AdminCategory,
  type AdminOption,
  type AdminVariant,
  type UpsertArticle,
} from '../api/adminCatalogApi'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

function emptyVariant(): AdminVariant {
  return {
    sku: '',
    sizeId: null,
    colorId: null,
    angleId: null,
    price: 0,
    stock: 0,
    isActive: true,
  }
}

export function AdminArticleEditPage() {
  const { id } = useParams()
  const isNew = id === 'new' || !id
  const articleId = isNew ? null : Number(id)
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [sizes, setSizes] = useState<AdminOption[]>([])
  const [colors, setColors] = useState<AdminOption[]>([])
  const [angles, setAngles] = useState<AdminOption[]>([])
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)
  const [form, setForm] = useState<UpsertArticle>({
    categoryId: 0,
    name: '',
    nameEn: '',
    slug: '',
    description: '',
    descriptionEn: '',
    isActive: true,
    attributes: [],
    variants: [emptyVariant()],
  })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const [cats, sz, cl, an] = await Promise.all([
          listCategories(authFetch),
          listOptions('Sizes', authFetch),
          listOptions('Colors', authFetch),
          listOptions('Angles', authFetch),
        ])
        if (cancelled) return
        setCategories(cats)
        setSizes(sz.filter((x) => x.isActive))
        setColors(cl.filter((x) => x.isActive))
        setAngles(an.filter((x) => x.isActive))
        if (!isNew && articleId) {
          const detail = await getArticle(articleId, authFetch)
          if (cancelled) return
          setForm({
            categoryId: detail.categoryId,
            name: detail.name,
            nameEn: detail.nameEn ?? '',
            slug: detail.slug,
            description: detail.description ?? '',
            descriptionEn: detail.descriptionEn ?? '',
            isActive: detail.isActive,
            attributes: detail.attributes,
            variants: detail.variants.length ? detail.variants : [emptyVariant()],
          })
          setThumbUrl(detail.thumbUrl)
        } else if (cats[0]) {
          setForm((f) => ({ ...f, categoryId: cats[0].id }))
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
  }, [articleId, authFetch, isNew, t])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body: UpsertArticle = {
        ...form,
        nameEn: form.nameEn?.trim() || null,
        slug: form.slug?.trim() || null,
        description: form.description?.trim() || null,
        descriptionEn: form.descriptionEn?.trim() || null,
        variants: form.variants.map((v) => ({
          ...v,
          delete: Boolean(v.delete),
        })),
      }
      if (isNew) {
        const created = await createArticle(body, authFetch)
        navigate(`/admin/articles/${created.id}`, { replace: true })
      } else if (articleId) {
        const updated = await updateArticle(articleId, body, authFetch)
        setForm({
          ...form,
          variants: updated.variants,
          slug: updated.slug,
        })
        setThumbUrl(updated.thumbUrl)
      }
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onUpload(file: File | null) {
    if (!file || !articleId) return
    setSaving(true)
    try {
      const updated = await uploadArticleImage(articleId, file, authFetch)
      setThumbUrl(updated.thumbUrl)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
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
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
      setSaving(false)
    }
  }

  function updateVariant(index: number, patch: Partial<AdminVariant>) {
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    }))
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
        <Link to="/admin/articles" className="text-sm text-[var(--color-accent)]">
          ← {t('articlesTitle')}
        </Link>
        <h1 className="text-2xl font-semibold">{isNew ? t('createArticle') : t('editArticle')}</h1>
      </div>

      <form className="space-y-6" onSubmit={(e) => void onSubmit(e)}>
        <fieldset className="space-y-3">
          <legend className="font-medium">{t('articleBasics')}</legend>
          <label className="block space-y-1 text-sm">
            <span>{t('nameMk')}</span>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              onBlur={() => void onMkBlur(form.name, form.nameEn ?? '', (v) => setForm((f) => ({ ...f, nameEn: v })))}
              required
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('nameEn')}</span>
            <Input value={form.nameEn ?? ''} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </label>
          {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('translating')}</p> : null}
          {translateNote ? <p className="text-xs text-[var(--color-text-muted)]">{t('translateUnavailable')}</p> : null}
          <label className="block space-y-1 text-sm">
            <span>{t('slug')}</span>
            <Input value={form.slug ?? ''} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('categoriesTitle')}</span>
            <select
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
              value={form.categoryId || ''}
              onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parentId ? `↳ ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('descriptionMk')}</span>
            <textarea
              className="min-h-24 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2"
              value={form.description ?? ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              onBlur={() =>
                void onMkBlur(form.description ?? '', form.descriptionEn ?? '', (v) =>
                  setForm((f) => ({ ...f, descriptionEn: v })),
                )
              }
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('descriptionEn')}</span>
            <textarea
              className="min-h-24 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2"
              value={form.descriptionEn ?? ''}
              onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            {t('isActive')}
          </label>
        </fieldset>

        {!isNew ? (
          <fieldset className="space-y-3">
            <legend className="font-medium">{t('articleImage')}</legend>
            {thumbUrl ? <img src={thumbUrl} alt="" className="h-32 rounded object-cover" /> : null}
            <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void onUpload(e.target.files?.[0] ?? null)} />
          </fieldset>
        ) : (
          <p className="text-sm text-[var(--color-text-muted)]">{t('saveBeforeImage')}</p>
        )}

        <fieldset className="space-y-3">
          <legend className="font-medium">{t('variants')}</legend>
          {form.variants.map((v, index) =>
            v.delete ? null : (
              <div key={v.id ?? `new-${index}`} className="space-y-2 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                <label className="block space-y-1 text-sm">
                  <span>SKU</span>
                  <Input value={v.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} required />
                </label>
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="block space-y-1 text-sm">
                    <span>{t('sizesTitle')}</span>
                    <select
                      className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2"
                      value={v.sizeId ?? ''}
                      onChange={(e) => updateVariant(index, { sizeId: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">—</option>
                      {sizes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameMk}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span>{t('colorsTitle')}</span>
                    <select
                      className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2"
                      value={v.colorId ?? ''}
                      onChange={(e) => updateVariant(index, { colorId: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">—</option>
                      {colors.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameMk}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span>{t('anglesTitle')}</span>
                    <select
                      className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2"
                      value={v.angleId ?? ''}
                      onChange={(e) => updateVariant(index, { angleId: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">—</option>
                      {angles.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameMk}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block space-y-1 text-sm">
                    <span>{t('price')}</span>
                    <Input
                      type="number"
                      step="0.01"
                      value={String(v.price)}
                      onChange={(e) => updateVariant(index, { price: Number(e.target.value) || 0 })}
                    />
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span>{t('stock')}</span>
                    <Input
                      type="number"
                      value={String(v.stock)}
                      onChange={(e) => updateVariant(index, { stock: Number(e.target.value) || 0 })}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={v.isActive}
                      onChange={(e) => updateVariant(index, { isActive: e.target.checked })}
                    />
                    {t('isActive')}
                  </label>
                  <Button type="button" variant="ghost" onClick={() => updateVariant(index, { delete: true, isActive: false })}>
                    {t('deleteVariant')}
                  </Button>
                </div>
              </div>
            ),
          )}
          <Button type="button" variant="secondary" onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }))}>
            {t('addVariant')}
          </Button>
        </fieldset>

        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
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
