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
 * Phase N12 part 3: IPsec site-to-site VPN, QoS, voice VLAN and PoE.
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
 * PC1 - R1 - R2 - PC2 with 192.168.1.0/24 and 192.168.2.0/24 and a /30 between the routers. No VPN yet.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession}}
 */
function net() {
    const sim = new NetworkSimulator();
    const r1 = new IosSession(sim, sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER}));
    const r2 = new IosSession(sim, sim.addDevice({id: 'R2', hostname: 'R2', type: DEVICE_TYPES.ROUTER}));
    sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, defaultGateway: '192.168.1.1',
        interfaces: [{name: 'eth0', ip: '192.168.1.10', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'PC2', type: DEVICE_TYPES.PC, defaultGateway: '192.168.2.1',
        interfaces: [{name: 'eth0', ip: '192.168.2.10', mask: '255.255.255.0'}]});
    sim.connect('PC1', 'eth0', 'R1', 'g0/0');
    sim.connect('R1', 'g0/1', 'R2', 'g0/1');
    sim.connect('R2', 'g0/0', 'PC2', 'eth0');
    const ifc = (cli, name, addr) => run(cli, ['enable', 'configure terminal', `interface ${name}`, `ip address ${addr}`, 'no shutdown', 'end']);
    ifc(r1, 'g0/0', '192.168.1.1 255.255.255.0');
    ifc(r1, 'g0/1', '10.0.0.1 255.255.255.252');
    ifc(r2, 'g0/0', '192.168.2.1 255.255.255.0');
    ifc(r2, 'g0/1', '10.0.0.2 255.255.255.252');
    cfg(r1, ['ip route 192.168.2.0 255.255.255.0 10.0.0.2']);
    cfg(r2, ['ip route 192.168.1.0 255.255.255.0 10.0.0.1']);
    return {sim, r1, r2};
}

/**
 * IPsec configuration of one router.
 *
 * @param {IosSession} cli
 * @param {object} o {peer, key, acl, src, dst, encryption, transform}
 * @returns {string}
 */
function vpn(cli, o) {
    return cfg(cli, ['crypto isakmp policy 10', `encryption ${o.encryption || 'aes'}`, 'hash sha', 'authentication pre-share', 'group 2', 'exit',
        `crypto isakmp key ${o.key || 'secret'} address ${o.peer}`,
        `crypto ipsec transform-set TS ${o.transform || 'esp-aes esp-sha-hmac'}`, 'exit',
        `access-list ${o.acl} permit ip ${o.src} 0.0.0.255 ${o.dst} 0.0.0.255`,
        'crypto map CM 10 ipsec-isakmp', `set peer ${o.peer}`, 'set transform-set TS', `match address ${o.acl}`, 'exit',
        'interface g0/1', 'crypto map CM']);
}

const both = (r1, r2, o1 = {}, o2 = {}) => {
    vpn(r1, {peer: '10.0.0.2', acl: 101, src: '192.168.1.0', dst: '192.168.2.0', ...o1});
    vpn(r2, {peer: '10.0.0.1', acl: 102, src: '192.168.2.0', dst: '192.168.1.0', ...o2});
};

describe('N12 IPsec', () => {
    it('without a VPN the traffic flows, with a matching VPN it still does and the SA shows up', () => {
        const {sim, r1, r2} = net();
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, true);
        both(r1, r2);
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 2}).success, true);
        assert.match(r1.execute('show crypto isakmp sa'), /10\.0\.0\.2\s+10\.0\.0\.1\s+QM_IDLE[\s\S]*ACTIVE/);
        assert.match(r1.execute('show crypto ipsec sa'), /#pkts encaps: [1-9]/);
        assert.match(r2.execute('show crypto ipsec sa'), /#pkts decaps: [1-9]/);
        assert.match(r1.execute('show crypto map'), /Crypto Map "CM" 10 ipsec-isakmp[\s\S]*Peer = 10\.0\.0\.2/);
        assert.match(r1.execute('show crypto ipsec transform-set'), /Transform set TS: \{ esp-aes esp-sha-hmac \}/);
        assert.match(r1.execute('show crypto isakmp policy'), /Pre-Shared Key[\s\S]*group:\s+#2/);
    });

    it('a wrong pre-shared key, policy or transform set drops the protected traffic', () => {
        const {sim, r1, r2} = net();
        both(r1, r2, {}, {key: 'other'});
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, false);
        assert.match(r1.execute('show crypto ipsec sa'), /DOWN \(pre-shared keys do not match/);
        cfg(r2, ['crypto isakmp key secret address 10.0.0.1']);
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, true);
        cfg(r2, ['crypto isakmp policy 10', 'encryption 3des']);
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, false);
        assert.match(r1.execute('show crypto ipsec sa'), /ISAKMP policies do not match/);
        cfg(r2, ['crypto isakmp policy 10', 'encryption aes', 'exit', 'crypto ipsec transform-set TS esp-3des esp-md5-hmac']);
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, false);
        assert.match(r1.execute('show crypto ipsec sa'), /transform sets do not match/);
    });

    it('traffic outside the crypto ACL is not affected, and a missing peer crypto map breaks the tunnel', () => {
        const {sim, r1, r2} = net();
        vpn(r1, {peer: '10.0.0.2', acl: 101, src: '192.168.1.0', dst: '192.168.2.0'});
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, false);
        assert.equal(sim.ping('R1', '10.0.0.2', {count: 1}).success, true);
        vpn(r2, {peer: '10.0.0.1', acl: 102, src: '192.168.2.0', dst: '192.168.1.0'});
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, true);
        cfg(r2, ['interface g0/1', 'no crypto map']);
        assert.equal(sim.ping('PC1', '192.168.2.10', {count: 1}).success, false);
    });

    it('is in running-config, survives saving and checks its arguments', () => {
        const {sim, r1, r2} = net();
        both(r1, r2);
        const text = r1.execute('show running-config');
        assert.match(text, /crypto isakmp policy 10\n encryption aes\n authentication pre-share\n group 2/);
        assert.match(text, /crypto isakmp key secret address 10\.0\.0\.2/);
        assert.match(text, /crypto map CM 10 ipsec-isakmp\n set peer 10\.0\.0\.2\n set transform-set TS\n match address 101/);
        assert.match(text, /interface GigabitEthernet0\/1[\s\S]*crypto map CM/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.ping('PC1', '192.168.2.10', {count: 1}).success, true);
        assert.match(cfg(r1, ['crypto isakmp policy 20', 'encryption blowfish']), /Invalid input/);
        assert.match(cfg(r1, ['crypto map X 10 ipsec-isakmp', 'set peer banana']), /Invalid peer/);
        assert.match(cfg(r1, ['crypto map X 10 ipsec-isakmp', 'set transform-set NOPE']), /does not exist/);
        assert.match(cfg(r1, ['interface g0/0', 'crypto map NOPE']), /does not exist/);
    });
});

describe('N12 QoS', () => {
    const qos = (r1) => cfg(r1, ['access-list 110 permit icmp any any', 'class-map match-any VOICE', 'match access-group 110', 'exit',
        'policy-map P1', 'class VOICE', 'priority 128', 'exit', 'class class-default', 'fair-queue', 'exit', 'exit',
        'interface g0/1', 'service-policy output P1']);

    it('class counters follow the packets and show policy-map interface prints them', () => {
        const {sim, r1} = net();
        assert.doesNotMatch(qos(r1), /% (?!Invalid input detected at 'end')/);
        sim.ping('PC1', '192.168.2.10', {count: 3});
        const out = r1.execute('show policy-map interface g0/1');
        assert.match(out, /Service-policy output: P1/);
        assert.match(out, /Class-map: VOICE \(match-any\)\n\s+[1-9]\d* packets/);
        assert.match(out, /Match: access-group 110/);
        assert.match(out, /priority 128/);
        assert.match(out, /Class-map: class-default[\s\S]*packets/);
        assert.match(r1.execute('show class-map'), /Class Map match-any VOICE[\s\S]*Match access-group 110/);
        assert.match(r1.execute('show policy-map P1'), /Class VOICE\n\s+priority 128/);
    });

    it('is in running-config, survives saving and refuses unknown names', () => {
        const {sim, r1} = net();
        qos(r1);
        const text = r1.execute('show running-config');
        assert.match(text, /class-map match-any VOICE\n match access-group 110/);
        assert.match(text, /policy-map P1\n class VOICE\n {2}priority 128\n class class-default\n {2}fair-queue/);
        assert.match(text, /service-policy output P1/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('R1').getInterface('GigabitEthernet0/1').servicePolicy.output, 'P1');
        assert.match(cfg(r1, ['policy-map P2', 'class NOPE']), /does not exist/);
        assert.match(cfg(r1, ['interface g0/1', 'service-policy output NOPE']), /does not exist/);
        assert.match(cfg(r1, ['class-map X', 'match banana 1']), /Invalid input/);
        cfg(r1, ['interface g0/1', 'no service-policy output']);
        assert.equal(r1.execute('show policy-map interface'), '');
    });
});

describe('N12 voice VLAN and PoE', () => {
    /**
     * @returns {{sim: NetworkSimulator, sw: IosSession}}
     */
    function poe() {
        const sim = new NetworkSimulator();
        const sw = new IosSession(sim, sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH}));
        sim.addDevice({id: 'AP1', type: DEVICE_TYPES.AP, poeRequired: true});
        sim.connect('SW', 'fa0/1', 'AP1', Array.from(sim.getDevice('AP1').interfaces.keys())[0]);
        run(sw, ['enable']);
        cfg(sw, ['interface fa0/1', 'no shutdown']);
        return {sim, sw};
    }

    it('voice vlan is kept and printed, bad values are refused', () => {
        const {sw} = poe();
        assert.doesNotMatch(cfg(sw, ['interface fa0/2', 'switchport voice vlan 150']), /% (?!Invalid input detected at 'end')/);
        assert.match(sw.execute('show running-config'), /switchport voice vlan 150/);
        assert.match(cfg(sw, ['interface fa0/2', 'switchport voice vlan 9999']), /Invalid input/);
        cfg(sw, ['interface fa0/2', 'no switchport voice vlan']);
        assert.doesNotMatch(sw.execute('show running-config'), /voice vlan/);
    });

    it('power inline never cuts a PoE-powered access point, show power inline shows the draw', () => {
        const {sim, sw} = poe();
        assert.match(sw.execute('show power inline'), /Fa0\/1\s+auto\s+on\s+15\.4\s+AP/);
        assert.match(sw.execute('show power inline'), /Used:15\.4\(w\)/);
        const ap = sim.getDevice('AP1');
        assert.equal(sim.isLinkUp(sw.device, sw.device.getInterface('FastEthernet0/1')), true);
        cfg(sw, ['interface fa0/1', 'power inline never']);
        assert.equal(sim.isLinkUp(ap, Array.from(ap.interfaces.values())[0]), false);
        assert.match(sw.execute('show power inline'), /Fa0\/1\s+never\s+off\s+0\.0/);
        assert.match(sw.execute('show running-config'), /power inline never/);
        cfg(sw, ['interface fa0/1', 'power inline auto']);
        assert.equal(sim.isLinkUp(ap, Array.from(ap.interfaces.values())[0]), true);
    });
});
