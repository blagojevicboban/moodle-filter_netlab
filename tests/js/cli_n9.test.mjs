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
 * Phase N9: NTP, SNMP, timestamps, logging levels, clock set, RSA keys, AAA, access-class and IP SLA.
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

/**
 * @param {IosSession} cli
 * @param {string[]} commands
 * @returns {string}
 */
function run(cli, commands) {
    return commands.map((c) => String(cli.execute(c))).filter((o) => o !== '' && o !== 'undefined').join('\n');
}

/**
 * Two routers on 10.0.0.0/24, both in privileged mode.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession}}
 */
function pair() {
    const sim = new NetworkSimulator();
    const mk = (id, ip) => {
        const cli = new IosSession(sim, sim.addDevice({id, type: DEVICE_TYPES.ROUTER}));
        return [cli, ip];
    };
    const [r1] = mk('R1', '10.0.0.1');
    const [r2] = mk('R2', '10.0.0.2');
    sim.connect('R1', 'g0/0', 'R2', 'g0/0');
    for (const [cli, ip] of [[r1, '10.0.0.1'], [r2, '10.0.0.2']]) {
        run(cli, ['enable', 'configure terminal', 'interface g0/0', `ip address ${ip} 255.255.255.0`, 'no shutdown', 'end']);
    }
    return {sim, r1, r2};
}

describe('N9 time: NTP and clock', () => {
    it('clock set changes show clock and the star disappears', () => {
        const {r1} = pair();
        assert.match(r1.execute('show clock'), /^\*00:/);
        assert.equal(r1.execute('clock set 14:30:15 25 Dec 2026'), '');
        assert.match(r1.execute('show clock'), /^14:30:\d\d\.\d{3} UTC Fri Dec 25 2026$/);
        assert.equal(r1.execute('clock set 14:30:15 Mar 5 2026'), '');
        assert.match(r1.execute('show clock'), /Thu Mar 5 2026/);
        assert.match(r1.execute('clock set 25:00:00 25 Dec 2026'), /^%/);
        assert.match(r1.execute('clock set 10:00:00'), /^%/);
    });

    it('ntp master and ntp server synchronize a client, which takes the time of the server', () => {
        const {r1, r2} = pair();
        run(r1, ['clock set 08:00:00 1 Jun 2026', 'configure terminal', 'ntp master 3', 'end']);
        assert.match(r2.execute('show ntp status'), /unsynchronized/);
        run(r2, ['configure terminal', 'ntp server 10.0.0.1', 'end']);
        const status = r2.execute('show ntp status');
        assert.match(status, /Clock is synchronized, stratum 4, reference is 10\.0\.0\.1/);
        assert.match(r2.execute('show clock'), /^08:00:\d\d\.\d{3} UTC Mon Jun 1 2026$/);
        assert.match(r2.execute('show ntp associations'), /\*~10\.0\.0\.1/);
        assert.match(r2.execute('show clock detail'), /Time source is NTP/);
        assert.match(r2.execute('show running-config'), /ntp server 10\.0\.0\.1/);
        run(r2, ['configure terminal', 'no ntp server 10.0.0.1', 'end']);
        assert.match(r2.execute('show ntp status'), /unsynchronized/);
        assert.match(String(r2.execute('configure terminal')), /Enter configuration/);
        assert.match(r2.execute('ntp server 999.1.1.1'), /^% Invalid IP/);
        assert.match(r2.execute('ntp master 99'), /^% Invalid stratum/);
    });

    it('an NTP client with an unreachable server stays unsynchronized', () => {
        const {r2} = pair();
        run(r2, ['configure terminal', 'ntp server 192.168.9.9', 'end']);
        assert.match(r2.execute('show ntp status'), /unsynchronized/);
    });
});

describe('N9 logging', () => {
    it('service timestamps and logging buffered change what show logging prints', () => {
        const {r1, r2} = pair();
        run(r1, ['configure terminal', 'service timestamps log datetime year', 'end']);
        run(r2, ['configure terminal', 'interface g0/0', 'shutdown', 'no shutdown', 'end']);
        assert.match(r1.execute('show logging'), /\*Jan {2}1 2026 \d\d:\d\d:\d\d: %LINK-3-UPDOWN/);
        run(r1, ['configure terminal', 'no service timestamps log', 'end']);
        run(r2, ['configure terminal', 'interface g0/0', 'shutdown', 'end']);
        const log = r1.execute('show logging');
        assert.match(log, /\n%LINK-3-UPDOWN: Interface GigabitEthernet0\/0, changed state to down/);
        run(r1, ['configure terminal', 'service timestamps log uptime', 'end']);
        run(r2, ['configure terminal', 'interface g0/0', 'no shutdown', 'end']);
        assert.match(r1.execute('show logging'), /\n\d\d:\d\d:\d\d: %LINEPROTO-5-UPDOWN/);
        assert.match(r1.execute('show running-config'), /service timestamps log uptime/);
        assert.match(String(r1.execute('configure terminal')), /Enter/);
        assert.match(r1.execute('service timestamps bogus datetime'), /^% Invalid input/);
    });

    it('logging buffered <level> filters by severity and no logging buffered stops the buffer', () => {
        const {r1, r2} = pair();
        run(r1, ['configure terminal', 'logging buffered 16384 errors', 'end']);
        const old = r1.execute('show logging').split('\n').length;
        run(r2, ['configure terminal', 'interface g0/0', 'shutdown', 'no shutdown', 'end']);
        const log = r1.execute('show logging').split('\n').slice(old).join('\n');
        assert.match(log, /%LINK-3-UPDOWN/);
        assert.doesNotMatch(log, /%LINEPROTO-5-UPDOWN/);
        assert.match(r1.execute('show running-config'), /logging buffered 16384 errors/);
        const before = r1.execute('show logging').split('\n').length;
        run(r1, ['configure terminal', 'no logging buffered', 'end']);
        run(r2, ['configure terminal', 'interface g0/0', 'shutdown', 'end']);
        assert.equal(r1.execute('show logging').split('\n').length, before);
        assert.match(String(r1.execute('configure terminal')), /Enter/);
        assert.match(r1.execute('logging trap loud'), /^% Invalid input/);
    });
});

describe('N9 SNMP, SSH keys, AAA and vty access class', () => {
    it('snmp-server settings are kept, shown and printed in running-config', () => {
        const {r1} = pair();
        run(r1, ['configure terminal', 'snmp-server community public RO', 'snmp-server community secret RW 5',
            'snmp-server location Lab 3', 'snmp-server contact admin@school', 'snmp-server host 10.0.0.9 version 2c public',
            'snmp-server enable traps', 'end']);
        const snmp = r1.execute('show snmp');
        assert.match(snmp, /Location: Lab 3/);
        assert.match(snmp, /Contact: admin@school/);
        assert.match(snmp, /SNMP global trap: enabled/);
        assert.match(snmp, /Logging to 10\.0\.0\.9/);
        assert.match(r1.execute('show snmp community'), /Community name: public/);
        const text = r1.execute('show running-config');
        assert.match(text, /snmp-server community public RO/);
        assert.match(text, /snmp-server community secret RW 5/);
        assert.match(text, /snmp-server host 10\.0\.0\.9 version 2c public/);
        assert.match(String(r1.execute('configure terminal')), /Enter/);
        assert.match(r1.execute('snmp-server community x'), /^% Incomplete/);
        run(r1, ['no snmp-server community public']);
        assert.doesNotMatch(r1.execute('do show running-config'), /community public/);
    });

    it('crypto key generate rsa needs a domain name; zeroize turns SSH off', () => {
        const sim = new NetworkSimulator();
        const r1 = new IosSession(sim, sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER}));
        const pc = sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC});
        sim.connect('R1', 'g0/0', 'PC1', 'eth0');
        pc.getInterface('eth0').setIPv4('10.0.0.2', 24);
        run(r1, ['enable', 'configure terminal', 'interface g0/0', 'ip address 10.0.0.1 255.255.255.0', 'no shutdown', 'exit',
            'username admin secret pw']);
        assert.match(r1.execute('crypto key generate rsa'), /Please define a domain-name first/);
        run(r1, ['ip domain-name lab.local', 'hostname R1', 'ip ssh version 2', 'line vty 0 4', 'login local', 'transport input ssh', 'exit']);
        const out = r1.execute('crypto key generate rsa modulus 1024');
        assert.match(out, /The name for the keys will be: R1\.lab\.local/);
        assert.match(out, /1024 bit RSA keys/);
        assert.match(r1.execute('do show ip ssh'), /SSH Enabled - version 2\.0/);
        assert.match(r1.execute('do show crypto key mypubkey rsa'), /1024 bit modulus/);
        const host = new HostPromptSession(sim, pc);
        assert.match(host.execute('ssh admin@10.0.0.1 pw'), /Connected via SSH to R1/);
        assert.match(r1.execute('crypto key zeroize rsa'), /Keypair has been deleted/);
        assert.match(r1.execute('do show ip ssh'), /SSH Disabled/);
        assert.doesNotMatch(host.execute('ssh admin@10.0.0.1 pw'), /Connected via SSH/);
        assert.match(r1.execute('crypto key generate rsa modulus 100'), /^% Invalid modulus/);
    });

    it('access-class on the vty lines refuses SSH from addresses the ACL denies', () => {
        const sim = new NetworkSimulator();
        const r1 = new IosSession(sim, sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER}));
        const pc = sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC});
        sim.connect('R1', 'g0/0', 'PC1', 'eth0');
        pc.getInterface('eth0').setIPv4('10.0.0.2', 24);
        run(r1, ['enable', 'configure terminal', 'interface g0/0', 'ip address 10.0.0.1 255.255.255.0', 'no shutdown', 'exit',
            'username admin secret pw', 'ip domain-name lab.local', 'crypto key generate rsa', 'ip ssh version 2',
            'access-list 5 permit host 10.0.0.77', 'line vty 0 4', 'login local', 'transport input ssh', 'end']);
        const host = new HostPromptSession(sim, pc);
        assert.match(host.execute('ssh admin@10.0.0.1 pw'), /Connected via SSH/);
        run(r1, ['configure terminal', 'line vty 0 4', 'access-class 5 in', 'end']);
        assert.doesNotMatch(host.execute('ssh admin@10.0.0.1 pw'), /Connected via SSH/);
        assert.match(r1.execute('show running-config'), /line vty 0 4[\s\S]*access-class 5 in/);
        run(r1, ['configure terminal', 'access-list 5 permit host 10.0.0.2', 'line vty 0 4', 'no access-class 5 in', 'end']);
        assert.match(host.execute('ssh admin@10.0.0.1 pw'), /Connected via SSH/);
        assert.match(String(r1.execute('configure terminal')), /Enter/);
        assert.match(r1.execute('line con 0'), /^$/);
        assert.match(r1.execute('access-class 5 in'), /only for the vty/);
    });

    it('aaa new-model is required before method lists', () => {
        const {r1} = pair();
        assert.match(r1.execute('configure terminal'), /Enter/);
        assert.match(r1.execute('aaa authentication login default local'), /AAA not enabled/);
        run(r1, ['aaa new-model']);
        assert.equal(r1.execute('aaa authentication login default local none'), '');
        assert.match(r1.execute('aaa authentication login default'), /^% Incomplete/);
        assert.match(r1.execute('aaa authentication login VTY bogus'), /^% Invalid input/);
        assert.match(r1.execute('do show running-config'), /aaa new-model\naaa authentication login default local none/);
        assert.match(r1.execute('do show aaa method-lists'), /login default: local none/);
    });
});

describe('N9 IP SLA', () => {
    it('icmp-echo probes count successes and failures', () => {
        const {r1} = pair();
        run(r1, ['configure terminal', 'ip sla 1', 'icmp-echo 10.0.0.2', 'frequency 30', 'exit',
            'ip sla 2', 'icmp-echo 10.9.9.9', 'exit', 'ip sla schedule 1 life forever start-time now',
            'ip sla schedule 2 life forever start-time now', 'end']);
        const stats = r1.execute('show ip sla statistics');
        assert.match(stats, /IPSLA operation id: 1[\s\S]*Latest operation return code: OK/);
        assert.match(stats, /IPSLA operation id: 2[\s\S]*Latest operation return code: Timeout/);
        assert.match(stats, /IPSLA operation id: 1[\s\S]*Number of successes: 2\nNumber of failures: 0/);
        assert.match(r1.execute('show ip sla configuration'), /Entry number: 1\nType of operation to perform: icmp-echo/);
        const text = r1.execute('show running-config');
        assert.match(text, /ip sla 1\n icmp-echo 10\.0\.0\.2\n frequency 30/);
        assert.match(text, /ip sla schedule 1 life forever start-time now/);
        assert.match(r1.execute('configure terminal'), /Enter/);
        assert.match(r1.execute('ip sla schedule 7 life forever start-time now'), /does not exist/);
        run(r1, ['ip sla 3']);
        assert.equal(r1.getPrompt(), 'R1(config-ip-sla)#');
        assert.match(r1.execute('icmp-echo notanip'), /^% Invalid IP/);
    });
});

describe('N9 persistence', () => {
    it('NTP, SNMP, SLA, AAA, timestamps and vty options survive a save and load', () => {
        const {sim, r1} = pair();
        run(r1, ['configure terminal', 'ntp master 5', 'snmp-server community public RO', 'aaa new-model',
            'aaa authentication login default local', 'service timestamps log uptime', 'logging buffered 4096 warnings',
            'ip sla 1', 'icmp-echo 10.0.0.2', 'exit', 'ip sla schedule 1 life forever start-time now',
            'line vty 0 4', 'access-class 7 in', 'exec-timeout 5 30', 'end', 'clock set 10:00:00 2 Feb 2026']);
        const copy = new NetworkSimulator();
        copy.addDevice(JSON.parse(JSON.stringify(sim.getDevice('R1').toJSON())));
        const dev = copy.getDevice('R1');
        assert.equal(dev.ntp.master, 5);
        assert.equal(dev.snmp.communities[0].name, 'public');
        assert.deepEqual(dev.aaa.authentication, {'login default': ['local']});
        assert.equal(dev.timestamps.log.mode, 'uptime');
        assert.deepEqual(dev.logging.buffered, {size: 4096, level: 'warnings'});
        assert.equal(dev.ipSla['1'].target, '10.0.0.2');
        assert.deepEqual([dev.lines.vty.accessClass, dev.lines.vty.execTimeout], ['7', '5 30']);
        assert.equal(typeof dev.clockBase, 'number');
    });
});
