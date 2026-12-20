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
 * Unit tests for Phase 4 CCNA & IPv6 protocols:
 * EIGRP, VRRP, CDP/LLDP, BPDU Guard, OSPF DR/BDR & redistribution, IPv6 SLAAC/RA, and OSPFv3.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {DEVICE_TYPES} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';

test('EIGRP converges routes across AS 100 and redistributes static routes', () => {
    const sim = new NetworkSimulator();
    sim.addDevice({
        id: 'R1',
        type: DEVICE_TYPES.ROUTER,
        interfaces: [
            {name: 'g0/0', ip: '10.1.0.1', mask: '255.255.255.0', adminUp: true},
            {name: 'g0/1', ip: '172.16.0.1', mask: '255.255.255.252', adminUp: true},
        ],
        eigrp: {asNumber: 100, networks: ['10.1.0.0', '172.16.0.0'], redistribute: ['static']},
        staticRoutes: [{network: '198.51.100.0', mask: '255.255.255.0', iface: 'GigabitEthernet0/0'}],
    });
    sim.addDevice({
        id: 'R2',
        type: DEVICE_TYPES.ROUTER,
        interfaces: [
            {name: 'g0/0', ip: '172.16.0.2', mask: '255.255.255.252', adminUp: true},
            {name: 'g0/1', ip: '10.2.0.1', mask: '255.255.255.0', adminUp: true},
        ],
        eigrp: {asNumber: 100, networks: ['172.16.0.0', '10.2.0.0']},
    });
    sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, defaultGateway: '10.1.0.1', interfaces: [{name: 'eth0', ip: '10.1.0.10', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'PC2', type: DEVICE_TYPES.PC, defaultGateway: '10.2.0.1', interfaces: [{name: 'eth0', ip: '10.2.0.10', mask: '255.255.255.0'}]});
    sim.connect('PC1', 'eth0', 'R1', 'g0/0');
    sim.connect('R1', 'g0/1', 'R2', 'g0/0');
    sim.connect('R2', 'g0/1', 'PC2', 'eth0');
    sim.converge();

    assert.equal(sim.getDevice('R1').eigrpNeighbors.length, 1);
    assert.ok(sim.getDevice('R2').dynamicRoutes.some((r) => r.type === 'D' && r.network === '10.1.0.0'));
    assert.ok(sim.getDevice('R2').dynamicRoutes.some((r) => r.type === 'D EX' && r.network === '198.51.100.0'));
    assert.equal(sim.ping('PC1', '10.2.0.10', {count: 1}).success, true);

    const cli = new IosSession(sim, sim.getDevice('R1'));
    assert.match(cli.execute('show ip eigrp neighbors'), /172\.16\.0\.2/);
    assert.match(cli.execute('show cdp neighbors'), /R2/);
    assert.match(cli.execute('show lldp neighbors'), /R2/);
});

test('VRRP elects Master/Backup and fails over when Master powers off', () => {
    const sim = new NetworkSimulator();
    sim.addDevice({
        id: 'R1',
        type: DEVICE_TYPES.ROUTER,
        interfaces: [{name: 'g0/0', ip: '10.0.0.2', mask: '255.255.255.0', adminUp: true, vrrp: {group: 1, virtualIp: '10.0.0.1', priority: 150}}],
    });
    sim.addDevice({
        id: 'R2',
        type: DEVICE_TYPES.ROUTER,
        interfaces: [{name: 'g0/0', ip: '10.0.0.3', mask: '255.255.255.0', adminUp: true, vrrp: {group: 1, virtualIp: '10.0.0.1', priority: 100}}],
    });
    sim.addDevice({id: 'SW1', type: DEVICE_TYPES.SWITCH});
    sim.connect('R1', 'g0/0', 'SW1', 'fa0/1');
    sim.connect('R2', 'g0/0', 'SW1', 'fa0/2');
    sim.converge();

    assert.equal(sim.getDevice('R1').getInterface('g0/0').vrrp.state, 'Master');
    assert.equal(sim.getDevice('R2').getInterface('g0/0').vrrp.state, 'Backup');

    sim.getDevice('R1').poweredOn = false;
    sim.converge();
    assert.equal(sim.getDevice('R2').getInterface('g0/0').vrrp.state, 'Master');
});

test('BPDU Guard puts PortFast port into err-disabled when connected to another switch', () => {
    const sim = new NetworkSimulator();
    sim.addDevice({
        id: 'SW1',
        type: DEVICE_TYPES.SWITCH,
        interfaces: [{name: 'fa0/1', portfast: true, bpduGuard: true}],
    });
    sim.addDevice({id: 'SW2', type: DEVICE_TYPES.SWITCH});
    sim.connect('SW1', 'fa0/1', 'SW2', 'fa0/1');
    sim.converge();

    const p = sim.getDevice('SW1').getInterface('fa0/1');
    assert.equal(p.bpduErrDisabled, true);
    assert.equal(sim.isLinkUp(sim.getDevice('SW1'), p), false);
});

test('IPv6 SLAAC/RA autoconfigures host and OSPFv3 routes between two IPv6 routers', () => {
    const sim = new NetworkSimulator();
    sim.addDevice({
        id: 'R1',
        type: DEVICE_TYPES.ROUTER,
        ospfv3: {processId: 1},
        interfaces: [
            {name: 'g0/0', ipv6: '2001:db8:1::1', ipv6Prefix: 64, adminUp: true},
            {name: 'g0/1', ipv6: '2001:db8:12::1', ipv6Prefix: 64, adminUp: true},
        ],
    });
    sim.addDevice({
        id: 'R2',
        type: DEVICE_TYPES.ROUTER,
        ospfv3: {processId: 1},
        interfaces: [
            {name: 'g0/0', ipv6: '2001:db8:12::2', ipv6Prefix: 64, adminUp: true},
            {name: 'g0/1', ipv6: '2001:db8:2::1', ipv6Prefix: 64, adminUp: true},
        ],
    });
    sim.addDevice({
        id: 'PC1',
        type: DEVICE_TYPES.PC,
        interfaces: [{name: 'eth0', ipv6Autoconfig: true}],
    });
    sim.addDevice({
        id: 'PC2',
        type: DEVICE_TYPES.PC,
        ipv6DefaultGateway: '2001:db8:2::1',
        interfaces: [{name: 'eth0', ipv6: '2001:db8:2::10', ipv6Prefix: 64}],
    });
    sim.connect('PC1', 'eth0', 'R1', 'g0/0');
    sim.connect('R1', 'g0/1', 'R2', 'g0/0');
    sim.connect('R2', 'g0/1', 'PC2', 'eth0');
    sim.converge();

    const pc1Ip6 = sim.getDevice('PC1').getInterface('eth0').ipv6;
    assert.ok(pc1Ip6 && pc1Ip6.startsWith('2001:db8:1:'));
    assert.ok(sim.getDevice('R1').ipv6DynamicRoutes.some((r) => r.network === '2001:db8:2::'));
    assert.equal(sim.ping6('PC1', '2001:db8:2::10', {count: 1}).success, true);
});
