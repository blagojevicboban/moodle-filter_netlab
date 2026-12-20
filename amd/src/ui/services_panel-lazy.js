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
 * Services tab of a server or router: DNS, DHCP, web server, reverse proxy, FTP and mail, with their logs.
 *
 * @module     filter_netlab/ui/services_panel-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import * as text from '../engine/config_text-lazy';
import {str} from '../strings-lazy';

/**
 * Create an element.
 *
 * @param {string} tag
 * @param {object} [props]
 * @param {Array<Node|string>} [children]
 * @returns {HTMLElement}
 */
function node(tag, props = {}, children = []) {
    const out = Object.assign(document.createElement(tag), props);
    children.forEach((child) => out.append(child));
    return out;
}

const SERVICES = {
    dns: () => ({enabled: false, records: [], recursion: false, rootHints: []}),
    dhcp: () => ({enabled: false, excludedAddresses: [], pools: [], reservations: []}),
    http: () => ({enabled: false, pages: {'/': '<h1>NetLab Web Server</h1>'}, files: {}, log: [], vhosts: [], proxy: []}),
    ftp: () => ({enabled: false, anonymous: false, users: {}, files: {}}),
    mail: () => ({enabled: false, domain: 'netlab.local', mailboxes: {}}),
    forwardProxy: () => ({enabled: false, port: 8080, blocked: [], log: []}),
};

/**
 * A multi-line setting that is parsed when it changes.
 *
 * @param {string} label
 * @param {object} format {format, parse}
 * @param {object} target object that holds the setting
 * @param {string} key
 * @param {object} api
 * @returns {HTMLElement}
 */
function area(label, format, target, key, api) {
    const input = node('textarea', {className: 'netlab-input', rows: 3, value: format.format(target[key]), spellcheck: false});
    input.disabled = api.readOnly;
    const error = node('span', {className: 'netlab-field-error'});
    error.setAttribute('role', 'alert');
    input.addEventListener('change', () => {
        try {
            const parsed = format.parse(input.value);
            api.change(() => {
                target[key] = parsed;
            });
            error.textContent = '';
        } catch (e) {
            error.textContent = str('ui_srv_badline', {line: e.message});
        }
    });
    return node('label', {className: 'netlab-calc-field'}, [node('span', {textContent: label}), input, error]);
}

/**
 * A check box setting.
 *
 * @param {string} label
 * @param {boolean} checked
 * @param {Function} apply
 * @param {object} api
 * @returns {HTMLElement}
 */
function check(label, checked, apply, api) {
    const input = node('input', {type: 'checkbox', checked: Boolean(checked), disabled: api.readOnly});
    input.addEventListener('change', () => api.change(() => apply(input.checked)));
    return node('label', {className: 'netlab-check-row'}, [input, ` ${label}`]);
}

/**
 * A section of one service with its switch; the settings show once the service is on.
 *
 * @param {object} dev
 * @param {string} name
 * @param {object} api
 * @param {Function} body service config to elements
 * @returns {HTMLElement}
 */
function section(dev, name, api, body) {
    const box = node('fieldset', {className: 'netlab-cable-plug'}, [node('legend', {textContent: str(`ui_srv_${name}`)})]);
    box.append(check(str('ui_srv_enabled'), dev[name]?.enabled, (on) => {
        dev[name] = dev[name] || SERVICES[name]();
        dev[name].enabled = on;
        api.redraw();
    }, api));
    if (dev[name]?.enabled) {
        body(dev[name]).forEach((child) => box.append(child));
    }
    return box;
}

/**
 * A read-only log.
 *
 * @param {string} label
 * @param {string[]} rows
 * @returns {HTMLElement}
 */
function log(label, rows) {
    return node('div', {}, [
        node('strong', {textContent: label}),
        node('pre', {className: 'netlab-pdu-detail', textContent: rows.slice(-30).join('\n') || str('ui_srv_emptylog')}),
    ]);
}

const SECTIONS = {
    dns: (dev, api) => (dns) => [
        area(str('ui_srv_records'), text.dnsRecords, dns, 'records', api),
        check(str('ui_srv_recursion'), dns.recursion, (on) => {
            dns.recursion = on;
        }, api),
        area(str('ui_srv_roothints'), {format: (v) => (v || []).join('\n'), parse: (v) => v.split(/\s+/).filter(Boolean)},
            dns, 'rootHints', api),
        log(str('ui_srv_querylog'), dev.dnsLog.map((q) => `${q.time}ms ${q.client} ${q.type} ${q.name} -> ${q.result}`)),
    ],
    dhcp: (dev, api) => (dhcp) => [
        area(str('ui_srv_pools'), text.dhcpPools, dhcp, 'pools', api),
        area(str('ui_srv_reservations'), text.reservations, dhcp, 'reservations', api),
        log(str('ui_srv_leases'), dhcp.pools.flatMap((p) => Object.entries(p.leases || {}).map(([ip, mac]) => `${ip} ${mac}`))),
        log(str('ui_srv_dhcplog'), dev.dhcpLog.map((l) => `${l.time}ms ${l.text}`)),
    ],
    http: (dev, api) => (http) => [
        area(str('ui_srv_pages'), text.files, http, 'pages', api),
        area(str('ui_srv_vhosts'), text.vhosts, http, 'vhosts', api),
        area(str('ui_srv_files'), text.files, http, 'files', api),
        area(str('ui_srv_proxy'), text.proxyRules, http, 'proxy', api),
        check(str('ui_srv_writable'), http.writable, (on) => {
            http.writable = on;
        }, api),
        check(str('ui_srv_syncookies'), dev.synCookies, (on) => {
            dev.synCookies = on;
        }, api),
        log(str('ui_srv_accesslog'), http.log || []),
    ],
    ftp: (dev, api) => (ftp) => [
        area(str('ui_srv_users'), text.users, ftp, 'users', api),
        area(str('ui_srv_ftpfiles'), text.files, ftp, 'files', api),
        check(str('ui_srv_anonymous'), ftp.anonymous, (on) => {
            ftp.anonymous = on;
        }, api),
    ],
    forwardProxy: (dev, api) => (proxy) => [
        area(str('ui_srv_blocked'), {format: (v) => (v || []).join('\n'), parse: (v) => v.split(/\s+/).filter(Boolean)},
            proxy, 'blocked', api),
        log(str('ui_srv_proxylog'), proxy.log || []),
    ],
    mail: () => (mail) => [
        log(str('ui_srv_mailboxes'), Object.entries(mail.mailboxes).map(([box, list]) => `${box}: ${list.length}`)),
    ],
};

/**
 * Fill the Services tab.
 *
 * @param {HTMLElement} container
 * @param {object} dev
 * @param {object} api {readOnly: boolean, change: Function, redraw: Function}
 */
export function renderServices(container, dev, api) {
    const names = dev.type === 'router' ? ['dns', 'dhcp'] : Object.keys(SECTIONS);
    names.forEach((name) => container.append(section(dev, name, api, SECTIONS[name](dev, api))));
}
