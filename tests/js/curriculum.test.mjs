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
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';
import {PRESET_GROUPS, groupedPresets} from '../../amd/src/preset_groups-lazy.js';

const load = (key) => {
    const sim = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(NETLAB_PRESETS[key].topology)));
    sim.converge();
    return sim;
};

describe('preset groups', () => {
    it('name existing presets and list every preset exactly once', () => {
        const all = Object.keys(NETLAB_PRESETS);
        PRESET_GROUPS.flatMap((g) => g.presets).forEach((key) => assert.ok(NETLAB_PRESETS[key], key));
        const listed = groupedPresets(all).flatMap((g) => g.presets);
        assert.equal(listed.length, all.length);
        assert.deepEqual([...listed].sort(), [...all].sort());
    });
});

describe('access point modes', () => {
    it('extends the network with a repeater and a client', () => {
        const sim = load('ap_modes');
        assert.equal(sim.ping('PC2', '192.168.1.20').success, false);
        sim.getDevice('AP2').wireless.mode = 'repeater';
        sim.getDevice('AP3').wireless.mode = 'client';
        sim.converge();
        assert.equal(sim.getDevice('LAP').wireless.associatedAp, 'AP2');
        assert.equal(sim.ping('LAP', '192.168.1.20').success, true);
        assert.equal(sim.ping('PC2', '192.168.1.20').success, true);
        assert.equal(sim.toJSON().devices.find((d) => d.id === 'AP2').wireless.mode, 'repeater');
    });

    it('joins two wired networks with a pair of bridges', () => {
        const sim = load('ap_modes');
        sim.getDevice('AP1').wireless.mode = 'bridge';
        sim.getDevice('AP3').wireless.mode = 'bridge';
        sim.converge();
        assert.equal(sim.ping('PC2', '192.168.1.20').success, true);
        assert.equal(sim.getDevice('LAP').wireless.associatedAp, 'AP2');
    });
});

describe('two LANs and the cafe', () => {
    const ios = (sim, id, lines) => {
        const cli = new IosSession(sim, sim.getDevice(id));
        ['enable', 'configure terminal', ...lines, 'end'].forEach((l) => cli.execute(l));
        sim.converge();
    };

    it('routes between two LANs once configured', () => {
        const sim = load('connect_two_lans');
        ios(sim, 'R1', ['interface g0/0', 'ip address 192.168.10.1 255.255.255.0', 'no shutdown', 'interface g0/1',
            'ip address 192.168.20.1 255.255.255.0', 'no shutdown']);
        sim.getDevice('PC-A').defaultGateway = '192.168.10.1';
        sim.getDevice('PC-B').defaultGateway = '192.168.20.1';
        assert.equal(sim.ping('PC-A', '192.168.20.10').success, true);
        const shell = new HostPromptSession(sim, sim.getDevice('PC-A'));
        assert.match(shell.execute('pathping 192.168.20.10'), /0\/10 = 0% lost[\s\S]*Trace complete/);
        assert.match(shell.execute('getmac'), /FastEthernet0/);
        assert.match(shell.execute('netstat -r'), /192\.168\.10\.1/);
    });

    it('connects the cafe to the provider', () => {
        const sim = load('capstone_cafe');
        ios(sim, 'R1', ['ip dhcp pool KAFE', 'network 192.168.50.0 255.255.255.0', 'default-router 192.168.50.1', 'exit',
            'access-list 1 permit 192.168.50.0 0.0.0.255', 'ip nat inside source list 1 interface g0/1 overload',
            'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside']);
        ['AP', 'LAP'].forEach((id) => Object.assign(sim.getDevice(id).wireless, {security: 'wpa2', passphrase: 'Kafa2026!'}));
        sim.converge();
        ['PC1', 'PC2', 'LAP'].forEach((id) => assert.equal(sim.requestDhcp(id).success, true, id));
        assert.equal(sim.ping('PC1', '203.0.113.2').success, true);
        assert.equal(sim.ping('LAP', '203.0.113.2').success, true);
    });

    it('lists the listening ports of a server', () => {
        const sim = load('http_vhosts');
        assert.match(new HostPromptSession(sim, sim.getDevice('SRV')).execute('netstat -an'), /0\.0\.0\.0:80\s+LISTENING/);
    });
});

describe('grading a lease over Wi-Fi', () => {
    it('asks on the connected adapter of a laptop', () => {
        const res = gradeTopology(load('wifi_wpa2_dhcp'), [{id: 'T1', type: 'dhcp', client: 'LAP1', expectSubnet: '192.168.50.0/24'}]);
        assert.equal(res.passedCount, 1, res.results[0].detail);
    });
});
