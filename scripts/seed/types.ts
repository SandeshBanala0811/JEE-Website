export interface FormulaSeed {
  /** Exact chapter name — must match the provided chapter list verbatim */
  chapter: string
  /** Short human title, e.g. "Time period of a simple pendulum" */
  title: string
  /** KaTeX-renderable LaTeX (String.raw template). Multiple related equations -> use \begin{aligned}...\end{aligned} */
  latex: string
  /** Plain-English conditions, special cases, units or key caveat (no LaTeX markup) */
  notes?: string
  /** Comma-searchable tags */
  tags?: string[]
  /** formula (default) | constant | reaction | fact */
  kind?: 'formula' | 'constant' | 'reaction' | 'fact'
}
