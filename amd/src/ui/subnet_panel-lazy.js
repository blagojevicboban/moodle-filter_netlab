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
 * Subnet calculator and VLSM planner panel of the workspace.
 *
 * @module     filter_netlab/ui/subnet_panel-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {describeSubnet, vlsmPlan} from '../engine/subnet-lazy';
import {str} from '../strings-lazy';

/**
 * Create an element with text and class.
 *
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function node(tag, className = '', text = '') {
    const out = document.createElement(tag);
    if (className) {
        out.className = className;
    }
    if (text) {
        out.textContent = text;
    }
    return out;
}

/**
 * Create a table from rows of cell texts.
 *
 * @param {Array<Array<string>>} rows
 * @param {Array<string>} [head]
 * @returns {HTMLElement}
 */
function table(rows, head = null) {
    const out = node('table', 'netlab-calc-table');
    const add = (cells, tag) => {
        const tr = node('tr');
        cells.forEach((cell) => tr.appendChild(node(tag, '', String(cell))));
        out.appendChild(tr);
    };
    if (head) {
        add(head, 'th');
    }
    rows.forEach((cells) => add(cells, 'td'));
    return out;
}

/**
 * Read "name hosts" lines of the planner.
 *
 * @param {string} text
 * @returns {Array<{name: string, hosts: number}>}
 */
export function parseRequirements(text) {
    return String(text || '').split('\n').map((line) => {
        const match = line.trim().match(/^(?:(.*?)[\s:=,]+)?(\d+)$/);
        return match ? {name: (match[1] || '').trim(), hosts: Number(match[2])} : null;
    }).filter(Boolean);
}

/**
 * Rows of the calculator result.
 *
 * @param {object} info result of describeSubnet
 * @returns {Array<Array<string>>}
 */
function calculatorRows(info) {
    return [
        [str('ui_calc_network'), `${info.network}/${info.prefix}`],
        [str('ui_calc_mask'), info.mask],
        [str('ui_calc_wildcard'), info.wildcard],
        [str('ui_calc_broadcast'), info.broadcast],
        [str('ui_calc_range'), `${info.firstHost} - ${info.lastHost}`],
        [str('ui_calc_hosts'), info.hostCount],
        [str('ui_calc_class'), info.ipClass],
        [str('ui_calc_scope'), str(`ui_scope_${info.scope}`)],
        [str('ui_calc_ip_binary'), info.ipBinary],
        [str('ui_calc_mask_binary'), info.maskBinary],
    ];
}

/**
 * Build the panel.
 *
 * @param {Function} onClose
 * @returns {HTMLElement}
 */
export function buildSubnetPanel(onClose) {
    const panel = node('div', 'netlab-calc-panel');
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', str('ui_calc_title'));

    const head = node('div', 'netlab-sim-controls');
    head.appendChild(node('strong', '', str('ui_calc_title')));
    const close = node('button', 'netlab-btn-sm', str('ui_calc_close'));
    close.type = 'button';
    close.addEventListener('click', onClose);
    head.appendChild(close);

    const field = (label, control) => {
        const wrap = node('label', 'netlab-calc-field');
        wrap.appendChild(node('span', '', label));
        wrap.appendChild(control);
        return wrap;
    };

    const address = node('input', 'netlab-input');
    address.type = 'text';
    address.value = '192.168.10.77/26';
    const result = node('div');
    result.setAttribute('aria-live', 'polite');
    const calculate = () => {
        result.textContent = '';
        const info = describeSubnet(address.value);
        result.appendChild(info ? table(calculatorRows(info)) : node('p', '', str('ui_calc_invalid')));
    };
    address.addEventListener('input', calculate);

    const base = node('input', 'netlab-input');
    base.type = 'text';
    base.value = '192.168.10.0/24';
    const wanted = node('textarea', 'netlab-input');
    wanted.rows = 4;
    wanted.value = 'LAN1 60\nLAN2 25\nWAN 2';
    const planBox = node('div');
    planBox.setAttribute('aria-live', 'polite');
    const button = node('button', 'netlab-btn-sm', str('ui_calc_plan'));
    button.type = 'button';
    button.addEventListener('click', () => {
        planBox.textContent = '';
        const plan = vlsmPlan(base.value, parseRequirements(wanted.value));
        if (!plan || !plan.blocks.length) {
            planBox.appendChild(node('p', '', str('ui_calc_invalid')));
            return;
        }
        planBox.appendChild(table(
            plan.blocks.map((b) => (b.network
                ? [b.name, b.hosts, `${b.network}/${b.prefix}`, b.mask, `${b.firstHost} - ${b.lastHost}`, b.broadcast]
                : [b.name, b.hosts, str('ui_calc_nofit'), '', '', ''])),
            [str('ui_calc_name'), str('ui_calc_wanted'), str('ui_calc_network'), str('ui_calc_mask'), str('ui_calc_range'),
                str('ui_calc_broadcast')]
        ));
        planBox.appendChild(node('p', '', str('ui_calc_used', {used: plan.used, total: plan.total})));
    });

    const grid = node('div', 'netlab-calc-grid');
    const left = node('div');
    left.appendChild(field(str('ui_calc_address'), address));
    left.appendChild(result);
    const right = node('div');
    right.appendChild(field(str('ui_calc_block'), base));
    right.appendChild(field(str('ui_calc_requirements'), wanted));
    right.appendChild(button);
    right.appendChild(planBox);
    grid.appendChild(left);
    grid.appendChild(right);

    panel.appendChild(head);
    panel.appendChild(grid);
    calculate();
    return panel;
}
