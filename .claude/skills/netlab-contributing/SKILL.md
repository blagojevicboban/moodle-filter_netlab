---
name: netlab-contributing
description: Rules and checks for contributing to the NetLab Moodle plugins (tiny_netlab, filter_netlab, qtype_netlab): topology editor, interactive network simulator, IOS-like CLI, protocols, presets, translated workspace texts and auto-graded questions with a server-side check. Use while writing or changing any PHP, JavaScript, Mustache, CSS or language string in these repositories, before opening a pull request, when preparing a release, and when the user asks whether a change is ready. Covers what the Moodle Plugins reviewers flag, the workspace strings, the JS grader and PHP verifier, the checks CI runs and the release steps.
---

# Contributing to the NetLab plugins

The family:

- `filter_netlab` (core): client-side network simulator (engine, protocols, IOS-like CLI, presets, SVG workspace,
  JavaScript grader). Its AMD modules are imported by the other two.
- `tiny_netlab`: TinyMCE button and dialog that insert and edit a topology embed (`data-netlab`, `data-topology`).
- `qtype_netlab`: question type with graded labs, a visual test builder and a PHP verifier
  (`classes/local/verifier.php`) that re-checks the grade on the server.

`tiny_netlab` and `qtype_netlab` depend on `filter_netlab` (`$plugin->dependencies`) and the three keep the same
`version` number and `release`. Read `CONTRIBUTING.md` of the repository first.

## Workflow

- One issue per pull request, from a branch `fix/<name>` or `feature/<name>`; `Fixes #N` in the description.
- In a feature or fix pull request do not change `version.php`, `CHANGELOG.md` or `description.html`; they change in a
  release commit (see Releases). Say in the pull request when a change needs an upgrade step, a capability, a cache or
  a web service.
- Commit messages in English, one line saying what changes for the user. Never commit keys or passwords.
- Push to your branch, never directly to `main`.

## Strings

- Workspace texts (everything in `filter_netlab/amd/src/ui/`): `str('ui_<name>', {param: value})` from
  `amd/src/strings.js`. A new text needs **all three**: the key in `STR` of `strings.js` (the English fallback, also used
  by the Node tests and the standalone `demo/index.html`) and `$string['ui_<name>']` in `lang/en`, `lang/sr_lt` and
  `lang/sr_cr`. Placeholders are `{$a->name}` in both places. `tests/js/strings.test.mjs` fails when a key is missing
  or the placeholders differ.
- Entry points load the texts with `filter_netlab/langload` `load()` before they build a workspace (viewer.js,
  `tiny_netlab` ui.js, `qtype_netlab` attempt.js). The loaded texts sit on `globalThis.netlabStrings`, because a
  relative import and an import by component name are two copies of a module in the AMD loader.
- The function is called `str`, not `S`: ESLint `new-cap` rejects an uppercase function name. Object keys of `STR` are
  quoted (`camelcase`).
- Output of the simulated devices (CLI replies, packet dumps, protocol names such as ARP or OSPF) stays English on
  purpose, as on real equipment.
- Other PHP texts: `get_string()`. Mustache: `{{#str}}`. Each capability in `db/access.php` needs a lang string
  (`netlab:viewplugin` in tiny_netlab). Keys in the lang files are sorted strictly alphabetically, no inline comments.
- Only `en`, `sr_lt` and `sr_cr` are written by hand. Serbian is **ekavian** (rešenje, vrednost, posle, promenljiva,
  ocena), never ijekavian; check with
  `grep -rnE "ije|ије|[rmvdbctpsz]je|[рмвдбцтпсз]је" lang/sr_*/` (nije, dijagram, klijent, topologije are fine).
  `sr_cr` is the Cyrillic copy of `sr_lt`; technical terms (VLAN, DHCP, NetLab, CLI) stay in Latin letters.
- No emoji anywhere (buttons, strings, docs, examples).

## What the Moodle Plugins reviewers flag

Every item was reported on an earlier plugin of this author; do not repeat them.

1. Full GPL header with the line `This file is part of Moodle`, then `@copyright` and `@license`, in every PHP, JS,
   `.mjs` and Mustache file (a docblock with only `@copyright` and `@license` is not enough).
2. No hard-coded user-facing text, including `aria-label`, `title`, `placeholder` and error messages.
3. A lang string for every capability and every `get_string()` key; `pluginname` (and `filtername`) in a filter.
4. No larger HTML built in JavaScript: templates for panels and dialogs, `createElement` with `textContent` for small
   parts, SVG with `createElementNS`.
5. No `curl_init` in PHP (use `\curl` or `\core\http_client`), no `console.log`, no manual `requires->css()` for
   `styles.css`.
6. Privacy API, backup and restore for new question fields, capability checks and `require_sesskey()` for actions.
7. Repository names follow `moodle-{type}_{name}`; do not rename.
8. A hosted or paid service has to be named on the listing (NetLab has none: everything runs in the browser).

A release is tested in a real Moodle page (the demo or the dev Moodle): the CI does not start the browser code.

Run `node devtools/check-review.mjs moodle-filter_netlab moodle-tiny_netlab moodle-qtype_netlab` from the `C:\tsp`
workspace (maintainer tool) before a release; it must print OK for each.

## NetLab-specific rules

- **Engine and CLI:** a change in `filter_netlab/amd/src/engine/*`, `protocols/*` or `cli/*` comes with a unit test in
  `tests/js/*.test.mjs`. The engine must stay free of DOM and Moodle imports so Node can run it.
- **Grading checks:** a new check type goes into `filter_netlab/amd/src/grader.js` (JavaScript, runs in the browser), into
  `qtype_netlab/classes/local/verifier.php` when the server can verify it from the submitted topology (same result as the
  JavaScript one), into the test builder and the form (`edit_netlab_form.php`, `amd/src/test_builder.js`,
  `form_presets.js`), and into the lang files of qtype_netlab. Add tests in `tests/js/grader*.test.mjs` and
  `tests/question_test.php`.
- **Presets:** add to `filter_netlab/amd/src/presets.js` and to the list in `qtype_netlab` (`edit_netlab_form.php`,
  `form_presets.js`) with lang strings for the title; update the number of presets in `README.md`, `description.html` and
  the guides when you release.
- **Topology format `netlab/v1`:** changes stay backward compatible with saved topologies, embeds and question attempts.
- **Embeds:** `tiny_netlab` escapes `& < > " '` in `data-topology` and limits a topology to 512 KB; keep both.
- **Standalone demo:** `filter_netlab/demo/index.html` mounts `NetLabWorkspace` directly; serve the plugin folder with a
  server that adds `.js` to extension-less paths (`devtools/netlab-screenshots.mjs` has one). Keep the English fallback working.
- **Modules:** relative imports **without** `.js` inside one plugin (`../strings`, `./topology_svg`); other plugins by
  component name (`filter_netlab/ui/workspace`). RequireJS reads an id that ends in `.js` as a URL, so `../x.js` is a 404
  in Moodle (filter_netlab 0.4.0 and 0.4.1 did not start for this reason). Node resolves the extension-less imports
  through `tests/register.mjs`. Never `import('./x')` inside `amd/src`.

## Checks before a pull request (the same as CI)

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

- Node tests: `node --import ./tests/register.mjs --test tests/js/*.test.mjs` (filter_netlab), `node --test tests/*.test.mjs` (tiny_netlab).
- JavaScript: edit `amd/src`, build with `npx grunt amd` in the Moodle root and commit `amd/build` too. ESLint: lines up
  to 132 characters, complexity up to 20, no nested ternaries, `--max-lint-warnings 0`.
- CSS: stylelint with zero warnings (no `!important`).
- Accessibility of a new panel: keyboard reachable, labels on controls.
- CI runs five combinations (PHP 8.2/8.3, Moodle 4.5 to 5.3, MariaDB and PostgreSQL); guard APIs that older versions
  lack. `tiny_netlab` and `qtype_netlab` clone `filter_netlab` in CI, so push the filter first.
- Maintainer's machine: `bash devtools/sync-netlab.sh lint` (or without `lint` to build and upgrade) in WSL copies the
  three plugins into the dev Moodle; `node devtools/netlab-screenshots.mjs <dir>` makes the screenshots.

## Releases

Made by the release manager after the pull requests are merged and CI of `main` is green. Order: `filter_netlab`
first, then `tiny_netlab` and `qtype_netlab`. Follow the `moodle-plugin-release` skill of the workspace as well.

1. `version.php`: `version` = date and two digits, higher than the last (`YYYYMMDDXX`), `release`, `maturity`
   stays `MATURITY_STABLE`; raise `dependencies` on `filter_netlab` in tiny and qtype to the new filter `version`.
2. `CHANGELOG.md`: a new section on top, `## <release> - <date> (stable)`, what changes for teachers and students.
3. `README.md` and `description.html`: `What's New in v<release>` only; the Marketplace sanitizer keeps `p`, `div`,
   `a`, `img`, `ul`, `ol`, `li`, `strong`, `em`, `code`, `br`, `hr` (titles as `<p><strong>...</strong></p>`) and the
   field takes at most 7000 characters; link the Live demo <https://demo.codelabedu.com> and the repository.
   `node devtools/check-description.mjs <plugin>` must print OK.
4. Commit `Release <component> <release>`, push, wait for CI of `main`, then `git tag -a v<release>` and
   `git push origin v<release>`. A pushed tag is never moved: a fix is a new patch release.
5. ZIP: `git archive --format=zip --prefix=netlab/ -o dist/<component>-<release>.zip HEAD -- . ':!.github' ':!tests'
   ':!docs' ':!demo'` (`.gitattributes` already leaves out `.claude`, `docs`, `tests`, `.github`).
6. Release notes for the upload form: plain sentences and `-` bullets, no quotes, parentheses, `<`, `>`, `$`, `{}` or
   code-like names (the upload page is behind Cloudflare). The Short description (Overview, at most 256 characters) is
   not in any file: write a new one when features change.
7. The maintainer uploads to the Moodle Plugins directory (filter, tiny, qtype). demo.codelabedu.com takes `main` of all
   three plugins by itself within 15 minutes of a push.
