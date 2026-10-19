import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createPromotion,
  deletePromotion,
  getPromotion,
  listArticles,
  updatePromotion,
  uploadPromotionBanner,
  type PromotionConflict,
  type UpsertPromotion,
} from '../api/adminCatalogApi'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16)
  const pad = (n: number) => String(n).padStart(2, '0')
  // Show store-ish local by using UTC offset from formatter — use en-GB parts in Europe/Skopje
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: (import.meta.env.VITE_STORE_TIMEZONE as string) || 'Europe/Skopje',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}

export function AdminPromotionEditPage() {
  const { id } = useParams()
  const isNew = id === 'new' || !id
  const promoId = isNew ? null : Number(id)
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [articles, setArticles] = useState<{ id: number; name: string }[]>([])
  const [articleSearch, setArticleSearch] = useState('')
  const [bannerUrl, setBannerUrl] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState<PromotionConflict[] | null>(null)
  const [pendingBody, setPendingBody] = useState<UpsertPromotion | null>(null)
  const [form, setForm] = useState<UpsertPromotion>({
    name: '',
    nameEn: '',
    showAsBanner: false,
    discountType: 1,
    value: 10,
    status: 1,
    isLimited: false,
    startDate: '',
    endDate: '',
    articleIds: [],
  })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await listArticles({ page: 1, pageSize: 100 }, authFetch)
        if (cancelled) return
        setArticles(list.items.map((a) => ({ id: a.id, name: a.name })))
        if (!isNew && promoId) {
          const detail = await getPromotion(promoId, authFetch)
          if (cancelled) return
          setForm({
            name: detail.name,
            nameEn: detail.nameEn ?? '',
            showAsBanner: detail.showAsBanner,
            discountType: detail.discountType,
            value: detail.value,
            status: detail.status,
            isLimited: detail.isLimited,
            startDate: toLocalInput(detail.startDate),
            endDate: toLocalInput(detail.endDate),
            articleIds: detail.articleIds,
          })
          setBannerUrl(detail.bannerUrl)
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
  }, [authFetch, isNew, promoId, t])

  async function save(body: UpsertPromotion) {
    setSaving(true)
    setError(null)
    try {
      const payload: UpsertPromotion = {
        ...body,
        nameEn: body.nameEn?.trim() || null,
        startDate: body.isLimited && body.startDate ? body.startDate : null,
        endDate: body.isLimited && body.endDate ? body.endDate : null,
      }
      if (isNew) {
        const created = await createPromotion(payload, authFetch)
        navigate(`/admin/promotions/${created.id}`, { replace: true })
      } else if (promoId) {
        const updated = await updatePromotion(promoId, payload, authFetch)
        setBannerUrl(updated.bannerUrl)
        setConflicts(null)
        setPendingBody(null)
      }
    } catch (err) {
      const e = err as {
        code?: string
        params?: { conflicts?: PromotionConflict[] } | { Conflicts?: PromotionConflict[] }
        status?: number
      }
      const list = e.params && ('conflicts' in e.params ? e.params.conflicts : e.params.Conflicts)
      if (e.code === 'PromotionConflict' && list?.length) {
        setConflicts(list)
        setPendingBody(body)
      } else {
        setError(t(`errors.${e.code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
      }
    } finally {
      setSaving(false)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    await save(form)
  }

  async function resolveDeleteExisting() {
    if (!pendingBody) return
    await save({ ...pendingBody, resolveConflicts: 'DeleteExisting' })
  }

  async function onUpload(file: File | null) {
    if (!file || !promoId) return
    setSaving(true)
    try {
      const updated = await uploadPromotionBanner(promoId, file, authFetch)
      setBannerUrl(updated.bannerUrl)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onSoftDelete() {
    if (!promoId || !window.confirm(t('confirmDeletePromotion'))) return
    setSaving(true)
    try {
      await deletePromotion(promoId, authFetch)
      navigate('/admin/promotions')
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
      setSaving(false)
    }
  }

  function toggleArticle(id: number) {
    setForm((f) => ({
      ...f,
      articleIds: f.articleIds.includes(id) ? f.articleIds.filter((x) => x !== id) : [...f.articleIds, id],
    }))
  }

  const filteredArticles = articles.filter((a) =>
    a.name.toLowerCase().includes(articleSearch.trim().toLowerCase()),
  )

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
        <Link to="/admin/promotions" className="text-sm text-[var(--color-accent)]">
          ← {t('promotionsTitle')}
        </Link>
        <h1 className="text-2xl font-semibold">{isNew ? t('createPromotion') : t('editPromotion')}</h1>
      </div>

      <form className="space-y-4" onSubmit={(e) => void onSubmit(e)}>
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
          <span>{t('discountType')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: Number(e.target.value) })}
          >
            <option value={1}>{t('discountPercent')}</option>
            <option value={2}>{t('discountAmount')}</option>
            <option value={3}>{t('discountFixed')}</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('discountValue')}</span>
          <Input
            type="number"
            step="0.01"
            value={String(form.value)}
            onChange={(e) => setForm({ ...form, value: Number(e.target.value) || 0 })}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('promoStatus')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}
          >
            <option value={1}>Draft</option>
            <option value={2}>Active</option>
            <option value={3}>Inactive</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isLimited}
            onChange={(e) => setForm({ ...form, isLimited: e.target.checked })}
          />
          {t('isLimited')}
        </label>
        {form.isLimited ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span>{t('startDate')}</span>
              <Input
                type="datetime-local"
                value={form.startDate ?? ''}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('endDate')}</span>
              <Input
                type="datetime-local"
                value={form.endDate ?? ''}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </label>
          </div>
        ) : null}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.showAsBanner}
            onChange={(e) => setForm({ ...form, showAsBanner: e.target.checked })}
          />
          {t('showAsBanner')}
        </label>
        {form.showAsBanner && !isNew ? (
          <div className="space-y-2">
            {bannerUrl ? <img src={bannerUrl} alt="" className="max-h-40 w-full rounded object-cover" /> : null}
            <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void onUpload(e.target.files?.[0] ?? null)} />
          </div>
        ) : null}

        <fieldset className="space-y-2">
          <legend className="font-medium">{t('targetArticles')}</legend>
          <Input
            value={articleSearch}
            onChange={(e) => setArticleSearch(e.target.value)}
            placeholder={t('searchArticles')}
          />
          <ul className="max-h-48 overflow-auto rounded border border-[var(--color-border)]">
            {filteredArticles.map((a) => (
              <li key={a.id} className="border-b border-[var(--color-border)] px-3 py-2 text-sm last:border-0">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.articleIds.includes(a.id)}
                    onChange={() => toggleArticle(a.id)}
                  />
                  {a.name}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving || form.articleIds.length === 0}>
            {saving ? t('saving') : t('save')}
          </Button>
          {!isNew ? (
            <Button type="button" variant="ghost" disabled={saving} onClick={() => void onSoftDelete()}>
              {t('deletePromotion')}
            </Button>
          ) : null}
        </div>
      </form>

      <Modal open={conflicts != null} title={t('promoConflictTitle')} onClose={() => setConflicts(null)}>
        <p className="mb-3 text-sm text-[var(--color-text-muted)]">{t('promoConflictHint')}</p>
        <ul className="mb-4 space-y-1 text-sm">
          {conflicts?.map((c) => (
            <li key={`${c.articleId}-${c.existingPromotionId}`}>
              {t('promoConflictLine', { article: c.articleName, promo: c.existingPromotionName })}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void resolveDeleteExisting()} disabled={saving}>
            {t('deleteConflictingPromos')}
          </Button>
          <Button type="button" variant="secondary" onClick={() => setConflicts(null)}>
            {t('cancelEdit')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
