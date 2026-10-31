import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Modal } from '../../../components/ui/Modal'
import { Button } from '../../../components/ui/Button'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createPromotion,
  deletePromotion,
  getPromotion,
  listArticles,
  stagePromotionBanner,
  updatePromotion,
  type AdminPromotionArticle,
  type PromotionConflict,
  type UpsertPromotion,
} from '../api/adminCatalogApi'
import { fieldOfErrorCode, useDuplicateCheck } from '../hooks/useDuplicateCheck'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'
import { AdminPage } from '../components/AdminPage'
import { CatalogFormCard } from '../components/CatalogFormCard'
import { StickyFormBar } from '../components/StickyFormBar'
import '../components/catalogFormShell.css'
import { PromotionDetailsCard } from '../components/promotion/PromotionDetailsCard'
import { PromotionScheduleCard } from '../components/promotion/PromotionScheduleCard'
import { TargetArticlesCard } from '../components/promotion/TargetArticlesCard'
import {
  DISCOUNT_FIXED,
  DISCOUNT_PERCENT,
  clamp,
  fmt,
  pricedFromRow,
  type CatalogArticleOption,
  type PromotionArticleRow,
} from '../components/promotion/promotionPricing'

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16)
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

type FormState = {
  name: string
  nameEn: string
  showAsBanner: boolean
  status: number
  isLimited: boolean
  startDate: string
  endDate: string
}

export function AdminPromotionEditPage() {
  const { id } = useParams()
  const isNew = id === 'new' || !id
  const promoId = isNew ? null : Number(id)
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const duplicate = useDuplicateCheck('Promotions')
  const [nameError, setNameError] = useState<string | null>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchOptions, setSearchOptions] = useState<CatalogArticleOption[]>([])
  const [articleSearch, setArticleSearch] = useState('')
  const [rows, setRows] = useState<PromotionArticleRow[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list')
  const [bulkPercent, setBulkPercent] = useState('10')
  const [bannerUrl, setBannerUrl] = useState<string | null>(null)
  const [pendingBanner, setPendingBanner] = useState<{ file: File; url: string } | null>(null)
  const [conflicts, setConflicts] = useState<PromotionConflict[] | null>(null)
  const [pendingBody, setPendingBody] = useState<UpsertPromotion | null>(null)
  const [form, setForm] = useState<FormState>({
    name: '',
    nameEn: '',
    showAsBanner: false,
    status: 1,
    isLimited: false,
    startDate: '',
    endDate: '',
  })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await listArticles({ page: 1, pageSize: 100 }, authFetch)
        if (cancelled) return
        const mapped = list.items.map((a) => ({ id: a.id, name: a.name, price: a.price ?? 0 }))
        setSearchOptions(mapped)
        if (!isNew && promoId) {
          const detail = await getPromotion(promoId, authFetch)
          if (cancelled) return
          setForm({
            name: detail.name,
            nameEn: detail.nameEn ?? '',
            showAsBanner: detail.showAsBanner,
            status: detail.status,
            isLimited: detail.isLimited,
            startDate: toLocalInput(detail.startDate),
            endDate: toLocalInput(detail.endDate),
          })
          const byId = new Map(mapped.map((a) => [a.id, a]))
          setRows(
            (detail.articles ?? []).map((a: AdminPromotionArticle) => ({
              articleId: a.articleId,
              name: byId.get(a.articleId)?.name ?? `#${a.articleId}`,
              originalPrice: byId.get(a.articleId)?.price ?? 0,
              discountType: a.discountType,
              value: a.value,
            })),
          )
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

  // Debounced article search via existing listArticles endpoint.
  useEffect(() => {
    let cancelled = false
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const list = await listArticles(
            { page: 1, pageSize: 24, search: articleSearch.trim() || undefined },
            authFetch,
          )
          if (cancelled) return
          setSearchOptions(list.items.map((a) => ({ id: a.id, name: a.name, price: a.price ?? 0 })))
        } catch {
          // Keep last options on search failure.
        }
      })()
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [articleSearch, authFetch])

  const selectedArticleIds = useMemo(() => new Set(rows.map((r) => r.articleId)), [rows])
  const availableSearch = useMemo(
    () => searchOptions.filter((a) => !selectedArticleIds.has(a.id)),
    [searchOptions, selectedArticleIds],
  )

  const summary = useMemo(() => {
    if (!rows.length) return { avgPercent: 0, totalSave: 0 }
    let original = 0
    let totalSave = 0
    for (const row of rows) {
      const priced = pricedFromRow(row.originalPrice, row.discountType, row.value)
      original += row.originalPrice
      totalSave += priced.amount
    }
    return { avgPercent: original ? (totalSave / original) * 100 : 0, totalSave }
  }, [rows])

  function buildPayload(extra?: Partial<UpsertPromotion>): UpsertPromotion {
    return {
      name: form.name,
      nameEn: form.nameEn,
      showAsBanner: form.showAsBanner,
      status: form.status,
      isLimited: form.isLimited,
      startDate: form.startDate,
      endDate: form.endDate,
      articles: rows.map((r) => ({
        articleId: r.articleId,
        discountType: r.discountType,
        value: r.value,
      })),
      ...extra,
    }
  }

  async function save(body: UpsertPromotion) {
    setSaving(true)
    setError(null)
    try {
      if (body.showAsBanner && !pendingBanner && !bannerUrl) {
        setError(t('errors.BannerImageRequired'))
        return
      }
      let bannerStagingId: string | null = null
      if (pendingBanner) {
        const staged = await stagePromotionBanner(pendingBanner.file, authFetch)
        bannerStagingId = staged.stagingId
      }
      const payload: UpsertPromotion = {
        ...body,
        nameEn: body.nameEn?.trim() || null,
        startDate: body.isLimited && body.startDate ? body.startDate : null,
        endDate: body.isLimited && body.endDate ? body.endDate : null,
        bannerStagingId,
      }
      if (isNew) {
        const created = await createPromotion(payload, authFetch)
        clearPendingBanner()
        navigate(`/admin/promotions/${created.id}`, { replace: true })
      } else if (promoId) {
        const updated = await updatePromotion(promoId, payload, authFetch)
        clearPendingBanner()
        setBannerUrl(updated.bannerUrl)
        setConflicts(null)
        setPendingBody(null)
      }
    } catch (err) {
      const e = err as {
        code?: string
        params?: { conflicts?: PromotionConflict[]; Conflicts?: PromotionConflict[] }
      }
      const list = e.params?.conflicts ?? e.params?.Conflicts
      if (e.code === 'PromotionConflict' && list?.length) {
        setConflicts(list)
        setPendingBody(body)
      } else if (fieldOfErrorCode(e.code) === 'name') {
        setNameError(duplicate.message('name'))
      } else {
        setError(t(`errors.${e.code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
      }
    } finally {
      setSaving(false)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      setNameError(t('errors.NameRequired'))
      return
    }
    if (rows.length === 0) {
      setError(t('errors.PromotionArticlesRequired'))
      return
    }
    await save(buildPayload())
  }

  async function resolveDeleteExisting() {
    if (!pendingBody) return
    await save({ ...pendingBody, resolveConflicts: 'DeleteExisting' })
  }

  function clearPendingBanner() {
    setPendingBanner((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return null
    })
  }

  function onBannerPicked(file: File) {
    setPendingBanner((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return { file, url: URL.createObjectURL(file) }
    })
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

  function addArticle(article: CatalogArticleOption) {
    const percent = clamp(Number(bulkPercent) || 10, 0, 100)
    setRows((list) => [
      ...list,
      {
        articleId: article.id,
        name: article.name,
        originalPrice: article.price,
        discountType: DISCOUNT_PERCENT,
        value: percent || 10,
      },
    ])
  }

  function removeRow(articleId: number) {
    setRows((list) => list.filter((r) => r.articleId !== articleId))
    setSelectedIds((ids) => ids.filter((id) => id !== articleId))
  }

  function setPercent(articleId: number, percentRaw: number) {
    setRows((list) =>
      list.map((r) =>
        r.articleId === articleId
          ? { ...r, discountType: DISCOUNT_PERCENT, value: clamp(percentRaw, 0, 100) }
          : r,
      ),
    )
  }

  function setFinalPrice(articleId: number, finalRaw: number) {
    setRows((list) =>
      list.map((r) => {
        if (r.articleId !== articleId) return r
        return {
          ...r,
          discountType: DISCOUNT_FIXED,
          value: clamp(finalRaw, 0, r.originalPrice),
        }
      }),
    )
  }

  function applyBulk() {
    const percent = clamp(Number(bulkPercent) || 10, 0, 100)
    setRows((list) =>
      list.map((r) =>
        selectedIds.includes(r.articleId) ? { ...r, discountType: DISCOUNT_PERCENT, value: percent || 10 } : r,
      ),
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <AdminPage
      back={{ to: '/admin/promotions', label: t('promotionsTitle') }}
      title={isNew ? t('createPromotion') : t('editPromotion')}
      narrow
      actions={
        !isNew ? (
          <Button type="button" variant="ghost" disabled={saving} onClick={() => void onSoftDelete()}>
            {t('deletePromotion')}
          </Button>
        ) : null
      }
    >
      <form className="catalog-form" onSubmit={(e) => void onSubmit(e)}>
        <CatalogFormCard title={t('promotionDetails')}>
          <PromotionDetailsCard
            name={form.name}
            nameEn={form.nameEn}
            status={form.status}
            nameError={nameError}
            translating={translating}
            translateNote={translateNote}
            onNameMkChange={(v) => {
              setNameError(null)
              setForm((f) => ({ ...f, name: v }))
            }}
            onNameEnChange={(v) => setForm((f) => ({ ...f, nameEn: v }))}
            onNameMkBlur={() => {
              void onMkBlur(form.name, form.nameEn, (v) => setForm((f) => ({ ...f, nameEn: v })))
              void duplicate.check('name', form.name, { excludeId: promoId }).then((msg) => msg && setNameError(msg))
            }}
            onStatusChange={(status) => setForm((f) => ({ ...f, status }))}
          />
        </CatalogFormCard>

        <CatalogFormCard title={t('scheduleAndBanner')}>
          <PromotionScheduleCard
            isLimited={form.isLimited}
            startDate={form.startDate}
            endDate={form.endDate}
            showAsBanner={form.showAsBanner}
            bannerUrl={bannerUrl}
            pendingBannerUrl={pendingBanner?.url ?? null}
            saving={saving}
            onLimitedChange={(v) => setForm((f) => ({ ...f, isLimited: v }))}
            onStartChange={(v) => setForm((f) => ({ ...f, startDate: v }))}
            onEndChange={(v) => setForm((f) => ({ ...f, endDate: v }))}
            onBannerChange={(v) => setForm((f) => ({ ...f, showAsBanner: v }))}
            onBannerPick={onBannerPicked}
            onDiscardBanner={clearPendingBanner}
          />
        </CatalogFormCard>

        <CatalogFormCard title={t('targetArticles')}>
          <TargetArticlesCard
            rows={rows}
            selectedIds={selectedIds}
            viewMode={viewMode}
            bulkPercent={bulkPercent}
            searchQuery={articleSearch}
            searchOptions={availableSearch}
            onSearchChange={setArticleSearch}
            onAdd={addArticle}
            onViewModeChange={setViewMode}
            onBulkPercentChange={setBulkPercent}
            onToggle={(articleId) =>
              setSelectedIds((ids) => (ids.includes(articleId) ? ids.filter((x) => x !== articleId) : [...ids, articleId]))
            }
            onToggleAll={() =>
              setSelectedIds((ids) => (ids.length === rows.length ? [] : rows.map((r) => r.articleId)))
            }
            onPercentChange={setPercent}
            onFinalChange={setFinalPrice}
            onRemove={removeRow}
            onApplyBulk={applyBulk}
            onRemoveSelected={() => {
              setRows((list) => list.filter((r) => !selectedIds.includes(r.articleId)))
              setSelectedIds([])
            }}
          />
        </CatalogFormCard>

        {error ? (
          <p role="alert" className="mb-4 text-sm text-[var(--color-danger)]">
            {error}
          </p>
        ) : null}

        <StickyFormBar
          summary={
            summary.avgPercent > 0 || rows.length > 0 ? (
              <>
                {t('promoSummaryPrefix')}{' '}
                <b className="font-semibold text-[var(--cf-ink)]">{summary.avgPercent.toFixed(1)}%</b>{' '}
                {t('promoSummaryMid')}{' '}
                <b className="font-semibold text-[var(--cf-ink)]">{fmt(summary.totalSave)}</b>
              </>
            ) : null
          }
          actions={
            <>
              <Button type="button" variant="secondary" disabled={saving} onClick={() => navigate('/admin/promotions')}>
                {t('cancelEdit')}
              </Button>
              <Button type="submit" disabled={saving || rows.length === 0 || !form.name.trim()}>
                {saving ? t('saving') : t('save')}
              </Button>
            </>
          }
        />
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
    </AdminPage>
  )
}
