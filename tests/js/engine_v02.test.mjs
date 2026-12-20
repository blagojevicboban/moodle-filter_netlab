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
import {DEVICE_TYPES, resetMacCounter} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

describe('v0.2.0 Features: Wi-Fi, HSRP, EtherChannel, Port Security & SSH', () => {
    it('associates WPA2 Wi-Fi clients, obtains DHCP over Wi-Fi, and rejects wrong passphrase', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.wifi_wpa2_dhcp.topology);
        sim.converge();
        assert.equal(sim.getDevice('LAP1').wireless.associatedAp, 'AP1');
        assert.equal(sim.getDevice('PH1').wireless.associatedAp, 'AP1');

        const dhcp = sim.requestDhcp('LAP1');
        assert.equal(dhcp.success, true);
        assert.equal(sim.httpGet('LAP1', '192.168.50.10').status, 200);

        // Wrong WPA2 passphrase breaks association.
        sim.getDevice('PH1').wireless.passphrase = 'wrong';
        sim.converge();
        assert.equal(sim.getDevice('PH1').wireless.associatedAp, null);
    });

    it('elects HSRP Active/Standby and fails over automatically when Active router powers off', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.hsrp_failover.topology);
        sim.converge();
        assert.equal(sim.getDevice('R1').getInterface('g0/0').hsrp.state, 'Active');
        assert.equal(sim.getDevice('R2').getInterface('g0/0').hsrp.state, 'Standby');
        assert.equal(sim.ping('PC1', '10.0.100.50', {count: 1}).success, true);

        // Power off R1 -> R2 takes over as Active!
        sim.getDevice('R1').poweredOn = false;
        sim.getDevice('SRV').defaultGateway = '10.0.100.2';
        sim.converge();
        assert.equal(sim.getDevice('R2').getInterface('g0/0').hsrp.state, 'Active');
        assert.equal(sim.ping('PC1', '10.0.100.50', {count: 1}).success, true);
    });

    it('keeps both EtherChannel member links forwarding in STP and prevents duplicate loops', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.etherchannel_lacp.topology);
        const {stp} = sim.converge();
        const blocked = [...stp.SW1.ports, ...stp.SW2.ports].filter((p) => p.state === 'blocking');
        assert.equal(blocked.length, 0);
        assert.equal(sim.ping('PC1', '10.5.0.2', {count: 2}).success, true);

        const cli = new IosSession(sim, sim.getDevice('SW1'));
        assert.match(cli.execute('sh etherchannel'), /Po1\(SU\)/);
    });

    it('enforces Switch Port Security (sticky + err-disabled shutdown) and authenticates SSH over TCP/22', () => {
        const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS.port_security_ssh.topology);
        sim.converge();

        // AdminPC learns sticky MAC and logs into R1 via SSH.
        const host = new HostPromptSession(sim, sim.getDevice('PC1'));
        assert.match(host.execute('ssh admin@10.99.0.1 netlab2026'), /Connected via SSH to R1-SSH/);
        assert.match(host.execute('ssh admin@10.99.0.1 badpass'), /Authentication failed/);

        // Spoof a second MAC on AdminPC -> violates max 1 -> SW1 Fa0/1 enters err-disabled!
        sim.getDevice('PC1').getInterface('eth0').mac = 'aa:bb:cc:dd:ee:99';
        assert.equal(sim.ping('PC1', '10.99.0.1', {count: 1}).success, false);
        assert.equal(sim.getDevice('SW1').getInterface('fa0/1').portSecurity.errDisabled, true);

        const swCli = new IosSession(sim, sim.getDevice('SW1'));
        assert.match(swCli.execute('sh port-security'), /err-disabled/);

        // Grading assertions for v0.2.0 features.
        const g = gradeTopology(NETLAB_PRESETS.wifi_wpa2_dhcp.topology, [
            {type: 'wifi_associated', device: 'LAP1', expectAp: 'AP1'},
        ]);
        assert.equal(g.fraction, 1);
    });
});
