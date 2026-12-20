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
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {DEVICE_TYPES} from '../../amd/src/engine/device-lazy.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';
import {gradeTopology} from '../../amd/src/grader.js';

describe('NetLab Deterministic Grading Engine', () => {
    it('awards partial credit on troubleshooting lab and 100% after both faults are fixed', () => {
        const tests = [
            {id: 'T1', type: 'interface', device: 'R1', iface: 'g0/1', expectUp: true, weight: 1, label: 'Enable R1 g0/1'},
            {id: 'T2', type: 'ping', src: 'PC1', dst: '192.168.20.10', expectSuccess: true, weight: 2, label: 'PC1 pings PC2'},
        ];

        // Unfixed -> 0/3.
        const initial = gradeTopology(NETLAB_PRESETS.troubleshooting_lab.topology, tests);
        assert.equal(initial.fraction, 0);
        assert.equal(initial.passedCount, 0);

        // Fix only R1 g0/1 -> 1/3 partial credit!
        const partialSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.troubleshooting_lab.topology);
        partialSim.getDevice('R1').getInterface('g0/1').adminUp = true;
        const partial = gradeTopology(partialSim, tests);
        assert.equal(partial.passedCount, 1);
        assert.equal(partial.fraction, 0.3333);

        // Fix PC2 default gateway too -> 3/3 = 1.0!
        partialSim.getDevice('PC2').defaultGateway = '192.168.20.1';
        const full = gradeTopology(partialSim, tests);
        assert.equal(full.fraction, 1);
        assert.equal(full.passedCount, 2);
    });

    it('validates VLSM subnetting requirements and catches overlapping subnets', () => {
        const sim = new NetworkSimulator();
        sim.addDevice({
            id: 'R1',
            type: DEVICE_TYPES.ROUTER,
            interfaces: [
                {name: 'g0/0', ip: '192.168.10.1', mask: '255.255.255.192', adminUp: true}, // /26 (62 hosts)
                {name: 'g0/1', ip: '192.168.10.65', mask: '255.255.255.224', adminUp: true}, // /27 (30 hosts)
            ],
        });

        const vlsmTest = [{
            type: 'vlsm',
            parentCidr: '192.168.10.0/24',
            requirements: [
                {device: 'R1', iface: 'g0/0', minHosts: 50},
                {device: 'R1', iface: 'g0/1', minHosts: 20},
            ],
        }];

        assert.equal(gradeTopology(sim, vlsmTest).fraction, 1);

        // Create an overlap (g0/1 inside g0/0's /26 range) -> must fail!
        sim.getDevice('R1').getInterface('g0/1').setIPv4('192.168.10.33', '255.255.255.224');
        const bad = gradeTopology(sim, vlsmTest);
        assert.equal(bad.fraction, 0);
        assert.match(bad.results[0].detail, /overlap/i);
    });

    it('grades OSPF traceroute, STP root, DHCP, DNS, and HTTP assertions', () => {
        const ospfReport = gradeTopology(NETLAB_PRESETS.ospf_triangle.topology, [
            {type: 'ospf_neighbor', device: 'R1', expectMinNeighbors: 2},
            {type: 'traceroute', src: 'PC1', dst: '10.0.3.10', mustPassThrough: ['172.16.12.2']},
        ]);
        assert.equal(ospfReport.fraction, 1);

        const webReport = gradeTopology(NETLAB_PRESETS.dhcp_dns_http_acl.topology, [
            {type: 'dhcp', client: 'PC1', expectSubnet: '10.0.1.0/24'},
            {type: 'dns', src: 'PC1', hostname: 'www.tsp.edu.rs', expectValue: '10.0.2.50'},
            {type: 'http', src: 'PC1', host: 'www.tsp.edu.rs', expectStatus: 200, expectBodyContains: 'TSP NetLab'},
        ]);
        assert.equal(webReport.fraction, 1);
    });
});
