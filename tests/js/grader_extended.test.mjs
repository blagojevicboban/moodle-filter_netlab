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
 * Unit tests for extended grading assertion types in filter_netlab/grader.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

test('grades config_line, static_route, device_count, and link_count', () => {
    const topo = NETLAB_PRESETS.static_routing.topology;
    const grade = gradeTopology(topo, [
        {id: 'C1', type: 'config_line', device: 'R1', contains: 'ip route 10.0.2.0', weight: 1},
        {id: 'S1', type: 'static_route', device: 'R1', network: '10.0.2.0', mask: '255.255.255.0', nextHop: '172.16.0.2', weight: 1},
        {id: 'D1', type: 'device_count', deviceType: 'router', min: 2, max: 2, weight: 1},
        {id: 'L1', type: 'link_count', min: 3, max: 10, weight: 1},
    ]);
    assert.equal(grade.fraction, 1);
    assert.equal(grade.passedCount, 4);
});

test('grades acl, nat_config, rip_config, gre_tunnel, etherchannel, and port_security', () => {
    const aclGrade = gradeTopology(NETLAB_PRESETS.extended_acl_http.topology, [
        {id: 'A1', type: 'acl', device: 'R1', aclId: '100', expectRuleContains: 'deny', weight: 1},
    ]);
    assert.equal(aclGrade.fraction, 1);

    const natGrade = gradeTopology(NETLAB_PRESETS.nat_pat_isp.topology, [
        {id: 'N1', type: 'nat_config', device: 'R1', expectOverload: true, expectInside: 'g0/0', expectOutside: 'g0/1', weight: 1},
    ]);
    assert.equal(natGrade.fraction, 1);

    const ripGrade = gradeTopology(NETLAB_PRESETS.ripv2_chain.topology, [
        {id: 'R1', type: 'rip_config', device: 'R1', expectVersion: 2, weight: 1},
    ]);
    assert.equal(ripGrade.fraction, 1);

    const greGrade = gradeTopology(NETLAB_PRESETS.gre_tunnel_isp.topology, [
        {id: 'G1', type: 'gre_tunnel', device: 'R1', iface: 'Tunnel0', weight: 1},
    ]);
    assert.equal(greGrade.fraction, 1);

    const ecGrade = gradeTopology(NETLAB_PRESETS.etherchannel_lacp.topology, [
        {id: 'E1', type: 'etherchannel', device: 'SW1', group: 1, minMembers: 2, weight: 1},
    ]);
    assert.equal(ecGrade.fraction, 1);

    const psGrade = gradeTopology(NETLAB_PRESETS.port_security_ssh.topology, [
        {id: 'P1', type: 'port_security', device: 'SW1', iface: 'fa0/1', expectEnabled: true, weight: 1},
    ]);
    assert.equal(psGrade.fraction, 1);
});
