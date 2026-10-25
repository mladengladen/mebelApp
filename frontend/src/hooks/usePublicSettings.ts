import { useEffect, useState } from 'react'
import { getPublicSettings, type PublicSettings } from '../lib/api/publicSettingsApi'

export function usePublicSettings(): PublicSettings | null {
  const [settings, setSettings] = useState<PublicSettings | null>(null)

  useEffect(() => {
    let cancelled = false
    void getPublicSettings().then((s) => {
      if (!cancelled) setSettings(s)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return settings
}
