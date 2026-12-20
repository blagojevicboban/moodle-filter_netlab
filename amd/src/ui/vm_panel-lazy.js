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
 * Virtual machine settings of a computer and the list of guests of a hypervisor, in the Config tab.
 *
 * @module     filter_netlab/ui/vm_panel-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {VM_KINDS, VM_MODES, formatForwards, guestsOf, parseForwards} from '../engine/virtualization-lazy';
import {str} from '../strings-lazy';

/**
 * A labelled field.
 *
 * @param {string} label
 * @param {HTMLElement} input
 * @param {HTMLElement} [extra]
 * @returns {HTMLElement}
 */
function field(label, input, extra = null) {
    const out = document.createElement('label');
    out.className = 'netlab-field';
    const text = document.createElement('span');
    text.textContent = label;
    out.append(text, input, ...(extra ? [extra] : []));
    return out;
}

/**
 * A select.
 *
 * @param {Array<Array<string>>} options value and text
 * @param {string} value
 * @param {object} api
 * @param {Function} apply
 * @returns {HTMLSelectElement}
 */
function select(options, value, api, apply) {
    const out = document.createElement('select');
    out.className = 'netlab-select';
    out.disabled = api.readOnly;
    options.forEach(([key, text]) => out.add(new Option(text, key, false, key === value)));
    out.addEventListener('change', () => {
        api.change(() => apply(out.value));
        api.redraw();
    });
    return out;
}

/**
 * A text input.
 *
 * @param {string} value
 * @param {object} api
 * @param {Function} apply throws on a value that does not fit
 * @returns {HTMLElement[]} the input and its error line
 */
function text(value, api, apply) {
    const input = document.createElement('input');
    input.className = 'netlab-input';
    input.type = 'text';
    input.value = value;
    input.disabled = api.readOnly;
    const error = document.createElement('span');
    error.className = 'netlab-field-error';
    error.setAttribute('role', 'alert');
    input.addEventListener('change', () => {
        try {
            const set = apply(input.value.trim());
            api.change(set);
            error.textContent = '';
        } catch (e) {
            error.textContent = str('ui_srv_badline', {line: e.message});
        }
    });
    return [input, error];
}

/**
 * Settings of a computer that can be a guest.
 *
 * @param {HTMLElement} container
 * @param {object} dev
 * @param {object} api {sim, readOnly, change(apply), redraw}
 */
function guestSettings(container, dev, api) {
    const hosts = Array.from(api.sim.devices.values()).filter((d) => d.type === 'hypervisor');
    if (!hosts.length && !dev.vm) {
        return;
    }
    const runsOn = [['', str('ui_vm_none')], ...hosts.map((h) => [h.id, h.hostname])];
    container.append(field(str('ui_vm_host'), select(runsOn, dev.vm?.host || '', api, (host) => {
        dev.vm = host ? {mode: 'nat', kind: 'vm', ...dev.vm, host} : null;
    })));
    if (!dev.vm) {
        return;
    }
    const named = (prefix, keys) => keys.map((k) => [k, str(`${prefix}_${k}`)]);
    container.append(field(str('ui_vm_kind'), select(named('ui_vm_kind', VM_KINDS), dev.vm.kind || 'vm', api, (kind) => {
        dev.vm.kind = kind;
    })));
    container.append(field(str('ui_vm_mode'), select(named('ui_vm_mode', VM_MODES), dev.vm.mode, api, (mode) => {
        dev.vm.mode = mode;
    })));
    if (dev.vm.mode === 'internal') {
        container.append(field(str('ui_vm_network'), ...text(dev.vm.network || 'intnet', api, (name) => () => {
            dev.vm.network = name || 'intnet';
        })));
    }
    if (dev.vm.mode === 'nat') {
        container.append(field(str('ui_vm_forwards'), ...text(formatForwards(dev.vm.forwards), api, (value) => {
            const forwards = parseForwards(value);
            return () => {
                dev.vm.forwards = forwards;
            };
        })));
    }
}

/**
 * The guests of a hypervisor.
 *
 * @param {HTMLElement} container
 * @param {object} dev
 * @param {object} api
 */
function guestList(container, dev, api) {
    const title = document.createElement('h4');
    title.className = 'netlab-section-title';
    title.textContent = str('ui_vm_guests');
    const list = document.createElement('pre');
    list.className = 'netlab-pdu-detail';
    list.textContent = guestsOf(api.sim, dev).map((g) => {
        const ip = Array.from(g.interfaces.values()).find((i) => i.ip)?.ip || '-';
        const where = g.vm.mode === 'internal' ? `internal ${g.vm.network || 'intnet'}` : g.vm.mode;
        return `${g.hostname}  ${g.vm.kind || 'vm'}  ${where}  ${ip}  ${formatForwards(g.vm.forwards)}`.trim();
    }).join('\n') || str('ui_vm_noguests');
    container.append(title, list);
}

/**
 * Add the virtualization part of the Config tab.
 *
 * @param {HTMLElement} container
 * @param {object} dev
 * @param {object} api {sim, readOnly, change(apply), redraw}
 */
export function renderVm(container, dev, api) {
    if (dev.type === 'hypervisor') {
        guestList(container, dev, api);
    } else if (dev.type === 'pc' || dev.type === 'server') {
        guestSettings(container, dev, api);
    }
}
