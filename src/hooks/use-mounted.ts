'use client'

import { useEffect, useState } from 'react'

/**
 * Returns true after the component has mounted on the client.
 *
 * Used to keep data-conditional chrome (exam countdown widgets) out of the
 * hydration-critical tree: server HTML and the first client render agree
 * (both render nothing), and the widget appears right after mount with the
 * already-hydrated profile data — one frame, no fetch, no layout shift
 * warnings.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}
