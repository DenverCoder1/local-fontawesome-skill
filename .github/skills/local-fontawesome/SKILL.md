---
name: local-fontawesome
description: Find SVG icons in a local Font Awesome kit by icon name, description, related keyword, or regular expression. Use when a project needs an icon, an icon replacement, or icon suggestions. Preserve the project's existing Font Awesome style and SVG source directory.
---

# Search a local Font Awesome kit

Use the `fa-search` CLI to find icons in the configured local Font Awesome kit.

## Check availability

Run:

```bash
fa-search --help
```

The kit path may come from `--kit`, `FONTAWESOME_KIT_PATH`, a
`.local-fontawesome.json` in the current project or a parent directory, or
`~/.local-fontawesome.json`. Copilot may not inherit an environment variable
exported in an interactive terminal, so use the user config when a kit must be
available globally. Do not copy icon metadata into the project to make a search
possible; fix the kit configuration instead.

## Keep icons consistent

Before selecting an icon, determine the project's established Font Awesome
style and directory:

1. Search existing code and assets for paths containing
   `svgs/<style>/`, copied Font Awesome SVG comments/classes, `fa-solid`,
   `fa-regular`, `fa-light`, `fa-thin`, `fa-duotone`, `fa-sharp`, or equivalent
   imports.
2. Prefer the style represented by the largest number of existing icons.
3. For every subsequent search, pass that style with `--style`. A repeatable
   `--style` filter is permitted only when the existing project intentionally
   uses those exact styles.
4. Never mix solid, regular, light, thin, duotone, sharp, or brand variants for
   the same icon set merely because another style appears first in search
   results.
5. `brands` and `custom-icons` are categories, not interchangeable substitutes
   for an interface-icon style.
6. If the project has no existing Font Awesome usage, choose the single style
   that best matches its visual system. Once chosen, use it for the rest of the
   task and mention the choice briefly.

Do not assume `solid` is the default.

## Search

Search patterns are case-insensitive regular expressions. Search the name,
label, aliases, and related metadata keywords together:

```bash
fa-search "alarm|clock|time" --style solid
fa-search "send|message|envelope" --style regular --json
```

Use `--details` while selecting:

```bash
fa-search "calendar.*add|event.*new" --style solid --details
```

After selecting an icon, retrieve its full SVG source with the exact icon name
and the established style:

```bash
fa-search show alarm-clock --style solid
```

Use the command's stdout as the SVG source. Do not rebuild the icon from its
metadata path or approximate it from the search result. The icon name and style
must be exact, and `show` requires `--style` when multiple style variants exist.

When adding the icon to the project:

If the project stores icons as SVG files in a specific directory:

```bash
fa-search show alarm-clock --style solid > path/to/project/icons/alarm-clock.svg
```

If the project stores SVG icons in string format, write the output of `fa-search show` to the appropriate asset file or variable according to the project's conventions.

Write to the project's existing icon asset directory. Before modifying the
file, verify that the destination directory and filename match project
conventions, then check that the command output begins with `<svg`.

To inspect all SVG source in a search, use `--contents` with the established
style filter:

```bash
fa-search "alarm|clock" --style solid --contents
```

With `--json`, `--contents` adds a `contents` field to each result instead of
replacing structured output.

When there are no results:

1. Retry with synonyms or a shorter regular-expression fragment.
2. Confirm the kit path and available style directories.
3. Report an explicit no-match if the concept is absent; do not silently choose
   an unrelated icon.

## Select and use an icon

1. Compare the label, matched keywords, and SVG path from `--json` or
   `--details`.
2. Choose a result whose meaning fits the UI action or concept.
3. Keep the selected style identical to the established project style.
4. Run `fa-search show <exact-name> --style <established-style>` to retrieve the
   selected SVG source. Prefer this command over reading or copying from the
   returned absolute path.
5. Preserve the icon's SVG content and filename unless project conventions
   require another name.
6. If several icons are added, use `--style <established-style>` for every
   search and verify every new source path has the same style directory.

Return the selected icon name, chosen style, matched keywords, and source path.
If the icon is copied into the project, also report the destination path.
