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
 * Tests of new cables in a loaded topology and of the columns of the show commands.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {NETLAB_PRESETS} from '../../amd/src/presets-lazy.js';

const load = (id) => {
    const preset = NETLAB_PRESETS[id] || Object.values(NETLAB_PRESETS).find((p) => p.id === id);
    const sim = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(preset.topology || preset)));
    sim.converge();
    return sim;
};

describe('a new cable in a loaded topology', () => {
    it('keeps the cables that are already there', () => {
        const sim = load('basic_lan');
        const before = [...sim.links.keys()];
        sim.addDevice({id: 'PC4', type: 'pc', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.40', mask: '255.255.255.0'}]});
        const link = sim.connect('PC4', 'FastEthernet0', 'SW1', 'FastEthernet0/4');
        sim.converge();
        assert.ok(!before.includes(link.id));
        assert.equal(sim.links.size, before.length + 1);
        assert.ok(sim.ping('PC1', '192.168.1.40', {count: 1}).success);
        const again = NetworkSimulator.fromJSON(sim.toJSON());
        assert.equal(again.links.size, before.length + 1);
    });

    it('numbers cables without an ID around the saved ones', () => {
        const json = load('basic_lan').toJSON();
        delete json.links[0].id;
        assert.equal(NetworkSimulator.fromJSON(json).links.size, json.links.length);
    });
});

describe('show commands', () => {
    const show = (sim, dev, command) => new IosSession(sim, sim.getDevice(dev)).execute(command);

    it('show access-lists prints addresses and ports', () => {
        assert.match(show(load('extended_acl_http'), 'R1', 'show access-lists'), /10 deny tcp .*10\.0\.2\.50 eq 80 \(0 matches\)/);
        assert.match(show(load('standard_acl'), 'R1', 'show access-lists'), /10 permit host 192\.168\.1\.10 /);
    });

    it('columns are always separated', () => {
        assert.match(show(load('cdp_lldp_discovery'), 'SW1', 'show cdp neighbors'), /GigabitEthernet0\/1 +150 /);
        const sim = load('nat_pat_isp');
        sim.ping('PC1', '203.0.113.2', {count: 1});
        assert.match(show(sim, 'R1', 'show ip nat translations'), /icmp +203\.0\.113\.1:\d+ +192\.168\.1\.10:\d+ /);
    });
});
