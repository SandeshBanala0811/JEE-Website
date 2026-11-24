'use client'

import { useMemo } from 'react'
import katex from 'katex'
import 'katex/contrib/mhchem'
import 'katex/dist/katex.min.css'

export function Latex({
  tex,
  display = true,
  className,
}: {
  tex: string
  display?: boolean
  className?: string
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        trust: true,
        strict: false,
        output: 'html',
      })
    } catch {
      const esc = tex.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      return `<span>${esc}</span>`
    }
  }, [tex, display])

  return (
    <span
      className={className}
      // KaTeX output is sanitized by construction (no raw user HTML) — only our curated seed LaTeX flows through.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
