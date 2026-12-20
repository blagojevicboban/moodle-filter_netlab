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
 * Security part of the Config tab: wireless protection, the proxy of a client and intrusion alerts.
 *
 * @module     filter_netlab/ui/security_panel-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {normalizeMac} from '../engine/ip-lazy';
import {AP_MODES} from '../engine/wireless-lazy';
import {str} from '../strings-lazy';

/**
 * A labelled control.
 *
 * @param {string} label
 * @param {HTMLElement[]} controls
 * @returns {HTMLElement}
 */
function field(label, controls) {
    const out = document.createElement('label');
    out.className = 'netlab-field';
    const text = document.createElement('span');
    text.textContent = label;
    out.append(text, ...controls);
    return out;
}

/**
 * A text input whose value is parsed when it changes.
 *
 * @param {string} value
 * @param {object} api
 * @param {Function} parse text to a function that sets it; throws on a value that does not fit
 * @returns {HTMLElement[]}
 */
function input(value, api, parse) {
    const box = document.createElement('input');
    box.className = 'netlab-input';
    box.type = 'text';
    box.value = value;
    box.disabled = api.readOnly;
    const error = document.createElement('span');
    error.className = 'netlab-field-error';
    error.setAttribute('role', 'alert');
    box.addEventListener('change', () => {
        try {
            api.change(parse(box.value.trim()));
            error.textContent = '';
        } catch (e) {
            error.textContent = str('ui_srv_badline', {line: e.message});
        }
    });
    return [box, error];
}

/**
 * Wireless settings of an access point or a client.
 *
 * @param {HTMLElement} container
 * @param {object} dev
 * @param {object} api
 */
function wireless(container, dev, api) {
    const wifi = dev.wireless;
    const select = document.createElement('select');
    select.className = 'netlab-select';
    select.disabled = api.readOnly;
    ['open', 'wep', 'wpa2'].forEach((key) => select.add(new Option(str(`ui_sec_${key}`), key, false, key === wifi.security)));
    select.addEventListener('change', () => {
        api.change(() => {
            wifi.security = select.value;
        });
        api.redraw();
    });
    container.append(field(str('ui_sec_security'), [select]));
    container.append(field(str('ui_sec_key'), input(wifi.passphrase || '', api, (value) => () => {
        wifi.passphrase = value;
        if (!value) {
            wifi.security = 'open';
        } else if (wifi.security === 'open') {
            wifi.security = 'wpa2';
        }
    })));
    if (dev.type !== 'ap') {
        return;
    }
    container.append(field(str('ui_ap_controller'), input(wifi.controller || '', api, (value) => () => {
        wifi.controller = value || undefined;
    })));
    const mode = document.createElement('select');
    mode.className = 'netlab-select';
    mode.disabled = api.readOnly;
    AP_MODES.forEach((key) => mode.add(new Option(str(`ui_ap_mode_${key}`), key, false, key === (wifi.mode || 'ap'))));
    mode.addEventListener('change', () => api.change(() => {
        wifi.mode = mode.value;
    }));
    container.append(field(str('ui_ap_mode'), [mode]));
    const hidden = document.createElement('input');
    hidden.type = 'checkbox';
    hidden.checked = Boolean(wifi.hidden);
    hidden.disabled = api.readOnly;
    hidden.addEventListener('change', () => api.change(() => {
        wifi.hidden = hidden.checked;
    }));
    const row = document.createElement('label');
    row.className = 'netlab-check-row';
    row.append(hidden, ` ${str('ui_sec_hidden')}`);
    container.append(row);
    container.append(field(str('ui_sec_macfilter'), input((wifi.macFilter || []).join(' '), api, (value) => {
        const list = value.split(/[\s,]+/).filter(Boolean).map((word) => {
            const mac = normalizeMac(word);
            if (!mac) {
                throw new Error(word);
            }
            return mac;
        });
        return () => {
            wifi.macFilter = list;
        };
    })));
}

/**
 * Add the security part of the Config tab.
 *
 * @param {HTMLElement} container
 * @param {object} dev
 * @param {object} api {readOnly, change(apply), redraw}
 */
export function renderSecurity(container, dev, api) {
    if (dev.wireless || dev.type === 'ap' || dev.type === 'laptop' || dev.type === 'smartphone') {
        wireless(container, dev, api);
    }
    if (dev.isHost() && dev.type !== 'attacker') {
        container.append(field(str('ui_sec_proxy'), input(dev.proxy || '', api, (value) => {
            if (value && !/^[\w.-]+:\d{1,5}$/.test(value)) {
                throw new Error(value);
            }
            return () => {
                dev.proxy = value || null;
            };
        })));
    }
    if (dev.ids?.enabled) {
        const title = document.createElement('h4');
        title.className = 'netlab-section-title';
        title.textContent = str('ui_sec_alerts');
        const list = document.createElement('pre');
        list.className = 'netlab-pdu-detail';
        list.textContent = dev.idsAlerts.map((a) => `${a.time}ms ${a.text}`).join('\n') || str('ui_sec_noalerts');
        container.append(title, list);
    }
}
