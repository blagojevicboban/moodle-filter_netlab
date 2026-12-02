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
 * Moodle AMD viewer entrypoint for filter_netlab.
 * Finds all `[data-netlab]` containers on the page and mounts NetLabWorkspace.
 *
 * @module     filter_netlab/viewer
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {NetLabWorkspace} from './ui/workspace.js';
import {load} from 'filter_netlab/langload';

/**
 * Initialize all unmounted NetLab simulator widgets in the document.
 */
export async function init() {
    await load();
    const nodes = document.querySelectorAll('[data-netlab]:not([data-netlab-mounted])');
    for (const node of nodes) {
        node.setAttribute('data-netlab-mounted', '1');
        let topology = null;
        const specScript = node.querySelector('script[type="application/json"].netlab-data');
        if (specScript) {
            try {
                topology = JSON.parse(specScript.textContent);
            } catch (e) {
                topology = null;
            }
        } else if (node.dataset.topology) {
            try {
                topology = JSON.parse(node.dataset.topology);
            } catch (e) {
                topology = null;
            }
        }
        const preset = node.dataset.preset || 'router_on_a_stick';
        const readOnly = node.dataset.readonly === '1';
        const showPresets = node.dataset.showPresets !== '0';

        // Mount interactive simulator.
        new NetLabWorkspace(node, {topology, preset, readOnly, showPresets});
    }
}
