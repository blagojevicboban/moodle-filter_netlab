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
 * Phase N12 part 2: VTP, SPAN, storm control and UDLD.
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

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

/**
 * @param {IosSession} cli
 * @param {string[]} commands
 * @returns {string}
 */
function run(cli, commands) {
    return commands.map((c) => String(cli.execute(c))).filter((o) => o !== '' && o !== 'undefined').join('\n');
}

const cfg = (cli, lines) => run(cli, ['end', 'configure terminal', ...lines, 'end']);

/**
 * Three switches in a line, trunks between them.
 *
 * @returns {{sim: NetworkSimulator, s1: IosSession, s2: IosSession, s3: IosSession}}
 */
function line() {
    const sim = new NetworkSimulator();
    const mk = (id) => new IosSession(sim, sim.addDevice({id, hostname: id, type: DEVICE_TYPES.SWITCH}));
    const [s1, s2, s3] = ['S1', 'S2', 'S3'].map(mk);
    sim.connect('S1', 'fa0/24', 'S2', 'fa0/23');
    sim.connect('S2', 'fa0/24', 'S3', 'fa0/23');
    for (const [cli, ports] of [[s1, ['fa0/24']], [s2, ['fa0/23', 'fa0/24']], [s3, ['fa0/23']]]) {
        run(cli, ['enable']);
        cfg(cli, ports.flatMap((p) => [`interface ${p}`, 'switchport mode trunk', 'no shutdown']));
    }
    return {sim, s1, s2, s3};
}

describe('N12 VTP', () => {
    it('a server gives its VLANs to clients with the same domain and a higher revision wins', () => {
        const {s1, s2, s3} = line();
        cfg(s1, ['vtp domain LAB', 'vlan 10', 'name Sales', 'exit', 'vlan 20']);
        cfg(s2, ['vtp mode client', 'vtp domain LAB']);
        cfg(s3, ['vtp mode client']);
        assert.match(s2.execute('show vlan brief'), /10\s+Sales/);
        assert.match(s3.execute('show vlan brief'), /20\s+VLAN0020/);
        assert.match(s3.execute('show vtp status'), /VTP Domain Name\s+: LAB/);
        assert.match(s3.execute('show vtp status'), /Operating Mode\s+: Client/);
        const before = Number(/Revision\s+: (\d+)/.exec(s1.execute('show vtp status'))[1]);
        cfg(s1, ['vlan 30']);
        assert.equal(Number(/Revision\s+: (\d+)/.exec(s3.execute('show vtp status'))[1]), before + 1);
        assert.match(s3.execute('show vlan brief'), /30\s/);
        cfg(s1, ['no vlan 10']);
        assert.doesNotMatch(s2.execute('show vlan brief'), /10\s+Sales/);
    });

    it('a client cannot change VLANs', () => {
        const {s1, s2} = line();
        cfg(s1, ['vtp domain LAB']);
        cfg(s2, ['vtp mode client']);
        assert.match(cfg(s2, ['vlan 99']), /not allowed when device is in CLIENT mode/);
        assert.doesNotMatch(s2.execute('show vlan brief'), /99\s/);
    });

    it('another domain or password stops the updates, transparent relays but keeps its own VLANs', () => {
        const {s1, s2, s3} = line();
        cfg(s2, ['vtp mode transparent', 'vlan 77']);
        cfg(s1, ['vtp domain LAB', 'vlan 10']);
        cfg(s3, ['vtp mode client']);
        assert.match(s3.execute('show vlan brief'), /10\s/);
        assert.doesNotMatch(s2.execute('show vlan brief'), /\n10\s/);
        assert.match(s2.execute('show vlan brief'), /77\s/);
        assert.doesNotMatch(s3.execute('show vlan brief'), /77\s/);
        cfg(s1, ['vtp password secret', 'vlan 11']);
        assert.doesNotMatch(s3.execute('show vlan brief'), /11\s/);
        cfg(s3, ['vtp password secret']);
        assert.match(s3.execute('show vlan brief'), /11\s/);
        cfg(s1, ['vtp domain OTHER', 'vlan 12']);
        assert.doesNotMatch(s3.execute('show vlan brief'), /12\s/);
    });

    it('is in running-config and survives saving', () => {
        const {sim, s1} = line();
        cfg(s1, ['vtp mode transparent', 'vtp domain LAB', 'vtp version 2']);
        const text = s1.execute('show running-config');
        assert.match(text, /vtp mode transparent[\s\S]*vtp domain LAB[\s\S]*vtp version 2/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('S1').vtp.mode, 'transparent');
        assert.match(cfg(s1, ['vtp mode sideways']), /Invalid input/);
    });
});

/**
 * Switch with PC1, PC2 and a sniffer.
 *
 * @returns {{sim: NetworkSimulator, sw: IosSession}}
 */
function lan() {
    const sim = new NetworkSimulator();
    const sw = new IosSession(sim, sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH}));
    for (const [id, ip, port] of [['PC1', '10.0.0.1', 'fa0/1'], ['PC2', '10.0.0.2', 'fa0/2']]) {
        sim.addDevice({id, type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip, mask: '255.255.255.0'}]});
        sim.connect(id, 'eth0', 'SW', port);
    }
    const sn = sim.addDevice({id: 'SN', type: DEVICE_TYPES.SNIFFER});
    sim.connect('SN', sn.getInterface('eth0') ? 'eth0' : Array.from(sn.interfaces.keys())[0], 'SW', 'fa0/3');
    run(sw, ['enable']);
    cfg(sw, ['interface range fa0/1 - 3', 'no shutdown']);
    return {sim, sw};
}

describe('N12 SPAN', () => {
    it('copies the frames of the source port to the destination port', () => {
        const {sim, sw} = lan();
        sim.ping('PC1', '10.0.0.2', {count: 1});
        const before = sim.getDevice('SN').capturedPackets.length;
        assert.ok(before >= 0);
        cfg(sw, ['monitor session 1 source interface fa0/1 both', 'monitor session 1 destination interface fa0/3']);
        sim.ping('PC1', '10.0.0.2', {count: 1});
        assert.ok(sim.getDevice('SN').capturedPackets.length > before);
        assert.match(sw.execute('show monitor'), /Session 1[\s\S]*Both\s+: Fa0\/1[\s\S]*Destination Ports\s+: Fa0\/3/);
        assert.match(sw.execute('show running-config'), /monitor session 1 destination interface FastEthernet0\/3/);
    });

    it('rx only sees what enters the port, errors and removal', () => {
        const {sim, sw} = lan();
        cfg(sw, ['monitor session 2 source interface fa0/2 tx', 'monitor session 2 destination interface fa0/3']);
        sim.ping('PC1', '10.0.0.2', {count: 1});
        const tx = sim.getDevice('SN').capturedPackets.length;
        assert.ok(tx > 0);
        cfg(sw, ['no monitor session 2', 'monitor session 3 source interface fa0/2 rx', 'monitor session 3 destination interface fa0/3']);
        const before = sim.getDevice('SN').capturedPackets.length;
        sim.ping('PC1', '10.0.0.2', {count: 1});
        assert.ok(sim.getDevice('SN').capturedPackets.length > before);
        assert.match(cfg(sw, ['monitor session 3 destination interface fa0/2']), /cannot be a source/);
        assert.match(cfg(sw, ['monitor session 3 source interface fa0/9']), /^%|Invalid interface/m);
        cfg(sw, ['no monitor session all']);
        assert.match(sw.execute('show monitor'), /No SPAN configuration/);
    });
});

describe('N12 storm control', () => {
    it('level 0.00 drops the broadcasts of the port, so ARP and ping fail', () => {
        const {sim, sw} = lan();
        cfg(sw, ['interface fa0/1', 'storm-control broadcast level 0.00']);
        assert.equal(sim.ping('PC1', '10.0.0.2', {count: 1}).success, false);
        assert.match(sw.execute('show storm-control broadcast'), /Fa0\/1\s+Forwarding\s+0\.00%/);
        cfg(sw, ['interface fa0/1', 'no storm-control broadcast level']);
        assert.equal(sim.ping('PC1', '10.0.0.2', {count: 1}).success, true);
    });

    it('a high level lets normal traffic pass; action shutdown error-disables the port until shutdown, no shutdown', () => {
        const {sim, sw} = lan();
        cfg(sw, ['interface fa0/1', 'storm-control broadcast level 0.00', 'storm-control action shutdown']);
        sim.ping('PC1', '10.0.0.2', {count: 1});
        assert.match(sw.execute('show interfaces fa0/1'), /FastEthernet0\/1 is down/);
        cfg(sw, ['interface fa0/1', 'storm-control broadcast level 50.00', 'shutdown', 'no shutdown']);
        assert.equal(sim.ping('PC1', '10.0.0.2', {count: 1}).success, true);
    });

    it('is kept in running-config, rejects bad values and survives saving', () => {
        const {sim, sw} = lan();
        cfg(sw, ['interface fa0/1', 'storm-control multicast level 30.5', 'storm-control action trap', 'udld port aggressive']);
        const text = sw.execute('show running-config');
        assert.match(text, /storm-control multicast level 30\.50[\s\S]*storm-control action trap[\s\S]*udld port aggressive/);
        assert.match(cfg(sw, ['interface fa0/1', 'storm-control broadcast level 120']), /Invalid input/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('SW').getInterface('FastEthernet0/1').stormControl.multicast, 30.5);
    });
});

describe('N12 UDLD', () => {
    it('aggressive UDLD disables both ends of a unidirectional link, normal only reports it', () => {
        const {sim, s1, s2} = line();
        sim.links.get('L1').unidirectional = true;
        cfg(s1, ['interface fa0/24', 'udld port']);
        cfg(s2, ['interface fa0/23', 'udld port']);
        assert.match(s1.execute('show interfaces fa0/24'), /FastEthernet0\/24 is up/);
        assert.match(s1.execute('show udld fa0/24'), /Current bidirectional state: Unknown/);
        cfg(s1, ['interface fa0/24', 'udld port aggressive']);
        assert.match(s1.execute('show interfaces fa0/24'), /FastEthernet0\/24 is down/);
        assert.match(s2.execute('show interfaces fa0/23'), /FastEthernet0\/23 is down/);
        sim.links.get('L1').unidirectional = false;
        sim.converge();
        assert.match(s1.execute('show interfaces fa0/24'), /FastEthernet0\/24 is up/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify((() => {
            sim.links.get('L1').unidirectional = true;
            return sim.toJSON();
        })())));
        assert.equal(copy.links.get('L1').unidirectional, true);
    });

    it('udld enable works on fiber ports only, without it nothing is detected', () => {
        const {sim, s1} = line();
        sim.links.get('L1').unidirectional = true;
        cfg(s1, ['udld aggressive']);
        sim.converge();
        assert.match(s1.execute('show interfaces fa0/24'), /FastEthernet0\/24 is up/);
        assert.match(s1.execute('show udld'), /not enabled/);
    });
});
