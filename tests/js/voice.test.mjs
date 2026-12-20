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
 * Phase N13 part 2: IP phone, voice VLAN tagging, Call Manager Express registration and calls.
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
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

const run = (cli, commands) => commands.map((c) => String(cli.execute(c))).filter((o) => o !== '' && o !== 'undefined').join('\n');
const cfg = (cli, lines) => run(cli, ['end', 'configure terminal', ...lines, 'end']);

/**
 * R1 (CME, 10.0.0.1) and two phones on a switch, everything in VLAN 1.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, sw: IosSession, p1: object, p2: object}}
 */
function net() {
    const sim = new NetworkSimulator();
    const r1 = new IosSession(sim, sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER}));
    const sw = new IosSession(sim, sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH}));
    const phone = (id, ip) => sim.addDevice({id, hostname: id, type: DEVICE_TYPES.IPPHONE, phone: {callManager: '10.0.0.1'},
        interfaces: [{name: 'FastEthernet0', ip, mask: '255.255.255.0'}]});
    const p1 = phone('P1', '10.0.0.11');
    const p2 = phone('P2', '10.0.0.12');
    sim.connect('R1', 'g0/0', 'SW', 'fa0/1');
    sim.connect('P1', 'FastEthernet0', 'SW', 'fa0/2');
    sim.connect('P2', 'FastEthernet0', 'SW', 'fa0/3');
    run(r1, ['enable', 'configure terminal', 'interface g0/0', 'ip address 10.0.0.1 255.255.255.0', 'no shutdown', 'end']);
    return {sim, r1, sw, p1, p2};
}

const macOf = (p) => p.getInterface('FastEthernet0').mac;

/**
 * The CME configuration for the two phones.
 *
 * @param {IosSession} r1
 * @param {object} p1
 * @param {object} p2
 */
function cme(r1, p1, p2) {
    cfg(r1, ['telephony-service', 'max-ephones 5', 'max-dn 5', 'ip source-address 10.0.0.1 port 2000', 'exit',
        'ephone-dn 1', 'number 1001', 'name Ana', 'exit', 'ephone-dn 2', 'number 1002', 'exit',
        'ephone 1', `mac-address ${macOf(p1)}`, 'button 1:1', 'exit', 'ephone 2', `mac-address ${macOf(p2)}`, 'button 1:2']);
}

describe('N13 IP phone and Call Manager Express', () => {
    it('a phone is a host with an interface and shows up as unregistered without a CME', () => {
        const {sim, p1} = net();
        const prompt = new HostPromptSession(sim, p1);
        assert.match(prompt.execute('phone'), /not registered\. No Call Manager Express answers on 10\.0\.0\.1/);
        assert.match(prompt.execute('dial 1002'), /Call failed: this phone is not registered/);
    });

    it('registers the phones that have a matching ephone and a number', () => {
        const {sim, r1, p1, p2} = net();
        cme(r1, p1, p2);
        assert.match(new HostPromptSession(sim, p1).execute('phone'), /registered, extension 1001 \(ephone 1\)/);
        const out = r1.execute('show ephone registered');
        assert.match(out, /ephone-1[\s\S]*REGISTERED[\s\S]*number 1001/);
        assert.match(out, /ephone-2[\s\S]*REGISTERED[\s\S]*number 1002/);
        assert.match(r1.execute('show running-config'), /telephony-service\n max-ephones 5\n max-dn 5\n ip source-address 10.0.0.1 port 2000/);
        assert.match(r1.execute('show running-config'), /ephone-dn 1\n number 1001\n name Ana/);
    });

    it('refuses tags above max-ephones/max-dn and bad buttons', () => {
        const {r1} = net();
        cfg(r1, ['telephony-service', 'max-ephones 1', 'max-dn 1']);
        assert.match(cfg(r1, ['ephone-dn 2']), /out of range \(max-dn is 1\)/);
        assert.match(cfg(r1, ['ephone 1', 'button 1:1']), /ephone-dn 1 is not configured/);
        assert.match(cfg(r1, ['ephone 1', 'mac-address zz']), /Invalid input/);
    });

    it('does not register a phone without ephone, without number or with a wrong call manager', () => {
        const {sim, r1, p1, p2} = net();
        cfg(r1, ['telephony-service', 'max-ephones 5', 'max-dn 5', 'ip source-address 10.0.0.1', 'exit', 'ephone-dn 1', 'number 1001', 'exit',
            'ephone 1', `mac-address ${macOf(p1)}`]);
        assert.match(new HostPromptSession(sim, p1).execute('phone'), /no button with an ephone-dn number/);
        assert.match(new HostPromptSession(sim, p2).execute('phone'), /is not configured on R1/);
        cfg(r1, ['ephone 1', 'button 1:1']);
        assert.match(new HostPromptSession(sim, p1).execute('phone'), /registered, extension 1001/);
        new HostPromptSession(sim, p1).execute('phone callmanager 10.0.0.99');
        assert.match(new HostPromptSession(sim, p1).execute('phone'), /No Call Manager Express answers on 10\.0\.0\.99/);
    });

    it('connects a call between two registered phones and logs it', () => {
        const {sim, r1, p1, p2} = net();
        cme(r1, p1, p2);
        const prompt = new HostPromptSession(sim, p1);
        assert.match(prompt.execute('dial 1002'), /connected: 1001 <-> 1002/);
        assert.match(prompt.execute('dial 1999'), /unallocated number 1999/);
        assert.match(prompt.execute('dial 1001'), /your own number/);
        assert.match(r1.execute('show call history voice brief'), /1001 -> 1002  connected[\s\S]*1001 -> 1999  unallocated/);
    });

    it('a call to a phone that is off or unplugged fails', () => {
        const {sim, r1, p1, p2} = net();
        cme(r1, p1, p2);
        p2.poweredOn = false;
        assert.match(new HostPromptSession(sim, p1).execute('dial 1002'), /1002 is not registered/);
    });

    it('voice VLAN: the phone is tagged, so it needs the voice VLAN on the path to the CME', () => {
        const {sim, r1, sw, p1, p2} = net();
        cme(r1, p1, p2);
        run(sw, ['enable']);
        cfg(sw, ['vlan 100', 'exit', 'interface fa0/2', 'switchport voice vlan 100', 'exit', 'interface fa0/3', 'switchport voice vlan 100']);
        // The router is in VLAN 1 and the phones talk in VLAN 100: no registration.
        assert.match(new HostPromptSession(sim, p1).execute('phone'), /not reachable/);
        cfg(sw, ['interface fa0/1', 'switchport voice vlan 100']);
        assert.match(new HostPromptSession(sim, p1).execute('phone'), /registered, extension 1001/);
        assert.match(new HostPromptSession(sim, p1).execute('dial 1002'), /connected/);
    });

    it('survives saving and loading', () => {
        const {sim, r1, p1, p2} = net();
        cme(r1, p1, p2);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.match(new HostPromptSession(copy, copy.getDevice('P1')).execute('phone'), /registered, extension 1001/);
    });
});
