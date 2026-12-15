#!/usr/bin/env node
// create-agramlabs-theme — scaffold a new WordPress block theme from the
// Agramlabs boilerplate: copy → rebrand → git init → install → build.
// Zero runtime dependencies (uses only Node built-ins) so `npx` stays fast.

import { spawnSync } from 'node:child_process';
import {
	cpSync,
	existsSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const here = dirname(fileURLToPath(import.meta.url));
const templateDir = resolve(here, '..', 'template');

const c = {
	reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
	green: '\x1b[32m', cyan: '\x1b[36m', red: '\x1b[31m', yellow: '\x1b[33m',
};
const color = (code, s) => (stdout.isTTY ? `${code}${s}${c.reset}` : s);
const info = (s) => console.log(s);
const ok = (s) => console.log(`${color(c.green, '✔')} ${s}`);
const die = (s) => { console.error(`${color(c.red, '✖')} ${s}`); process.exit(1); };

// ---- arg parsing -----------------------------------------------------------

const parseArgs = (argv) => {
	const flags = {};
	const positionals = [];
	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		if (arg.startsWith('--')) {
			const [key, inlineVal] = arg.slice(2).split('=');
			if (key.startsWith('no-')) { flags[key.slice(3)] = false; continue; }
			if (inlineVal !== undefined) { flags[key] = inlineVal; continue; }
			const next = argv[i + 1];
			if (next === undefined || next.startsWith('--')) { flags[key] = true; }
			else { flags[key] = next; i += 1; }
		} else {
			positionals.push(arg);
		}
	}
	return { flags, positionals };
};

const HELP = `
${color(c.bold, 'create-agramlabs-theme')} — scaffold a WordPress block theme

${color(c.bold, 'Usage')}
  npx create-agramlabs-theme [target-dir] [options]

${color(c.bold, 'Run it from inside')} wp-content/themes/ ${color(c.dim, '(target-dir becomes the theme folder).')}

${color(c.bold, 'Options')}
  --name <string>         Theme display name        (e.g. "Acme Studio")
  --slug <string>         Prefix / text domain       (e.g. "acme") [a-z0-9_]
  --brand <string>        Brand word for labels      (default: derived from name)
  --author <string>       Author name
  --description <string>  style.css description
  --theme-uri <url>       Theme URI
  --author-uri <url>      Author URI
  --pm <npm|pnpm|yarn>    Package manager            (default: npm)
  --yes, -y               Accept defaults, skip prompts
  --force                 Allow a non-empty target directory
  --no-install            Skip dependency install
  --no-build              Skip the production asset build
  --no-git                Skip git init
  --help, -h              Show this help
`;

// ---- token helpers ---------------------------------------------------------

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const toSlug = (s) =>
	String(s).toLowerCase().trim()
		.replace(/[^a-z0-9]+/g, '_')   // separators -> underscore (PHP-safe)
		.replace(/^_+|_+$/g, '')
		.replace(/^([0-9])/, '_$1');   // can't start with a digit
const pascal = (slug) => slug.split('_').filter(Boolean).map(cap).join('');

// literal replaceAll that is safe against `$` in the replacement string
const replaceAllLiteral = (haystack, find, repl) =>
	haystack.split(find).join(repl);

// ---- prompting -------------------------------------------------------------

const ask = async (rl, label, def) => {
	const suffix = def ? ` ${color(c.dim, `(${def})`)}` : '';
	const answer = (await rl.question(`${color(c.cyan, '?')} ${label}${suffix}: `)).trim();
	return answer || def || '';
};

// ---- file rewriting --------------------------------------------------------

const TEXT_EXTS = new Set([
	'.php', '.js', '.mjs', '.cjs', '.json', '.scss', '.css', '.html', '.htm',
	'.md', '.txt', '.xml', '.svg', '.yml', '.yaml', '.editorconfig',
]);
const TEXT_NAMES = new Set([
	'.distignore', '.gitignore', '.npmrc', '.editorconfig', '.env.example',
	'LICENSE', 'LICENSE.txt', 'CHANGELOG', 'README', 'AUTHORS', 'NOTICE',
]);

const isTextFile = (file) => {
	const name = basename(file);
	if (TEXT_NAMES.has(name)) return true;
	return TEXT_EXTS.has(extname(file).toLowerCase());
};

const walk = (dir, out = []) => {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (entry.name === 'node_modules' || entry.name === '.git') continue;
			walk(full, out);
		} else if (entry.isFile()) {
			out.push(full);
		}
	}
	return out;
};

// Ordered, most-specific-first. Every file gets these applied in sequence.
const buildReplacements = (t) => [
	['Agramlabs Boilerplate', t.name],          // style.css / footer display name
	['agramlabs-boilerplate', t.slug],          // styleguide text-domain refs
	['AGRAMLABS_STARTER', t.upper],             // PHP version constant base
	['Agramlabs_Starter', `${t.pascal}_Theme`], // @package docblock tag
	['AgramLabs', t.brand],                     // LICENSE copyright casing
	['Agramlabs', t.brand],                     // "Agramlabs Sections", author, etc.
	['AGRAMLABS', t.upper],                      // any remaining all-caps
	['agramlabs', t.slug],                       // functions, handles, text domain, css
];

const applyReplacements = (root, tokens) => {
	const rules = buildReplacements(tokens);
	let changed = 0;
	for (const file of walk(root)) {
		if (!isTextFile(file)) continue;
		const before = readFileSync(file, 'utf8');
		let after = before;
		for (const [find, repl] of rules) after = replaceAllLiteral(after, find, repl);
		if (after !== before) { writeFileSync(file, after); changed += 1; }
	}
	return changed;
};

const rewriteStyleCss = (root, t) => {
	const file = join(root, 'style.css');
	if (!existsSync(file)) return;
	const source = readFileSync(file, 'utf8');
	// Carry the boilerplate's version requirements over so they never drift from style.css.
	const keep = (field, fallback) => source.match(new RegExp(`^${field}:\\s*(.+)$`, 'm'))?.[1].trim() || fallback;
	const header =
`/*
Theme Name: ${t.name}
Theme URI: ${t.themeUri}
Author: ${t.author}
Author URI: ${t.authorUri}
Description: ${t.description}
Requires at least: ${keep('Requires at least', '7.0')}
Tested up to: ${keep('Tested up to', '7.2')}
Requires PHP: ${keep('Requires PHP', '8.3')}
Version: 0.1.0
License: GNU General Public License v2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html
Text Domain: ${t.slug}
Tags: block-theme, full-site-editing, custom-colors, custom-menu, editor-style, wide-blocks
*/
`;
	const body = source.replace(/^\/\*[\s\S]*?\*\/\s*/, '');
	writeFileSync(file, header + body);
};

const rewritePackageJson = (root, t) => {
	const file = join(root, 'package.json');
	if (!existsSync(file)) return;
	const pkg = JSON.parse(readFileSync(file, 'utf8'));
	pkg.name = t.slug.replace(/_/g, '-');
	pkg.version = '0.1.0';
	pkg.description = t.description;
	delete pkg.private;
	pkg.private = true;
	writeFileSync(file, `${JSON.stringify(pkg, null, '\t')}\n`);
};

// ---- command runners -------------------------------------------------------

const run = (cmd, args, cwd) => {
	const res = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
	return res.status === 0;
};

// ---- main ------------------------------------------------------------------

const main = async () => {
	const { flags, positionals } = parseArgs(process.argv.slice(2));
	if (flags.help || flags.h) { info(HELP); return; }

	if (!existsSync(templateDir)) {
		die(`Bundled template not found at ${templateDir}. (Run \`npm run sync\` if developing the CLI.)`);
	}

	const yes = Boolean(flags.yes || flags.y);
	const targetName = positionals[0] || flags.dir;
	const rl = (!yes) ? createInterface({ input: stdin, output: stdout }) : null;

	info('');
	info(color(c.bold, '  Create Agramlabs theme'));
	info(color(c.dim, '  A new WordPress block theme from the boilerplate.\n'));

	const a = {};
	a.dir = targetName || (rl ? await ask(rl, 'Theme folder name', 'my-theme') : 'my-theme');
	a.name = flags.name || (rl ? await ask(rl, 'Theme display name', cap(a.dir.replace(/[-_]+/g, ' '))) : cap(a.dir.replace(/[-_]+/g, ' ')));
	const slugDefault = toSlug(flags.slug || a.dir);
	a.slug = toSlug(flags.slug || (rl ? await ask(rl, 'Prefix / text domain [a-z0-9_]', slugDefault) : slugDefault));
	const brandDefault = a.name.split(/\s+/)[0];
	a.brand = flags.brand || (rl ? await ask(rl, 'Brand word (labels, author)', brandDefault) : brandDefault);
	a.author = flags.author || (rl ? await ask(rl, 'Author', a.brand) : a.brand);
	a.description = flags.description || (rl ? await ask(rl, 'Description', 'A Gutenberg-first WordPress theme.') : 'A Gutenberg-first WordPress theme.');
	a.themeUri = flags['theme-uri'] || (rl ? await ask(rl, 'Theme URI', '') : '');
	a.authorUri = flags['author-uri'] || (rl ? await ask(rl, 'Author URI', a.themeUri) : a.themeUri);
	if (rl) rl.close();

	if (!a.slug || !/^[a-z_][a-z0-9_]*$/.test(a.slug)) {
		die(`Invalid slug "${a.slug}". Use lowercase letters, numbers and underscores; must not start with a number.`);
	}

	const tokens = { ...a, upper: a.slug.toUpperCase(), pascal: pascal(a.slug) };
	const target = resolve(process.cwd(), a.dir);

	if (existsSync(target)) {
		const entries = statSync(target).isDirectory() ? readdirSync(target) : ['(file)'];
		if (entries.length && !flags.force) {
			die(`Target "${a.dir}" already exists and is not empty. Use --force to override.`);
		}
	}

	info('');
	info(`  ${color(c.dim, 'Folder ')} ${a.dir}`);
	info(`  ${color(c.dim, 'Name   ')} ${tokens.name}`);
	info(`  ${color(c.dim, 'Slug   ')} ${tokens.slug}  ${color(c.dim, `(fn prefix ${tokens.slug}_, const ${tokens.upper}_, pkg ${tokens.pascal}_Theme)`)}`);
	info(`  ${color(c.dim, 'Author ')} ${tokens.author}`);
	info('');

	// 1. copy
	cpSync(templateDir, target, { recursive: true });
	ok(`Copied boilerplate into ${color(c.bold, a.dir)}/`);

	// 2. rebrand
	rewriteStyleCss(target, tokens);
	rewritePackageJson(target, tokens);
	const changed = applyReplacements(target, tokens);
	ok(`Rebranded ${changed} file${changed === 1 ? '' : 's'} to "${tokens.slug}"`);

	// 3. git
	const pm = (flags.pm && ['npm', 'pnpm', 'yarn'].includes(flags.pm)) ? flags.pm : 'npm';
	if (flags.git !== false && !existsSync(join(target, '.git'))) {
		if (run('git', ['init', '-q'], target)) {
			run('git', ['add', '-A'], target);
			ok('Initialized git repository');
		}
	}

	// 4. install
	if (flags.install !== false) {
		info(color(c.dim, `\n  Installing dependencies with ${pm}…\n`));
		if (!run(pm, ['install'], target)) die(`${pm} install failed. Fix the error above and re-run it inside ${a.dir}/.`);
		ok('Installed dependencies');

		// 5. build
		if (flags.build !== false) {
			info(color(c.dim, '\n  Building assets…\n'));
			if (!run(pm, ['run', 'build'], target)) {
				info(color(c.yellow, '  Build failed — run it manually once dependencies are sorted.'));
			} else {
				ok('Built CSS and JS assets');
			}
		}
	}

	info('');
	ok(`${color(c.bold, tokens.name)} is ready.`);
	info('');
	info('  Next steps:');
	info(color(c.cyan, `    cd ${a.dir}`));
	if (flags.install === false) info(color(c.cyan, `    ${pm} install`));
	if (flags.build === false) info(color(c.cyan, `    ${pm} run build`));
	info(color(c.cyan, `    ${pm} run dev`) + color(c.dim, '   # Vite dev server'));
	info('');
	info('  Then activate the theme in WordPress admin → Appearance → Themes.');
	info('');
};

main().catch((err) => die(err?.stack || String(err)));
