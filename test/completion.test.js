import assert from "node:assert/strict"
import {createRequire} from "node:module"
import {describe, it} from "node:test"
import {CompletionContext} from "@codemirror/autocomplete"
import {EditorState} from "@codemirror/state"
import {
  lilypond,
  lilypondCommandNames,
  lilypondCompletionSource,
  lilypondCompletions,
} from "../dist/index.js"

const require = createRequire(import.meta.url)

function stateFor(doc) {
  return EditorState.create({doc, extensions: [lilypond()]})
}

function complete(doc, explicit = false) {
  const state = stateFor(doc)
  return lilypondCompletionSource(
    new CompletionContext(state, state.doc.length, explicit),
  )
}

describe("LilyPond command completion", () => {
  it("registers the completion source as language data", () => {
    const state = stateFor(String.raw`\rel`)
    assert.ok(
      state
        .languageDataAt("autocomplete", state.doc.length)
        .includes(lilypondCompletionSource),
    )
  })

  it("completes a command prefix from its leading backslash", () => {
    const result = complete(String.raw`\rel`)
    assert.ok(result)
    assert.equal(result.from, 0)
    assert.ok(result.options.some(option => option.label === "\\relative"))
  })

  it("offers commands after a bare backslash", () => {
    const result = complete("\\")
    assert.ok(result)
    assert.equal(result.from, 0)
    assert.ok(result.options.length > 900)
  })

  it("does not treat a voice separator as a command prefix", () => {
    assert.equal(complete(String.raw`\\`), null)
    assert.equal(complete(String.raw`\\`, true), null)
    assert.equal(complete(String.raw`\\rel`), null)
  })

  it("keeps hyphenated and mixed-case commands available", () => {
    const hyphenated = complete(String.raw`\with-c`)
    assert.ok(hyphenated)
    assert.ok(
      hyphenated.options.some(option => option.label === "\\with-color"),
    )

    const mixedCase = complete(String.raw`\partC`)
    assert.ok(mixedCase)
    assert.ok(
      mixedCase.options.some(option => option.label === "\\partCombine"),
    )
  })

  it("does not open implicitly for plain words", () => {
    assert.equal(complete("relative"), null)
    assert.ok(complete("", true))
  })

  it("does not complete inside strings, comments, or Scheme", () => {
    for (const source of [
      String.raw`"\rel`,
      String.raw`% \rel`,
      String.raw`%{ \rel`,
      String.raw`#(\rel`,
      String.raw`##\spa`,
      String.raw`#(list #\spa`,
      String.raw`##;#{ \rel`,
    ]) {
      assert.equal(complete(source), null, source)
    }

    assert.equal(complete("#(", true), null)
    assert.equal(complete("#(foo ", true), null)
  })

  it("still completes inside embedded LilyPond", () => {
    assert.ok(complete(String.raw`#{ \rel`))
    assert.ok(complete(String.raw`#(list #{ \rel`))
  })

  it("ships sorted, unique command names with one leading backslash", () => {
    assert.deepEqual(
      [...lilypondCommandNames],
      [...new Set(lilypondCommandNames)].sort(),
    )
    assert.ok(
      lilypondCommandNames.every(command => /^\\[^\\]/.test(command)),
    )
    assert.equal(lilypondCompletions.length, lilypondCommandNames.length)
  })

  it("exports completions from the CommonJS build", () => {
    const commonjs = require("../dist/index.cjs")
    assert.equal(typeof commonjs.lilypondCompletionSource, "function")
    assert.ok(Array.isArray(commonjs.lilypondCompletions))
    assert.ok(Array.isArray(commonjs.lilypondCommandNames))
  })
})
