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
 * Phase N7: CLI commands that Cisco courses use daily (duplex/speed, PortFast, DTP, named ACLs, interface range, OSPF timers).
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
 * Run commands in configuration mode and return the outputs that are not empty.
 *
 * @param {IosSession} cli
 * @param {string[]} commands
 * @returns {string[]}
 */
function run(cli, commands) {
    return commands.map((c) => String(cli.execute(c))).filter((o) => o !== '' && o !== 'undefined');
}

/**
 * @param {NetworkSimulator} sim
 * @param {string} id
 * @param {string} type
 * @returns {IosSession}
 */
function config(sim, id, type) {
    const cli = new IosSession(sim, sim.addDevice({id, type}));
    run(cli, ['enable', 'configure terminal']);
    return cli;
}

describe('N7 interface commands', () => {
    it('sets duplex, speed, bandwidth, MTU and clock rate and prints them in running-config', () => {
        const sim = new NetworkSimulator();
        const sw = config(sim, 'S1', DEVICE_TYPES.SWITCH);
        assert.deepEqual(run(sw, ['interface f0/1', 'duplex half', 'speed 10', 'mtu 1400', 'description x', 'end']), []);
        const text = sw.execute('show running-config');
        assert.match(text, /speed 10/);
        assert.match(text, /duplex half/);
        assert.match(text, /mtu 1400/);
        assert.match(sw.execute('duplex bogus'), /Invalid|Unrecognized|input/);

        const r1 = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        run(r1, ['interface g0/0', 'bandwidth 2000']);
        assert.equal(sim.getDevice('R1').getInterface('GigabitEthernet0/0').bandwidth, 2000);
        assert.match(String(r1.execute('bandwidth 0')), /^%/);
        assert.match(String(r1.execute('clock rate 64000')), /serial/);
    });

    it('PortFast and BPDU Guard from the CLI act on the engine', () => {
        const sim = new NetworkSimulator();
        const sw = config(sim, 'S1', DEVICE_TYPES.SWITCH);
        const other = sim.addDevice({id: 'S2', type: DEVICE_TYPES.SWITCH});
        run(sw, ['interface f0/1', 'spanning-tree portfast', 'spanning-tree bpduguard enable']);
        const iface = sim.getDevice('S1').getInterface('FastEthernet0/1');
        assert.equal(iface.portfast, true);
        assert.equal(iface.bpduGuard, true);
        sim.connect('S1', 'f0/1', other.id, 'f0/1');
        sim.converge();
        assert.equal(iface.bpduErrDisabled, true);
        assert.match(sw.execute('do show running-config'), /spanning-tree bpduguard enable/);
        run(sw, ['no spanning-tree bpduguard enable']);
        assert.equal(iface.bpduGuard, false);
    });

    it('resolves DTP: desirable + auto becomes a trunk, auto + auto stays access', () => {
        const sim = new NetworkSimulator();
        const a = config(sim, 'S1', DEVICE_TYPES.SWITCH);
        const b = config(sim, 'S2', DEVICE_TYPES.SWITCH);
        sim.connect('S1', 'f0/1', 'S2', 'f0/1');
        run(a, ['interface f0/1', 'switchport mode dynamic auto']);
        run(b, ['interface f0/1', 'switchport mode dynamic auto']);
        const ia = sim.getDevice('S1').getInterface('FastEthernet0/1');
        assert.equal(ia.mode, 'access');
        run(b, ['switchport mode dynamic desirable']);
        assert.equal(ia.mode, 'trunk');
        run(b, ['switchport nonegotiate']);
        assert.equal(ia.mode, 'access');
        assert.match(a.execute('do show running-config'), /switchport mode dynamic auto/);
        run(a, ['switchport mode trunk']);
        assert.equal(ia.dtp, null);
    });

    it('interface range applies a command to every port and leaves on exit', () => {
        const sim = new NetworkSimulator();
        const sw = config(sim, 'S1', DEVICE_TYPES.SWITCH);
        assert.deepEqual(run(sw, ['interface range f0/1 - 3']), []);
        assert.equal(sw.getPrompt(), 'S1(config-if-range)#');
        run(sw, ['switchport mode access', 'switchport access vlan 20', 'spanning-tree portfast']);
        for (const n of [1, 2, 3]) {
            const i = sim.getDevice('S1').getInterface(`FastEthernet0/${n}`);
            assert.equal(i.accessVlan, 20);
            assert.equal(i.portfast, true);
        }
        assert.equal(sim.getDevice('S1').getInterface('FastEthernet0/4').accessVlan, 1);
        run(sw, ['exit']);
        assert.equal(sw.getPrompt(), 'S1(config)#');
        assert.match(String(sw.execute('interface range f0/1 - f0/2, f0/5')), /^$/);
        assert.match(String(sw.execute('interface range f0/99 - 100')), /Invalid interface range/);
    });

    it('OSPF hello/dead mismatch prevents the adjacency and the cost follows bandwidth', () => {
        const sim = new NetworkSimulator();
        const r1 = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        const r2 = config(sim, 'R2', DEVICE_TYPES.ROUTER);
        sim.connect('R1', 'g0/0', 'R2', 'g0/0');
        for (const [cli, ip] of [[r1, '10.0.0.1'], [r2, '10.0.0.2']]) {
            run(cli, ['interface g0/0', `ip address ${ip} 255.255.255.0`, 'no shutdown', 'exit',
                'router ospf 1', 'network 10.0.0.0 0.0.0.255 area 0', 'exit']);
        }
        assert.equal(sim.getDevice('R1').ospfNeighbors.length, 1);
        run(r1, ['interface g0/0', 'ip ospf hello-interval 5']);
        assert.equal(sim.getDevice('R1').ospfNeighbors.length, 0);
        run(r2, ['interface g0/0', 'ip ospf hello-interval 5']);
        assert.equal(sim.getDevice('R1').ospfNeighbors.length, 1);
        assert.match(String(r1.execute('ip ospf hello-interval 0')), /^%/);
        run(r1, ['exit', 'router ospf 1', 'auto-cost reference-bandwidth 1000']);
        assert.equal(sim.getDevice('R1').ospf.referenceBandwidth, 1000);
        assert.match(r1.execute('do show running-config'), /auto-cost reference-bandwidth 1000/);
    });

    it('ip address dhcp takes a lease from a DHCP server', () => {
        const sim = new NetworkSimulator();
        const server = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        const client = config(sim, 'R2', DEVICE_TYPES.ROUTER);
        sim.connect('R1', 'g0/0', 'R2', 'g0/0');
        run(server, ['interface g0/0', 'ip address 10.0.0.1 255.255.255.0', 'no shutdown', 'exit',
            'ip dhcp pool P', 'network 10.0.0.0 255.255.255.0', 'default-router 10.0.0.1', 'exit']);
        const out = run(client, ['interface g0/0', 'no shutdown', 'ip address dhcp']);
        assert.match(out.join(''), /DHCP-6-ADDRESS_ASSIGN/);
        assert.match(sim.getDevice('R2').getInterface('GigabitEthernet0/0').ip, /^10\.0\.0\./);
    });
});

describe('N7 global commands', () => {
    it('named ACLs: sequence numbers, remove, apply and running-config blocks', () => {
        const sim = new NetworkSimulator();
        const r1 = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        run(r1, ['ip access-list extended WEB']);
        assert.equal(r1.getPrompt(), 'R1(config-ext-nacl)#');
        assert.deepEqual(run(r1, ['permit tcp any any eq 80', 'deny ip any any', '15 permit icmp any any']), []);
        const acl = sim.getDevice('R1').acls.get('WEB');
        assert.equal(acl.named, true);
        assert.deepEqual(acl.rules.map((x) => [x.seq, x.action]), [[10, 'permit'], [15, 'permit'], [20, 'deny']]);
        run(r1, ['no 15']);
        assert.equal(acl.rules.length, 2);
        run(r1, ['no deny ip any any']);
        assert.equal(acl.rules.length, 1);
        assert.match(String(r1.execute('bogus')), /Invalid input/);
        run(r1, ['exit', 'ip access-list standard ADMIN', 'permit host 10.0.0.5', 'exit']);
        assert.equal(r1.getPrompt(), 'R1(config)#');
        assert.match(String(r1.execute('ip access-list standard WEB')), /already an extended/);
        const text = r1.execute('do show running-config');
        assert.match(text, /ip access-list extended WEB\n permit tcp any any eq 80/);
        assert.match(text, /ip access-list standard ADMIN\n permit host 10\.0\.0\.5/);
        run(r1, ['interface g0/0', 'ip access-group WEB in']);
        assert.equal(sim.getDevice('R1').getInterface('GigabitEthernet0/0').aclIn, 'WEB');
    });

    it('cdp run, lldp run, ip host, name-server and domain-lookup are stored and shown', () => {
        const sim = new NetworkSimulator();
        const r1 = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        const r2 = config(sim, 'R2', DEVICE_TYPES.ROUTER);
        sim.connect('R1', 'g0/0', 'R2', 'g0/0');
        for (const cli of [r1, r2]) {
            run(cli, ['interface g0/0', 'no shutdown', 'exit']);
        }
        sim.converge();
        assert.equal(sim.getDevice('R1').cdpNeighbors.length, 1);
        run(r1, ['no cdp run']);
        assert.equal(sim.getDevice('R1').cdpNeighbors.length, 0);
        run(r1, ['cdp run', 'interface g0/0', 'no cdp enable']);
        assert.equal(sim.getDevice('R1').cdpNeighbors.length, 0);
        run(r1, ['cdp enable', 'exit', 'no ip domain-lookup', 'ip host SRV 10.0.0.9', 'ip name-server 8.8.8.8']);
        assert.equal(sim.getDevice('R1').cdpNeighbors.length, 1);
        const text = r1.execute('do show running-config');
        assert.match(text, /no ip domain-lookup/);
        assert.match(text, /ip host SRV 10\.0\.0\.9/);
        assert.match(text, /ip name-server 8\.8\.8\.8/);
        assert.match(String(r1.execute('ip host X 999.1.1.1')), /^%/);
    });

    it('routing process options: EIGRP network, no auto-summary, variance, OSPF default-information', () => {
        const sim = new NetworkSimulator();
        const r1 = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        run(r1, ['router eigrp 10', 'network 10.0.0.0', 'no auto-summary', 'variance 2', 'maximum-paths 4', 'redistribute static']);
        const dev = sim.getDevice('R1');
        assert.deepEqual(dev.eigrp.networks, [{network: '10.0.0.0'}]);
        assert.equal(dev.eigrp.autoSummary, false);
        assert.equal(dev.eigrp.variance, 2);
        assert.deepEqual(dev.eigrp.redistribute, ['static']);
        assert.match(String(r1.execute('variance 999')), /^% Invalid value/);
        assert.match(String(r1.execute('redistribute bgp 1')), /not supported/);
        run(r1, ['exit', 'router ospf 1', 'default-information originate always', 'redistribute connected', 'area 1 stub']);
        const text = r1.execute('do show running-config');
        assert.match(text, /router eigrp 10\n network 10\.0\.0\.0\n no auto-summary/);
        assert.match(text, /default-information originate always/);
        assert.match(text, /redistribute connected/);
        assert.match(text, / area 1 stub/);
    });

    it('OSPF default-information originate reaches the other router as a default route', () => {
        const sim = new NetworkSimulator();
        const edge = config(sim, 'R1', DEVICE_TYPES.ROUTER);
        const core = config(sim, 'R2', DEVICE_TYPES.ROUTER);
        sim.connect('R1', 'g0/0', 'R2', 'g0/0');
        for (const [cli, ip] of [[edge, '10.0.0.1'], [core, '10.0.0.2']]) {
            run(cli, ['interface g0/0', `ip address ${ip} 255.255.255.0`, 'no shutdown', 'exit',
                'router ospf 1', 'network 10.0.0.0 0.0.0.255 area 0', 'exit']);
        }
        run(edge, ['router ospf 1', 'default-information originate always']);
        const route = sim.getDevice('R2').dynamicRoutes.find((r) => r.network === '0.0.0.0');
        assert.ok(route, 'R2 learns 0.0.0.0/0');
        assert.equal(route.nextHop, '10.0.0.1');
    });
});
