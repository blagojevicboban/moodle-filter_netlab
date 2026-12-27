// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License

/**
 * Every text of the workspace is a language string in all shipped languages.
 *
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STR, str, setStrings} from '../../amd/src/strings-lazy.js';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

test('every str() key used in the workspace exists in strings.js', () => {
    const used = new Set();
    for (const file of ['amd/src/ui/workspace-lazy.js', 'amd/src/ui/sim_panel-lazy.js', 'amd/src/ui/topology_svg-lazy.js']) {
        for (const m of read(file).matchAll(/\bstr\('([a-z0-9_]+)'/g)) {
            used.add(m[1]);
        }
    }
    assert.ok(used.size > 100);
    for (const key of used) {
        assert.ok(STR[key] !== undefined, `missing in strings.js: ${key}`);
    }
});

test('every string of strings.js is in lang/en, sr_lt and sr_cr with the same placeholders', () => {
    for (const lang of ['en', 'sr_lt', 'sr_cr']) {
        const php = read(`lang/${lang}/filter_netlab.php`);
        for (const [key, text] of Object.entries(STR)) {
            const m = php.match(new RegExp(String.raw`\$string\['${key}'\] = '((?:[^'\\]|\\.)*)';`));
            assert.ok(m, `${lang}: missing ${key}`);
            const want = (text.match(/\{\$a->\w+\}/g) || []).sort().join();
            const have = (m[1].match(/\{\$a->\w+\}/g) || []).sort().join();
            assert.equal(have, want, `${lang}: placeholders of ${key}`);
        }
    }
});

test('str() fills placeholders and prefers loaded texts', () => {
    assert.equal(str('ui_removed', {hostname: 'R1'}), 'Removed R1.');
    setStrings({ui_removed: 'Uklonjen {$a->hostname}.'});
    assert.equal(str('ui_removed', {hostname: 'R1'}), 'Uklonjen R1.');
    assert.equal(str('ui_undo'), 'Undo');
    setStrings({});
});
