import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  cartesianCombos,
  type CombinationDraft,
  type NamedOption,
} from './articleFormTypes'

function Dot({ hex }: { hex?: string | null }) {
  if (!hex) return null
  return <i className="af-dot" style={{ background: hex }} aria-hidden="true" />
}

function toggleIn<T>(a: T[], id: T): T[] {
  return a.includes(id) ? a.filter((x) => x !== id) : [...a, id]
}

function ColumnPick({
  title,
  options,
  value,
  onChange,
  allowNone,
  noneLabel,
  emptyHint,
  swatch,
}: {
  title: string
  options: NamedOption[]
  value: (number | null)[]
  onChange: (next: (number | null)[]) => void
  allowNone: boolean
  noneLabel: string
  emptyHint: string
  swatch?: boolean
}) {
  const { t } = useTranslation('admin')
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const base: { id: number | null; name: string; hexCode?: string | null }[] = [
      ...(allowNone ? [{ id: null as number | null, name: noneLabel }] : []),
      ...options.map((o) => ({ id: o.id as number | null, name: o.name, hexCode: o.hexCode })),
    ]
    const qq = q.trim().toLowerCase()
    return qq ? base.filter((r) => r.name.toLowerCase().includes(qq)) : base
  }, [options, q, allowNone, noneLabel])

  return (
    <div className="af-col3">
      <h5>
        {title}
        <span>{value.length || ''}</span>
      </h5>
      <input
        className="af-inp"
        placeholder={t('comboSearch')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={t('comboSearch')}
      />
      <div className="af-pl">
        {options.length === 0 ? (
          <div className="af-empty">{emptyHint}</div>
        ) : (
          rows.map((o) => (
            <label key={String(o.id)} className="af-ck">
              <input
                type="checkbox"
                className="af-check"
                checked={value.some((v) => v === o.id)}
                onChange={() => onChange(toggleIn(value, o.id))}
              />
              {swatch ? <Dot hex={o.hexCode} /> : null}
              {o.name}
            </label>
          ))
        )}
      </div>
    </div>
  )
}

/**
 * Article-level combination editor: multi-select axes → Done generates/diffs variants.
 */
export function CombinationSection({
  combinations,
  fabricMaterials,
  fabrics,
  colors,
  variantCounts,
  disabled,
  onChange,
  onApply,
  onAdd,
  onRemove,
  renderVariants,
  orphanVariants,
}: {
  combinations: CombinationDraft[]
  fabricMaterials: NamedOption[]
  fabrics: NamedOption[]
  colors: NamedOption[]
  variantCounts: Record<string, number>
  disabled?: boolean
  onChange: (id: string, patch: Partial<CombinationDraft>) => void
  onApply: (id: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
  renderVariants: (combinationId: string) => ReactNode
  orphanVariants?: ReactNode
}) {
  const { t } = useTranslation('admin')
  const showFabricMaterial = fabricMaterials.length > 0
  const showFabric = fabrics.length > 0
  const showColor = colors.length > 0

  return (
    <section className="af-card">
      <div className="af-ct">
        <div>
          <h2>{t('combinations')}</h2>
          <p>{t('combinationsHint')}</p>
        </div>
      </div>

      {!showFabricMaterial && !showFabric && !showColor ? (
        <p className="af-none" style={{ marginBottom: 14 }}>
          {t('comboNoOptions')}
        </p>
      ) : null}

      {combinations.map((combo, index) => (
        <CombinationCard
          key={combo.id}
          index={index}
          draft={combo}
          fabricMaterials={fabricMaterials}
          fabrics={fabrics}
          colors={colors}
          showFabricMaterial={showFabricMaterial}
          showFabric={showFabric}
          showColor={showColor}
          variantCount={variantCounts[combo.id] ?? 0}
          disabled={disabled}
          onChange={(patch) => onChange(combo.id, patch)}
          onApply={() => onApply(combo.id)}
          onRemove={() => onRemove(combo.id)}
          variants={renderVariants(combo.id)}
        />
      ))}

      {orphanVariants ? (
        <div className="af-combo" style={{ padding: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 650, margin: '0 0 6px' }}>{t('orphanVariants')}</h3>
          <p className="af-hint" style={{ marginTop: 0, marginBottom: 12 }}>
            {t('orphanVariantsHint')}
          </p>
          {orphanVariants}
        </div>
      ) : null}

      <button type="button" className="af-btn" disabled={disabled} onClick={onAdd}>
        {t('addCombination')}
      </button>
    </section>
  )
}

function CombinationCard({
  index,
  draft,
  fabricMaterials,
  fabrics,
  colors,
  showFabricMaterial,
  showFabric,
  showColor,
  variantCount,
  disabled,
  onChange,
  onApply,
  onRemove,
  variants,
}: {
  index: number
  draft: CombinationDraft
  fabricMaterials: NamedOption[]
  fabrics: NamedOption[]
  colors: NamedOption[]
  showFabricMaterial: boolean
  showFabric: boolean
  showColor: boolean
  variantCount: number
  disabled?: boolean
  onChange: (patch: Partial<CombinationDraft>) => void
  onApply: () => void
  onRemove: () => void
  variants: ReactNode
}) {
  const { t } = useTranslation('admin')
  const [editing, setEditing] = useState(!draft.applied)
  const [variantsOpen, setVariantsOpen] = useState(true)

  // Filter combo selections to options still present in the article pool.
  const fmIds = draft.fabricMaterialIds.filter((id) => id == null || fabricMaterials.some((o) => o.id === id))
  const fabIds = draft.fabricIds.filter((id) => id == null || fabrics.some((o) => o.id === id))
  const colIds = draft.colorIds.filter((id) => id == null || colors.some((o) => o.id === id))

  const products = useMemo(
    () =>
      cartesianCombos(fmIds, fabIds, colIds, {
        showFabricMaterial,
        showFabric,
        showColor,
      }),
    [fmIds, fabIds, colIds, showFabricMaterial, showFabric, showColor],
  )
  const canApply = products.length > 0
  const previewCount = products.length

  // Always show three columns like the reference; empty pool → empty-state message.
  const cols = (
    <div className="af-cols">
      <ColumnPick
        title={t('fabricMaterialsTitle')}
        options={fabricMaterials}
        value={fmIds}
        allowNone
        noneLabel={t('comboNone')}
        emptyHint={t('comboAddOptionsFirst')}
        onChange={(fabricMaterialIds) => onChange({ fabricMaterialIds })}
      />
      <ColumnPick
        title={t('fabricColorsTitle')}
        options={fabrics}
        value={fabIds}
        allowNone
        noneLabel={t('comboNone')}
        emptyHint={t('comboAddOptionsFirst')}
        onChange={(fabricIds) => onChange({ fabricIds })}
        swatch
      />
      <ColumnPick
        title={t('colorsTitle')}
        options={colors}
        value={colIds}
        allowNone={false}
        noneLabel={t('comboNone')}
        emptyHint={t('comboAddOptionsFirst')}
        onChange={(colorIds) => onChange({ colorIds })}
        swatch
      />
    </div>
  )

  return (
    <div className="af-combo">
      <div className="af-ch">
        <span className="af-no">{index + 1}</span>
        <input
          className="af-name"
          placeholder={t('combinationNameOptional')}
          value={draft.name}
          disabled={disabled}
          onChange={(e) => onChange({ name: e.target.value })}
          aria-label={t('combinationName')}
        />
        {draft.applied && !editing ? (
          <button type="button" className="af-btn t" disabled={disabled} onClick={() => setEditing(true)}>
            {t('editCombination')}
          </button>
        ) : null}
        <button type="button" className="af-btn t r" disabled={disabled} onClick={onRemove}>
          {t('removeCombination')}
        </button>
      </div>

      <div className="af-cb">
        {editing || !draft.applied ? (
          <>
            {cols}
            <div className="af-cf">
              <span className="af-err">{canApply ? '' : t('comboPickAtLeastOne')}</span>
              <button
                type="button"
                className="af-btn dark"
                disabled={!canApply || disabled}
                onClick={() => {
                  onApply()
                  setEditing(false)
                  setVariantsOpen(true)
                }}
              >
                {canApply ? t('comboDoneWithCount', { count: previewCount }) : t('comboDone')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="af-meta">
              {fmIds.map((id) => {
                if (id == null) return <span className="af-chip" key="fm-none">{t('comboNone')}</span>
                const o = fabricMaterials.find((x) => x.id === id)
                return o ? (
                  <span className="af-chip" key={`fm-${id}`}>
                    {o.name}
                  </span>
                ) : null
              })}
              {fabIds.map((id) => {
                if (id == null) return <span className="af-chip" key="fab-none">{t('comboNone')}</span>
                const o = fabrics.find((x) => x.id === id)
                return o ? (
                  <span className="af-chip" key={`fab-${id}`}>
                    <Dot hex={o.hexCode} />
                    {o.name}
                  </span>
                ) : null
              })}
              {colIds.map((id) => {
                if (id == null) return null
                const o = colors.find((x) => x.id === id)
                return o ? (
                  <span className="af-chip" key={`co-${id}`}>
                    <Dot hex={o.hexCode} />
                    {o.name}
                  </span>
                ) : null
              })}
            </div>
            <button
              type="button"
              className="af-vt"
              aria-expanded={variantsOpen}
              disabled={disabled}
              onClick={() => setVariantsOpen((o) => !o)}
            >
              {t('combinationVariants', { count: variantCount })}
              <span aria-hidden="true">⌄</span>
            </button>
            {variantsOpen ? <div>{variants}</div> : null}
          </>
        )}
      </div>
    </div>
  )
}
