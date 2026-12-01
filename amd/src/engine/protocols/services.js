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
 * Application-layer network services: DHCPv4 (+ Relay), DNS, and HTTP over TCP.
 *
 * @module     filter_netlab/engine/protocols/services
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable no-bitwise, complexity */
import {formatIPv4, parseIPv4, sameSubnet, subnetInfo} from '../ip.js';

/**
 * Allocate or return an existing DHCPv4 lease from a server/router's DHCP pools.
 *
 * @param {object} dhcpDev Device acting as DHCP server (Server or Router)
 * @param {string} clientMac
 * @param {string|null} gatewayIp Giaddr (from DHCP relay) or server interface IP
 * @returns {object|null} Lease `{ip, mask, prefix, defaultRouter, dnsServer, poolName}`
 */
export function allocateDhcpLease(dhcpDev, clientMac, gatewayIp) {
    if (!dhcpDev.dhcp || !dhcpDev.dhcp.enabled) {
        return null;
    }
    const excluded = new Set(dhcpDev.dhcp.excludedAddresses || []);

    for (const pool of (dhcpDev.dhcp.pools || [])) {
        const info = subnetInfo(pool.network, pool.mask ?? pool.prefix ?? 24);
        if (!info) {
            continue;
        }
        if (gatewayIp && !sameSubnet(gatewayIp, info.network, info.prefix)) {
            continue;
        }

        if (!pool.leases) {
            pool.leases = {};
        }

        // Return existing lease for this MAC if still present.
        for (const [leasedIp, mac] of Object.entries(pool.leases)) {
            if (mac === clientMac) {
                return {
                    ip: leasedIp,
                    mask: info.mask,
                    prefix: info.prefix,
                    defaultRouter: pool.defaultRouter || null,
                    dnsServer: pool.dnsServer || null,
                    poolName: pool.name || 'default',
                };
            }
        }

        // Find first free IP in pool range.
        const startInt = pool.startIp ? parseIPv4(pool.startIp) : (info.networkInt + 1) >>> 0;
        const endInt = pool.endIp ? parseIPv4(pool.endIp) : (info.broadcastInt - 1) >>> 0;
        const usedIps = new Set(Object.keys(pool.leases));
        if (pool.defaultRouter) {
            usedIps.add(pool.defaultRouter);
        }
        for (const iface of dhcpDev.interfaces.values()) {
            if (iface.ip) {
                usedIps.add(iface.ip);
            }
        }

        for (let cur = startInt; cur <= endInt; cur++) {
            const candidate = formatIPv4(cur);
            if (excluded.has(candidate) || usedIps.has(candidate)) {
                continue;
            }
            pool.leases[candidate] = clientMac;
            return {
                ip: candidate,
                mask: info.mask,
                prefix: info.prefix,
                defaultRouter: pool.defaultRouter || null,
                dnsServer: pool.dnsServer || null,
                poolName: pool.name || 'default',
            };
        }
    }

    return null;
}

/**
 * Resolve a DNS record on a DNS server device.
 *
 * @param {object} dnsDev
 * @param {string} hostname
 * @param {string} [recordType='A']
 * @returns {{found: boolean, hostname: string, type: string, value: string|null}}
 */
export function resolveDnsRecord(dnsDev, hostname, recordType = 'A') {
    if (!dnsDev.dns || !dnsDev.dns.enabled) {
        return {found: false, hostname, type: recordType, value: null};
    }
    const target = hostname.trim().toLowerCase();
    const records = dnsDev.dns.records || [];

    // Direct match.
    const direct = records.find(
        (r) => r.name.toLowerCase() === target && r.type.toUpperCase() === recordType.toUpperCase()
    );
    if (direct) {
        return {found: true, hostname: target, type: direct.type.toUpperCase(), value: direct.value};
    }

    // CNAME indirection (1 hop).
    const cname = records.find(
        (r) => r.name.toLowerCase() === target && r.type.toUpperCase() === 'CNAME'
    );
    if (cname) {
        const chained = records.find(
            (r) => r.name.toLowerCase() === cname.value.toLowerCase() && r.type.toUpperCase() === recordType.toUpperCase()
        );
        if (chained) {
            return {found: true, hostname: target, type: chained.type.toUpperCase(), value: chained.value};
        }
    }

    return {found: false, hostname: target, type: recordType, value: null};
}

/**
 * Serve an HTTP GET request from a Server device.
 *
 * @param {object} httpDev
 * @param {string} [path='/']
 * @returns {{status: number, body: string}}
 */
export function serveHttpPage(httpDev, path = '/') {
    if (!httpDev.http || !httpDev.http.enabled) {
        return {status: 503, body: 'HTTP service disabled'};
    }
    const pages = httpDev.http.pages || {'/': '<h1>NetLab Web Server</h1>'};
    if (Object.prototype.hasOwnProperty.call(pages, path)) {
        return {status: 200, body: pages[path]};
    }
    return {status: 404, body: '404 Not Found'};
}
