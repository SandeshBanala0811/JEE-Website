// Gyaan Sutra Chemistry booklet — expansion (combines parts 1-3)
import type { FormulaSeed } from './types'
import { chemistryB1 } from './chemistry-b1'
import { chemistryB2 } from './chemistry-b2'
import { chemistryB3 } from './chemistry-b3'

export const chemistryBooklet: FormulaSeed[] = [...chemistryB1, ...chemistryB2, ...chemistryB3]
