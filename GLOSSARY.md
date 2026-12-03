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

**Theme**:
One CSS file that remaps every palette colour under its own scope class.

**Scope class**:
The class on `<html>` that a theme's rules hang from.

**Reference theme**:
The theme that sorts first, in which every story is shot.

**Palette**:
The colour utilities a component may use; only a theme remaps them.
_Avoid_: tokens

**Tone**:
A named colour choice passed as a prop.

**Colour scheme**:
Light or dark.
_Avoid_: color scheme

**Contrast contract**:
The WCAG AA check every theme must clear.

**Shot**:
One captured image of a story in a theme.
_Avoid_: snapshot, screenshot

**Baseline**:
Main's shots, against which a change is compared.

**Consumer**:
An app that installs the UISlash packages.

**UI review**:
The reusable check that reads a consumer's pull request against the system's rules.
