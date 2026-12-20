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
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {describeSubnet, ipClass, ipScope, neededPrefix, vlsmPlan} from '../../amd/src/engine/subnet-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

const copy = (key) => JSON.parse(JSON.stringify(NETLAB_PRESETS[key].topology));

const address = (topology, device, iface, ip, mask, gateway) => {
    const dev = topology.devices.find((d) => d.id === device);
    dev.interfaces = (dev.interfaces || []).filter((i) => i.name !== iface);
    dev.interfaces.push({name: iface, ip, mask, adminUp: true});
    if (gateway) {
        dev.defaultGateway = gateway;
    }
};

describe('Subnet calculator', () => {
    it('describes an address', () => {
        const info = describeSubnet('192.168.10.77/26');
        assert.equal(info.network, '192.168.10.64');
        assert.equal(info.broadcast, '192.168.10.127');
        assert.equal(info.hostCount, 62);
        assert.equal(info.wildcard, '0.0.0.63');
        assert.equal(info.ipBinary, '11000000.10101000.00001010.01|001101');
        assert.equal(describeSubnet('10.1.2.3 255.255.0.0').network, '10.1.0.0');
        assert.equal(describeSubnet('nonsense'), null);
    });

    it('knows classes and scopes', () => {
        assert.deepEqual(['10.0.0.1', '172.20.0.1', '200.1.1.1', '224.0.0.5', '127.0.0.1'].map(ipClass),
            ['A', 'B', 'C', 'D', 'loopback']);
        assert.deepEqual(['172.31.0.1', '172.32.0.1', '8.8.8.8', '169.254.1.1'].map(ipScope),
            ['private', 'public', 'public', 'linklocal']);
    });

    it('plans VLSM from the largest subnet', () => {
        assert.equal(neededPrefix(2), 30);
        assert.equal(neededPrefix(62), 26);
        assert.equal(neededPrefix(63), 25);
        const plan = vlsmPlan('192.168.10.0/24', [{name: 'WAN', hosts: 2}, {name: 'A', hosts: 60}, {name: 'B', hosts: 25}]);
        assert.equal(plan.fits, true);
        assert.deepEqual(plan.blocks.map((b) => `${b.name} ${b.network}/${b.prefix}`),
            ['A 192.168.10.0/26', 'B 192.168.10.64/27', 'WAN 192.168.10.96/30']);
        assert.equal(vlsmPlan('192.168.10.0/26', [{hosts: 60}, {hosts: 10}]).fits, false);
    });
});

describe('Address plan grading', () => {
    const plan = {
        type: 'vlsm_plan', base: '10.20.0.0/22', subnets: [
            {hosts: 200, devices: ['R1:g0/0', 'PC1:FastEthernet0']},
            {hosts: 100, devices: ['R1:g0/1', 'PC2:FastEthernet0']},
            {hosts: 50, devices: ['R1:g0/2', 'PC3:FastEthernet0']},
        ],
    };
    const solve = (masks) => {
        const topology = copy('subnet_vlsm_personal');
        const nets = ['10.20.0', '10.20.1', '10.20.1'];
        const first = [1, 1, 129];
        [0, 1, 2].forEach((i) => {
            const gateway = `${nets[i]}.${first[i]}`;
            address(topology, 'R1', `GigabitEthernet0/${i}`, gateway, masks[i]);
            address(topology, `PC${i + 1}`, 'FastEthernet0', `${nets[i]}.${first[i] + 1}`, masks[i], gateway);
        });
        return topology;
    };

    it('accepts the tight plan and pings a device by name', () => {
        const res = gradeTopology(solve(['255.255.255.0', '255.255.255.128', '255.255.255.192']),
            [plan, {type: 'ping', src: 'PC1', dst: 'PC3'}]);
        assert.deepEqual(res.results.map((r) => r.passed), [true, true], JSON.stringify(res.results));
    });

    it('rejects wasted and too small subnets', () => {
        const wasted = gradeTopology(solve(['255.255.255.0', '255.255.255.128', '255.255.255.128']), [plan]);
        assert.match(wasted.results[0].detail, /wastes/);
        const small = gradeTopology(solve(['255.255.255.0', '255.255.255.192', '255.255.255.192']), [plan]);
        assert.match(small.results[0].detail, /too small/);
        assert.equal(gradeTopology(copy('subnet_vlsm_personal'), [plan]).fraction, 0);
    });

    it('checks a fixed mask and address classes', () => {
        const topology = copy('subnet_fixed');
        address(topology, 'R1', 'GigabitEthernet0/0', '192.168.50.1', '255.255.255.192');
        address(topology, 'PC1', 'FastEthernet0', '192.168.50.2', '255.255.255.192', '192.168.50.1');
        address(topology, 'R1', 'GigabitEthernet0/1', '192.168.50.65', '255.255.255.192');
        address(topology, 'PC2', 'FastEthernet0', '192.168.50.66', '255.255.255.192', '192.168.50.65');
        const res = gradeTopology(topology, [
            {type: 'vlsm_plan', base: '192.168.50.0/24', fixedPrefix: 26, subnets: [
                {hosts: 50, devices: ['R1:g0/0', 'PC1']}, {hosts: 50, devices: ['R1:g0/1', 'PC2']},
            ]},
            {type: 'ping', src: 'PC1', dst: 'PC2'},
            {type: 'ip_class', device: 'PC1', ipClass: 'C', scope: 'private'},
            {type: 'ip_class', device: 'PC1', ipClass: 'A'},
        ]);
        assert.deepEqual(res.results.map((r) => r.passed), [true, true, true, false], JSON.stringify(res.results));
    });
});

describe('Addressing presets', () => {
    it('shows the three-way handshake with sequence numbers', () => {
        const sim = NetworkSimulator.fromJSON(copy('tcp_handshake'));
        sim.converge();
        sim.clearTrace();
        assert.equal(sim.httpGet('PC1', '192.168.1.100').status, 200);
        const sent = sim.trace.filter((e) => e.action === 'transmit' && e.frame?.l4?.protocol === 'TCP'
            && (e.deviceId === 'PC1' || e.deviceId === 'SRV')).map((e) => [e.frame.l4.flags.join(','), e.frame.l4.seq, e.frame.l4.ack]);
        assert.deepEqual(sent.slice(0, 3), [['SYN', 1000, 0], ['SYN,ACK', 5000, 1001], ['ACK', 1001, 5001]]);
        assert.equal(sent[3][0], 'ACK,PSH');
        assert.deepEqual(sent[3].slice(1), [1001, 5001]);
        assert.equal(sent[4][1], 5001);
        assert.ok(sent[4][2] > 1001);
    });

    it('resolves over UDP and needs NAT for the ISP', () => {
        const dns = NetworkSimulator.fromJSON(copy('udp_dns'));
        dns.converge();
        assert.equal(dns.dnsLookup('PC1', 'www.skola.rs').value, '192.168.1.100');
        const nat = NetworkSimulator.fromJSON(copy('public_private_nat'));
        nat.converge();
        assert.equal(nat.ping('PC1', '203.0.113.2', {count: 1}).success, false);
    });
});
