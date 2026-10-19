import { useCallback, useState } from 'react'
import { useAuth } from '../../../lib/auth/AuthContext'
import { translateMkToEn } from '../api/adminCatalogApi'

/** Fills English only when empty; never overwrites typed EN. Fail-soft note when unavailable. */
export function useTranslateOnBlur() {
  const { authFetch } = useAuth()
  const [translating, setTranslating] = useState(false)
  const [translateNote, setTranslateNote] = useState<string | null>(null)

  const onMkBlur = useCallback(
    async (mk: string, en: string, setEn: (v: string) => void) => {
      if (!mk.trim() || en.trim()) {
        setTranslateNote(null)
        return
      }
      setTranslating(true)
      setTranslateNote(null)
      try {
        const res = await translateMkToEn(mk.trim(), authFetch)
        if (res.available && res.translatedText) {
          setEn(res.translatedText)
        } else {
          setTranslateNote('translateUnavailable')
        }
      } catch {
        setTranslateNote('translateUnavailable')
      } finally {
        setTranslating(false)
      }
    },
    [authFetch],
  )

  return { onMkBlur, translating, translateNote, clearTranslateNote: () => setTranslateNote(null) }
}
