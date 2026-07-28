import {ExternalTokenizer} from "@lezer/lr"
import {
  ChordPostEvent,
  ChordRepeatName,
  MultiRest,
  PitchName,
  Rest,
  SchemeAtom,
  SchemeBlockComment,
  SchemeNumber,
  Skip,
} from "./syntax.grammar.terms"

const delimiter = /[\s()[\]{}"',`;]/
const schemeNumber =
  /^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\d+\/\d+)$/
const prefixedNumber =
  /^#[boxd](?:[0-9a-f]+(?:\/[0-9a-f]+)?|[+-]?(?:inf|nan)\.0)$/i
const defaultPitchName =
  /^[a-g](?:isis|eses|isih|eseh|is|es|ih|eh)?$/

export function lilyWord(value: string): number {
  if (defaultPitchName.test(value)) return PitchName
  if (value === "r") return Rest
  if (value === "s") return Skip
  if (value === "R") return MultiRest
  if (value === "q") return ChordRepeatName
  return -1
}

export const chordPostEventToken = new ExternalTokenizer(
  (input, stack) => {
    const first = input.next
    if (
      stack.canShift(ChordPostEvent) &&
      (first === 45 || first === 94 || first === 95) &&
      input.peek(1) === 62
    ) {
      input.advance(2)
      input.acceptToken(ChordPostEvent)
    }
  },
  {contextual: true},
)

export const schemeBlockCommentToken = new ExternalTokenizer(
  (input, stack) => {
    const first = input.next
    if (
      !stack.canShift(SchemeBlockComment) ||
      first !== 35 ||
      input.peek(1) !== 124
    ) {
      return
    }

    let depth = 1
    input.advance(2)
    while (true) {
      const current = input.next
      if (current < 0) break
      if (current === 35 && input.peek(1) === 124) {
        depth += 1
        input.advance(2)
      } else if (current === 124 && input.peek(1) === 35) {
        depth -= 1
        input.advance(2)
        if (depth === 0) {
          input.acceptToken(SchemeBlockComment)
          return
        }
      } else {
        input.advance()
      }
    }
    input.acceptToken(SchemeBlockComment)
  },
  {contextual: true},
)

export const schemeToken = new ExternalTokenizer(
  (input, stack) => {
    if (!stack.canShift(SchemeAtom) && !stack.canShift(SchemeNumber)) return
    const first = input.next
    if (first < 0 || delimiter.test(String.fromCodePoint(first))) return

    const second = input.peek(1)
    if (
      first === 35 &&
      (second === 33 ||
        second === 40 ||
        second === 59 ||
        second === 92 ||
        second === 123 ||
        second === 124)
    ) {
      return
    }

    let value = ""
    while (input.next >= 0) {
      const character = String.fromCodePoint(input.next)
      if (delimiter.test(character)) break
      value += character
      input.advance()
    }

    if (
      value === "#t" ||
      value === "#f" ||
      value === "#true" ||
      value === "#false"
    ) {
      return
    }

    const term =
      (schemeNumber.test(value) || prefixedNumber.test(value)) &&
      stack.canShift(SchemeNumber)
        ? SchemeNumber
        : SchemeAtom
    input.acceptToken(term)
  },
  {contextual: true},
)
