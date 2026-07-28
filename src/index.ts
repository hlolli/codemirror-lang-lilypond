import {
  LanguageSupport,
  LRLanguage,
  delimitedIndent,
  foldInside,
  foldNodeProp,
  indentNodeProp,
} from "@codemirror/language"
import {styleTags, tags as t} from "@lezer/highlight"
import {lilypondCompletionSource} from "./completions"
import {parser} from "./syntax.grammar"

export {
  lilypondCompletions,
  lilypondCompletionSource,
} from "./completions"
export {lilypondCommandNames} from "./completions.generated"

export const lilypondLanguage = LRLanguage.define({
  name: "lilypond",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        BracedBlock: delimitedIndent({closing: "}", align: false}),
        SimultaneousMusic: delimitedIndent({closing: ">>", align: false}),
        SchemeList: delimitedIndent({closing: ")", align: false}),
        SchemeBracketList: delimitedIndent({closing: "]", align: false}),
        SchemeVector: delimitedIndent({closing: ")", align: false}),
        EmbeddedLily: delimitedIndent({closing: "#}", align: false}),
      }),
      foldNodeProp.add({
        BracedBlock: foldInside,
        SimultaneousMusic: foldInside,
        SchemeList: foldInside,
        SchemeBracketList: foldInside,
        SchemeVector: foldInside,
        EmbeddedLily: foldInside,
      }),
      styleTags({
        CommandName: t.keyword,
        QuotedCommand: t.keyword,
        Identifier: t.variableName,
        PitchName: t.atom,
        "Rest Skip MultiRest ChordRepeatName": t.atom,
        "Number Real LeadingReal Fraction SchemeNumber": t.number,
        SchemeBoolean: t.bool,
        SchemeCharacter: t.character,
        SchemeAtom: t.variableName,
        SchemePrefix: t.meta,
        String: t.string,
        "LineComment SchemeLineComment": t.lineComment,
        "BlockComment SchemeBlockComment GuileBlockComment SchemeDatumComment!":
          t.blockComment,
        "VoiceSeparator LyricHyphen LyricExtender Shorthand EscapedNumber Operator ChordOperator":
          t.operator,
        "OctaveMark PitchCheck OctaveCheck ChordPostEvent": t.modifier,
        "{ } #{ #}": t.brace,
        "[ ]": t.squareBracket,
        "( ) #(": t.paren,
        "<< >> < >": t.angleBracket,
      }),
    ],
  }),
  languageData: {
    autocomplete: lilypondCompletionSource,
    commentTokens: {
      line: "%",
      block: {open: "%{", close: "%}"},
    },
    closeBrackets: {
      brackets: ["(", "[", "{", "\""],
    },
    indentOnInput: /^\s*(?:\}|>>|#\})$/,
    wordChars: "-_",
  },
})

export function lilypond(): LanguageSupport {
  return new LanguageSupport(lilypondLanguage)
}
