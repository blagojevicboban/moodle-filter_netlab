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
 * Cable panel of the workspace: RJ45 wire order of both plugs, cable category, and a cable tester.
 *
 * @module     filter_netlab/ui/cable_panel-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {CATEGORIES, STANDARDS, WIRES, linkFault, testCable} from '../engine/cabling-lazy';
import {str} from '../strings-lazy';

/**
 * Create an element.
 *
 * @param {string} tag
 * @param {object} [props] DOM properties
 * @param {Array<Node|string>} [children]
 * @returns {HTMLElement}
 */
function node(tag, props = {}, children = []) {
    const out = Object.assign(document.createElement(tag), props);
    children.forEach((child) => out.append(child));
    return out;
}

/**
 * A select with options.
 *
 * @param {Array<Array<string>>} options value and text
 * @param {string} value
 * @param {string} label accessible name
 * @param {Function} onChange
 * @returns {HTMLSelectElement}
 */
function select(options, value, label, onChange) {
    const items = options.map(([v, text]) => node('option', {value: v, textContent: text}));
    const out = node('select', {className: 'netlab-select'}, items);
    out.value = value;
    out.setAttribute('aria-label', label);
    out.addEventListener('change', () => onChange(out.value));
    return out;
}

/**
 * The eight wire selects of one plug with buttons that fill a standard.
 *
 * @param {object} link
 * @param {string} end 'a' or 'b'
 * @param {object} hooks {readOnly, change}
 * @returns {HTMLElement}
 */
function plug(link, end, hooks) {
    const device = link[end].deviceId;
    const title = str('ui_cable_plug', {end: end.toUpperCase(), device});
    const box = node('fieldset', {className: 'netlab-cable-plug'}, [node('legend', {textContent: title})]);
    const options = [['', str('ui_wire_none')], ...WIRES.map((w) => [w, str(`ui_wire_${w}`)])];
    for (let i = 0; i < 8; i++) {
        const control = select(options, link.wiring[end][i] || '', `${title}, ${str('ui_cable_pin', {pin: i + 1})}`, (value) => {
            hooks.change(() => {
                link.wiring[end][i] = value;
            });
        });
        control.disabled = hooks.readOnly;
        box.append(node('label', {className: 'netlab-cable-pin'}, [
            node('span', {textContent: str('ui_cable_pin', {pin: i + 1})}),
            node('span', {className: `netlab-wire netlab-wire-${link.wiring[end][i] || 'none'}`}),
            control,
        ]));
    }
    if (!hooks.readOnly) {
        Object.keys(STANDARDS).forEach((name) => {
            box.append(node('button', {
                type: 'button',
                className: 'netlab-btn-sm',
                textContent: name,
                onclick: () => hooks.change(() => {
                    link.wiring[end] = [...STANDARDS[name]];
                }),
            }));
        });
    }
    return box;
}

/**
 * The tester result of a wired cable.
 *
 * @param {object} link
 * @returns {HTMLElement}
 */
function tester(link) {
    const result = testCable(link.wiring);
    const rows = result.pins.map((p) => node('tr', {}, [
        node('td', {textContent: String(p.pin)}),
        node('td', {textContent: p.to === null ? '-' : String(p.to)}),
        node('td', {textContent: str(`ui_pinstate_${p.state}`)}),
    ]));
    const titles = ['ui_cable_pin_a', 'ui_cable_pin_b', 'ui_cable_state'];
    const head = node('tr', {}, titles.map((k) => node('th', {textContent: str(k)})));
    const summary = [str(`ui_cabletype_${result.type}`), ...result.standards.filter(Boolean)];
    if (result.splitPair) {
        summary.push(str('ui_cable_splitpair'));
    }
    return node('div', {}, [
        node('strong', {textContent: str('ui_cable_tester')}),
        node('table', {className: 'netlab-calc-table'}, [head, ...rows]),
        node('p', {textContent: summary.join(' | ')}),
    ]);
}

/**
 * Category and length of a link.
 *
 * @param {object} link
 * @param {object} hooks
 * @returns {HTMLElement}
 */
function medium(link, hooks) {
    const options = [['', str('ui_cable_default')], ...Object.keys(CATEGORIES).map((k) => [k, str(`ui_category_${k}`)])];
    const category = select(options, link.media?.category || '', str('ui_cable_category'), (value) => hooks.change(() => {
        link.media = value ? {...(link.media || {}), category: value} : null;
    }));
    category.disabled = hooks.readOnly;
    const length = node('input', {type: 'number', min: '1', className: 'netlab-input', value: String(link.media?.length || '')});
    length.setAttribute('aria-label', str('ui_cable_length'));
    length.disabled = hooks.readOnly || !link.media || Boolean(link.media.fixed);
    length.addEventListener('change', () => hooks.change(() => {
        link.media = {...link.media, length: Number(length.value) || 0};
    }));
    const limit = CATEGORIES[link.media?.category];
    const info = limit ? str('ui_cable_limit', {length: limit.maxLength, speed: limit.speed}) : '';
    return node('div', {className: 'netlab-sim-controls'}, [
        node('span', {textContent: str('ui_cable_category')}), category,
        node('span', {textContent: str('ui_cable_length')}), length,
        node('span', {textContent: info}),
    ]);
}

/**
 * Build the panel. It redraws itself after every change.
 *
 * @param {object} api {sim: () => simulator, readOnly: boolean, beforeChange: Function, afterChange: Function, close: Function}
 * @returns {HTMLElement}
 */
export function buildCablePanel(api) {
    const panel = node('div', {className: 'netlab-calc-panel'});
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', str('ui_cable_title'));
    let chosen = '';

    const draw = () => {
        panel.textContent = '';
        const links = Array.from(api.sim().links.values()).filter((l) => l.cable !== 'wireless' && l.cable !== 'serial');
        const link = links.find((l) => l.id === chosen) || links[0];
        const name = (l) => `${l.id}: ${l.a.deviceId} ${l.a.iface} - ${l.b.deviceId} ${l.b.iface}`;
        const head = node('div', {className: 'netlab-sim-controls'}, [
            node('strong', {textContent: str('ui_cable_title')}),
            node('button', {type: 'button', className: 'netlab-btn-sm', textContent: str('ui_calc_close'), onclick: api.close}),
        ]);
        panel.append(head);
        if (!link) {
            panel.append(node('p', {textContent: str('ui_cable_nolinks')}));
            return;
        }
        chosen = link.id;
        head.append(select(links.map((l) => [l.id, name(l)]), link.id, str('ui_cable_choose'), (value) => {
            chosen = value;
            draw();
        }));
        const hooks = {
            readOnly: api.readOnly || Boolean(link.locked),
            change: (apply) => {
                api.beforeChange();
                apply();
                api.afterChange();
                draw();
            },
        };
        panel.append(medium(link, hooks));
        const fault = linkFault(link);
        const status = node('p', {textContent: fault ? str('ui_cable_down') : str('ui_cable_ok')});
        status.setAttribute('aria-live', 'polite');
        panel.append(status);
        if (link.wiring) {
            const parts = [plug(link, 'a', hooks), plug(link, 'b', hooks), tester(link)];
            panel.append(node('div', {className: 'netlab-calc-grid'}, parts));
        } else if (!hooks.readOnly) {
            panel.append(node('button', {
                type: 'button',
                className: 'netlab-btn-sm',
                textContent: str('ui_cable_make'),
                onclick: () => hooks.change(() => {
                    link.wiring = {a: ['', '', '', '', '', '', '', ''], b: ['', '', '', '', '', '', '', '']};
                }),
            }));
        }
    };
    draw();
    panel.refresh = draw;
    return panel;
}
