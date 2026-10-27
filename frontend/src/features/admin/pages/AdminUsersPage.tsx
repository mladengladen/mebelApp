import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import {
  listAdminUsers,
  setAdminUserActive,
  setAdminUserOrderingBlocked,
  softDeleteAdminUser,
  type AdminUserListItem,
} from '../api/adminUsersApi'

type ConfirmAction =
  | { type: 'block'; user: AdminUserListItem }
  | { type: 'unblock'; user: AdminUserListItem }
  | { type: 'enable'; user: AdminUserListItem }
  | { type: 'disable'; user: AdminUserListItem }
  | { type: 'delete'; user: AdminUserListItem }

export function AdminUsersPage() {
  const { t, i18n } = useTranslation('admin')
  const { authFetch, user: me } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [isActive, setIsActive] = useState('')
  const [isOrderingBlocked, setIsOrderingBlocked] = useState('')
  const [applied, setApplied] = useState({
    search: '',
    role: '',
    isActive: '',
    isOrderingBlocked: '',
    page: 1,
  })
  const [items, setItems] = useState<AdminUserListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listAdminUsers(
          {
            search: applied.search || undefined,
            role: applied.role || undefined,
            isActive: applied.isActive || undefined,
            isOrderingBlocked: applied.isOrderingBlocked || undefined,
            page: applied.page,
            pageSize: 24,
          },
          authFetch,
        )
        if (!cancelled) {
          setItems(res.items)
          setTotal(res.totalCount)
          setError(null)
        }
      } catch {
        if (!cancelled) setError(t('errors.usersLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [applied, authFetch, t])

  function onApply(e: FormEvent) {
    e.preventDefault()
    setApplied({
      search: search.trim(),
      role,
      isActive,
      isOrderingBlocked,
      page: 1,
    })
  }

  function replaceItem(updated: AdminUserListItem) {
    setItems((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
  }

  async function runConfirm() {
    if (!confirm) return
    const { user, type } = confirm
    setBusyId(user.id)
    setError(null)
    try {
      if (type === 'delete') {
        await softDeleteAdminUser(user.id, authFetch)
        setItems((prev) => prev.filter((u) => u.id !== user.id))
        setTotal((n) => Math.max(0, n - 1))
      } else if (type === 'block' || type === 'unblock') {
        replaceItem(await setAdminUserOrderingBlocked(user.id, type === 'block', authFetch))
      } else {
        replaceItem(await setAdminUserActive(user.id, type === 'enable', authFetch))
      }
      setConfirm(null)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
      setConfirm(null)
    } finally {
      setBusyId(null)
    }
  }

  const pages = Math.max(1, Math.ceil(total / 24))
  const roleLabel = (r: number) => (r === 2 ? t('roleAdmin') : t('roleCustomer'))

  function confirmTitle(action: ConfirmAction): string {
    switch (action.type) {
      case 'block':
        return t('confirmBlockOrderingTitle')
      case 'unblock':
        return t('confirmUnblockOrderingTitle')
      case 'enable':
        return t('confirmEnableUserTitle')
      case 'disable':
        return t('confirmDisableUserTitle')
      case 'delete':
        return t('confirmDeleteUserTitle')
    }
  }

  function confirmBody(action: ConfirmAction): string {
    switch (action.type) {
      case 'block':
        return t('confirmBlockOrderingBody', { email: action.user.email })
      case 'unblock':
        return t('confirmUnblockOrderingBody', { email: action.user.email })
      case 'enable':
        return t('confirmEnableUserBody', { email: action.user.email })
      case 'disable':
        return t('confirmDisableUserBody', { email: action.user.email })
      case 'delete':
        return t('confirmDeleteUserBody', { email: action.user.email })
    }
  }

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('usersTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('usersHint')}</p>
      </div>

      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={onApply}>
        <label className="block space-y-1 text-sm sm:col-span-2">
          <span>{t('userSearch')}</span>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('userSearchHint')}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('userRole')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="">{t('filterAny')}</option>
            <option value="1">{t('roleCustomer')}</option>
            <option value="2">{t('roleAdmin')}</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('userActive')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={isActive}
            onChange={(e) => setIsActive(e.target.value)}
          >
            <option value="">{t('filterAny')}</option>
            <option value="true">{t('userActiveYes')}</option>
            <option value="false">{t('userActiveNo')}</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('orderingBlocked')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={isOrderingBlocked}
            onChange={(e) => setIsOrderingBlocked(e.target.value)}
          >
            <option value="">{t('filterAny')}</option>
            <option value="true">{t('orderingBlockedYes')}</option>
            <option value="false">{t('orderingBlockedNo')}</option>
          </select>
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit">{t('applyFilters')}</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSearch('')
              setRole('')
              setIsActive('')
              setIsOrderingBlocked('')
              setApplied({ search: '', role: '', isActive: '', isOrderingBlocked: '', page: 1 })
            }}
          >
            {t('clearFilters')}
          </Button>
        </div>
      </form>

      {error ? (
        <p className="text-sm text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState title={t('usersEmpty')} description={t('usersEmptyHint')} />
      ) : (
        <>
          <p className="text-sm text-[var(--color-text-muted)]">
            {t('usersCount', { count: total })}
          </p>

          <ul className="grid gap-3 md:hidden">
            {items.map((u) => {
              const isSelf = me?.id === u.id
              return (
                <li key={u.id} className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {u.firstName} {u.lastName}
                      </p>
                      <p className="text-sm text-[var(--color-text-muted)]">{u.email}</p>
                      <p className="mt-1 text-sm">{roleLabel(u.role)}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {formatStoreDateTime(u.createdAt, locale)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {!u.isActive ? <Badge>{t('badgeInactive')}</Badge> : null}
                      {u.isOrderingBlocked ? (
                        <Badge className="bg-[var(--color-danger)]/10 text-[var(--color-danger)]">
                          {t('badgeOrderingBlocked')}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  {!isSelf ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busyId === u.id}
                        onClick={() =>
                          setConfirm({ type: u.isOrderingBlocked ? 'unblock' : 'block', user: u })
                        }
                      >
                        {u.isOrderingBlocked ? t('unblockOrdering') : t('blockOrdering')}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busyId === u.id}
                        onClick={() => setConfirm({ type: u.isActive ? 'disable' : 'enable', user: u })}
                      >
                        {u.isActive ? t('disableUser') : t('enableUser')}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busyId === u.id}
                        onClick={() => setConfirm({ type: 'delete', user: u })}
                      >
                        {t('deleteUser')}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--color-text-muted)]">{t('usersSelfHint')}</p>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                  <th className="px-3 py-2 font-medium">{t('userName')}</th>
                  <th className="px-3 py-2 font-medium">{t('userEmail')}</th>
                  <th className="px-3 py-2 font-medium">{t('userRole')}</th>
                  <th className="px-3 py-2 font-medium">{t('userStatus')}</th>
                  <th className="px-3 py-2 font-medium">{t('fromDate')}</th>
                  <th className="px-3 py-2 font-medium">
                    <span className="sr-only">{t('userActions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => {
                  const isSelf = me?.id === u.id
                  return (
                    <tr key={u.id} className="border-b border-[var(--color-border)]">
                      <td className="px-3 py-3 font-medium">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="px-3 py-3">{u.email}</td>
                      <td className="px-3 py-3">{roleLabel(u.role)}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {!u.isActive ? <Badge>{t('badgeInactive')}</Badge> : <Badge>{t('badgeActive')}</Badge>}
                          {u.isOrderingBlocked ? (
                            <Badge className="bg-[var(--color-danger)]/10 text-[var(--color-danger)]">
                              {t('badgeOrderingBlocked')}
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[var(--color-text-muted)]">
                        {formatStoreDateTime(u.createdAt, locale)}
                      </td>
                      <td className="px-3 py-3">
                        {isSelf ? (
                          <span className="text-[var(--color-text-muted)]">{t('usersSelfHint')}</span>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={busyId === u.id}
                              onClick={() =>
                                setConfirm({
                                  type: u.isOrderingBlocked ? 'unblock' : 'block',
                                  user: u,
                                })
                              }
                            >
                              {u.isOrderingBlocked ? t('unblockOrdering') : t('blockOrdering')}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={busyId === u.id}
                              onClick={() =>
                                setConfirm({ type: u.isActive ? 'disable' : 'enable', user: u })
                              }
                            >
                              {u.isActive ? t('disableUser') : t('enableUser')}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={busyId === u.id}
                              onClick={() => setConfirm({ type: 'delete', user: u })}
                            >
                              {t('deleteUser')}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="secondary"
              disabled={applied.page <= 1}
              onClick={() => setApplied((a) => ({ ...a, page: a.page - 1 }))}
            >
              {t('prevPage')}
            </Button>
            <span className="text-sm text-[var(--color-text-muted)]">
              {applied.page} / {pages}
            </span>
            <Button
              type="button"
              variant="secondary"
              disabled={applied.page >= pages}
              onClick={() => setApplied((a) => ({ ...a, page: a.page + 1 }))}
            >
              {t('nextPage')}
            </Button>
          </div>
        </>
      )}

      <Modal
        open={confirm != null}
        title={confirm ? confirmTitle(confirm) : ''}
        onClose={() => setConfirm(null)}
      >
        {confirm ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-muted)]">{confirmBody(confirm)}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={busyId != null} onClick={() => void runConfirm()}>
                {t('confirmAction')}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
                {t('cancelEdit')}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
