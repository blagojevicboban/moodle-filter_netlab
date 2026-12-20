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
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it, beforeEach} from 'node:test';
import assert from 'node:assert/strict';

import {resetPacketIds} from '../../amd/src/engine/packet-lazy.js';
import {resetMacCounter} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

describe('v0.3.0 Features: RIPv2, eBGP, GRE Tunnel, Syslog, TFTP, Email & Packet Sniffer', () => {
    it('converges RIPv2 routes across 3 routers with hop count metrics', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.ripv2_chain.topology);
        sim.converge();
        const r1Rip = sim.getDevice('R1').dynamicRoutes.find((r) => r.type === 'R' && r.network === '10.3.0.0');
        assert.ok(r1Rip);
        assert.equal(r1Rip.metric, 2);
        assert.equal(sim.ping('PC1', '10.3.0.10', {count: 1}).success, true);
    });

    it('establishes eBGP peering across AS 65001 and AS 65002 and exchanges prefixes', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.ebgp_two_as.topology);
        sim.converge();
        const cli = new IosSession(sim, sim.getDevice('R1'));
        assert.match(cli.execute('sh ip bgp'), /198\.51\.100\.2\s+65002\s+Established/);
        assert.equal(sim.ping('PC1', '203.0.113.50', {count: 1}).success, true);

        const g = gradeTopology(sim, [{type: 'bgp_peer', device: 'R1', expectMinPeers: 1}]);
        assert.equal(g.fraction, 1);
    });

    it('encapsulates and decapsulates private traffic through a GRE Tunnel over an ISP without private routes', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.gre_tunnel_isp.topology);
        sim.converge();
        const res = sim.ping('PC1', '10.2.0.10', {count: 2});
        assert.equal(res.success, true);
        assert.equal(res.received, 2);
        // Verify GRE encapsulation & decapsulation events appear in Simulation trace!
        assert.ok(sim.trace.some((t) => t.action === 'gre-encap'));
        assert.ok(sim.trace.some((t) => t.action === 'gre-decap'));
    });

    it('captures live packets on inline Sniffer and runs Syslog, TFTP backup, and SMTP/POP3 Email', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.syslog_tftp_mail_sniffer.topology);
        sim.getDevice('R1').syslogServer = '10.60.0.50';
        sim.converge();

        // 1. Syslog UDP/514.
        assert.equal(sim.sendSyslog('R1', 'NOTICE', 'Interface GigabitEthernet0/0 up'), true);
        assert.equal(sim.getDevice('SRV').syslogLogs.length, 1);

        // 2. TFTP backup via IOS CLI.
        const r1Cli = new IosSession(sim, sim.getDevice('R1'));
        r1Cli.execute('en');
        assert.match(r1Cli.execute('copy running-config tftp 10.60.0.50 r1.cfg'), /OK/);
        assert.ok(sim.getDevice('SRV').tftp.files['r1.cfg'].includes('hostname R1'));

        // 3. Email (SMTP send + POP3 inbox) via Host Command Prompt — passes right through Sniffer1!
        const pc1 = new HostPromptSession(sim, sim.getDevice('PC1'));
        assert.match(pc1.execute('mail send 10.60.0.50 bob@tsp.edu.rs Pozdrav Zdravo iz NetLaba!'), /Mail sent/);
        assert.match(pc1.execute('mail inbox 10.60.0.50 bob@tsp.edu.rs'), /Zdravo iz NetLaba!/);

        // 4. Sniffer captured the packets transparently.
        assert.ok(sim.getDevice('SNF').capturedPackets.length >= 4);
        const g = gradeTopology(sim, [
            {type: 'tftp_file', server: 'SRV', filename: 'r1.cfg'},
            {type: 'sniffer_captured', device: 'SNF', minPackets: 4},
        ]);
        assert.equal(g.fraction, 1);
    });
});
