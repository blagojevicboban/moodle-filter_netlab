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
 * Phase N11: DHCPv6, router advertisements, OSPFv3 and EIGRP for IPv6.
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
 * R1 - R2 - R3 in a line, R1 and R3 have a LAN with a PC each.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession, r3: IosSession}}
 */
function chain() {
    const sim = new NetworkSimulator();
    const mk = (id) => new IosSession(sim, sim.addDevice({id, hostname: id, type: DEVICE_TYPES.ROUTER}));
    const [r1, r2, r3] = ['R1', 'R2', 'R3'].map(mk);
    sim.connect('R1', 'g0/1', 'R2', 'g0/0');
    sim.connect('R2', 'g0/1', 'R3', 'g0/0');
    for (const [r, ifc] of [['R1', 'g0/0'], ['R3', 'g0/1']]) {
        const pc = sim.addDevice({id: `PC${r}`, hostname: `PC${r}`, type: DEVICE_TYPES.PC});
        sim.connect(r, ifc, pc.id, 'FastEthernet0');
    }
    const set = (cli, ifc, addr) => run(cli, ['enable', 'configure terminal', `interface ${ifc}`, `ipv6 address ${addr}`, 'no shutdown', 'end']);
    set(r1, 'g0/1', '2001:db8:12::1/64');
    set(r2, 'g0/0', '2001:db8:12::2/64');
    set(r2, 'g0/1', '2001:db8:23::2/64');
    set(r3, 'g0/0', '2001:db8:23::3/64');
    set(r1, 'g0/0', '2001:db8:1::1/64');
    set(r3, 'g0/1', '2001:db8:3::1/64');
    return {sim, r1, r2, r3};
}

describe('N11 EIGRP for IPv6', () => {
    const enable = (cli, as, ifaces, up = true) => run(cli, ['configure terminal', `ipv6 router eigrp ${as}`, 'router-id 1.1.1.1',
        up ? 'no shutdown' : 'shutdown', 'exit', ...ifaces.flatMap((i) => [`interface ${i}`, `ipv6 eigrp ${as}`, 'exit']), 'end']);

    it('learns the remote LAN with code D and AD 90, and ping works', () => {
        const {r1, r2, r3} = chain();
        enable(r1, 10, ['g0/0', 'g0/1']);
        enable(r2, 10, ['g0/0', 'g0/1']);
        enable(r3, 10, ['g0/0', 'g0/1']);
        const out = r1.execute('show ipv6 route');
        assert.match(out, /D\s+2001:db8:3::\/64 \[90\//);
        assert.match(r1.execute('show ipv6 eigrp neighbors'), /EIGRP-IPv6 Neighbors for AS\(10\)/);
        assert.match(r1.execute('ping 2001:db8:3::1'), /!/);
    });

    it('stays silent until no shutdown, and needs the same AS', () => {
        const {r1, r2, r3} = chain();
        enable(r1, 10, ['g0/0', 'g0/1'], false);
        enable(r2, 10, ['g0/0', 'g0/1']);
        enable(r3, 10, ['g0/0', 'g0/1']);
        assert.doesNotMatch(r1.execute('show ipv6 route'), /2001:db8:3::/);
        run(r1, ['configure terminal', 'ipv6 router eigrp 10', 'no shutdown', 'end']);
        assert.match(r1.execute('show ipv6 route'), /2001:db8:3::/);
        enable(r3, 20, ['g0/0', 'g0/1']);
        run(r3, ['configure terminal', 'no ipv6 router eigrp 10', 'end']);
        assert.doesNotMatch(r1.execute('show ipv6 route'), /2001:db8:3::/);
    });

    it('only interfaces with ipv6 eigrp take part', () => {
        const {r1, r2, r3} = chain();
        enable(r1, 10, ['g0/1']);
        enable(r2, 10, ['g0/0', 'g0/1']);
        enable(r3, 10, ['g0/0']);
        assert.match(r1.execute('show ipv6 route'), /2001:db8:23::\/64/);
        assert.doesNotMatch(r1.execute('show ipv6 route'), /2001:db8:3::\/64/);
    });
});

describe('N11 OSPFv3 CLI and the lower distance wins', () => {
    it('ipv6 router ospf and ipv6 ospf N area A give O routes', () => {
        const {r1, r2, r3} = chain();
        for (const [cli, ifs] of [[r1, ['g0/0', 'g0/1']], [r2, ['g0/0', 'g0/1']], [r3, ['g0/0', 'g0/1']]]) {
            run(cli, ['configure terminal', 'ipv6 router ospf 1', 'router-id 2.2.2.2', 'exit',
                ...ifs.flatMap((i) => [`interface ${i}`, 'ipv6 ospf 1 area 0', 'exit']), 'end']);
        }
        assert.match(r1.execute('show ipv6 route'), /O\s+2001:db8:3::\/64 \[110\//);
        assert.match(r1.execute('show ipv6 ospf neighbor'), /FULL/);
    });

    it('EIGRP beats OSPFv3 for the same prefix', () => {
        const {r1, r2, r3} = chain();
        for (const cli of [r1, r2, r3]) {
            run(cli, ['configure terminal', 'ipv6 router ospf 1', 'exit', 'ipv6 router eigrp 5', 'no shutdown', 'exit',
                'interface g0/0', 'ipv6 ospf 1 area 0', 'ipv6 eigrp 5', 'exit', 'interface g0/1', 'ipv6 ospf 1 area 0',
                'ipv6 eigrp 5', 'end']);
        }
        const out = r1.execute('show ipv6 route');
        assert.match(out, /D\s+2001:db8:3::\/64 \[90\//);
        assert.doesNotMatch(out, /O\s+2001:db8:3::\/64/);
    });
});

/**
 * Router with a pool, a router client and a host client.
 *
 * @returns {{sim: NetworkSimulator, srv: IosSession, cli: IosSession, pc: object}}
 */
function lan() {
    const sim = new NetworkSimulator();
    const srv = new IosSession(sim, sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER}));
    const cli = new IosSession(sim, sim.addDevice({id: 'R2', hostname: 'R2', type: DEVICE_TYPES.ROUTER}));
    const sw = sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH});
    const pc = sim.addDevice({id: 'PC1', hostname: 'PC1', type: DEVICE_TYPES.PC});
    sim.connect('R1', 'g0/0', 'SW', sw.getInterface('FastEthernet0/1').name);
    sim.connect('R2', 'g0/0', 'SW', 'fa0/2');
    sim.connect('PC1', pc.getInterface('FastEthernet0').name, 'SW', 'fa0/3');
    run(srv, ['enable', 'configure terminal', 'ipv6 dhcp pool LAN', 'address prefix 2001:db8:a::/64', 'dns-server 2001:4860:4860::8888',
        'domain-name lab.local', 'exit', 'interface g0/0', 'ipv6 address 2001:db8:a::1/64', 'ipv6 dhcp server LAN',
        'ipv6 nd managed-config-flag', 'no shutdown', 'end']);
    run(cli, ['enable', 'configure terminal', 'interface g0/0', 'ipv6 address dhcp', 'no shutdown', 'end']);
    return {sim, srv, cli, pc};
}

describe('N11 DHCPv6', () => {
    it('a router with ipv6 address dhcp gets an address from the pool', () => {
        const {srv, cli} = lan();
        const brief = cli.execute('show ipv6 interface brief');
        assert.match(brief, /2001:DB8:A::100/);
        assert.match(srv.execute('show ipv6 dhcp binding'), /Address: 2001:DB8:A::100/);
        assert.match(srv.execute('show ipv6 dhcp pool'), /DHCPv6 pool: LAN[\s\S]*DNS server: 2001:4860:4860::8888[\s\S]*lab\.local/);
        assert.match(cli.execute('ping 2001:db8:a::1'), /!/);
    });

    it('a host with ipv6Dhcp gets the next address and the DNS server', () => {
        const {sim, srv, pc} = lan();
        pc.getInterface('FastEthernet0').ipv6Dhcp = true;
        sim.converge();
        assert.equal(pc.getInterface('FastEthernet0').ipv6, '2001:db8:a::101');
        assert.deepEqual(pc.ipv6Dns, ['2001:4860:4860::8888']);
        assert.match(srv.execute('show ipv6 dhcp binding'), /::101/);
    });

    it('the lease is released when the server stops', () => {
        const {srv, cli} = lan();
        run(srv, ['configure terminal', 'interface g0/0', 'no ipv6 dhcp server', 'end']);
        assert.doesNotMatch(cli.execute('show ipv6 interface brief'), /2001:DB8:A::100/);
    });

    it('errors: unknown pool, bad prefix', () => {
        const {srv} = lan();
        assert.match(run(srv, ['configure terminal', 'interface g0/0', 'ipv6 dhcp server NOPE']), /does not exist/);
        assert.match(run(srv, ['end', 'configure terminal', 'ipv6 dhcp pool X', 'address prefix nonsense']), /Invalid IPv6 prefix/);
    });
});

describe('N11 router advertisements', () => {
    it('ipv6 nd ra suppress stops SLAAC', () => {
        const {sim, srv, cli, pc} = lan();
        run(cli, ['configure terminal', 'interface g0/0', 'shutdown', 'end']);
        pc.getInterface('FastEthernet0').ipv6Autoconfig = true;
        sim.converge();
        assert.ok(pc.getInterface('FastEthernet0').ipv6);
        pc.getInterface('FastEthernet0').setIPv6(null);
        run(srv, ['configure terminal', 'interface g0/0', 'ipv6 nd ra suppress', 'end']);
        assert.equal(pc.getInterface('FastEthernet0').ipv6, null);
        assert.match(srv.execute('show ipv6 interface g0/0'), /router advertisements are suppressed/);
    });

    it('show ipv6 interface shows the flags, running-config keeps everything and survives saving', () => {
        const {sim, srv} = lan();
        const text = srv.execute('show ipv6 interface g0/0');
        assert.match(text, /GigabitEthernet0\/0 is up, line protocol is up/);
        assert.match(text, /Hosts use DHCP to obtain routable addresses/);
        const cfg = srv.execute('show running-config');
        assert.match(cfg, /ipv6 dhcp pool LAN[\s\S]*address prefix 2001:db8:a::\/64/);
        assert.match(cfg, /ipv6 dhcp server LAN/);
        assert.match(cfg, /ipv6 nd managed-config-flag/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        const r1 = copy.getDevice('R1');
        assert.equal(r1.dhcpv6Pools.LAN.domain, 'lab.local');
        assert.equal(r1.getInterface('GigabitEthernet0/0').dhcpv6Server, 'LAN');
        assert.equal(r1.getInterface('GigabitEthernet0/0').raManaged, true);
        assert.equal(copy.getDevice('R2').getInterface('GigabitEthernet0/0').ipv6Dhcp, true);
    });

    it('shows an unconfigured interface as not enabled', () => {
        const {srv} = lan();
        assert.match(srv.execute('show ipv6 interface g0/1'), /IPv6 is not enabled/);
    });

    it('ipv6 unicast-routing survives saving and reloading topology JSON', () => {
        const {sim, srv} = lan();
        run(srv, ['configure terminal', 'ipv6 unicast-routing', 'end']);
        assert.equal(sim.getDevice('R1').ipv6Routing, true);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('R1').ipv6Routing, true);
    });
});
