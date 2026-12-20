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
 * Phase N12 part 1: prefix lists, route maps, policy-based routing, distribute-list and redistribution with route maps.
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
import {prefixListResult} from '../../amd/src/engine/protocols/policy-lazy.js';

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
 * PC1 - R1, R1 has a default route through R2 and a second way through R3. Only R3 knows the server 8.8.8.8.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession, r3: IosSession}}
 */
function pbr() {
    const sim = new NetworkSimulator();
    const mk = (id) => new IosSession(sim, sim.addDevice({id, hostname: id, type: DEVICE_TYPES.ROUTER}));
    const [r1, r2, r3] = ['R1', 'R2', 'R3'].map(mk);
    sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, defaultGateway: '192.168.1.1',
        interfaces: [{name: 'eth0', ip: '192.168.1.10', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'PC2', type: DEVICE_TYPES.PC, defaultGateway: '192.168.1.1',
        interfaces: [{name: 'eth0', ip: '192.168.1.20', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'SW', type: DEVICE_TYPES.SWITCH});
    sim.addDevice({id: 'WEB', type: DEVICE_TYPES.SERVER, defaultGateway: '8.8.8.1',
        interfaces: [{name: 'eth0', ip: '8.8.8.8', mask: '255.255.255.0'}]});
    sim.connect('PC1', 'eth0', 'SW', 'fa0/1');
    sim.connect('PC2', 'eth0', 'SW', 'fa0/2');
    sim.connect('R1', 'g0/0', 'SW', 'fa0/3');
    sim.connect('R1', 'g0/1', 'R2', 'g0/0');
    sim.connect('R1', 'g0/2', 'R3', 'g0/0');
    sim.connect('R3', 'g0/1', 'WEB', 'eth0');
    const ifc = (cli, name, addr) => run(cli, ['enable', 'configure terminal', `interface ${name}`, `ip address ${addr}`, 'no shutdown', 'end']);
    ifc(r1, 'g0/0', '192.168.1.1 255.255.255.0');
    ifc(r1, 'g0/1', '10.0.12.1 255.255.255.0');
    ifc(r1, 'g0/2', '10.0.13.1 255.255.255.0');
    ifc(r2, 'g0/0', '10.0.12.2 255.255.255.0');
    ifc(r3, 'g0/0', '10.0.13.3 255.255.255.0');
    ifc(r3, 'g0/1', '8.8.8.1 255.255.255.0');
    run(r1, ['configure terminal', 'ip route 0.0.0.0 0.0.0.0 10.0.12.2', 'end']);
    run(r3, ['configure terminal', 'ip route 192.168.1.0 255.255.255.0 10.0.13.1', 'end']);
    run(r2, ['configure terminal', 'ip route 192.168.1.0 255.255.255.0 10.0.12.1', 'end']);
    return {sim, r1, r2, r3};
}

describe('N12 prefix lists', () => {
    it('exact, ge and le matching', () => {
        const {r1} = pbr();
        cfg(r1, ['ip prefix-list A seq 5 permit 10.0.0.0/8', 'ip prefix-list B permit 10.0.0.0/8 ge 16 le 24',
            'ip prefix-list C permit 0.0.0.0/0 le 32']);
        const dev = r1.device;
        assert.equal(prefixListResult(dev, 'A', '10.0.0.0', 8), 'permit');
        assert.equal(prefixListResult(dev, 'A', '10.1.0.0', 16), 'deny');
        assert.equal(prefixListResult(dev, 'B', '10.1.2.0', 24), 'permit');
        assert.equal(prefixListResult(dev, 'B', '10.1.2.0', 25), 'deny');
        assert.equal(prefixListResult(dev, 'B', '11.1.2.0', 24), 'deny');
        assert.equal(prefixListResult(dev, 'C', '1.2.3.0', 24), 'permit');
        assert.equal(prefixListResult(dev, 'NONE', '1.2.3.0', 24), null);
    });

    it('show ip prefix-list, running-config, deny entries and removal', () => {
        const {r1} = pbr();
        cfg(r1, ['ip prefix-list P seq 10 deny 10.1.0.0/16 le 24', 'ip prefix-list P seq 20 permit 0.0.0.0/0 le 32']);
        assert.match(r1.execute('show ip prefix-list P'), /ip prefix-list P: 2 entries[\s\S]*seq 10 deny 10\.1\.0\.0\/16 le 24/);
        assert.match(r1.execute('show running-config'), /ip prefix-list P seq 20 permit 0\.0\.0\.0\/0 le 32/);
        assert.equal(prefixListResult(r1.device, 'P', '10.1.5.0', 24), 'deny');
        assert.match(cfg(r1, ['ip prefix-list P seq 10 permit 1.1.1.0/24']), /already exists/);
        assert.match(cfg(r1, ['ip prefix-list Q permit 1.1.1.0/40']), /Invalid prefix/);
        assert.match(cfg(r1, ['ip prefix-list Q permit 10.0.0.0/16 ge 8']), /^%|Invalid/);
        cfg(r1, ['no ip prefix-list P']);
        assert.match(r1.execute('show ip prefix-list P'), /not found/);
    });
});

describe('N12 policy-based routing', () => {
    const policy = (r1) => cfg(r1, ['access-list 10 permit 192.168.1.10 0.0.0.0', 'route-map FROMPC1 permit 10', 'match ip address 10',
        'set ip next-hop 10.0.13.3', 'exit', 'interface g0/0', 'ip policy route-map FROMPC1']);

    it('without a policy the traffic follows the default route and is lost', () => {
        const {sim} = pbr();
        assert.equal(sim.ping('PC1', '8.8.8.8', {count: 1}).success, false);
    });

    it('a matching source takes the set next hop, others keep the routing table', () => {
        const {sim, r1} = pbr();
        policy(r1);
        assert.equal(sim.ping('PC1', '8.8.8.8', {count: 1}).success, true);
        assert.equal(sim.ping('PC2', '8.8.8.8', {count: 1}).success, false);
        assert.match(r1.execute('show route-map FROMPC1'), /Match clauses:\s+ip address \(access-lists\)|ip address 10/);
        assert.match(r1.execute('show route-map'), /Policy routing matches: [1-9]/);
        assert.match(r1.execute('show ip policy'), /Gi0\/0\s+FROMPC1/);
    });

    it('a deny clause leaves the packet to normal routing, set next-hop wins over set interface', () => {
        const {sim, r1} = pbr();
        cfg(r1, ['access-list 10 permit 192.168.1.10 0.0.0.0', 'access-list 11 permit 192.168.1.20 0.0.0.0',
            'route-map RM deny 5', 'match ip address 10', 'exit', 'route-map RM permit 10', 'match ip address 11',
            'set ip next-hop 10.0.13.3', 'set interface g0/2', 'exit', 'interface g0/0', 'ip policy route-map RM']);
        assert.match(r1.execute('show running-config'), /set interface GigabitEthernet0\/2/);
        assert.equal(sim.ping('PC1', '8.8.8.8', {count: 1}).success, false);
        assert.equal(sim.ping('PC2', '8.8.8.8', {count: 1}).success, true);
    });

    it('keeps policy in running-config, refuses unknown maps and survives saving', () => {
        const {sim, r1} = pbr();
        policy(r1);
        const text = r1.execute('show running-config');
        assert.match(text, /route-map FROMPC1 permit 10\n match ip address 10\n set ip next-hop 10\.0\.13\.3/);
        assert.match(text, /ip policy route-map FROMPC1/);
        assert.match(cfg(r1, ['interface g0/1', 'ip policy route-map NOPE']), /does not exist/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.ping('PC1', '8.8.8.8', {count: 1}).success, true);
        cfg(r1, ['interface g0/0', 'no ip policy route-map FROMPC1']);
        assert.equal(sim.ping('PC1', '8.8.8.8', {count: 1}).success, false);
    });

    it('route-map errors', () => {
        const {r1} = pbr();
        assert.match(cfg(r1, ['route-map X maybe 10']), /Invalid input/);
        assert.match(cfg(r1, ['route-map X permit 10', 'set ip next-hop banana']), /Invalid IP/);
        assert.match(cfg(r1, ['route-map X permit 10', 'frobnicate']), /Invalid input/);
        cfg(r1, ['no route-map X']);
        assert.match(r1.execute('show route-map X'), /not found/);
    });
});

/**
 * R1 - R2 over OSPF/EIGRP with R2 owning several loopback-like networks through static routes to Null... via a PC each.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession}}
 */
function pair() {
    const sim = new NetworkSimulator();
    const r1 = new IosSession(sim, sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER}));
    const r2 = new IosSession(sim, sim.addDevice({id: 'R2', hostname: 'R2', type: DEVICE_TYPES.ROUTER}));
    sim.connect('R1', 'g0/0', 'R2', 'g0/0');
    sim.addDevice({id: 'A', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '172.16.1.10', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'B', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0', ip: '172.16.2.10', mask: '255.255.255.0'}]});
    sim.connect('R2', 'g0/1', 'A', 'eth0');
    sim.connect('R2', 'g0/2', 'B', 'eth0');
    const ifc = (cli, name, addr) => run(cli, ['enable', 'configure terminal', `interface ${name}`, `ip address ${addr}`, 'no shutdown', 'end']);
    ifc(r1, 'g0/0', '10.0.0.1 255.255.255.0');
    ifc(r2, 'g0/0', '10.0.0.2 255.255.255.0');
    ifc(r2, 'g0/1', '172.16.1.1 255.255.255.0');
    ifc(r2, 'g0/2', '172.16.2.1 255.255.255.0');
    return {sim, r1, r2};
}

describe('N12 distribute-list and redistribution filters', () => {
    const eigrp = (cli, extra = []) => run(cli, ['configure terminal', 'router eigrp 1', 'network 10.0.0.0', 'network 172.16.0.0', ...extra,
        'end']);

    it('distribute-list prefix in removes the learned prefixes it denies', () => {
        const {r1, r2} = pair();
        eigrp(r2);
        eigrp(r1);
        assert.match(r1.execute('show ip route'), /172\.16\.1\.0/);
        cfg(r1, ['ip prefix-list NO1 seq 5 deny 172.16.1.0/24', 'ip prefix-list NO1 seq 10 permit 0.0.0.0/0 le 32',
            'router eigrp 1', 'distribute-list prefix NO1 in']);
        const out = r1.execute('show ip route');
        assert.doesNotMatch(out, /172\.16\.1\.0/);
        assert.match(out, /172\.16\.2\.0/);
        assert.match(r1.execute('show running-config'), /distribute-list prefix NO1 in/);
        cfg(r1, ['router eigrp 1', 'no distribute-list prefix NO1 in']);
        assert.match(r1.execute('show ip route'), /172\.16\.1\.0/);
    });

    it('distribute-list with an ACL and a missing list', () => {
        const {r1, r2} = pair();
        eigrp(r2);
        eigrp(r1);
        cfg(r1, ['access-list 5 deny 172.16.2.0 0.0.0.255', 'access-list 5 permit any', 'router eigrp 1', 'distribute-list 5 in']);
        const out = r1.execute('show ip route');
        assert.doesNotMatch(out, /172\.16\.2\.0/);
        assert.match(out, /172\.16\.1\.0/);
        cfg(r1, ['router eigrp 1', 'no distribute-list 5 in', 'distribute-list prefix MISSING in']);
        assert.match(r1.execute('show ip route'), /172\.16\.2\.0/);
        assert.match(cfg(r1, ['router eigrp 1', 'distribute-list prefix X sideways']), /Invalid input/);
    });

    it('redistribute connected route-map lets only the matching networks into EIGRP', () => {
        const {r1, r2} = pair();
        cfg(r2, ['ip prefix-list ONLY1 permit 172.16.1.0/24', 'route-map CONN permit 10', 'match ip address prefix-list ONLY1',
            'exit', 'router eigrp 1', 'network 10.0.0.0', 'redistribute connected route-map CONN']);
        eigrp(r1);
        const out = r1.execute('show ip route');
        assert.match(out, /172\.16\.1\.0/);
        assert.doesNotMatch(out, /172\.16\.2\.0/);
        assert.match(r2.execute('show running-config'), /redistribute connected route-map CONN/);
        assert.match(cfg(r2, ['router eigrp 1', 'redistribute connected route-map NOPE']), /does not exist/);
    });
});
