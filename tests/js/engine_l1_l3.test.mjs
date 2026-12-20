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

import {
    parseIPv4,
    formatIPv4,
    maskToPrefix,
    prefixToMask,
    isValidMask,
    subnetInfo,
    sameSubnet,
    subnetsOverlap,
    normalizeMac,
    formatCiscoMac,
} from '../../amd/src/engine/ip-lazy.js';
import {resetPacketIds} from '../../amd/src/engine/packet-lazy.js';
import {CABLE_TYPES, DEVICE_TYPES, resetMacCounter} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

describe('IPv4, CIDR/VLSM & MAC utilities', () => {
    it('parses and formats IPv4 addresses accurately', () => {
        assert.equal(parseIPv4('192.168.1.10'), 0xc0a8010a);
        assert.equal(formatIPv4(0xc0a8010a), '192.168.1.10');
        assert.equal(parseIPv4('256.0.0.1'), null);
        assert.equal(parseIPv4('10.0.1'), null);
    });

    it('validates contiguous subnet masks and rejects non-contiguous masks', () => {
        assert.equal(maskToPrefix('255.255.255.0'), 24);
        assert.equal(maskToPrefix('255.255.255.192'), 26);
        assert.equal(maskToPrefix('0.0.0.0'), 0);
        assert.equal(prefixToMask(26), '255.255.255.192');
        assert.equal(isValidMask('255.0.255.0'), false);
        assert.equal(isValidMask('255.255.255.1'), false);
    });

    it('computes subnet info and detects VLSM overlaps', () => {
        const info = subnetInfo('192.168.10.75', 26);
        assert.equal(info.network, '192.168.10.64');
        assert.equal(info.broadcast, '192.168.10.127');
        assert.equal(info.firstHost, '192.168.10.65');
        assert.equal(info.lastHost, '192.168.10.126');
        assert.equal(info.hostCount, 62);

        assert.equal(sameSubnet('192.168.10.65', '192.168.10.120', 26), true);
        assert.equal(sameSubnet('192.168.10.65', '192.168.10.130', 26), false);

        assert.equal(subnetsOverlap('10.0.0.0/24', '10.0.0.128/25'), true);
        assert.equal(subnetsOverlap('10.0.0.0/25', '10.0.0.128/25'), false);
    });

    it('normalizes and formats MAC addresses including Cisco notation', () => {
        assert.equal(normalizeMac('AA-BB-CC-DD-EE-FF'), 'aa:bb:cc:dd:ee:ff');
        assert.equal(normalizeMac('aabb.ccdd.eeff'), 'aa:bb:cc:dd:ee:ff');
        assert.equal(formatCiscoMac('aa:bb:cc:dd:ee:ff'), 'aabb.ccdd.eeff');
        assert.equal(normalizeMac('not-a-mac'), null);
    });
});

describe('L1 Cabling & L2 Switch MAC Learning', () => {
    it('enforces straight-through vs crossover cables when strictCabling is enabled', () => {
        const sim = new NetworkSimulator({strictCabling: true});
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            interfaces: [{name: 'eth0', ip: '192.168.1.1', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            interfaces: [{name: 'eth0', ip: '192.168.1.2', mask: '255.255.255.0'}],
        });

        // Wrong cable: straight-through between two PCs.
        const badLink = sim.connect('PC1', 'eth0', 'PC2', 'eth0', CABLE_TYPES.STRAIGHT);
        assert.equal(sim.ping('PC1', '192.168.1.2', {count: 1}).success, false);

        // Fix with crossover cable.
        sim.disconnect(badLink.id);
        sim.connect('PC1', 'eth0', 'PC2', 'eth0', CABLE_TYPES.CROSSOVER);
        const res = sim.ping('PC1', '192.168.1.2', {count: 2});
        assert.equal(res.success, true);
        assert.equal(res.received, 2);
    });

    it('learns MAC addresses on L2 switch and forwards unicast without flooding PC3', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({id: 'SW1', type: DEVICE_TYPES.SWITCH});
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            interfaces: [{name: 'eth0', ip: '10.0.0.1', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            interfaces: [{name: 'eth0', ip: '10.0.0.2', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'PC3',
            type: DEVICE_TYPES.PC,
            interfaces: [{name: 'eth0', ip: '10.0.0.3', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'SW1', 'fa0/1');
        sim.connect('PC2', 'eth0', 'SW1', 'fa0/2');
        sim.connect('PC3', 'eth0', 'SW1', 'fa0/3');

        const res = sim.ping('PC1', '10.0.0.2', {count: 2});
        assert.equal(res.success, true);
        assert.equal(res.received, 2);

        const sw = sim.getDevice('SW1');
        const pc1Mac = sim.getDevice('PC1').getInterface('eth0').mac;
        const pc2Mac = sim.getDevice('PC2').getInterface('eth0').mac;
        assert.equal(sw.lookupMac(pc1Mac, 1, sim.now)?.iface, 'FastEthernet0/1');
        assert.equal(sw.lookupMac(pc2Mac, 1, sim.now)?.iface, 'FastEthernet0/2');

        // PC3 must have received the broadcast ARP request, but NEVER the unicast ICMP packets.
        const pc3Icmp = sim.trace.filter((t) => t.action === 'receive' && t.deviceId === 'PC3' && t.protocol === 'ICMP');
        assert.equal(pc3Icmp.length, 0);
    });
});

describe('L3 Routing, Static Routes, TTL & Traceroute', () => {
    it('routes between two subnets via a router and decrements TTL', () => {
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
                {name: 'g0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true},
                {name: 'g0/1', ip: '192.168.2.1', mask: '255.255.255.0', adminUp: true},
            ],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            defaultGateway: '192.168.2.1',
            interfaces: [{name: 'eth0', ip: '192.168.2.10', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'PC2', 'eth0');

        const pingRes = sim.ping('PC1', '192.168.2.10', {count: 3});
        assert.equal(pingRes.success, true);
        assert.equal(pingRes.received, 3);
        // Reply starts at TTL 64 on PC2, crosses R1 -> arrives at PC1 with TTL 63.
        assert.equal(pingRes.replies[0].ttl, 63);

        // Shutting down R1 g0/1 breaks connectivity.
        sim.getDevice('R1').getInterface('g0/1').adminUp = false;
        const broken = sim.ping('PC1', '192.168.2.10', {count: 1});
        assert.equal(broken.success, false);
    });

    it('routes across two routers with static routes and produces accurate traceroute hops', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.0.1.1',
            interfaces: [{name: 'eth0', ip: '10.0.1.10', mask: '255.255.255.0'}],
        });
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true},
                {name: 'g0/1', ip: '172.16.0.1', mask: '255.255.255.252', adminUp: true},
            ],
            staticRoutes: [
                {network: '10.0.2.0', mask: '255.255.255.0', nextHop: '172.16.0.2'},
            ],
        });
        sim.addDevice({
            id: 'R2',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '172.16.0.2', mask: '255.255.255.252', adminUp: true},
                {name: 'g0/1', ip: '10.0.2.1', mask: '255.255.255.0', adminUp: true},
            ],
            staticRoutes: [
                {network: '10.0.1.0', mask: '255.255.255.0', nextHop: '172.16.0.1'},
            ],
        });
        sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.0.2.1',
            interfaces: [{name: 'eth0', ip: '10.0.2.10', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'R2', 'g0/0');
        sim.connect('R2', 'g0/1', 'PC2', 'eth0');

        const pingRes = sim.ping('PC1', '10.0.2.10', {count: 2});
        assert.equal(pingRes.success, true);
        assert.equal(pingRes.replies[0].ttl, 62);

        const tr = sim.traceroute('PC1', '10.0.2.10');
        assert.equal(tr.reached, true);
        assert.equal(tr.hops.length, 3);
        assert.equal(tr.hops[0].ip, '10.0.1.1');
        assert.equal(tr.hops[1].ip, '172.16.0.2');
        assert.equal(tr.hops[2].ip, '10.0.2.10');

        // JSON serialization round-trip preserves full behavior.
        const restored = NetworkSimulator.fromJSON(sim.toJSON());
        const tr2 = restored.traceroute('PC1', '10.0.2.10');
        assert.equal(tr2.reached, true);
        assert.deepEqual(tr2.hops.map((h) => h.ip), ['10.0.1.1', '172.16.0.2', '10.0.2.10']);
    });
});
