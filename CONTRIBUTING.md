# Contributing to filter_netlab

Thank you for helping. This plugin is part of the NetLab family:
[filter_netlab](https://github.com/blagojevicboban/moodle-filter_netlab) (interactive network simulator and grader),
[tiny_netlab](https://github.com/blagojevicboban/moodle-tiny_netlab) (TinyMCE editor integration) and
[qtype_netlab](https://github.com/blagojevicboban/moodle-qtype_netlab) (auto-graded network lab questions).
If you work with Claude Code, the skill in `.claude/skills/netlab-contributing/` has the same rules in more detail.

## Workflow

1. Take an open issue (or open one first) and say in it that you are working on it.
2. Create a branch from `main`: `fix/<short-name>` or `feature/<short-name>`. Never push to `main` directly.
3. One topic per pull request; describe what changes for teachers or students and how you tested it.
4. Merge when CI is green.
5. Feature and fix pull requests do not change `version.php`, `CHANGELOG.md` or `description.html`; these change in a
   release commit (see Releases below). Say in the pull request when your change needs an upgrade step, a capability,
   a cache or a web service.

## Rules

- Every PHP, JavaScript, `.mjs` and Mustache file starts with the full Moodle GPL boilerplate header.
- No hard-coded user-facing text, including `aria-label`, `title` and `placeholder`. Add strings to `lang/en`,
  `lang/sr_lt` and `lang/sr_cr` (ekavian Serbian), sorted strictly alphabetically with no inline comments. Workspace
  texts in `filter_netlab` are `str('ui_<name>')` from `amd/src/strings.js` plus the same key in the three lang files
  (`tests/js/strings.test.mjs` checks it); the output of the simulated devices stays English.
- No larger HTML built in JavaScript (use Mustache templates or `createElement` with `textContent`).
- No dynamic `import('./...')` inside `amd/src/`, and no `.js` at the end of a relative import (RequireJS would request it as a URL).
- Simulator engine and CLI changes must include unit tests in `tests/js/*.test.mjs`.
- Changes to the `netlab/v1` topology format must remain backward compatible.
- Privacy API and capability checks as expected by the Moodle Plugins directory reviewers.
- No emoji in code, texts or examples.

## Checks (the same as CI)

```sh
moodle-plugin-ci phplint
moodle-plugin-ci phpcs --max-warnings 0
moodle-plugin-ci phpdoc --max-warnings 0
moodle-plugin-ci validate
moodle-plugin-ci savepoints
moodle-plugin-ci mustache
moodle-plugin-ci grunt --max-lint-warnings 0
moodle-plugin-ci phpunit --fail-on-warning
```

Node tests: `node --import ./tests/register.mjs --test tests/js/*.test.mjs`.

Commit `amd/build` together with `amd/src` (`npx grunt amd` in the Moodle root).

## Releases

Releases are made by the maintainer after pull requests are merged and CI on `main` is green. Order when several
plugins change: `filter_netlab` first, then `tiny_netlab` and `qtype_netlab` (dependencies first). The three keep the
same `version` and `release`.

1. `version.php`: `version` = date and two digits (`YYYYMMDDXX`), `release`, `maturity` stays `MATURITY_STABLE`; raise
   `dependencies` on `filter_netlab` in tiny and qtype to the new filter `version`.
2. `CHANGELOG.md`: a new section on top, `## <release> - <date> (stable)`, what changes for teachers and students.
3. `README.md` and `description.html`: `What's New in v<release>` only; Marketplace-safe HTML only (`p`, `div`, `a`,
   `img`, `ul`, `ol`, `li`, `strong`, `em`, `code`, `br`, `hr`), at most 7000 characters, no emoji.
4. Commit `Release filter_netlab <release>`, push, wait for CI of `main`, then `git tag -a v<release>` and
   `git push origin v<release>`. A pushed tag is never moved: a fix is a new patch release.
5. ZIP: `git archive --format=zip --prefix=netlab/ -o filter_netlab-<release>.zip HEAD` (`.gitattributes` leaves out
   `.claude`, `docs`, `tests` and `.github`).
6. Release notes for the upload form: plain sentences and `-` bullets, no quotes, parentheses, `<`, `>`, `$`, `{}` or
   code-like names (the upload page is behind Cloudflare). Send ZIPs and notes to the maintainer, who uploads them.
7. demo.codelabedu.com takes `main` of the three plugins by itself within 15 minutes of a push.

## Security

Do not open public issues for security problems: write to the maintainer through the contact on the GitHub profile.

## Licence

By contributing you agree that your contribution is released under the GNU GPL v3 or later, like the plugin.
