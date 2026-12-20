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
 * Phase N13 part 1: pcap export of a sniffer and the Inspect tables of a device.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it, beforeEach} from 'node:test';
import assert from 'node:assert/strict';

import {resetPacketIds} from '../../amd/src/engine/packet-lazy.js';
import {DEVICE_TYPES, resetMacCounter} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {internetChecksum, packetsToPcap} from '../../amd/src/engine/pcap-lazy.js';
import {inspectDevice} from '../../amd/src/engine/inspect-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

/**
 * PC1 - switch - PC2 with a sniffer on the same switch and a router with a LAN.
 *
 * @returns {NetworkSimulator}
 */
function lan() {
    const sim = new NetworkSimulator();
    const sw = sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH});
    sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, defaultGateway: '10.0.0.254',
        interfaces: [{name: 'eth0', ip: '10.0.0.1', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'PC2', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '10.0.0.2', mask: '255.255.255.0'}]});
    const sn = sim.addDevice({id: 'SN', type: DEVICE_TYPES.SNIFFER});
    sim.connect('PC1', 'eth0', 'SW', 'fa0/1');
    sim.connect('PC2', 'eth0', 'SW', 'fa0/2');
    sim.connect('SN', Array.from(sn.interfaces.keys())[0], 'SW', 'fa0/3');
    const cli = new IosSession(sim, sw);
    for (const c of ['enable', 'configure terminal', 'interface range fa0/1 - 3', 'no shutdown', 'end', 'configure terminal',
        'monitor session 1 source interface fa0/1 both', 'monitor session 1 destination interface fa0/3', 'end']) {
        cli.execute(c);
    }
    return sim;
}

const u16 = (b, o) => (b[o] << 8) | b[o + 1];
const u32le = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

describe('N13 pcap', () => {
    it('writes a valid pcap header and one record per captured packet', () => {
        const sim = lan();
        sim.ping('PC1', '10.0.0.2', {count: 2});
        const packets = sim.getDevice('SN').capturedPackets;
        assert.ok(packets.length >= 3);
        const pcap = packetsToPcap(packets);
        assert.equal(u32le(pcap, 0), 0xa1b2c3d4);
        assert.equal(pcap[4], 2);
        assert.equal(pcap[6], 4);
        assert.equal(u32le(pcap, 20), 1);
        let offset = 24;
        let count = 0;
        while (offset < pcap.length) {
            const captured = u32le(pcap, offset + 8);
            assert.equal(captured, u32le(pcap, offset + 12));
            assert.ok(captured >= 60);
            offset += 16 + captured;
            count += 1;
        }
        assert.equal(offset, pcap.length);
        assert.equal(count, packets.length);
    });

    it('builds ARP and ICMP echo packets that Wireshark can decode', () => {
        const sim = lan();
        sim.ping('PC1', '10.0.0.2', {count: 1});
        const pcap = packetsToPcap(sim.getDevice('SN').capturedPackets);
        const records = [];
        for (let o = 24; o < pcap.length;) {
            const len = u32le(pcap, o + 8);
            records.push(pcap.slice(o + 16, o + 16 + len));
            o += 16 + len;
        }
        const arp = records.find((r) => u16(r, 12) === 0x0806);
        assert.ok(arp, 'an ARP frame');
        assert.equal(u16(arp, 14), 1);
        assert.equal(u16(arp, 16), 0x0800);
        assert.deepEqual(Array.from(arp.slice(28, 32)), [10, 0, 0, 1]);
        const echo = records.find((r) => u16(r, 12) === 0x0800 && r[23] === 1 && r[34] === 8);
        assert.ok(echo, 'an ICMP echo request');
        assert.deepEqual(Array.from(echo.slice(26, 34)), [10, 0, 0, 1, 10, 0, 0, 2]);
        assert.equal(internetChecksum(Array.from(echo.slice(14, 34))), 0);
        const total = u16(echo, 16);
        assert.equal(internetChecksum(Array.from(echo.slice(34, 14 + total))), 0);
        assert.ok(records.some((r) => u16(r, 12) === 0x0800 && r[23] === 1 && r[34] === 0), 'an echo reply');
    });

    it('timestamps follow the simulated clock and an empty capture is a bare header', () => {
        assert.equal(packetsToPcap([]).length, 24);
        const pcap = packetsToPcap([{time: 2500, frame: {l2: {srcMac: 'aa:bb:cc:dd:ee:01', dstMac: 'ff:ff:ff:ff:ff:ff', etherType: 'ARP'},
            payload: {op: 'request', senderMac: 'aa:bb:cc:dd:ee:01', senderIp: '1.1.1.1', targetIp: '1.1.1.2'}}}]);
        assert.equal(u32le(pcap, 24), 1767225602);
        assert.equal(u32le(pcap, 28), 500000);
    });
});

describe('N13 inspect', () => {
    it('lists the ARP table of a host and the MAC table of a switch', () => {
        const sim = lan();
        sim.ping('PC1', '10.0.0.2', {count: 1});
        const host = inspectDevice(sim, sim.getDevice('PC1'));
        assert.ok(host.arp.some((e) => e.ip === '10.0.0.2'));
        assert.equal(host.interfaces[0].ip, '10.0.0.1/24');
        assert.ok(host.routes.some((r) => r.network === '10.0.0.0' && r.code === 'C'));
        assert.ok(host.routes.some((r) => r.network === '0.0.0.0' && r.via === '10.0.0.254'));
        const sw = inspectDevice(sim, sim.getDevice('SW'));
        assert.ok(sw.mac.length >= 2);
        assert.ok(sw.mac.every((e) => e.vlan === 1 && /^[0-9a-f:]{17}$/.test(e.mac)));
        assert.equal(sw.interfaces.find((i) => i.name === 'FastEthernet0/1').vlan, '1');
    });

    it('lists the routes of a router, IPv6 routes and interface status', () => {
        const sim = new NetworkSimulator();
        const r = new IosSession(sim, sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER}));
        sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '192.168.1.10', mask: '255.255.255.0'}]});
        sim.connect('R1', 'g0/0', 'PC1', 'eth0');
        for (const c of ['enable', 'configure terminal', 'interface g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown', 'exit',
            'ip route 10.9.0.0 255.255.0.0 192.168.1.10', 'ipv6 route 2001:db8::/32 2001:db8:1::2', 'end']) {
            r.execute(c);
        }
        const t = inspectDevice(sim, sim.getDevice('R1'));
        assert.deepEqual(t.routes.map((x) => `${x.code} ${x.network}/${x.prefix}`), ['S 10.9.0.0/16', 'C 192.168.1.0/24']);
        assert.equal(t.routes6[0].network, '2001:db8::');
        const gi = t.interfaces.find((i) => i.name === 'GigabitEthernet0/0');
        assert.equal(gi.status, 'up');
        assert.equal(gi.ip, '192.168.1.1/24');
        assert.equal(t.interfaces.find((i) => i.name === 'GigabitEthernet0/1').status, 'administratively down');
    });
});
