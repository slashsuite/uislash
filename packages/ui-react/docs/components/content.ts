import { chatPages } from "./chat";
import { mediaPages } from "./media";
import { outlineRegionPage } from "./outlineRegion";
import { shopPages } from "./shop";
import type { ComponentSection } from "./types";

export const content: ComponentSection = {
  title: "Content",
  icon: "card",
  description: "Panels, people, media and the rest of what a page shows.",
  pages: [
    {
      slug: "card",
      name: "Card",
      summary: "A bordered panel that groups one thing on a page.",
      whenToUse: "A titled block of related content: a record, a status, a list, an empty state.",
      siblings: [
        {
          slug: "callout",
          when: "The status is a message of a line or two, with at most one action.",
        },
      ],
      pairs: ["Card/Status", "Card/Spacing"],
      stories: ["CardBadge", "CardFill", "CardForms", "CardIcon", "CardInset", "CardTitle"],
      usage: {
        do: [
          "Name the Card with `title`; add a `count` or a `status` and they sit beside the title.",
          '`titleStyle="name"` sets the title in sentence case and the primary ink, for a card that is a thing with a name (a shop, a listing, an event). The default `overline` is the small uppercase label of a panel (Status, Activity). Count, status, actions and `bar` work with both.',
          "`actions` sit at the far end of the header; use `bar` to put the header in a tinted strip.",
          "Space several Cards with a `Stack` or a `CardGrid`, never with nothing between. An empty state is an `EmptyState`, inside the card or on its own, where it draws its own dashed frame.",
          '`flush` is for a table that runs edge to edge, and it needs a `bar` for its title. `width="sm"` caps a card at a narrow width, for one card on its own in a wide column such as a sign-in form.',
          "A Card with `href` is one link and one with `onPress` one button, for a card the user picks (pass `aria-pressed` when it stays picked). A `TextLink` or `Button` inside sits above it and is clickable on its own. `more` adds a Read more line at the foot of a link card; `moreLabel` sets its words.",
          "`hue` paints a set of peer cards, one hue each, such as one card per product; it is not a status (that is `tone`), and the title still names each card. `dashed` draws a dashed edge for a card that stands for something not real yet, such as a plan beside a measured result; with `bar` the strip is dashed too.",
        ],
      },
      accessibility: [
        "A panel Card (no `href` or `onPress`) with a `title` or an `aria-label` is an `<article>`, named by its title (`aria-labelledby` points at the heading) or by that label; any other is a `<div>`. Your own `aria-label` or `aria-labelledby` wins. The title is an `h2` on the page and an `h3` in a `Section`; `level` sets it by hand.",
        "`id`, `data-*` and `aria-*` go on the root element. On a link card too: the link inside it keeps only its own `aria-label`, `aria-labelledby` and `aria-current`. It is named by the card's title, or by the card's text when it has none.",
        "A card with `onPress` is one `<button>` named the same way; `aria-pressed` goes on that button.",
        "The `more` line is `aria-hidden`: the link is already named by the title.",
        "The `badge` is read after the content, and on a titled link card it is not part of the link's name, which is the title.",
        "`attention` is colour only: say why in the card's title or text.",
        "The `icon` is decorative and `aria-hidden`: the title says what the card is.",
      ],
      api: ["Card"],
      types: ["CardHue"],
    },
    {
      slug: "avatar",
      name: "Avatar",
      summary:
        "A person as a round badge of initials, or their photo; an org or team as a square one.",
      whenToUse: "Marking who did something or who owns something, next to their name.",
      siblings: [
        {
          slug: "image",
          when: "The picture is not a person: a photo, a screenshot or an illustration.",
        },
      ],
      pairs: ["Avatar/Identity", "Avatar/Beside"],
      usage: {
        do: [
          "Pass the person's full `name`, the same string everywhere: the colour and the initials are worked out from it, so one person looks the same in every list and header.",
          "`size` is `xs` (16px, for an inline mention in a line of text), `sm`, `md` (default), `lg`, `xl`, `2xl` (64px) or `3xl` (96px); use `sm` or `md` in a row and a larger one at the head of a profile.",
          "`src` is the person's photo, as a path your app serves. It replaces the initials, and the Avatar never loads an image from another server on its own, so use your own local image. If the photo fails to load, the initials show instead.",
          '`shape="square"` is for an org, a team or a project, not a person: rounded corners that scale with the size. Round (the default) is a person.',
          "`onClick` makes the whole Avatar one button, for a profile or an account menu: it is named by `name`, keeps its shape and takes the focus ring. Without it the Avatar is a mark, and a click handler on it would be one no keyboard can reach.",
          "Several people as one group is an `AvatarStack`, not a row of Avatars.",
          "Put the person's name beside the Avatar as text; the Avatar is a mark, not a label.",
        ],
      },
      accessibility: [
        'Initials are drawn in a `<span>` with `aria-hidden="true"` and a `title` of the name, so a screen reader skips them: the name has to be on the page as text.',
        "With `src` the Avatar is an `<img>` whose `alt` and `title` are the name.",
        'With `onClick` the Avatar is a `<button type="button">` whose `aria-label` is the name, so the initials need no text beside them to name the button. `onError` still reports a photo that fails to load while the page is live, and the initials take its place; a photo that already failed before the page hydrated shows the initials too, without calling `onError`.',
        "`aria-*` and `data-*` props go on the root element.",
      ],
      api: ["Avatar"],
      types: ["AvatarShape", "AvatarSize"],
    },
    {
      slug: "avatar-stack",
      name: "AvatarStack",
      summary: "A group of people as a row of overlapping avatars, with an optional +N.",
      whenToUse:
        "Who is in something (a team, the reviewers, the people on a page) where one row says it.",
      pairs: ["AvatarStack/Max"],
      usage: {
        do: [
          "Pass `items`, each with the full `name` and an optional local `src`, as for `Avatar`.",
          "Each avatar overlaps the one before it, in a ring in the page colour that keeps them apart. Draw no ring or overlap of your own.",
          '`max` shows the first `max` and a "+N" chip of the same size and shape for the rest; leave it off to show everyone.',
          "`size` and `shape` are `Avatar`'s and apply to every avatar and the chip: `square` for a stack of orgs or teams.",
        ],
      },
      accessibility: [
        'The stack is one `role="img"` named by the people in it ("Ada Lovelace, Grace Hopper and 3 more"); the avatars inside are hidden from a screen reader.',
        "The +N chip is hidden from a screen reader (the name already counts the rest) and its `title` lists who it stands for.",
        "`aria-*` and `data-*` props go on the root element.",
      ],
      api: ["AvatarStack"],
      types: ["AvatarStackPerson"],
    },
    {
      slug: "badge",
      name: "Badge",
      summary: "A small red count.",
      whenToUse: "A count of unread or pending things that sits on an icon button.",
      siblings: [{ slug: "pill", when: "The label is words, such as a status." }],
      pairs: ["Badge/OnIcon", "Badge/Count"],
      usage: {
        do: [
          "On an icon, give the `IconButton` a `count`; it pins the Badge to the corner and puts the count in the button's name.",
          "A `count` above 99 reads `99+`.",
          "Show a Badge only when there is something to count: a `count` of 0 still draws a `0`, so leave it out instead.",
          "A tinted label with words in it is a `Pill`, not a Badge.",
        ],
      },
      accessibility: [
        "A Badge is a `<span>` with the number as its text.",
        'Inside an `IconButton`, the Badge is `aria-hidden` and the count is part of the button\'s `aria-label` and `title` ("Alerts, 3"), so it is announced once.',
        "`corner` pins the Badge to its nearest positioned parent; `IconButton` already provides one.",
        "It is sized in `rem` with a minimum height, so it grows with the reader's text size and the number never spills out.",
      ],
      api: ["Badge"],
    },
    {
      slug: "pill",
      name: "Pill",
      summary: "A small tinted label for a status or a category.",
      whenToUse: "A short word that says what state or kind something is: paid, draft, flaky.",
      siblings: [{ slug: "badge", when: "A count sits on an icon." }],
      pairs: ["Pill/Status", "Pill/Link", "Pill/Icon"],
      usage: {
        do: [
          "Choose `tone` by meaning: `positive` for done or good, `warn` for waiting or at risk, `danger` for failed, `neutral` (the default) for a draft or no state, `info` for a note; `accent` for a kind or category that is none of those.",
          "`size` is `sm`, `md` (default) or `lg`; with none, a Pill takes the size of the `Card`, `ListRow` or `Table` it sits in.",
          '`dot` adds a leading dot in the Pill\'s colour, and `icon` a leading icon by name in its place (`<Pill icon="branch">main</Pill>`); `round` swaps the rounded-square corners for a full pill shape. Use one look across a view.',
          "A Pill's text never wraps onto a second line: keep it to a word or two, and let the row the Pills sit in wrap them.",
          '`name` makes a two-tone `name: value` pill (`<Pill name="Weight">72 kg</Pill>`): the name keeps the tone\'s tint and the children sit on the surface beside it. Keep the name to a word or two.',
          "`onRemove` adds an x button after the text, for a chip the reader can drop (an attachment, a filter); it is named `Remove` and the pill's text (`Remove invoice.pdf`) when that text is a string, and `removeLabel` replaces the whole name, for another wording or language. On a link or button Pill the x is a separate button beside it, never nested inside.",
          "A Pill that goes somewhere takes `href` (`external` for a new tab; an in-app one goes through your router's `Link` on `LinkProvider`); one that does something takes `onClick`.",
          "A Pill beside a card's title is the Card's `status`, not a hand-built row. A message to read is a `Callout`, and an action is a `Button`.",
        ],
        dont: [
          "Never make a row of clickable `Pill`s a filter: a filter is pressed `Button`s in a `Fieldset`.",
        ],
      },
      accessibility: [
        'A two-tone Pill reads "Weight: 72 kg" to a screen reader (a visually hidden colon follows the label). The x of `onRemove` is a `<button type="button">` with its name (`removeLabel`, or "Remove" and the pill\'s text) as its `aria-label` and its tooltip, with the icon `aria-hidden`.',
        "A plain Pill is a `<span>`; the dot and the `icon` are `aria-hidden`. The tone is colour only, so the text must say the status itself.",
        'With `href` it is a link and with `onClick` a `<button type="button">`; both dim on hover and show the focus ring.',
        '`external` adds `target="_blank"` and `rel="noreferrer"`.',
      ],
      api: ["Pill"],
      types: ["PillTone"],
    },
    {
      slug: "steps",
      name: "Steps",
      summary: "A numbered list of things to do, in order.",
      whenToUse: "The way into a product: install, log in, run.",
      siblings: [
        { slug: "bullet-list", when: "The items have no order." },
        { slug: "timeline", when: "The items already happened: a history, each with its time." },
      ],
      pairs: ["Steps/Numbers", "Steps/Order"],
      usage: {
        do: [
          "Give each `Step` a `title` and, as its children, one line of detail. A step with only a `title` is fine.",
          "For things done in order only. Nothing here is done or current, so it is not a progress indicator.",
          "A list with no order is a `BulletList`.",
          'In an empty view, put `Steps` inside the `EmptyState` as the "get started" list.',
          '`size="lg"` is a landing page\'s way in: two to four steps side by side from `md`, each number at feature size, stacked on a phone. `Step` takes its size from its `Steps`.',
        ],
        dont: [
          "Do not type the numbers: `Steps` counts them, so a step can sit behind a condition and the rest still run 1, 2, 3.",
        ],
      },
      accessibility: [
        '`Steps` is an `<ol role="list">` and each `Step` an `<li>`, so a screen reader announces the list and each step\'s position.',
        "The drawn number is `aria-hidden`, so it is not read twice.",
        "Name the list with `aria-label`.",
      ],
      api: ["Steps", "Step"],
      types: ["StepsSize"],
    },
    {
      slug: "timeline",
      name: "Timeline",
      summary: "A vertical list of events on a rail.",
      whenToUse: "A history of what happened and when: status changes, a record's activity.",
      siblings: [
        { slug: "text-diff", when: "A longer text changed, line by line." },
        { slug: "bullet-list", when: "The items have no order and no time." },
        { slug: "steps", when: "The items are a sequence the reader still has to follow." },
      ],
      pairs: ["Timeline/Events", "Timeline/NoEvents", "Timeline/FieldChange"],
      usage: {
        do: [
          "Name the list with `label`, and order the `TimelineItem`s yourself, newest or oldest first.",
          "A `TimelineItem` has a `title` (a `Pill` or a short label), a `time` you have already formatted for the reader, and an optional note as its children.",
          "`tone` colours the marker dot with the Callout's set (`neutral`, `info`, `positive`, `warn`, `danger`); `neutral` is a plain ring.",
          "Give the Timeline an `empty`, an `EmptyState`, to draw when there are no items (one muted line here); without one it draws nothing.",
          "Numbered instructions are `Steps`, not a Timeline.",
          "Name who acted in `title`. For an agent acting for a person, write “<agent> for <person>”, as in “Intake agent for Alex Morgan”.",
          "Put one `FieldChange` in the `TimelineItem` children for each field the event changed. Give it the field name in `field` and the formatted values in `from` and `to`.",
          "Omit `from` or `to` or pass an empty string to show `noneLabel` in its place.",
        ],
        dont: ["Do not mark old and new by colour alone."],
      },
      accessibility: [
        "`Timeline` is an `<ol>` named by `label` (`aria-label`), and each `TimelineItem` is an `<li>`.",
        "The marker dot is `aria-hidden`, so `tone` is colour only: say the outcome in the `title`.",
        "`time` is plain text, as you formatted it.",
        "The old value is a `<del>` and the new value an `<ins>`. Each starts with a visually hidden label. The arrow is `aria-hidden`. Translate “Was”, “Now” and “None” with `fromLabel`, `toLabel` and `noneLabel`.",
      ],
      api: ["Timeline", "TimelineItem", "FieldChange"],
    },
    {
      slug: "disclosure",
      name: "Disclosure",
      summary: "A summary line that opens and closes a body under it.",
      whenToUse:
        "Detail the person may not need on first sight: a history, an FAQ answer, the fine print.",
      siblings: [
        {
          slug: "popover",
          when: "The detail floats beside its button and leaves the page as it is.",
        },
      ],
      pairs: ["Disclosure/Secondary", "Disclosure/Essential"],
      usage: {
        do: [
          "Give it a `summary` that says what is inside; the `children` are the body. It starts closed; `defaultOpen` starts it open.",
          "It keeps its own state. Several in a column are independent of each other.",
          "`bordered` draws it as a panel for a section that opens in place on a page of cards: a bordered box, the summary a full-width row that fills on hover, the body padded under a hairline.",
          "A collapsible section header in a list of rows is a `ListRow` with `expanded`, where the caller owns the state.",
          "It replaces `<details>` and `<summary>`.",
        ],
        dont: [
          "Do not hide what the person must read to carry on, such as an error or the one thing the page is for.",
        ],
      },
      accessibility: [
        "The summary is a real `<button>` with `aria-expanded` and `aria-controls`; Enter and Space toggle it.",
        'The body is a `role="group"` named by the summary, and hidden from assistive tech while closed.',
        "The chevron is decorative. The focus ring comes from the component.",
        "The body slides open and shut and the chevron turns; under `prefers-reduced-motion: reduce` it opens and closes at once. Find in page still finds text in a closed body and opens it.",
      ],
      api: ["Disclosure"],
    },
    {
      slug: "key-value-list",
      name: "KeyValueList",
      summary: "Labelled facts, one per row.",
      whenToUse: "A set of facts about one thing: size, status, dates, shortcut keys.",
      siblings: [
        { slug: "table", when: "Many records with the same columns, to read across and compare." },
        { slug: "list-row", when: "The items are things to open, not the fields of one record." },
        { slug: "meta-list", when: "A few short facts inline, with no labels to line up." },
      ],
      pairs: ["KeyValueList/FactsList", "KeyValueList/AlignStart"],
      usage: {
        do: [
          "Put a `KeyValue` with a `label` for each fact; the value is its children.",
          '`align="end"` is the default: each label at the left and its value right-aligned. `align="start"` puts every value left-aligned in one column beside the labels, which suits long values.',
          "A value can be any content, such as a `Kbd` for a shortcut.",
          '`total` closes a column of amounts: a firm rule above it and strong text. `tone` (`muted`, `positive`, `warn`, `danger`, `info`) colours the value on any row; a total that does not reconcile is `total tone="warn"`. Say it in words too, with a sign or "off", since colour alone does not.',
        ],
        dont: ["Do not build the rows by hand from a `Cluster`; a grid of records is a `Table`."],
      },
      accessibility: [
        "`KeyValueList` is a `<dl>`; each `KeyValue` is a `<div>` holding a `<dt>` for the label and a `<dd>` for the value, so a screen reader announces them as terms and definitions.",
        "`id`, `data-*` and `aria-*` go on the list and on each row.",
      ],
      api: ["KeyValueList", "KeyValue"],
      types: ["KeyValueAlign"],
    },
    ...mediaPages,
    ...shopPages,
    ...chatPages,
    outlineRegionPage,
  ],
};
