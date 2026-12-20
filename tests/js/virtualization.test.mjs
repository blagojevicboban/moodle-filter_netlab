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

import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {parseForwards} from '../../amd/src/engine/virtualization-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

const nic = (ip) => [{name: 'FastEthernet0', ip, mask: '255.255.255.0'}];
const guest = (id, mode, ip, extra = {}, vm = {}) => ({id, type: 'server', interfaces: nic(ip),
    vm: {host: 'HV', mode, ...vm}, ...extra});

const topology = () => ({
    schema: 'netlab/v1',
    devices: [
        {id: 'SW', type: 'switch'},
        {id: 'PC', type: 'pc', interfaces: nic('192.168.1.10')},
        {id: 'HV', type: 'hypervisor', interfaces: [{name: 'Vlan1', ip: '192.168.1.20', mask: '255.255.255.0'}]},
        guest('BR', 'bridged', '192.168.1.30'),
        guest('NAT', 'nat', '10.0.2.15', {defaultGateway: '10.0.2.2', http: {enabled: true}},
            {forwards: [{hostPort: 8080, port: 80}]}),
        guest('HO', 'hostonly', '192.168.56.101', {defaultGateway: '192.168.56.1'}),
        guest('IN1', 'internal', '172.16.0.1', {}, {network: 'lab'}),
        guest('IN2', 'internal', '172.16.0.2', {}, {network: 'lab', kind: 'container'}),
        guest('IN3', 'internal', '172.16.0.3', {}, {network: 'other'}),
    ],
    links: [
        {id: 'L1', from: 'PC:FastEthernet0', to: 'SW:FastEthernet0/1', cable: 'straight'},
        {id: 'L2', from: 'HV:GigabitEthernet0/1', to: 'SW:FastEthernet0/2', cable: 'straight'},
    ],
});

const load = () => {
    const sim = NetworkSimulator.fromJSON(topology());
    sim.converge();
    return sim;
};
const reaches = (from, to) => load().ping(from, to).success;

describe('virtual machines', () => {
    it('puts a bridged guest on the LAN', () => {
        assert.equal(reaches('PC', '192.168.1.30'), true);
        assert.equal(reaches('BR', '192.168.1.10'), true);
    });

    it('lets a NAT guest out but nobody in', () => {
        assert.equal(reaches('NAT', '192.168.1.10'), true);
        assert.equal(reaches('PC', '10.0.2.15'), false);
    });

    it('keeps host-only and internal networks to themselves', () => {
        assert.equal(reaches('HO', '192.168.56.1'), true);
        assert.equal(reaches('HO', '192.168.1.10'), false);
        assert.equal(reaches('IN1', '172.16.0.2'), true);
        assert.equal(reaches('IN1', '172.16.0.3'), false);
        assert.equal(reaches('IN1', '192.168.1.10'), false);
    });

    it('forwards a port of the host to a NAT guest', () => {
        const res = load().httpRequest('PC', {host: '192.168.1.20:8080'});
        assert.equal(res.status, 200, res.error);
    });

    it('saves the guest settings and not the virtual cables or rules', () => {
        const saved = load().toJSON();
        assert.equal(saved.links.length, 2);
        assert.equal(saved.devices.find((d) => d.id === 'HV').nat, undefined);
        assert.equal(saved.devices.find((d) => d.id === 'IN2').vm.kind, 'container');
        const again = NetworkSimulator.fromJSON(saved);
        again.converge();
        assert.equal(again.ping('BR', '192.168.1.10').success, true);
    });

    it('parses forwarded ports', () => {
        assert.deepEqual(parseForwards('8080:80, 2222:22'), [{hostPort: 8080, port: 80}, {hostPort: 2222, port: 22}]);
        assert.throws(() => parseForwards('80'), /80/);
    });
});

describe('virtualization presets', () => {
    const grade = (key, tests, solve = () => {}) => {
        const sim = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(NETLAB_PRESETS[key].topology)));
        solve(sim);
        sim.converge();
        return gradeTopology(sim, tests).passedCount;
    };

    it('shows the web server once the guest is bridged', () => {
        const tests = [{id: 'T1', type: 'http', src: 'PC1', host: '192.168.1.30', expectStatus: 200},
            {id: 'T2', type: 'vm_network', vm: 'WEB', mode: 'bridged'}];
        assert.equal(grade('vm_bridged_service', tests), 0);
        assert.equal(grade('vm_bridged_service', tests, (s) => Object.assign(s.getDevice('WEB').vm, {mode: 'bridged'})), 2);
    });

    it('gives the client an address on the internal network', () => {
        const tests = [{id: 'T1', type: 'dhcp', client: 'KLIJENT', expectSubnet: '172.16.0.0/24'}];
        assert.equal(grade('vm_internal_lab', tests), 0);
        assert.equal(grade('vm_internal_lab', tests,
            (s) => Object.assign(s.getDevice('KLIJENT').vm, {mode: 'internal', network: 'lab'})), 1);
    });

    it('publishes two containers on two ports of the host', () => {
        const tests = [{id: 'T1', type: 'vm_forward', vm: 'WEB2', hostPort: 8082, port: 80},
            {id: 'T2', type: 'http', src: 'PC1', host: '192.168.1.20:8082', expectStatus: 200}];
        assert.equal(grade('vm_vs_container', tests), 0);
        assert.equal(grade('vm_vs_container', tests, (s) => {
            s.getDevice('WEB1').vm.forwards = [{hostPort: 8081, port: 80}];
            s.getDevice('WEB2').vm.forwards = [{hostPort: 8082, port: 80}];
        }), 2);
    });
});
