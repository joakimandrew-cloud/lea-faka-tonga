import { useCallback, useSyncExternalStore } from 'react'

const serverSnapshot = () => false

export function useMediaQuery(query) {
  const subscribe = useCallback(onChange => {
    const media = window.matchMedia(query)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])
  const snapshot = useCallback(() => window.matchMedia(query).matches, [query])
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}
