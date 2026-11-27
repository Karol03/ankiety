# Text-File Import Contract

## Input

The administrator selects one local file while editing a `list-choose` question.
Only filenames ending in `.txt`, case-insensitively, are accepted.

## Parsing

1. Read the file as supported text.
2. Remove one leading byte-order mark if present.
3. Treat CRLF, LF, and CR as line separators.
4. Trim leading and trailing whitespace from each line.
5. Ignore blank lines.
6. Preserve the order of the remaining lines.

## Validation

The import is valid only when the resulting list:

- contains at least one option;
- contains no case-insensitive duplicates;
- contains no option longer than 256 characters;
- contains no more than 10,000 options.

Invalid imports must not replace the current editor draft or saved question. Messages
are shown in Polish and identify the applicable correction.

## Save behavior

A valid import only replaces the editor's draft options. The existing explicit save
action persists the options through the current question JSON contract. A successful
save increments the question revision according to existing behavior.
