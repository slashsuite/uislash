# Mockups for an existing UISlash app

Use this procedure in ordinary T3 design sessions. Give the reader an interactive preview they can use immediately. When layout matters, also give them a screenshot at the target viewport.

## 1. Identify the screen and its installed components

Start in the app that renders the screen. From a team home, locate the named app and its workspace first. If several apps fit and the request leaves the choice open, ask which one to use.

- Resolve `@slashsuite/ui-react/package.json` from that app and record its version. If exports hide the manifest, resolve the public entry with the app’s resolver and locate its enclosing manifest with the matching package name. Confirm the browser build resolves the same package using the app's aliases, export conditions and build output. Check React and React DOM resolution too. Avoid a second React instance.
- Read the installed `agent-docs/llms.txt`, relevant component pages, `agent-docs/schema.json` and declarations. When using this guide from a newer checkout, keep all component inputs at the app's resolved version.
- Follow the target route to its shell, providers, theme import and root class, fonts, icons, Tailwind entry and component source scanning. Reuse the existing theme. Record the visual test viewports.

If the app, package or theme cannot be identified, report the missing input before claiming a match. Check each prop in the relevant state, DOM, accessibility tree or keyboard interaction. If a documented prop fails typechecking or does not produce the documented behavior, remove it, explain the difference and use a supported composition.

## 2. Build one portable screen

Work in scratch space with resolution anchored to the app. Keep product routes, lockfiles and styling unchanged. Mount the actual shell and React components with local fixtures and local state. Replace service calls and account actions with inert fixture handlers. Never bundle private records, secrets or live configuration.

Compose installed components first. Only if installed parts cannot express a proposed control, place a visible UISlash Pill reading `Stand-in` immediately beside the approximation. Keep both together when the layout wraps and in every captured state. Custom markup or styling for that approximation stays in the disposable mockup. A missing font, theme or broken import is a verification gap. Report it separately.

Typecheck the mockup entry explicitly with the app's compiler settings. Confirm the checked file list includes the scratch entry. Build it once with the app's browser toolchain and CSS pipeline. Inline the resulting scripts, CSS and permitted assets in a self-contained HTML file. Preserve dependency licences, attribution and theme notices. Check embedding rights for fonts, images and icons. Omit anything whose permission is unclear and name the resulting difference. Check for external imports, lazy chunks, fonts, URLs and source maps that could expose local content.

### Package the build

Use [mockup.mjs](mockup.mjs) from this guide's directory. It packages trusted, reviewed build output with Node and needs no installation. In a fresh scratch directory prepare `bundle/` with exactly three UTF-8 files.

- `screen.js` is a single production browser script (classic IIFE) that mounts on `document.getElementById("root")` and sets the app's root classes. Include React and React DOM. Disable code splitting, external modules and source maps.
- `screen.css` is the compiled app stylesheet. Resolve CSS imports and inline approved assets as data URLs.
- `notices.txt` holds the full required notices from the actual module list (including bundler runtime helpers), styles, theme and permitted assets. Inspect what shipped before sharing.

### Example with Vite and Tailwind v4

Point scratch `node_modules` at the app's installed dependencies. In the scratch entry import `./mockup.css` and `./screen.tsx`. Make `mockup.css` a temporary wrapper around the app stylesheet. Keep its theme and existing sources. Include the app sources and installed UISlash distribution if the app does not already scan them. Add the scratch TSX and any stand-in sources explicitly. Paths are relative to the wrapper, so adjust this example to the actual files:

```css
@import "../app/src/styles.css";
@source "./screen.tsx";
@source "./stand-ins";
```

Extend the app's **browser compiler config** (often `tsconfig.app.json`) in `scratch/tsconfig.json`. If the root config only lists project references, follow the one that compiles the browser entry. Include the scratch entry, TSX, stand-ins and any required ambient declarations (such as `vite-env.d.ts`). Preserve the app's browser types. Run the installed compiler with `tsc -p scratch/tsconfig.json --noEmit --listFiles` and confirm those files and the installed component declarations appear in the output.

Call the installed Vite's JS `build` with `root` set to the app and `configFile: false`. Otherwise Vite can load the app's server and router plugins even if you supply a plugin list. Explicitly supply the app's browser `resolve` settings (aliases, conditions and path resolution), CSS settings and browser plugins such as `@tailwindcss/vite` and `@vitejs/plugin-react`. Leave server and router plugins out.

Set `publicDir: false` and disable environment file loading. Check the installed Vite `InlineConfig` types. Use `envDir: false` where supported, or `envFile: false` on older versions that support only that option. Inspect the resolved config and plugin names. Avoid passing through process environment values. Define `process.env.NODE_ENV` as the string literal `"production"` in the bundle.

Use `build.write: false` and `build.lib: { entry, name: "Screen", formats: ["iife"] }`. Check the output module paths and confirm the generated CSS includes utilities used only by the fixture or stand-in. Write the one chunk's `code` and one CSS asset's `source` under the names above and investigate any other outputs.

From scratch, with `SKILL` set to the absolute directory containing this guide, run:

```sh
node "$SKILL/mockup.mjs" bundle preview 844
```

Use a new output directory each time. This writes `preview/reference.html` and `preview/inline.html`. Omit 844 to keep both identical. Supply the assumed CSS pixel height only when needed for T3. The helper converts numeric vh, dvh, svh and lvh in ordinary height, min-height and max-height declarations. Inspect the diff for unsupported syntax or unrelated changes. If necessary adapt the inline copy by hand and report it. The checks catch common leftover files and references. They cannot verify permissions or detect arbitrary network activity in code.

## 3. Check the original and the inline copy

1. Keep the original HTML unchanged. Open it offline with a fresh browser context and outbound network requests blocked and logged. Check the console, loaded fonts, computed theme and rendered props. Exercise pointer and keyboard paths, including at least one observable state transition. Check for clipping and obscured labels. Treat a failed request or missing interaction as unverified.
2. For layout-sensitive work, capture the original at the requested viewport. Otherwise use the app's relevant visual test sizes when layout proof is needed. If none exist, use 390 × 844 for phone and 1440 × 900 for desktop. Respect a request for just one size. Record actual CSS viewport dimensions, scale and state. Keep the Stand-in pill in frame.
3. Make the inline copy from the same artifact. If the T3 frame rejects viewport sizing, replace only the affected height rules in that copy with fixed pixel equivalents for the stated height. For example, at 844 CSS pixels a full-height shell becomes 844px. Preserve offsets and leave the document content-sized. Never rewrite the product or the reference. Check the difference between the two files.
4. Use `html_preview` to inspect the inline copy at the intended width before `html_render`. Recheck the interaction and labels in the copy offline. If the embedded interaction cannot be tested, say where it was tested. Report only the states that worked.

Beside the preview, give the app, package version, theme, interactions checked, assumed inline height and any visual differences or failures. Label each reference capture with its viewport and state. If an inline adaptation fails, show the working reference and identify the missing inline proof.
