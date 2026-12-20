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
 * Phase N8: show and debug commands (ip protocols, ip ospf, interfaces trunk/status, logging, counters, debug ip icmp).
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

/**
 * Two routers on one link, OSPF area 0 on both.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession}}
 */
function twoRouters() {
    const sim = new NetworkSimulator();
    const mk = (id, ip) => {
        const cli = new IosSession(sim, sim.addDevice({id, type: DEVICE_TYPES.ROUTER}));
        run(cli, ['enable', 'configure terminal']);
        return [cli, ip];
    };
    const [r1] = mk('R1', '10.0.0.1');
    const [r2] = mk('R2', '10.0.0.2');
    sim.connect('R1', 'g0/0', 'R2', 'g0/0');
    for (const [cli, ip] of [[r1, '10.0.0.1'], [r2, '10.0.0.2']]) {
        run(cli, ['interface g0/0', `ip address ${ip} 255.255.255.0`, 'no shutdown', 'exit',
            'router ospf 1', 'network 10.0.0.0 0.0.0.255 area 0', 'end']);
    }
    return {sim, r1, r2};
}

describe('N8 show commands', () => {
    it('show ip protocols, show ip ospf and show ip ospf interface describe the OSPF process', () => {
        const {r1} = twoRouters();
        const protocols = r1.execute('show ip protocols');
        assert.match(protocols, /Routing Protocol is "ospf 1"/);
        assert.match(protocols, /10\.0\.0\.0 0\.0\.0\.255 area 0/);
        assert.match(r1.execute('show ip ospf'), /Routing Process "ospf 1" with ID/);
        const ifaceText = r1.execute('show ip ospf interface');
        assert.match(ifaceText, /GigabitEthernet0\/0 is up, line protocol is up/);
        assert.match(ifaceText, /Hello 10, Dead 40/);
        assert.match(ifaceText, /Neighbor Count is 1/);
        assert.match(r1.execute('show ip ospf interface brief'), /Gi0\/0\s+1\s+0\s+10\.0\.0\.1\/24/);
        run(r1, ['configure terminal', 'interface g0/0', 'ip ospf hello-interval 5', 'end']);
        assert.match(r1.execute('show ip ospf interface'), /Hello 5, Dead 20/);
    });

    it('show interfaces trunk and status read the switch ports', () => {
        const sim = new NetworkSimulator();
        const sw = new IosSession(sim, sim.addDevice({id: 'S1', type: DEVICE_TYPES.SWITCH}));
        const other = sim.addDevice({id: 'S2', type: DEVICE_TYPES.SWITCH});
        sim.connect('S1', 'f0/1', other.id, 'f0/1');
        run(sw, ['enable', 'configure terminal', 'vlan 10', 'exit', 'interface f0/1', 'switchport mode trunk',
            'switchport trunk allowed vlan 1,10', 'exit', 'interface f0/2', 'switchport access vlan 10', 'description PC',
            'exit', 'interface f0/3', 'shutdown', 'end']);
        const trunk = sw.execute('show interfaces trunk');
        assert.match(trunk, /Fa0\/1\s+on\s+802\.1q\s+trunking\s+1/);
        assert.match(trunk, /Vlans allowed on trunk\nFa0\/1\s+1,10/);
        const status = sw.execute('show interfaces status');
        assert.match(status, /Fa0\/1\s+connected\s+trunk/);
        assert.match(status, /Fa0\/2\s+PC\s+notconnect\s+10/);
        assert.match(status, /Fa0\/3\s+disabled/);
        assert.equal(sim.getDevice('S1').getInterface('FastEthernet0/1').mode, 'trunk');
    });

    it('show clock, flash, controllers, inventory, users and debugging answer', () => {
        const {r1, sim} = twoRouters();
        assert.match(r1.execute('show clock'), /^\*\d\d:\d\d:\d\d\.\d{3} UTC Thu Jan 1 2026$/);
        assert.match(r1.execute('show flash:'), /c1900-universalk9.*\.bin/);
        assert.match(r1.execute('show controllers'), /No serial controllers|Interface Serial/);
        assert.match(r1.execute('show inventory'), /NAME: "Chassis".*\nPID: /);
        assert.match(r1.execute('show users'), /con 0/);
        assert.equal(r1.execute('show debugging'), '');
        assert.ok(sim.now >= 0);
    });

    it('show ip dhcp binding and pool list the leases', () => {
        const sim = new NetworkSimulator();
        const r = new IosSession(sim, sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER}));
        const pc = sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC});
        sim.connect('R1', 'g0/0', 'PC1', 'eth0');
        run(r, ['enable', 'configure terminal', 'interface g0/0', 'ip address 10.0.0.1 255.255.255.0', 'no shutdown', 'exit',
            'ip dhcp excluded-address 10.0.0.1', 'ip dhcp pool P', 'network 10.0.0.0 255.255.255.0', 'end']);
        assert.equal(sim.requestDhcp(pc.id).success, true);
        const binding = r.execute('show ip dhcp binding');
        assert.match(binding, /10\.0\.0\.2\s+[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}/);
        const pool = r.execute('show ip dhcp pool');
        assert.match(pool, /Pool P :/);
        assert.match(pool, /Leased addresses\s+: 1/);
        assert.match(pool, /Excluded addresses\s+: 1/);
    });
});

describe('N8 logging, counters and debug', () => {
    it('logs link and OSPF adjacency changes and show logging prints them', () => {
        const {r1, r2} = twoRouters();
        const log = r1.execute('show logging');
        assert.match(log, /%LINK-3-UPDOWN: Interface GigabitEthernet0\/0, changed state to up/);
        assert.match(log, /%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0\/0, changed state to up/);
        assert.match(log, /%OSPF-5-ADJCHG: Process 1, Nbr \S+ on GigabitEthernet0\/0 from LOADING to FULL, Loading Done/);
        run(r2, ['configure terminal', 'interface g0/0', 'shutdown', 'end']);
        const after = r1.execute('show logging');
        assert.match(after, /from FULL to DOWN/);
        assert.match(r2.execute('show logging'), /%LINK-5-CHANGED: Interface GigabitEthernet0\/0, changed state to administratively down/);
    });

    it('show interfaces counts packets and clear counters resets them', () => {
        const {r1, sim} = twoRouters();
        sim.ping('R1', '10.0.0.2', {count: 3});
        const text = r1.execute('show interfaces g0/0');
        const m = text.match(/(\d+) packets input, (\d+) bytes/);
        assert.ok(m && Number(m[1]) >= 3, 'input packets counted');
        assert.match(text, /\d+ packets output, \d+ bytes/);
        r1.execute('clear counters');
        assert.match(r1.execute('show interfaces g0/0'), /^[\s\S]*\n\s+0 packets input, 0 bytes/);
    });

    it('debug ip icmp prints messages after the ping and undebug all stops them', () => {
        const {r1} = twoRouters();
        assert.equal(r1.execute('debug ip icmp'), 'ICMP packet debugging is on');
        assert.match(r1.execute('show debugging'), /ICMP packet debugging is on/);
        const out = r1.execute('ping 10.0.0.2 repeat 2');
        assert.match(out, /Success rate is 100 percent/);
        assert.match(out, /ICMP: echo sent, src 10\.0\.0\.1, dst 10\.0\.0\.2/);
        assert.match(out, /ICMP: echo reply rcvd, src 10\.0\.0\.2, dst 10\.0\.0\.1/);
        assert.match(r1.execute('show logging'), /ICMP: echo reply rcvd/);
        assert.match(r1.execute('undebug all'), /turned off/);
        assert.doesNotMatch(r1.execute('ping 10.0.0.2 repeat 1'), /ICMP:/);
        assert.match(r1.execute('debug bogus'), /^% Invalid input/);
    });

    it('debug ip packet and debug arp work from config mode with do', () => {
        const {r1, r2} = twoRouters();
        run(r2, ['debug ip packet', 'debug arp']);
        r1.execute('ping 10.0.0.2 repeat 1');
        const out = r2.execute('show debugging');
        assert.match(out, /IP packet debugging is on/);
        const pending = r2.execute('');
        assert.equal(pending, '');
        const log = r2.execute('show logging');
        assert.match(log, /IP: s=10\.0\.0\.1 \(GigabitEthernet0\/0\), d=10\.0\.0\.2 .*rcvd 4/);
        run(r2, ['configure terminal']);
        assert.equal(r2.execute('do debug ip icmp'), 'ICMP packet debugging is on');
        assert.equal(r2.execute('do no debug ip icmp'), 'ICMP packet debugging is off');
        assert.equal(r2.execute('do undebug all'), 'All possible debugging has been turned off');
    });
});

describe('Saved workspace keeps the CLI settings', () => {
    it('round-trips interface, device, OSPF, EIGRP and named ACL settings through JSON', () => {
        const sim = new NetworkSimulator();
        const sw = new IosSession(sim, sim.addDevice({id: 'S1', type: DEVICE_TYPES.SWITCH}));
        run(sw, ['enable', 'configure terminal', 'interface f0/1', 'spanning-tree portfast', 'spanning-tree bpduguard enable',
            'speed 10', 'duplex half', 'switchport mode dynamic desirable', 'exit', 'no cdp run', 'ip host A 1.2.3.4',
            'ip access-list standard ADM', 'permit host 10.0.0.5', 'end']);
        const r = new IosSession(sim, sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER}));
        run(r, ['enable', 'configure terminal', 'interface g0/0', 'ip address 10.0.0.1 255.255.255.0', 'bandwidth 2000',
            'ip ospf hello-interval 5', 'exit', 'router ospf 1', 'network 10.0.0.0 0.0.0.255 area 0',
            'default-information originate always', 'area 1 stub', 'exit', 'router eigrp 7', 'network 10.0.0.0', 'no auto-summary', 'end']);
        const copy = new NetworkSimulator();
        for (const dev of [sim.getDevice('S1'), sim.getDevice('R1')]) {
            copy.addDevice(JSON.parse(JSON.stringify(dev.toJSON())));
        }
        const port = copy.getDevice('S1').getInterface('FastEthernet0/1');
        assert.deepEqual([port.portfast, port.bpduGuard, port.dtp, port.speed, port.speedAuto, port.duplex, port.duplexAuto],
            [true, true, 'desirable', 10, false, 'half', false]);
        assert.equal(copy.getDevice('S1').cdpRun, false);
        assert.deepEqual(copy.getDevice('S1').hosts, {A: '1.2.3.4'});
        assert.equal(copy.getDevice('S1').acls.get('ADM').named, true);
        const g0 = copy.getDevice('R1').getInterface('GigabitEthernet0/0');
        assert.deepEqual([g0.bandwidth, g0.ospfHello], [2000, 5]);
        const ospf = copy.getDevice('R1').ospf;
        assert.deepEqual([ospf.defaultOriginate, ospf.defaultAlways, ospf.areaTypes], [true, true, {1: 'stub'}]);
        assert.equal(copy.getDevice('R1').eigrp.autoSummary, false);
        assert.equal(copy.getDevice('R1').eigrp.asNumber, 7);
    });
});
