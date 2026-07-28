import assert from "node:assert/strict"
import {describe, it} from "node:test"
import {
  extractCommandNames,
  renderCompletionModule,
} from "../scripts/generate-completions.mjs"

describe("completion data generator", () => {
  it("normalizes, sorts, and deduplicates LilyPond commands", () => {
    const words = String.raw`\\with-color
\\relative
\\relative
not-a-command
`

    assert.deepEqual(
      extractCommandNames(words, {minimumCount: 1}),
      ["\\relative", "\\with", "\\with-color"],
    )
  })

  it("rejects a word file without enough commands", () => {
    assert.throws(
      () => extractCommandNames("not LilyPond command data"),
      /Expected at least 500 unique LilyPond commands, found 0/,
    )
  })

  it("emits a compact public string-array type", () => {
    const source = renderCompletionModule(["\\relative", "\\with"])

    assert.match(
      source,
      /lilypondCommandNames: readonly string\[\] = \[/,
    )
    assert.doesNotMatch(source, /as const/)
  })
})
