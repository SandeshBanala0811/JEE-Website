'use client'

import { useEffect } from 'react'

/**
 * Root-level error boundary (last resort — replaces the whole document).
 * The (app)/error.tsx boundary handles normal route failures; this one only
 * fires when the root layout itself fails. Kept inline-styled because global
 * CSS is not guaranteed to be available in this context.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[global-error]', error)
  }, [error])

  return (
    <html lang="en" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#09090b',
          color: '#fafafa',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center', padding: 24, maxWidth: 420 }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 8px' }}>ApexJEE hit an error</h1>
          <p style={{ fontSize: 13, color: '#a1a1aa', lineHeight: 1.6, margin: '0 0 16px' }}>
            The app failed to boot this request. Reload the page — your data is stored safely in
            the database and nothing was lost.
          </p>
          {error?.digest ? (
            <p style={{ fontSize: 10, color: '#52525b', fontFamily: 'monospace', margin: '0 0 16px' }}>
              digest: {error.digest}
            </p>
          ) : null}
          <button
            onClick={reset}
            style={{
              padding: '8px 16px',
              fontSize: 13,
              borderRadius: 8,
              border: '1px solid #3f3f46',
              background: '#18181b',
              color: '#fafafa',
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
