# create-agramlabs-theme

Scaffold a new WordPress block theme from the Agramlabs boilerplate with one command.

```bash
cd wp-content/themes
npx create-agramlabs-theme my-theme
```

This copies the boilerplate, rebrands it (prefix, text domain, `style.css` header,
`package.json`), runs `npm install`, and builds the assets — leaving a theme that is
ready to activate.

## Usage

```bash
# Interactive (prompts for name, slug, author, …)
npx create-agramlabs-theme my-theme

# Non-interactive
npx create-agramlabs-theme acme \
  --name "Acme Studio" --slug acme --author "Acme" \
  --description "Marketing site theme" --yes

# Also available as
npm create agramlabs-theme my-theme
```

### Options

| Flag | Description |
| --- | --- |
| `--name <string>` | Theme display name (e.g. `"Acme Studio"`) |
| `--slug <string>` | Prefix / text domain — `[a-z0-9_]`, can't start with a digit |
| `--brand <string>` | Brand word used in labels/author (default: first word of name) |
| `--author <string>` | Author name |
| `--description <string>` | `style.css` description |
| `--theme-uri <url>` / `--author-uri <url>` | Header URIs |
| `--pm <npm\|pnpm\|yarn>` | Package manager (default `npm`) |
| `--yes`, `-y` | Accept defaults, skip prompts |
| `--force` | Allow a non-empty target directory |
| `--no-install` / `--no-build` / `--no-git` | Skip those steps |

## What the rebrand changes

The slug drives an ordered, most-specific-first replacement across every source file:

| Original | Becomes (slug `acme`) | Used for |
| --- | --- | --- |
| `Agramlabs Boilerplate` | `Acme Studio` | display name |
| `Agramlabs_Starter` | `Acme_Theme` | `@package` docblock |
| `AGRAMLABS_STARTER` | `ACME` | version constant |
| `Agramlabs` | brand | labels, author |
| `agramlabs` | `acme` | function prefix, text domain, asset handles, CSS |

`style.css` and `package.json` are regenerated from your answers; the rest is text-replaced.

## Maintaining this package

The theme is the single source of truth. Before publishing, the theme is copied
into `template/` (gitignored, generated):

```bash
npm run sync        # regenerate ./template from the parent theme
npm publish         # prepack runs sync automatically
```
