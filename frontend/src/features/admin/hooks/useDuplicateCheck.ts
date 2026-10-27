import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../lib/auth/AuthContext'
import { checkValueExists, type UniqueCheckResource } from '../api/adminCatalogApi'

export type UniqueField = 'name' | 'slug' | 'sku'

/** API error codes that belong to one input, so the message can sit under that input. */
const CODE_TO_FIELD: Record<string, UniqueField> = {
  NameAlreadyExists: 'name',
  SlugAlreadyExists: 'slug',
  SkuAlreadyExists: 'sku',
}

export const errorCodeOf = (err: unknown) => (err as { code?: string } | null)?.code

/** The input an API error code belongs to (null for errors that are not about one input). */
export const fieldOfErrorCode = (code: string | undefined): UniqueField | null => (code ? (CODE_TO_FIELD[code] ?? null) : null)

/**
 * Inline duplicate checks. `check` asks the optional `/exists` endpoint (on blur) and returns the
 * message to show, or null when the value is free or the API has no such endpoint.
 * Saving still surfaces NameAlreadyExists / SlugAlreadyExists / SkuAlreadyExists from the API.
 */
export function useDuplicateCheck(resource: UniqueCheckResource) {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()

  const message = useCallback(
    (field: UniqueField) =>
      t(field === 'name' ? 'errors.NameAlreadyExists' : field === 'slug' ? 'errors.SlugAlreadyExists' : 'errors.SkuAlreadyExists'),
    [t],
  )

  const check = useCallback(
    async (
      field: UniqueField,
      value: string,
      scope: { excludeId?: number | null; parentId?: number | null } = {},
    ): Promise<string | null> => {
      const trimmed = value.trim()
      if (!trimmed) return null
      const exists = await checkValueExists(resource, { field, value: trimmed, ...scope }, authFetch)
      return exists ? message(field) : null
    },
    [authFetch, message, resource],
  )

  return { check, message }
}
