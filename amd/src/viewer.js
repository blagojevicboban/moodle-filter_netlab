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
 * Plain-text statement before a NetLab embed.
 *
 * @param {HTMLElement} node
 * @returns {string}
 */
function taskOf(node) {
    const before = node.previousElementSibling;
    return before && /^(P|H[1-6]|DIV)$/.test(before.tagName) && !before.querySelector('[data-netlab]')
        ? before.textContent.trim().slice(0, 1500) : '';
}

/**
 * Mount the optional Lab Tutor character (local_labtutor) beside an editable NetLab simulator.
 *
 * @param {HTMLElement} node
 * @param {NetLabWorkspace} workspace
 * @param {boolean} readOnly
 * @param {?object} tutor
 */
async function addTutor(node, workspace, readOnly, tutor) {
    if (!tutor || readOnly || !workspace || !workspace.root) {
        return;
    }
    const task = taskOf(node);
    try {
        const {mount: mountTutor} = await import('local_labtutor/avatar');
        await mountTutor(workspace.root, {
            contextid: tutor.contextid,
            kind: 'netlab',
            name: tutor.name,
            ai: tutor.ai,
            openquiz: tutor.openquiz || '',
            speech: Boolean(tutor.speech),
            speechlang: tutor.speechlang || '',
            lang: () => 'Cisco IOS / Networking',
            getTask: () => task,
            getWork: () => {
                try {
                    return JSON.stringify(workspace.getTopologyJSON()).slice(0, 5000);
                } catch (e) {
                    return '';
                }
            },
            getProblem: () => {
                const el = workspace.root.querySelector('.netlab-cli-output, .netlab-events, .alert-danger');
                const text = el ? el.textContent.trim() : '';
                return text.length > 1000 ? text.slice(-1000) : text;
            },
            getOutcome: () => (workspace.root.querySelector('.alert-danger, .netlab-drop') ? 'error' : ''),
        });
    } catch (e) {
        // Optional companion plugin: without local_labtutor the simulator works as before.
    }
}

/**
 * Initialize all unmounted NetLab simulator widgets in the document.
 *
 * @param {object} [work] the class view and follow the teacher: {contextid, share, view, broadcast, follow}
 * @param {?object} [tutor] Lab Tutor config (local_labtutor), null when off
 */
export async function init(work = {}, tutor = null) {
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
        addTutor(node, workspace, readOnly, tutor);
        // An exercise (a topology or a fixed preset) gets the class view and follow the teacher.
        if (work && work.contextid && (topology || node.dataset.preset)) {
            attach({adapter: adapterFor(workspace, !readOnly), work}).catch(() => null);
        }
    }
}
