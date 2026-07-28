declare module "*.grammar" {
  import type {LRParser} from "@lezer/lr"

  export const parser: LRParser
}

declare module "*.grammar.terms" {
  export const ChordPostEvent: number
  export const ChordRepeatName: number
  export const MultiRest: number
  export const PitchName: number
  export const Rest: number
  export const SchemeAtom: number
  export const SchemeBlockComment: number
  export const SchemeNumber: number
  export const Skip: number
}
