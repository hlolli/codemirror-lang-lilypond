import assert from "node:assert/strict"
import {createRequire} from "node:module"
import {describe, it} from "node:test"
import {fileURLToPath} from "node:url"
import fs from "node:fs"
import path from "node:path"
import {lilypondLanguage} from "../dist/index.js"
import {fileTests} from "@lezer/generator/dist/test"
import {classHighlighter, highlightTree} from "@lezer/highlight"

const testDir = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

for (const file of fs.readdirSync(testDir)) {
  if (!file.endsWith(".txt")) continue

  describe(path.basename(file, ".txt"), () => {
    const source = fs.readFileSync(path.join(testDir, file), "utf8")
    for (const test of fileTests(source, file)) {
      it(test.name, () => test.run(lilypondLanguage.parser))
    }
  })
}

describe("representative LilyPond input", () => {
  const source = String.raw`\version "2.24.0"
title = "Lezer"
music = \relative c' {
  % a comment
  c4 d8 ees fis |
  <g b d>2. ~
  << { a4 b } \\ { c2 } >>
  r4 s R1 q
}
\score {
  \new Staff \music
  \layout { }
}
#(define transpose-by-two (lambda (music) music))
`

  const tree = lilypondLanguage.parser.parse(source)

  it("parses without recovery nodes", () => {
    assert.equal(errorCount(tree), 0, tree.toString())
  })

  it("keeps the core music structures in the tree", () => {
    const names = nodeNames(tree)
    for (const name of [
      "Assignment",
      "BracedBlock",
      "Chord",
      "Command",
      "NoteEvent",
      "RestEvent",
      "SchemeExpression",
      "SimultaneousMusic",
    ]) {
      assert.ok(names.has(name), `missing ${name} in ${tree}`)
    }
  })
})

describe("language modes and editor recovery", () => {
  const validSamples = {
    "score and lyric modes": String.raw`\score {
  <<
    \new Staff { c4 d e f }
    \new Lyrics \lyricmode { Hel -- lo __ world }
  >>
  \layout { }
}`,
    "chord, drum, and figure modes": String.raw`\chordmode {
  c1:m7 f:7 bes:maj7/g q
}
\drummode { bd4 sn8 hh }
\figuremode { <6 4>2 <7> }`,
    markup: String.raw`\markup {
  \column {
    "A title"
    \italic "By me"
  }
}`,
    "user names that start like notes or rests": String.raw`bass = { c4 }
global = { d4 }
right = \global`,
    "Scheme with LilyPond": String.raw`#(define (twice value) (* value 2))
music = #(define-music-function (music) (ly:music?)
  #{ \transpose c d $music #})`,
    "runtime mode punctuation": String.raw`\language "italiano" {
  do'4 re8
}
\tempo 4 = 120
{ c4-> d^> e_> }
\markup { sentence. &ndash; contact@host; }`,
    "chord delimiter edges": String.raw`\figuremode {
  <_> <3-> <5--->
}
<g c---_>
<c-\footnote \markup { note }>`,
  }

  for (const [name, source] of Object.entries(validSamples)) {
    it(`parses ${name}`, () => {
      const tree = lilypondLanguage.parser.parse(source)
      assert.equal(errorCount(tree), 0, tree.toString())
    })
  }

  for (const source of [
    "{ c4",
    "<< { c4 }",
    "#(define value",
  ]) {
    it(`recovers from ${JSON.stringify(source)}`, () => {
      const tree = lilypondLanguage.parser.parse(source)
      assert.ok(errorCount(tree) > 0, tree.toString())
    })
  }

  for (const [source, expected] of [
    ["\"unfinished", "Document(String)"],
    ["%{ unfinished\ncomment", "Document(BlockComment)"],
    [String.raw`\"unfinished`, "Document(QuotedCommand)"],
  ]) {
    it(`keeps the incomplete token ${JSON.stringify(source)}`, () => {
      const tree = lilypondLanguage.parser.parse(source)
      assert.equal(tree.toString(), expected)
    })
  }

  for (const [source, expectedChord] of [
    ["<g-- c-> >4--~", "<g-- c-> >4"],
    ["<c^> >", "<c^> >"],
    ["<c_> >", "<c_> >"],
    ["<3->", "<3->"],
  ]) {
    it(`keeps the chord boundary in ${JSON.stringify(source)}`, () => {
      const tree = lilypondLanguage.parser.parse(source)
      assert.equal(errorCount(tree), 0, tree.toString())
      const chord = tree.topNode.getChild("Chord")
      assert.ok(chord, tree.toString())
      assert.equal(source.slice(chord.from, chord.to), expectedChord)
    })
  }

  for (const source of [
    "# ; comment\n(foo)",
    "#' ; comment\nfoo",
    "##;ignored kept",
    "#(list #| outer #| inner |# tail |# 1)",
  ]) {
    it(`keeps Scheme reader comments in ${JSON.stringify(source)}`, () => {
      const tree = lilypondLanguage.parser.parse(source)
      assert.equal(errorCount(tree), 0, tree.toString())
      const expression = tree.topNode.getChild("SchemeExpression")
      assert.ok(expression, tree.toString())
      assert.equal(source.slice(expression.from, expression.to), source)
    })
  }

  it("keeps an unfinished nested Scheme comment as one token", () => {
    const source = "#(list #| outer #| inner |# tail)"
    const tree = lilypondLanguage.parser.parse(source)
    assert.equal(errorCount(tree), 1, tree.toString())
    const comment = tree.topNode.getChild("SchemeExpression")
      ?.getChild("SchemeDatum")
      ?.getChild("SchemeList")
      ?.getChild("SchemeBlockComment")
    assert.ok(comment, tree.toString())
    assert.equal(source.slice(comment.from, comment.to), "#| outer #| inner |# tail)")
  })

  it("highlights and retains music and Scheme delimiters", () => {
    const source = "{ <c> << d >> ##(1 2) #(list [3]) #{ e #} }"
    const tree = lilypondLanguage.parser.parse(source)
    assert.equal(errorCount(tree), 0, tree.toString())
    const punctuation = Array(source.length).fill(false)
    highlightTree(tree, classHighlighter, (from, to, classes) => {
      if (classes.includes("tok-punctuation")) {
        punctuation.fill(true, from, to)
      }
    })
    for (const delimiter of [
      "{",
      "}",
      "<",
      ">",
      "<<",
      ">>",
      "#(",
      "(",
      ")",
      "[",
      "]",
      "#{",
      "#}",
    ]) {
      const from = source.indexOf(delimiter)
      assert.notEqual(from, -1)
      assert.ok(
        punctuation.slice(from, from + delimiter.length).every(Boolean),
        `missing ${delimiter}`,
      )
    }
  })
})

describe("package entry points", () => {
  it("loads the CommonJS build", () => {
    const commonjs = require("../dist/index.cjs")
    assert.equal(typeof commonjs.lilypond, "function")
    assert.equal(
      commonjs.lilypondLanguage.parser.parse("{ c4 }").toString(),
      'Document(BracedBlock("{",NoteEvent(PitchName,Duration(Number)),"}"))',
    )
  })
})

function errorCount(tree) {
  let count = 0
  const cursor = tree.cursor()
  do {
    if (cursor.type.isError) count++
  } while (cursor.next())
  return count
}

function nodeNames(tree) {
  const names = new Set()
  const cursor = tree.cursor()
  do {
    names.add(cursor.name)
  } while (cursor.next())
  return names
}
