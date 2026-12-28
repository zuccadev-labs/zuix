# @zuccadev-labs/zuix-editor

Visual editor for zuix pages. It opens a `zuix.page` JSON file from your project; you edit it on screen, your agent
edits the same file, and each side sees the other's changes as they are saved. Private for now: it runs from this repository.

```
pnpm install
pnpm edit:page ../my-app/pages/home.json --css ../my-app/brand.css
```

It prints a local address to open in the browser. A page that does not exist yet is created on the first change.

| Command | What it does |
|---|---|
| `zuix-editor <page.json> [--css <sheet.css>]… [--port <n>]` | Opens the editor. `--css` adds your brand sheet to the page |
| `zuix-editor check <page.json> [--json]` | Validates the page. Exits with 1 if it has errors |
| `zuix-editor blocks [Type]` | Lists the blocks, or prints one as JSON: props, slots, nesting rules and presets |

After the first `pnpm edit:page`, the command is `node <this repository>/editor/dist/cli.mjs`.

## For agents

1. `blocks` to see what exists and `blocks <Type>` before using one: do not guess props.
2. Edit the JSON file directly. Give every node a unique `id` and keep the ids that are already there.
3. `check --json` before you finish.

If the person changed the page while you were writing, the editor asks them which version to keep, so read the file again
right before each edit. If the file is broken, the editor keeps showing the last valid version until you fix it.

## Use the page

**Copy HTML** gives the final markup. In code, `toHTML` and `toReact` render the same file: see
[Connect an editor](../docs/users/12-conectar-un-editor.md) (in Spanish).

## Limits

- It edits page files, not existing `.tsx` components.
- Text is edited in the side panel, and blocks are inserted with a click, not dragged onto the page.
- Interactive blocks that ship as a ready-made example (`Tabs`, `Modal`…) can be placed, styled and swapped for another
  example, but their content is not editable.
- Brand values, page title and language are changed in their files.
- Relative `url()` in a `--css` sheet are not served.

## Security

The server listens on `127.0.0.1` only, rejects any other host name, and writes only that one file and only for its own
page. The page is drawn in a sandboxed iframe with no access to the editor or the file.
