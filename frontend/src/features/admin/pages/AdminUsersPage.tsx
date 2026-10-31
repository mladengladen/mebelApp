import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Icon } from '../../../components/ui/Icon'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Select } from '../../../components/ui/Select'
import { Spinner } from '../../../components/ui/Spinner'
import { Toast, type ToastMessage } from '../../../components/ui/Toast'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatStoreDate } from '../../../lib/formatStoreDateTime'
import {
  listAdminUsers,
  setAdminUserActive,
  setAdminUserOrderingBlocked,
  softDeleteAdminUser,
  type AdminUserListItem,
} from '../api/adminUsersApi'
import { AdminPage } from '../components/AdminPage'
import { AdminTableCard } from '../components/AdminTableCard'
import { Avatar } from '../components/Avatar'
import { StatusPill } from '../components/StatusPill'
import { StatusSwitch } from '../components/StatusSwitch'
import '../components/adminOps.css'

const PAGE_SIZE = 24

export function AdminUsersPage() {
  const { t, i18n } = useTranslation('admin')
  const { authFetch, user: me } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [role, setRole] = useState('')
  const [isActive, setIsActive] = useState('')
  const [isOrderingBlocked, setIsOrderingBlocked] = useState('')
  const [page, setPage] = useState(1)

  const [items, setItems] = useState<AdminUserListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [deleteUser, setDeleteUser] = useState<AdminUserListItem | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastTimer = useRef<number | null>(null)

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
    const id = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(id)
  }, [search])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listAdminUsers(
          {
            search: debouncedSearch || undefined,
            role: role || undefined,
            isActive: isActive || undefined,
            isOrderingBlocked: isOrderingBlocked || undefined,
            page,
            pageSize: PAGE_SIZE,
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
  }, [debouncedSearch, role, isActive, isOrderingBlocked, page, authFetch, t])

  function clearFilters() {
    setSearch('')
    setDebouncedSearch('')
    setRole('')
    setIsActive('')
    setIsOrderingBlocked('')
    setPage(1)
  }

  async function onToggleActive(user: AdminUserListItem, next: boolean) {
    if (me?.id === user.id) return
    const prev = user.isActive
    setItems((list) => list.map((u) => (u.id === user.id ? { ...u, isActive: next } : u)))
    setBusyId(user.id)
    try {
      await setAdminUserActive(user.id, next, authFetch)
    } catch {
      setItems((list) => list.map((u) => (u.id === user.id ? { ...u, isActive: prev } : u)))
      showToast({ kind: 'error', text: t('errors.userActiveToggleFailed') })
    } finally {
      setBusyId(null)
    }
  }

  async function onToggleOrdering(user: AdminUserListItem, blocked: boolean) {
    if (me?.id === user.id) return
    const prev = user.isOrderingBlocked
    setItems((list) => list.map((u) => (u.id === user.id ? { ...u, isOrderingBlocked: blocked } : u)))
    setBusyId(user.id)
    try {
      await setAdminUserOrderingBlocked(user.id, blocked, authFetch)
    } catch {
      setItems((list) => list.map((u) => (u.id === user.id ? { ...u, isOrderingBlocked: prev } : u)))
      showToast({ kind: 'error', text: t('errors.userOrderingToggleFailed') })
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!deleteUser) return
    const user = deleteUser
    setBusyId(user.id)
    try {
      await softDeleteAdminUser(user.id, authFetch)
      setItems((prev) => prev.filter((u) => u.id !== user.id))
      setTotal((n) => Math.max(0, n - 1))
      setDeleteUser(null)
    } catch (err) {
      const code = (err as { code?: string }).code
      showToast({
        kind: 'error',
        text: t(`errors.${code ?? 'userDeleteFailed'}`, { defaultValue: t('errors.userDeleteFailed') }),
      })
      setDeleteUser(null)
    } finally {
      setBusyId(null)
    }
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <AdminPage title={t('usersTitle')} description={t('usersHint')}>
      <div className="admin-ops space-y-4">
        <div className="admin-filter-row">
          <label className="admin-filter-row__field admin-filter-row__field--grow">
            <span>{t('userSearch')}</span>
            <Input
              className="admin-filter-row__control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('userSearchHint')}
            />
          </label>
          <label className="admin-filter-row__field">
            <span>{t('userRole')}</span>
            <Select
              className="admin-filter-row__control"
              value={role}
              onChange={(e) => {
                setRole(e.target.value)
                setPage(1)
              }}
            >
              <option value="">{t('filterAny')}</option>
              <option value="1">{t('roleCustomer')}</option>
              <option value="2">{t('roleAdmin')}</option>
            </Select>
          </label>
          <label className="admin-filter-row__field">
            <span>{t('userActive')}</span>
            <Select
              className="admin-filter-row__control"
              value={isActive}
              onChange={(e) => {
                setIsActive(e.target.value)
                setPage(1)
              }}
            >
              <option value="">{t('filterAny')}</option>
              <option value="true">{t('userActiveYes')}</option>
              <option value="false">{t('userActiveNo')}</option>
            </Select>
          </label>
          <label className="admin-filter-row__field">
            <span>{t('userOrdering')}</span>
            <Select
              className="admin-filter-row__control"
              value={isOrderingBlocked}
              onChange={(e) => {
                setIsOrderingBlocked(e.target.value)
                setPage(1)
              }}
            >
              <option value="">{t('filterAny')}</option>
              <option value="false">{t('userOrderingAllowed')}</option>
              <option value="true">{t('userOrderingBlockedShort')}</option>
            </Select>
          </label>
          <div className="admin-filter-row__actions">
            <Button type="button" variant="secondary" className="h-11" onClick={clearFilters}>
              {t('clearFilters')}
            </Button>
          </div>
        </div>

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
            <p className="admin-summary">{t('usersSummary', { count: total })}</p>
            <AdminTableCard>
              <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                    <th className="px-4 py-3 font-medium">{t('userColumn')}</th>
                    <th className="px-4 py-3 font-medium">{t('userRole')}</th>
                    <th className="px-4 py-3 font-medium">{t('userActive')}</th>
                    <th className="px-4 py-3 font-medium">{t('userOrdering')}</th>
                    <th className="px-4 py-3 font-medium">{t('userJoined')}</th>
                    <th className="px-4 py-3 font-medium">
                      <span className="sr-only">{t('userActions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((u) => {
                    const isSelf = me?.id === u.id
                    const fullName = `${u.firstName} ${u.lastName}`.trim()
                    const busy = busyId === u.id
                    return (
                      <tr key={u.id} className="border-b border-[var(--color-border)] last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={fullName || u.email} />
                            <div className="min-w-0">
                              <p className="font-semibold text-[var(--color-text)]">{fullName || '—'}</p>
                              <p className="truncate text-sm text-[var(--color-text-muted)]">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={u.role === 2 ? 'ink' : 'grey'}>
                            {u.role === 2 ? t('roleAdmin') : t('roleCustomer')}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3">
                          <span title={isSelf ? t('cannotModifySelf') : undefined}>
                            <StatusSwitch
                              checked={u.isActive}
                              disabled={isSelf || busy}
                              ariaLabel={t('userActive')}
                              activeLabel={t('userActiveYes')}
                              inactiveLabel={t('userActiveNo')}
                              onChange={(next) => void onToggleActive(u, next)}
                            />
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span title={isSelf ? t('cannotModifySelf') : undefined}>
                            <StatusSwitch
                              checked={!u.isOrderingBlocked}
                              disabled={isSelf || busy}
                              ariaLabel={t('userOrdering')}
                              activeLabel={t('userOrderingAllowed')}
                              inactiveLabel={t('userOrderingBlockedShort')}
                              onChange={(allowed) => void onToggleOrdering(u, !allowed)}
                            />
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-muted)] tabular-nums">
                          {formatStoreDate(u.createdAt, locale)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            className="admin-delete-btn"
                            disabled={isSelf || busy}
                            title={isSelf ? t('cannotModifySelf') : t('deleteUser')}
                            aria-label={t('deleteUser')}
                            onClick={() => setDeleteUser(u)}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </AdminTableCard>

            {pages > 1 ? (
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  {t('prevPage')}
                </Button>
                <span className="text-sm text-[var(--color-text-muted)]">
                  {page} / {pages}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t('nextPage')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>

      <Modal
        open={deleteUser != null}
        title={t('confirmDeleteUserTitle')}
        onClose={() => setDeleteUser(null)}
      >
        {deleteUser ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('confirmDeleteUserBody', { email: deleteUser.email })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={busyId != null} onClick={() => void confirmDelete()}>
                {t('confirmAction')}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setDeleteUser(null)}>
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
