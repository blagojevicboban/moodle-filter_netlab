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

import {NetLabWorkspace} from './ui/workspace-lazy';
import {load} from 'filter_netlab/langload';
import {attach} from './classlive-lazy';

/**
 * What the class view and follow the teacher need of one topology (see classlive.js).
 *
 * @param {NetLabWorkspace} workspace
 * @param {boolean} editable
 * @returns {object} the adapter
 */
function adapterFor(workspace, editable) {
    const listeners = [];
    const state = () => JSON.stringify(workspace.getTopologyJSON());
    let last = state();
    workspace.options.onChange = () => {
        const now = state();
        if (now !== last) {
            last = now;
            listeners.forEach((callback) => callback());
        }
    };
    return {
        root: workspace.root,
        editable,
        original: last,
        getState: state,
        setState: (json) => {
            workspace.loadTopology(JSON.parse(json));
            last = state();
        },
        onChange: (callback) => listeners.push(callback),
        mount: (element, json) => new NetLabWorkspace(element, {topology: JSON.parse(json), readOnly: true,
            showPresets: false}),
    };
}

/**
 * Initialize all unmounted NetLab simulator widgets in the document.
 *
 * @param {object} [work] the class view and follow the teacher: {contextid, share, view, broadcast, follow}
 */
export async function init(work = {}) {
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
        const workspace = new NetLabWorkspace(node, {topology, preset, readOnly, showPresets});
        // An exercise (a topology or a fixed preset) gets the class view and follow the teacher.
        if (work && work.contextid && (topology || node.dataset.preset)) {
            attach({adapter: adapterFor(workspace, !readOnly), work}).catch(() => null);
        }
    }
}
