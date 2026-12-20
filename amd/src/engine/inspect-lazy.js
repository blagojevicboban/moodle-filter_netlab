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
 * The tables of a device (ARP, MAC address, routing, interfaces) for the Inspect view, without the CLI.
 *
 * @module     filter_netlab/engine/inspect-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Status column of an interface.
 *
 * @param {object} sim
 * @param {object} dev
 * @param {object} i
 * @returns {string}
 */
function ifaceStatus(sim, dev, i) {
    if (!i.adminUp) {
        return 'administratively down';
    }
    return sim.isLinkUp(dev, i, true) ? 'up' : 'down';
}

/**
 * VLAN column of an interface (switch ports only).
 *
 * @param {object} dev
 * @param {object} i
 * @returns {string}
 */
function vlanLabel(dev, i) {
    if (!dev.isSwitch() || i.isSvi) {
        return '';
    }
    if (i.mode === 'trunk') {
        return 'trunk';
    }
    return String(i.accessVlan === undefined || i.accessVlan === null ? 1 : i.accessVlan);
}

/**
 * Tables of a device as arrays of plain rows.
 *
 * @param {object} sim NetworkSimulator
 * @param {object} dev
 * @returns {{interfaces: object[], arp: object[], mac: object[], routes: object[], routes6: object[], ndp: object[]}}
 */
export function inspectDevice(sim, dev) {
    const now = sim.now;
    const linkUp = (d, i) => sim.isLinkUp(d, i);
    const interfaces = Array.from(dev.interfaces.values()).filter((i) => !i.parentInterface || i.ip).map((i) => ({
        name: i.name,
        status: ifaceStatus(sim, dev, i),
        protocol: sim.isLinkUp(dev, i) ? 'up' : 'down',
        ip: i.ip ? `${i.ip}/${i.prefix}` : '',
        ipv6: i.ipv6 ? `${i.ipv6}/${i.ipv6Prefix}` : '',
        mac: i.mac,
        vlan: vlanLabel(dev, i),
    }));
    const arp = Array.from(dev.arpTable.entries()).filter(([, e]) => !e.expiresAt || e.expiresAt > now)
        .map(([ip, e]) => ({ip, mac: e.mac, iface: e.iface}));
    const mac = Array.from(dev.macTable.values()).filter((e) => !e.expiresAt || e.expiresAt > now)
        .map((e) => ({vlan: e.vlan, mac: e.mac, iface: e.iface}))
        .sort((a, b) => a.vlan - b.vlan || a.mac.localeCompare(b.mac));
    const routes = dev.isHost() || dev.ipRouting || dev.type === 'router' || dev.type === 'l3switch'
        ? dev.getRoutingTable(linkUp).map((r) => ({
            code: r.type, network: r.network, prefix: r.prefix, via: r.nextHop || '', iface: r.iface || '',
            ad: r.ad, metric: r.metric,
        })).sort((a, b) => a.network.localeCompare(b.network, undefined, {numeric: true}) || a.prefix - b.prefix)
        : [];
    const routes6 = [...(dev.ipv6StaticRoutes || []).map((r) => ({code: 'S', network: r.network, prefix: r.prefix,
        via: r.nextHop || '', iface: r.iface || '', ad: r.ad ?? 1, metric: 0})),
    ...(dev.ipv6DynamicRoutes || []).filter((r) => r.type !== 'C6').map((r) => ({code: r.type, network: r.network, prefix: r.prefix,
        via: r.nextHop || '', iface: r.iface || '', ad: r.ad, metric: r.metric}))];
    const ndp = dev.ndpTable instanceof Map
        ? Array.from(dev.ndpTable.entries()).map(([ip, e]) => ({ip, mac: e.mac, iface: e.iface})) : [];
    return {interfaces, arp, mac, routes, routes6, ndp};
}
