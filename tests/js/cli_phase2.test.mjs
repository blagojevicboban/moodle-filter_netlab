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
 * Unit tests for Phase 2 IOS CLI commands, running-config completeness, and startup-config reload.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

test('supports line console/vty, banner, domain-name, service password-encryption, show interfaces, and running-config', () => {
    const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.static_routing.topology);
    const r1 = sim.getDevice('R1');
    const cli = new IosSession(sim, r1);

    cli.executeBatch(`
        enable
        configure terminal
        service password-encryption
        ip domain-name tsp.edu.rs
        banner motd #Authorized access only#
        username admin secret cisco123
        logging host 10.0.1.99
        line console 0
        password ciscocon
        login
        logging synchronous
        exit
        line vty 0 4
        login local
        transport input ssh
        end
    `);

    const run = cli.execute('show running-config');
    assert.match(run, /service password-encryption/);
    assert.match(run, /ip domain-name tsp\.edu\.rs/);
    assert.match(run, /banner motd \^CAuthorized access only\^C/);
    assert.match(run, /username admin secret/);
    assert.match(run, /logging host 10\.0\.1\.99/);
    assert.match(run, /line con 0/);
    assert.match(run, /line vty 0 4/);
    assert.match(run, /transport input ssh/);

    const intOut = cli.execute('show interfaces g0/0');
    assert.match(intOut, /GigabitEthernet0\/0 is up, line protocol is up/);
    assert.match(intOut, /MTU 1500 bytes/);
});

test('supports startup-config save, reload rollback, erase, multi-word ? help, full-line Tab, and extended ping', () => {
    const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.static_routing.topology);
    const r1 = sim.getDevice('R1');
    const cli = new IosSession(sim, r1);

    cli.execute('enable');
    assert.match(cli.execute('show startup-config'), /not present/);

    cli.execute('copy running-config startup-config');
    assert.match(cli.execute('show startup-config'), /hostname R1/);

    cli.execute('configure terminal');
    cli.execute('hostname R1-MODIFIED');
    cli.execute('end');
    assert.equal(r1.hostname, 'R1-MODIFIED');

    // Reload restores saved startup-config.
    cli.execute('reload');
    assert.equal(r1.hostname, 'R1');
    assert.equal(cli.mode, 'user');

    // Multi-word ? help and full-line Tab completion.
    cli.execute('enable');
    assert.match(cli.execute('show ip ?'), /interface/);
    assert.equal(cli.complete('sh ip int br').trim(), 'show ip interface brief');
    assert.equal(cli.complete('conf t').trim(), 'configure terminal');

    // Extended ping with repeat & size.
    const pingOut = cli.execute('ping 172.16.0.2 repeat 3 size 256');
    assert.match(pingOut, /Sending 3, 256-byte ICMP Echoes/);
    assert.match(pingOut, /3\/3/);

    // Erase startup-config.
    cli.execute('erase startup-config');
    assert.match(cli.execute('show startup-config'), /not present/);
});

test('running-config outputs RIP, BGP, HSRP, EtherChannel, Port Security, and GRE Tunnel', () => {
    const ripSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.ripv2_chain.topology);
    const ripRun = new IosSession(ripSim, ripSim.getDevice('R1')).execute('show running-config');
    assert.match(ripRun, /router rip/);

    const bgpSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.ebgp_two_as.topology);
    const bgpRun = new IosSession(bgpSim, bgpSim.getDevice('R1')).execute('show running-config');
    assert.match(bgpRun, /router bgp 65001/);

    const hsrpSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.hsrp_failover.topology);
    const hsrpRun = new IosSession(hsrpSim, hsrpSim.getDevice('R1')).execute('show running-config');
    assert.match(hsrpRun, /standby 1 ip/);

    const greSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.gre_tunnel_isp.topology);
    const greRun = new IosSession(greSim, greSim.getDevice('R1')).execute('show running-config');
    assert.match(greRun, /tunnel source/);

    const ecSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.etherchannel_lacp.topology);
    const ecRun = new IosSession(ecSim, ecSim.getDevice('SW1')).execute('show running-config');
    assert.match(ecRun, /channel-group 1 mode active/);

    const psSim = NetworkSimulator.fromJSON(NETLAB_PRESETS.port_security_ssh.topology);
    const psRun = new IosSession(psSim, psSim.getDevice('SW1')).execute('show running-config');
    assert.match(psRun, /switchport port-security/);
});
