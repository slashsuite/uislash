---
name: uislash
description: Builds React pages with UISlash (@slashsuite/ui-react). Use whenever a project has @slashsuite/ui-react installed or the user mentions UISlash.
---

# Build with UISlash

UISlash is a strict React component library. Every component has one right way to use it, and a page is built only from its components configured through props: no `className`, no `style`, no raw `<button>`, `<input>`, `<label>` or `<table>`, no custom CSS.

## Read first

The docs for the installed version ship in the package, as Markdown, under `node_modules/@slashsuite/ui-react/`:

- `agent-docs/llms.txt` is the index: install, the themes and one line per component page. Read it first.
- Then read only the pages your task needs, each at `agent-docs/components/<slug>.md`, like `agent-docs/components/table.md`.
- `agent-docs/schema.json` lists every component's props (type, default as source text, allowed values) and every helper's signature, as JSON. Read it to check a prop or a value.
- Don't read `README.md` or the compiled JavaScript in `dist/`. The docs pages and the `.d.ts` types are the API.

## Mockups for existing apps

For an interactive design or mockup in T3, follow [Mockups](mockups.md). Only a proposed control that installed parts cannot express may use custom markup or styling in a disposable mockup. Put a visible UISlash Pill reading `Stand-in` beside it. Production rules above still apply to every shipped screen.

## When you're done

Typecheck the way the project does: its `typecheck` script if `package.json` has one. Without one, run `npx tsc -b` when the root `tsconfig.json` only lists `references` (as a Vite app's does: plain `tsc --noEmit` checks no files there), and `npx tsc --noEmit` otherwise. Fix what it reports.
