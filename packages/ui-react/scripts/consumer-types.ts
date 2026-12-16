/**
 * Consumer checks on the packed tarball, in one app (`packedConsumer.ts`), so pack-check packs and
 * installs once.
 *
 * Types: the published tarball's types must resolve `react` in an app that installs it under bun's
 * isolated linker with the global store, where the package lives outside the app and TypeScript
 * cannot walk up to the app's own `@types/react`. If `@slashsuite/ui-react` does not declare
 * `@types/react` as a peer, its `.d.ts` cannot find `react`, every component's props degrade to
 * `any` and tsc stays green on code that passes `className` (HC-129). So tsc runs on a file that
 * uses a component correctly and passes `className` under `@ts-expect-error`.
 *
 * Bundle size: each fixture in `bundleSize.ts` is bundled from the tarball and gzipped, and must
 * stay within 5% of `bundle-size.json` (`bun scripts/bundle-size.ts --update` re-records it).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkBundles, measureBundles, root, run, withPackedConsumer } from "./packedConsumer";

const tsc = resolve(root, "../../node_modules/.bin/tsc");

await withPackedConsumer(async (app) => {
  mkdirSync(join(app, "types"), { recursive: true });
  writeFileSync(
    join(app, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2023",
        jsx: "react-jsx",
        module: "ESNext",
        moduleResolution: "bundler",
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        types: [],
      },
      include: ["types"],
    }),
  );
  writeFileSync(
    join(app, "types", "use.tsx"),
    [
      'import { Button } from "@slashsuite/ui-react";',
      'import { AppShell, type SidebarPreference, type AppShellNavItem } from "@slashsuite/ui-react";',
      'const preference: SidebarPreference = "rail";',
      'const item: AppShellNavItem = { href: "/", label: "Home", iconOnly: true, icon: <svg /> };',
      'export const shell = <AppShell sidenav={[{ label: "Tools", items: [item] }]} sidebarPreference={preference}>Page</AppShell>;',
      "// @ts-expect-error a header cannot set a sidebar preference",
      'export const invalidShell = <AppShell nav="Home" sidebarPreference={preference}>Page</AppShell>;',
      "",
      'export const ok = <Button variant="outline">Save</Button>;',
      "",
      "// @ts-expect-error className is not a Button prop (HC-128)",
      'export const noClass = <Button className="x">Save</Button>;',
      "",
      "// @ts-expect-error a ghost Button is neutral only: danger uses outline",
      'export const ghostDanger = <Button variant="ghost" tone="danger">Remove</Button>;',
      "",
      "// @ts-expect-error a ghost Button is neutral only: positive uses outline",
      'export const ghostPositive = <Button variant="ghost" tone="positive">Accept</Button>;',
      "",
      'export const ghostNeutral = <Button variant="ghost">Skip</Button>;',
    ].join("\n"),
  );
  run([tsc, "-p", "."], app);
  process.stdout.write("consumer-types: ok (props resolve under the isolated linker)\n");
  checkBundles(await measureBundles(app));
});
