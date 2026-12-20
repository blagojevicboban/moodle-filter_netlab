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
 * Service settings as plain text, one entry per line, as edited in the Services tab.
 *
 * @module     filter_netlab/engine/config_text-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {RECORD_TYPES} from './protocols/dns-lazy';
import {normalizeMac, parseIPv4, subnetInfo} from './ip-lazy';

/**
 * Non-empty lines that are not comments, split into words.
 *
 * @param {string} text
 * @returns {Array<{line: string, words: string[]}>}
 */
function lines(text) {
    return String(text || '').split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#') && !line.startsWith(';'))
        .map((line) => ({line, words: line.split(/\s+/)}));
}

/**
 * Parse each line, throwing on the first line that does not fit.
 *
 * @param {string} text
 * @param {Function} parse words and line to an entry, or null
 * @returns {Array<object>}
 */
function each(text, parse) {
    return lines(text).map(({line, words}) => {
        const entry = parse(words, line);
        if (!entry) {
            throw new Error(line);
        }
        return entry;
    });
}

export const dnsRecords = {
    format: (records) => (records || [])
        .map((r) => `${r.name} ${r.type} ${r.type === 'MX' ? `${r.priority ?? 10} ` : ''}${r.value}`).join('\n'),
    parse: (text) => each(text, (words, line) => {
        const [name, rawType, ...rest] = words;
        const type = String(rawType || '').toUpperCase();
        if (!RECORD_TYPES.includes(type) || !rest.length) {
            return null;
        }
        if (type === 'MX') {
            return rest.length === 2 && /^\d+$/.test(rest[0]) ? {name, type, priority: Number(rest[0]), value: rest[1]} : null;
        }
        if (type === 'A' && parseIPv4(rest[0]) === null) {
            return null;
        }
        const value = type === 'TXT' || type === 'SOA' ? line.split(/\s+/).slice(2).join(' ') : rest[0];
        return {name, type, value};
    }),
};

export const dhcpPools = {
    format: (pools) => (pools || []).map((p) => [`${p.network}/${subnetInfo(p.network, p.mask ?? p.prefix ?? 24)?.prefix ?? 24}`,
        p.defaultRouter || '-', p.dnsServer || '-', p.startIp || '-', p.endIp || '-'].join(' ')).join('\n'),
    parse: (text) => each(text, (words) => {
        const [block, router = '-', dns = '-', start = '-', end = '-'] = words;
        const [network, prefix] = block.split('/');
        const info = subnetInfo(network, Number(prefix));
        const addresses = [router, dns, start, end];
        if (!info || addresses.some((a) => a !== '-' && parseIPv4(a) === null)) {
            return null;
        }
        const value = (a) => (a === '-' ? null : a);
        return {
            network: info.network,
            mask: info.mask,
            defaultRouter: value(router),
            dnsServer: value(dns),
            ...(start === '-' ? {} : {startIp: start}),
            ...(end === '-' ? {} : {endIp: end}),
            leases: {},
        };
    }),
};

export const reservations = {
    format: (list) => (list || []).map((r) => `${r.mac} ${r.ip}`).join('\n'),
    parse: (text) => each(text, ([mac, ip]) => {
        const valid = normalizeMac(mac) && parseIPv4(ip || '') !== null;
        return valid ? {mac: normalizeMac(mac), ip} : null;
    }),
};

export const vhosts = {
    format: (list) => (list || []).map((v) => `${v.host} ${v.documentRoot}${v.default ? ' default' : ''}`).join('\n'),
    parse: (text) => each(text, ([host, documentRoot, flag]) => (documentRoot && documentRoot.startsWith('/')
        ? {host, documentRoot, ...(flag === 'default' ? {'default': true} : {})} : null)),
};

export const files = {
    format: (map) => Object.entries(map || {}).map(([path, content]) => `${path} = ${String(content).replace(/\n/g, '\\n')}`)
        .join('\n'),
    parse: (text) => Object.fromEntries(each(text, (words, line) => {
        const at = line.indexOf(' = ');
        return at > 0 ? [line.slice(0, at).trim(), line.slice(at + 3).replace(/\\n/g, '\n')] : null;
    })),
};

export const proxyRules = {
    format: (list) => (list || []).map((p) => [p.path || '/', ...(p.upstreams || [])].join(' ')).join('\n'),
    parse: (text) => each(text, ([path, ...upstreams]) => (path.startsWith('/') && upstreams.length
        && upstreams.every((u) => parseIPv4(u) !== null) ? {path, upstreams} : null)),
};

export const users = {
    format: (map) => Object.entries(map || {}).map(([name, password]) => `${name} ${password}`).join('\n'),
    parse: (text) => Object.fromEntries(each(text, ([name, password]) => (password ? [name, password] : null))),
};
