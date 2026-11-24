// Gyaan Sutra Mathematics booklet — expansion (combines parts 1-3)
import type { FormulaSeed } from './types'
import { mathB1 } from './math-b1'
import { mathB2 } from './math-b2'
import { mathB3 } from './math-b3'

export const mathBooklet: FormulaSeed[] = [...mathB1, ...mathB2, ...mathB3]
