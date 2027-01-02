# @zuccadev-labs/zuix-editor

Visual editor for zuix pages. It opens a `zuix.page` JSON file from your project; you edit it on screen, your agent
edits the same file, and each side sees the other's changes as they are saved. Private for now: it runs from this repository.

```
pnpm install
pnpm edit:page ../my-app/pages/home.json --brand ../my-app/acme.brand.json --public ../my-app/public
```

It prints a local address to open in the browser. A page that does not exist yet is created on the first change.

| Command | What it does |
|---|---|
| `zuix-editor <page.json> [--css <sheet.css>]… [--public <folder>] [--brand <brand.json>] [--port <n>]` | Opens the editor. `--css` adds a sheet of yours to the page; `--brand` opens your brand file to edit it; `--public` lets you upload images to that folder and pick them |
| `zuix-editor check <page.json> [--json]` | Validates the page. Exits with 1 if it has errors |
| `zuix-editor blocks [Type]` | Lists the blocks, or prints one as JSON: props, slots, nesting rules and presets |
| `zuix-editor templates [id]` | Lists the ready-made sections, or prints one as a JSON node |
| `zuix-editor selection <page.json>` | Prints the block the person has selected in the open editor, as JSON |

After the first `pnpm edit:page`, the command is `node <this repository>/editor/dist/cli.mjs`.

## Editing on screen

| To | Do this |
|---|---|
| Add a block | Drag it from the left panel onto the page, or click it to add it next to the selected one |
| Add a section | `+` below the page for empty columns, the folder for ready-made sections |
| Change text | Double-click it. `Enter` keeps the change, `Esc` cancels |
| Move a block | Drag it on the page or in Structure, or use Move before and Move after in its menu |
| Rename a block | Press `F2` or double-click it in Structure. The name helps you and your agent find it; it is not on the page |
| Hide a block | Use Hide from the page in its menu. It stays in the file and in Structure, but not on the page or in the HTML |
| Duplicate, delete or select its container | Use the bar that floats over the selected block |
| Change a block | Select it and use the Content, Style and Advanced tabs |
| Adjust one screen size | Pick the size in the top bar; the Advanced tab then has a section for that size |
| Go back | Undo, or pick any step in History. History is emptied on reload |
| See the page alone | Preview (the eye) |
| Page title, language, brand, main color and theme | Page settings |
| Ask your agent to change a block | Select it and tell the agent "the selected one", or copy its reference from the block menu |

`Ctrl+E` finds any block or action, and the menu lists every shortcut. The interface is in Spanish.

## For agents

1. `blocks` to see what exists and `blocks <Type>` before using one: do not guess props.
2. Edit the JSON file directly. Give every node a unique `id` and keep the ids that are already there.
3. If the person says "this block" or "the selected one", run `selection <page.json>`: it returns the node, its path from
   the top and the screen size they are looking at. It exits with 1 if no editor is open on that page.
4. To add a whole section, start from `templates <id>` and give its nodes new ids.
5. `check --json` before you finish.

If the person changed the page while you were writing, the editor asks them which version to keep, so read the file again
right before each edit. If the file is broken, the editor keeps showing the last valid version until you fix it.

## Your brand

With `--brand`, the **Brand** panel edits the same JSON file that `zuix-brand` reads, and the page shows every change as it
will look. If the file does not exist, it is created on the first change, starting from a built-in brand you choose.

- **Palette**: changing a color changes everything that uses it. Picking a palette color for a token writes a reference to it.
- **Colors, fonts, corners and sizes**, and a search over every other token. Colors are set per theme, and the page shows the
  theme you are editing.
- **Contrast** is measured in both themes as you go. The file is saved even if something is too faint, so you can finish later.
- Undo and redo act on the brand while its panel is open.

To get the stylesheet for your app, run [`zuix-brand`](../docs/users/19-marca-propia.md) on the file. It writes nothing until
the contrast is right.

## Images

With `--public`, the editor lists the images in that folder and writes their path from the site root (`/img/photo.jpg`), the
same one they will have once published. Uploading (up to 20 MB) saves the file in `img/` inside it, with a name that is safe in a
URL; it never overwrites another image. Your agent can drop files in the folder too. Hidden files and symbolic links are skipped, and nothing but images is served.

## Use the page

**Copy HTML** gives the final markup. In code, `toHTML` and `toReact` render the same file: see
[Connect an editor](../docs/users/12-conectar-un-editor.md) (in Spanish).

## Limits

- It edits page files, not existing `.tsx` components.
- Colors, spacing and corners come from the tokens: there are no free pixel values or custom CSS.
- Text formatted in pieces (a bold word inside a paragraph) is edited in the side panel, not on the page.
- Dragging needs a mouse; the click, the menu and Structure do the same without dragging.
- Interactive blocks that ship as a ready-made example (`Tabs`, `Modal`…) can be placed, styled and swapped for another
  example, but their content is not editable.
- The Brand panel does not add palette colors, named accents or font files: write those in the brand file.
- Relative `url()` in a `--css` sheet are not served.

## Security

The server listens on `127.0.0.1` only, rejects any other host name, and writes only the page and brand files you opened, and only for its own
page. The page is drawn in a sandboxed iframe with no access to the editor or the file.
