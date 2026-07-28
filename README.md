# codemirror-lang-lilypond

LilyPond language support for CodeMirror 6, backed by a Lezer parser.

This first version parses the parts an editor needs while text is being
written:

- line and block comments
- strings, commands, identifiers, and assignments
- notes, octave marks, rests, durations, and multipliers
- note chords, sequential music, and simultaneous music
- common music operators
- nested Scheme lists and LilyPond blocks inside Scheme

The parser stays open to user-defined commands. LilyPond resolves command
types, command arguments, markup signatures, and pitch names from its live
Scheme state, so a static editor parser cannot settle all of those cases.
The parser marks LilyPond's default Dutch note names as pitches. Note names
from another `\language` still parse as identifiers.

## Install

```sh
npm install codemirror codemirror-lang-lilypond
```

## Use

```js
import {EditorView, basicSetup} from "codemirror"
import {lilypond} from "codemirror-lang-lilypond"

new EditorView({
  doc: "\\relative c' { c4 d e f }",
  extensions: [basicSetup, lilypond()],
  parent: document.querySelector("#editor"),
})
```

## Develop

```sh
npm install
npm test
```

The grammar is in `src/syntax.grammar`. Parser fixtures are in `test`.

The first grammar was checked against the lexer and parser in
[LilyPond 2.27.2](https://gitlab.com/lilypond/lilypond/-/tree/9c1e4dc760f6de0e4fdb762f6d5b124baa0f3a17).
It follows the layout of the
[CodeMirror language package example](https://codemirror.net/examples/lang-package/).

Completion support will follow as a separate module. The plan is to build the
command list from the docs for the chosen LilyPond version, remove duplicate
entries, and add hand-written forms for commands with structured arguments.
The older
[VSLilyPond snippets project](https://github.com/lhl2617/VSLilyPond-snippets)
is a useful guide for that data flow.

## License

GPL-3.0-or-later
