import {
  completeFromList,
  type Completion,
  type CompletionContext,
  type CompletionSource,
} from "@codemirror/autocomplete"
import {syntaxTree} from "@codemirror/language"
import {lilypondCommandNames} from "./completions.generated"

const commonCommandDetails = new Map<
  string,
  Pick<Completion, "boost" | "detail">
>([
  ["\\absolute", {boost: 80, detail: "absolute pitch mode"}],
  ["\\alternative", {boost: 80, detail: "repeat endings"}],
  ["\\bar", {boost: 80, detail: "bar line"}],
  ["\\book", {boost: 70, detail: "output book"}],
  ["\\bookpart", {boost: 70, detail: "book section"}],
  ["\\break", {boost: 70, detail: "line break"}],
  ["\\change", {boost: 70, detail: "change context"}],
  ["\\chordmode", {boost: 80, detail: "chord input mode"}],
  ["\\clef", {boost: 90, detail: "clef change"}],
  ["\\context", {boost: 80, detail: "context block"}],
  ["\\drummode", {boost: 80, detail: "drum input mode"}],
  ["\\figuremode", {boost: 80, detail: "figured bass mode"}],
  ["\\fixed", {boost: 80, detail: "fixed pitch mode"}],
  ["\\grace", {boost: 80, detail: "grace music"}],
  ["\\header", {boost: 90, detail: "title metadata"}],
  ["\\include", {boost: 80, detail: "include file"}],
  ["\\key", {boost: 90, detail: "key signature"}],
  ["\\language", {boost: 70, detail: "note language"}],
  ["\\layout", {boost: 90, detail: "score layout"}],
  ["\\lyricmode", {boost: 80, detail: "lyric input mode"}],
  ["\\markup", {boost: 90, detail: "text markup"}],
  ["\\markuplist", {boost: 70, detail: "markup list"}],
  ["\\midi", {boost: 80, detail: "MIDI output"}],
  ["\\new", {boost: 90, detail: "create context"}],
  ["\\oneVoice", {boost: 70, detail: "single voice"}],
  ["\\override", {boost: 80, detail: "override property"}],
  ["\\paper", {boost: 90, detail: "page layout"}],
  ["\\partial", {boost: 80, detail: "pickup measure"}],
  ["\\relative", {boost: 99, detail: "relative pitch mode"}],
  ["\\repeat", {boost: 90, detail: "repeat music"}],
  ["\\revert", {boost: 70, detail: "revert property"}],
  ["\\score", {boost: 99, detail: "score block"}],
  ["\\set", {boost: 80, detail: "set property"}],
  ["\\tempo", {boost: 90, detail: "tempo mark"}],
  ["\\time", {boost: 90, detail: "time signature"}],
  ["\\transpose", {boost: 80, detail: "transpose music"}],
  ["\\tuplet", {boost: 80, detail: "tuplet music"}],
  ["\\unset", {boost: 70, detail: "unset property"}],
  ["\\version", {boost: 99, detail: "input version"}],
  ["\\voiceOne", {boost: 70, detail: "first voice"}],
  ["\\voiceTwo", {boost: 70, detail: "second voice"}],
  ["\\with", {boost: 80, detail: "context settings"}],
])

export const lilypondCompletions: readonly Completion[] =
  lilypondCommandNames.map(label => ({
    label,
    type: "keyword",
    ...commonCommandDetails.get(label),
  }))

const completeLilypondCommand = completeFromList(lilypondCompletions)

const blockedCompletionNodes = new Set([
  "String",
  "LineComment",
  "BlockComment",
  "SchemeLineComment",
  "SchemeBlockComment",
  "GuileBlockComment",
  "SchemeDatumComment",
  "VoiceSeparator",
])

function allowsLilypondCompletion(context: CompletionContext): boolean {
  const command = context.matchBefore(/\\[\w-]*$/u)
  const cursor = syntaxTree(context.state)
    .resolveInner(command?.from ?? context.pos, command ? 1 : -1)
    .cursor()
  let embeddedLily = false
  let scheme = false

  do {
    if (blockedCompletionNodes.has(cursor.name)) return false
    if (cursor.name === "EmbeddedLily") embeddedLily = true
    if (cursor.name.startsWith("Scheme")) scheme = true
  } while (cursor.parent())

  return embeddedLily || !scheme
}

export const lilypondCompletionSource: CompletionSource = context =>
  allowsLilypondCompletion(context)
    ? completeLilypondCommand(context)
    : null
