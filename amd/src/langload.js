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
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Loads the texts of the NetLab workspace from the language files of filter_netlab.
 * Every entry point (viewer, tiny_netlab dialog, qtype_netlab attempt) awaits load() before it builds a workspace.
 *
 * @module     filter_netlab/langload
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {get_strings as getStrings} from 'core/str';
import {STR, setStrings} from 'filter_netlab/strings-lazy';

let done = null;

/**
 * Load the workspace texts once.
 *
 * @returns {Promise<void>}
 */
export const load = () => {
    if (!done) {
        const keys = Object.keys(STR);
        done = getStrings(keys.map((key) => ({key, component: 'filter_netlab'}))).then((texts) => {
            const map = {};
            keys.forEach((key, i) => {
                map[key] = texts[i];
            });
            setStrings(map);
            return;
        }).catch(() => {
            // The English fallback in strings.js is used.
        });
    }
    return done;
};
