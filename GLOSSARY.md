# Glossary

The domain language of UISlash: one word per idea, so issues, docs and code say the same thing. Each
term is defined once; a word under _Avoid_ is the one to replace when the text around it is next
touched. A new or changed term goes here.

**UISlash**:
The design system: the repo, its components and its themes.
_Avoid_: Hack Cove (for the design system)

**Hack Cove**:
The brand and its website, hack-cove.com, which carries the design system's component docs. It is not
the design system itself. The packages publish under the `@slashsuite` npm scope; `@hackcove` was
the old scope.

**Slash Day**:
The Slash suite's light theme. Its code name is `slash-suite`.

**Slash Night**:
The Slash suite's dark theme. Its code name is `slash-suite-dark`.

**Component**:
An exported part that takes props and never `className` or `style`.

**Component schema**:
The JSON that `@slashsuite/ui-react` ships as `agent-docs/schema.json`: every component and helper with its props, types, defaults (as source text) and allowed values, for agents to read. Built when the package is packed, never committed.

**Theme**:
One CSS file that remaps every palette colour under its own scope class.

**Scope class**:
The class on `<html>` that a theme's rules hang from.

**Baseline**:
Main's shots, against which a change is compared.

**Consumer**:
An app that installs the UISlash packages.

**UI review**:
The reusable check that reads a consumer's pull request against the system's rules.

**Cookie category**:
One kind of cookie a person turns on or off as a whole in `CookiePreferences` ("Analytics"). A
required category is always on.
_Avoid_: cookie group, purpose (for the same idea)

**Account panel**:
The panel that opens from `AppShellAccount` in the sidenav footer. It shows the full identity and optional roles when available, the Settings links the viewer may use and the app’s account action.

**Fixed sidenav**:
An AppShell navigation rail that stays expanded from `lg` and shows the same open groups in a modal Menu below `lg`.
