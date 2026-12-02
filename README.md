# Local FontAwesome API

Search a local Font Awesome kit for SVG icons by name, description, related keyword,
or regular expression.

## Features

- Searches names, labels, aliases, and related keywords
- Supports regex patterns such as `alarm|clock|time`
- Filters by style or directory
- Finds custom icons without metadata
- Outputs paths, detailed rows, or JSON
- Shows the complete SVG source
- Includes a Copilot skill that preserves a project's existing icon style

## Set up the CLI

Requires Node.js 18 or newer.

Set the kit path:

```bash
export FONTAWESOME_KIT_PATH=/path/to/kit-xxxxxxxxxx-web
```

Install the command globally:

```bash
npm link
```

Search:

```bash
fa-search "alarm|clock|time"
fa-search "calendar" --style solid
fa-search "send|message" --style regular --details
fa-search "arrow.*right" --json
fa-search "clock" --style solid --contents  # Labels each SVG with <!-- icon-name -->
fa-search show alarm-clock --style solid
```

Without installing globally:

```bash
npm run search -- "alarm|clock|time"
```

## Set up the Copilot skill globally

Install the CLI and copy the project skill to
`~/.copilot/skills/local-fontawesome`:

```bash
npm run install:global
```

Verify:

```bash
fa-search --help
copilot skill list
```

Rerun `npm run install:global` after updating the project skill.

## To remove the Copilot skill:

```bash
rm -rf ~/.copilot/skills/local-fontawesome
```