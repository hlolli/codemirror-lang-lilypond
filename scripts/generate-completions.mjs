// SPDX-License-Identifier: GPL-3.0-or-later

import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import {pathToFileURL} from "node:url"

export function extractCommandNames(words, {minimumCount = 500} = {}) {
  if (!Number.isInteger(minimumCount) || minimumCount < 1) {
    throw new TypeError("minimumCount must be a positive integer")
  }

  const commandLines = words
    .split(/\r?\n/)
    .filter(word => word.startsWith("\\\\"))
  const malformed = commandLines.find(word => !/^\\\\[^\s\\]+$/u.test(word))

  if (malformed) {
    throw new Error(`Malformed LilyPond command: ${JSON.stringify(malformed)}`)
  }

  const commands = new Set(commandLines.map(word => word.slice(1)))
  if (commands.size < minimumCount) {
    throw new Error(
      `Expected at least ${minimumCount} unique LilyPond commands, found ${commands.size}`,
    )
  }

  // lilypond-words.py misses the final lexer keyword in the pinned source.
  commands.add("\\with")
  return [...commands].sort()
}

export function renderCompletionModule(commands) {
  return `// Generated from GNU LilyPond 2.27.2 command data.
// Source revision: 9c1e4dc760f6de0e4fdb762f6d5b124baa0f3a17
// Upstream generator: scripts/build/lilypond-words.py
// Upstream authors: John Mandereau and Heikki Junes
// Do not edit by hand. Run npm run generate:completions -- <lilypond-words>.
// SPDX-License-Identifier: GPL-3.0-or-later

export const lilypondCommandNames: readonly string[] = [
${commands.map(command => `  ${JSON.stringify(command)},`).join("\n")}
]
`
}

function main() {
  const [wordsPath, outputPath = "src/completions.generated.ts"] =
    process.argv.slice(2)

  if (!wordsPath) {
    console.error(
      "Usage: node scripts/generate-completions.mjs <lilypond-words> [output]",
    )
    process.exitCode = 1
    return
  }

  try {
    const words = fs.readFileSync(wordsPath, "utf8")
    const commands = extractCommandNames(words)
    const source = renderCompletionModule(commands)

    fs.mkdirSync(path.dirname(outputPath), {recursive: true})
    fs.writeFileSync(outputPath, source)
    console.log(`Generated ${commands.length} commands in ${outputPath}`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main()
}
