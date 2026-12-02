---
name: netlab-contributing
description: Rules and checks for contributing to the NetLab Moodle plugins (tiny_netlab, filter_netlab, qtype_netlab): topology editor, interactive network simulator, IOS CLI, protocols, presets and auto-graded questions. Use while writing or changing any PHP, JavaScript, Mustache, CSS or language string in these repositories, before opening a pull request, and when the user asks whether a change is ready.
---

# Contributing to the NetLab plugins

The family:
- `filter_netlab` (core): client-side network simulator engine (L1/L2/L3/L4, routing, switching, Wi-Fi, IPv6, services, Cisco IOS CLI, presets, visual workspace, grader).
- `tiny_netlab`: TinyMCE editor plugin that inserts and edits interactive NetLab topology embeds (`data-netlab` / `data-topology`). Depends on `filter_netlab`.
- `qtype_netlab`: Moodle question type with auto-graded topology/CLI labs. Depends on `filter_netlab`.

All three plugins use a version lock on `filter_netlab` (`$plugin->dependencies = ['filter_netlab' => ...]`). Read `CONTRIBUTING.md` of the repository first.

## Workflow

- One issue per pull request, from a branch `fix/<name>` or `feature/<name>`; `Fixes #N` in the description.
- In a feature or fix pull request do not change `version.php`, `CHANGELOG.md` or `description.html`; they change in a release commit (see Releases). Say in the pull request when a change needs an upgrade step, a capability, a cache or a web service.
- Commit messages in English: one line saying what changes for the user. Never commit keys or passwords.
- Push to your branch, never directly to `main`.

## Rules

1. **GPL boilerplate header**: every PHP, JavaScript (`amd/src/*.js`), `.mjs` and Mustache file starts with the full Moodle GPL banner containing `This file is part of Moodle`, followed by a docblock with `@copyright 2026 Boban Blagojević` and `@license http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later` (`@module <component>/<name>` for AMD modules).
2. **No hard-coded user-facing text**: every visible or audible string (including `aria-label`, `title`, `placeholder`, button labels, error messages) comes from `lang/en/<component>.php`, `lang/sr_lt/<component>.php`, and `lang/sr_cr/<component>.php`. Keys must be sorted strictly alphabetically with no inline comments between `$string[...]` entries. Serbian is **ekavian** (rešenje, vrednost, posle, promenljiva, ocena), never ijekavian.
3. **No large HTML built in JavaScript**: panels and dialogs go into `templates/<name>.mustache` rendered with `core/templates`; small dynamic elements use `document.createElement` + `textContent` (or `createElementNS` for SVG).
4. **No emoji** anywhere in code, strings, docs, or examples.
5. **No dynamic `import('./x')`** inside `amd/src/`: Moodle's RequireJS/Rollup bundler requires static AMD imports.
6. **Security and Moodle APIs**: Privacy API updated for personal data, backup/restore for new question fields, capability checks and `require_sesskey()` where needed, proper HTML attribute escaping (`& < > " '`).

## NetLab-specific rules

- **Simulator engine & CLI changes**: any change in `filter_netlab/amd/src/engine/*` or `cli/*` must include unit tests in `filter_netlab/tests/js/*.test.mjs`.
- **New grading check types**: add the evaluator in `filter_netlab/amd/src/grader.js` (and server-side verification in `qtype_netlab`), add the check option in `qtype_netlab/edit_netlab_form.php`, `qtype_netlab/amd/src/form_presets.js` (and visual test builder), and add strings in `lang/en`, `lang/sr_lt`, `lang/sr_cr`.
- **New presets**: add to `filter_netlab/amd/src/presets.js`, expose in `qtype_netlab` preset list, localize preset names, and update the preset count in `README.md` and `description.html` at release time.
- **Topology format compatibility**: changes to the `netlab/v1` JSON topology schema must remain backward compatible with existing saved topologies, embeds, and question attempts.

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

- `filter_netlab` Node tests: `node --test tests/js/*.test.mjs`
- `tiny_netlab` Node tests: `node --test tests/*.test.mjs`
- Review checklist: `node devtools/check-review.mjs moodle-tiny_netlab` (and `filter_netlab`, `qtype_netlab`).
- JavaScript: edit `amd/src`, build `amd/build` with `npx grunt amd` (or `devtools/sync.sh` in WSL Moodle), and commit `amd/build` together with `amd/src`. ESLint enforces max-len 132, complexity <= 20, and `--max-lint-warnings 0`.
- After any local change, sync to the WSL dev Moodle with `devtools/sync.sh`.

## Releases

Follow the `moodle-plugin-release` skill. Order when multiple plugins change: `filter_netlab` first, then `tiny_netlab` and `qtype_netlab` (dependencies first).

1. Bump `version` (`YYYYMMDDXX`), `release`, and `dependencies` in `version.php`.
2. Update `CHANGELOG.md`, `README.md`, and `description.html` (under 7000 chars, Marketplace-safe HTML only, no emoji).
3. Commit, push, wait for CI on `main` to be green across all 5 Moodle/PHP/DB matrix entries, then tag `v<release>`.
4. Build Marketplace ZIPs with `git archive` (`.gitattributes` excludes `docs/`, `tests/`, `.github/`, `.claude/`).
5. Upload to Marketplace with Cloudflare-safe plain release notes (user performs the upload).
