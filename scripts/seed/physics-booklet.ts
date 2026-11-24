// Gyaan Sutra Physics booklet — expansion (combines parts 1-3)
import type { FormulaSeed } from './types'
import { physicsB1 } from './physics-b1'
import { physicsB2 } from './physics-b2'
import { physicsB3 } from './physics-b3'

export const physicsBooklet: FormulaSeed[] = [...physicsB1, ...physicsB2, ...physicsB3]
