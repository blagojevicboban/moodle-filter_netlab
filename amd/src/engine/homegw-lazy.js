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
 * Home gateway: the three boxes of a home router (router with NAT and DHCP, a LAN switch, a Wi-Fi access point)
 * placed on the canvas already wired and configured. Each part can be opened and changed like any other device.
 *
 * @module     filter_netlab/engine/homegw-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Add a home gateway to a simulator.
 *
 * @param {object} sim
 * @param {number} x
 * @param {number} y
 * @returns {{router: object, lan: object, ap: object}} The three devices.
 */
export function addHomeGateway(sim, x, y) {
    let n = 1;
    while (sim.getDevice(`HGW${n}`)) {
        n++;
    }
    const name = `HomeGW${n}`;
    const router = sim.addDevice({
        id: `HGW${n}`, hostname: name, type: 'router', x, y,
        interfaces: [
            {name: 'GigabitEthernet0/0', mask: '255.255.255.0', adminUp: true, dhcpClient: true, natDirection: 'outside'},
            {name: 'GigabitEthernet0/1', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true, natDirection: 'inside'},
        ],
        acls: [{id: '1', type: 'standard', rules: [{action: 'permit', src: {ip: '192.168.1.0', wildcard: '0.0.0.255'}}]}],
        nat: {overloadRules: [{aclId: '1', 'interface': 'GigabitEthernet0/0', overload: true}]},
        dhcp: {
            enabled: true,
            excludedAddresses: ['192.168.1.1'],
            pools: [{name: 'HOME', network: '192.168.1.0', mask: '255.255.255.0', defaultRouter: '192.168.1.1'}],
        },
    });
    const lan = sim.addDevice({id: `HGW${n}-SW`, hostname: `${name}-SW`, type: 'switch', x: x, y: y + 110});
    const ap = sim.addDevice({
        id: `HGW${n}-AP`, hostname: `${name}-AP`, type: 'ap', x: x + 110, y: y + 110,
        wireless: {ssid: name, security: 'wpa2', passphrase: 'changeme123'},
    });
    sim.connect(router.id, 'GigabitEthernet0/1', lan.id, 'FastEthernet0/1', 'straight');
    sim.connect(ap.id, 'GigabitEthernet0/0', lan.id, 'FastEthernet0/2', 'straight');
    return {router, lan, ap};
}
