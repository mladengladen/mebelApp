import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'

/** Brand statement and the home search, which opens the catalog filtered by the query. */
export function HomeIntro() {
  const { t } = useTranslation('home')
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  function onSearch(e: FormEvent) {
    e.preventDefault()
    const q = search.trim()
    navigate(q ? `/articles?search=${encodeURIComponent(q)}` : '/articles')
  }

  return (
    <section aria-labelledby="home-intro-title" className="container-page py-[var(--section-y)]">
      <div className="mx-auto max-w-4xl text-center">
        <h2 id="home-intro-title" className="eyebrow text-[var(--color-text-muted)]">
          {t('introEyebrow')}
        </h2>
        <p className="display-heading mt-8 text-[length:var(--text-3xl)] text-[var(--color-text-soft)]">{t('introStatement')}</p>

        <form onSubmit={onSearch} role="search" className="mx-auto mt-14 max-w-xl">
          <label htmlFor="home-search" className="eyebrow block text-left text-[var(--color-text-muted)]">
            {t('searchLabel')}
          </label>
          <div className="mt-3 flex items-center border-b border-[var(--color-text)] transition-colors focus-within:border-[var(--color-accent)]">
            <input
              id="home-search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="min-h-14 flex-1 bg-transparent font-display text-[1.5rem] text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-muted)] focus-visible:outline-none"
            />
            <button
              type="submit"
              aria-label={t('searchSubmit')}
              className="inline-flex size-12 items-center justify-center text-[var(--color-text)] transition-transform duration-[var(--duration-normal)] hover:translate-x-1"
            >
              <Icon name="arrowRight" size={22} />
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
