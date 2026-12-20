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
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it, beforeEach} from 'node:test';
import assert from 'node:assert/strict';

import {resetPacketIds} from '../../amd/src/engine/packet-lazy.js';
import {CABLE_TYPES, DEVICE_TYPES, resetMacCounter} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {formatIPv6, macToEui64, parseIPv6} from '../../amd/src/engine/ipv6-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

describe('VLAN, 802.1Q Trunk, Router-on-a-Stick & L3 SVI', () => {
    it('isolates VLANs and carries tagged frames over an 802.1Q trunk between switches', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'SW1',
            type: DEVICE_TYPES.SWITCH,
            vlans: [{id: 10, name: 'SALES'}, {id: 20, name: 'ENG'}],
            interfaces: [
                {name: 'fa0/1', mode: 'access', accessVlan: 10},
                {name: 'g0/1', mode: 'trunk', nativeVlan: 1, allowedVlans: 'all'},
            ],
        });
        sim.addDevice({
            id: 'SW2',
            type: DEVICE_TYPES.SWITCH,
            vlans: [{id: 10, name: 'SALES'}, {id: 20, name: 'ENG'}],
            interfaces: [
                {name: 'g0/1', mode: 'trunk', nativeVlan: 1, allowedVlans: 'all'},
                {name: 'fa0/1', mode: 'access', accessVlan: 10},
                {name: 'fa0/2', mode: 'access', accessVlan: 20},
            ],
        });
        sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '10.0.10.1', mask: '255.255.255.0'}]});
        sim.addDevice({id: 'PC2', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '10.0.10.2', mask: '255.255.255.0'}]});
        sim.addDevice({id: 'PC3', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '10.0.10.3', mask: '255.255.255.0'}]});

        sim.connect('PC1', 'eth0', 'SW1', 'fa0/1');
        sim.connect('SW1', 'g0/1', 'SW2', 'g0/1');
        sim.connect('PC2', 'eth0', 'SW2', 'fa0/1');
        sim.connect('PC3', 'eth0', 'SW2', 'fa0/2');

        assert.equal(sim.ping('PC1', '10.0.10.2', {count: 2}).success, true);
        assert.equal(sim.ping('PC1', '10.0.10.3', {count: 1}).success, false);
    });

    it('routes between VLANs using Router-on-a-Stick subinterfaces', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'SW1',
            type: DEVICE_TYPES.SWITCH,
            vlans: [10, 20],
            interfaces: [
                {name: 'fa0/1', mode: 'access', accessVlan: 10},
                {name: 'fa0/2', mode: 'access', accessVlan: 20},
                {name: 'g0/1', mode: 'trunk'},
            ],
        });
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', adminUp: true},
                {name: 'g0/0.10', ip: '10.10.10.1', mask: '255.255.255.0', encapsulationVlan: 10, adminUp: true},
                {name: 'g0/0.20', ip: '10.10.20.1', mask: '255.255.255.0', encapsulationVlan: 20, adminUp: true},
            ],
        });
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.10.10.1',
            interfaces: [{name: 'eth0', ip: '10.10.10.10', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.10.20.1',
            interfaces: [{name: 'eth0', ip: '10.10.20.10', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'SW1', 'fa0/1');
        sim.connect('PC2', 'eth0', 'SW1', 'fa0/2');
        sim.connect('SW1', 'g0/1', 'R1', 'g0/0');

        const res = sim.ping('PC1', '10.10.20.10', {count: 2});
        assert.equal(res.success, true);
        assert.equal(res.received, 2);
    });

    it('routes between VLANs on an L3 Switch using SVIs', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'L3SW',
            type: DEVICE_TYPES.L3SWITCH,
            ipRouting: true,
            vlans: [10, 20],
            interfaces: [
                {name: 'fa0/1', mode: 'access', accessVlan: 10},
                {name: 'fa0/2', mode: 'access', accessVlan: 20},
                {name: 'Vlan10', ip: '192.168.10.1', mask: '255.255.255.0', adminUp: true},
                {name: 'Vlan20', ip: '192.168.20.1', mask: '255.255.255.0', adminUp: true},
            ],
        });
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            defaultGateway: '192.168.10.1',
            interfaces: [{name: 'eth0', ip: '192.168.10.10', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            defaultGateway: '192.168.20.1',
            interfaces: [{name: 'eth0', ip: '192.168.20.10', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'L3SW', 'fa0/1');
        sim.connect('PC2', 'eth0', 'L3SW', 'fa0/2');

        const res = sim.ping('PC1', '192.168.20.10', {count: 2});
        assert.equal(res.success, true);
        assert.equal(res.received, 2);
    });
});

describe('STP (802.1D) Loop Prevention & Failover', () => {
    it('elects Root Bridge, blocks one redundant link, and fails over cleanly when a link breaks', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({id: 'SW1', type: DEVICE_TYPES.SWITCH, stpPriority: 4096});
        sim.addDevice({id: 'SW2', type: DEVICE_TYPES.SWITCH, stpPriority: 32768});
        sim.addDevice({id: 'SW3', type: DEVICE_TYPES.SWITCH, stpPriority: 32768});
        sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '10.0.0.1', mask: '255.255.255.0'}]});
        sim.addDevice({id: 'PC2', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '10.0.0.2', mask: '255.255.255.0'}]});

        const link12 = sim.connect('SW1', 'g0/1', 'SW2', 'g0/1');
        sim.connect('SW1', 'g0/2', 'SW3', 'g0/1');
        sim.connect('SW2', 'g0/2', 'SW3', 'g0/2');
        sim.connect('PC1', 'eth0', 'SW2', 'fa0/1');
        sim.connect('PC2', 'eth0', 'SW3', 'fa0/1');

        const {stp} = sim.converge();
        assert.equal(stp.SW1.isRoot, true);

        const blockedPorts = [
            ...stp.SW1.ports,
            ...stp.SW2.ports,
            ...stp.SW3.ports,
        ].filter((p) => p.state === 'blocking');
        assert.equal(blockedPorts.length, 1);

        // Ping succeeds without broadcast storm.
        assert.equal(sim.ping('PC1', '10.0.0.2', {count: 2}).success, true);

        // Break SW1-SW2 link and re-converge -> previously blocked SW2-SW3 link unblocks!
        sim.disconnect(link12.id);
        sim.converge();
        assert.equal(sim.ping('PC1', '10.0.0.2', {count: 2}).success, true);
    });
});

describe('OSPFv2 Dynamic Routing & Shortest Path', () => {
    it('forms FULL adjacencies and prefers lower-cost Gigabit path over slow Serial link', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true},
                {name: 'g0/1', ip: '172.16.12.1', mask: '255.255.255.252', adminUp: true},
                {name: 's0/0/0', ip: '172.16.13.1', mask: '255.255.255.252', adminUp: true},
            ],
            ospf: {
                processId: 1,
                routerId: '1.1.1.1',
                networks: [
                    {network: '10.0.1.0', wildcard: '0.0.0.255', area: 0},
                    {network: '172.16.12.0', wildcard: '0.0.0.3', area: 0},
                    {network: '172.16.13.0', wildcard: '0.0.0.3', area: 0},
                ],
            },
        });
        sim.addDevice({
            id: 'R2',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '172.16.12.2', mask: '255.255.255.252', adminUp: true},
                {name: 'g0/1', ip: '172.16.23.1', mask: '255.255.255.252', adminUp: true},
            ],
            ospf: {
                processId: 1,
                routerId: '2.2.2.2',
                networks: [
                    {network: '172.16.12.0', wildcard: '0.0.0.3', area: 0},
                    {network: '172.16.23.0', wildcard: '0.0.0.3', area: 0},
                ],
            },
        });
        sim.addDevice({
            id: 'R3',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '172.16.23.2', mask: '255.255.255.252', adminUp: true},
                {name: 's0/0/0', ip: '172.16.13.2', mask: '255.255.255.252', adminUp: true},
                {name: 'g0/1', ip: '10.0.3.1', mask: '255.255.255.0', adminUp: true},
            ],
            ospf: {
                processId: 1,
                routerId: '3.3.3.3',
                networks: [
                    {network: '172.16.23.0', wildcard: '0.0.0.3', area: 0},
                    {network: '172.16.13.0', wildcard: '0.0.0.3', area: 0},
                    {network: '10.0.3.0', wildcard: '0.0.0.255', area: 0},
                ],
            },
        });
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.0.1.1',
            interfaces: [{name: 'eth0', ip: '10.0.1.10', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'PC3',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.0.3.1',
            interfaces: [{name: 'eth0', ip: '10.0.3.10', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'R2', 'g0/0');
        sim.connect('R2', 'g0/1', 'R3', 'g0/0');
        sim.connect('R1', 's0/0/0', 'R3', 's0/0/0', CABLE_TYPES.SERIAL);
        sim.connect('R3', 'g0/1', 'PC3', 'eth0');

        sim.converge();

        assert.equal(sim.getDevice('R1').ospfNeighbors.length, 2);
        const tr = sim.traceroute('PC1', '10.0.3.10');
        assert.equal(tr.reached, true);
        // Should route via R1 -> R2 -> R3 -> PC3 (total cost 3) rather than slow serial (cost 64).
        assert.deepEqual(tr.hops.map((h) => h.ip), ['10.0.1.1', '172.16.12.2', '172.16.23.2', '10.0.3.10']);
    });
});

describe('NAT/PAT, Extended ACL, DHCP Relay, DNS & HTTP', () => {
    it('translates private LAN addresses via PAT Overload so ISP can reply without private routes', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            defaultGateway: '192.168.1.1',
            interfaces: [{name: 'eth0', ip: '192.168.1.10', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true, natDirection: 'inside'},
                {name: 'g0/1', ip: '203.0.113.1', mask: '255.255.255.252', adminUp: true, natDirection: 'outside'},
            ],
            staticRoutes: [{network: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.2'}],
            acls: [{id: '1', type: 'standard', rules: [{action: 'permit', src: {ip: '192.168.1.0', wildcard: '0.0.0.255'}}]}],
            nat: {overloadRules: [{aclId: '1', interface: 'g0/1', overload: true}]},
        });
        sim.addDevice({
            id: 'ISP',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '203.0.113.2', mask: '255.255.255.252', adminUp: true},
                {name: 'g0/1', ip: '8.8.8.8', mask: '255.255.255.255', adminUp: true},
            ],
            // Deliberately NO route back to 192.168.1.0/24!
        });
        sim.addDevice({
            id: 'EXT',
            type: DEVICE_TYPES.SERVER,
            interfaces: [{name: 'eth0', ip: '8.8.8.1', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'ISP', 'g0/0');
        sim.connect('ISP', 'g0/1', 'EXT', 'eth0');

        const res = sim.ping('PC1', '203.0.113.2', {count: 2});
        assert.equal(res.success, true);
        assert.equal(sim.getDevice('R1').natTable.length, 1);
        assert.equal(sim.getDevice('R1').natTable[0].insideGlobal, '203.0.113.1');
    });

    it('delivers DHCP via Relay, resolves DNS, serves HTTP, and enforces Extended ACL', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            interfaces: [{name: 'eth0'}], // No IP yet — will obtain via DHCP Relay!
        });
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true, helperAddress: '10.0.2.50'},
                {name: 'g0/1', ip: '10.0.2.1', mask: '255.255.255.0', adminUp: true},
            ],
        });
        sim.addDevice({
            id: 'SRV',
            type: DEVICE_TYPES.SERVER,
            defaultGateway: '10.0.2.1',
            interfaces: [{name: 'eth0', ip: '10.0.2.50', mask: '255.255.255.0'}],
            dhcp: {
                enabled: true,
                excludedAddresses: ['10.0.1.1', '10.0.1.2'],
                pools: [{
                    name: 'LAN1',
                    network: '10.0.1.0',
                    mask: '255.255.255.0',
                    defaultRouter: '10.0.1.1',
                    dnsServer: '10.0.2.50',
                }],
            },
            dns: {
                enabled: true,
                records: [{name: 'www.tsp.edu.rs', type: 'A', value: '10.0.2.50'}],
            },
            http: {
                enabled: true,
                pages: {'/': '<h1>TSP NetLab</h1>'},
            },
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'SRV', 'eth0');

        // 1. DHCP via Relay.
        const dhcp = sim.requestDhcp('PC1');
        assert.equal(dhcp.success, true);
        assert.equal(sim.getDevice('PC1').getInterface('eth0').ip, '10.0.1.3'); // .1 and .2 excluded!
        assert.equal(sim.getDevice('PC1').defaultGateway, '10.0.1.1');
        assert.equal(sim.getDevice('PC1').dnsServer, '10.0.2.50');

        // 2. DNS + HTTP over TCP.
        const httpOk = sim.httpGet('PC1', 'www.tsp.edu.rs');
        assert.equal(httpOk.success, true);
        assert.equal(httpOk.status, 200);
        assert.equal(httpOk.body, '<h1>TSP NetLab</h1>');

        // 3. Apply Extended ACL 100 on R1 g0/0 inbound to block TCP/80 but allow ICMP.
        const r1 = sim.getDevice('R1');
        r1.addAclRule('100', 'extended', {
            action: 'deny',
            protocol: 'tcp',
            src: 'any',
            dst: '10.0.2.50',
            dstPort: {op: 'eq', port: 80},
        });
        r1.addAclRule('100', 'extended', {action: 'permit', protocol: 'ip', src: 'any', dst: 'any'});
        r1.getInterface('g0/0').aclIn = '100';

        assert.equal(sim.ping('PC1', '10.0.2.50', {count: 1}).success, true);
        const httpBlocked = sim.httpGet('PC1', '10.0.2.50');
        assert.equal(httpBlocked.success, false);
        assert.equal(r1.acls.get('100').rules[0].hits, 1);
    });
});

describe('IPv6, EUI-64 & NDP Routing', () => {
    it('computes EUI-64 link-local addresses and routes ICMPv6 across a router', () => {
        assert.equal(formatIPv6(parseIPv6('2001:0db8:0000:0000:0000:0000:0000:0001')), '2001:db8::1');
        assert.equal(macToEui64('00:1a:2b:3c:4d:5e', 'fe80::'), 'fe80::21a:2bff:fe3c:4d5e');

        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            ipv6DefaultGateway: '2001:db8:1::1',
            interfaces: [{name: 'eth0', ipv6: '2001:db8:1::10/64'}],
        });
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ipv6: '2001:db8:1::1/64', adminUp: true},
                {name: 'g0/1', ipv6: '2001:db8:2::1/64', adminUp: true},
            ],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            ipv6DefaultGateway: '2001:db8:2::1',
            interfaces: [{name: 'eth0', ipv6: '2001:db8:2::10/64'}],
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'PC2', 'eth0');

        const res = sim.ping6('PC1', '2001:db8:2::10', {count: 2});
        assert.equal(res.success, true);
        assert.equal(res.received, 2);
        assert.equal(res.replies[0].ttl, 63);
    });
});
