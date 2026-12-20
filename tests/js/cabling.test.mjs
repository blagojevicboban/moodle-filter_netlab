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

import {STANDARDS, testCable} from '../../amd/src/engine/cabling-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

const copy = (key) => JSON.parse(JSON.stringify(NETLAB_PRESETS[key].topology));
const wired = (a, b) => ({a: [...STANDARDS[a]], b: [...STANDARDS[b]]});
const pings = (topology, src, dst) => {
    const sim = NetworkSimulator.fromJSON(topology);
    sim.converge();
    return sim.ping(src, dst, {count: 1}).success;
};

describe('Cable tester', () => {
    it('recognises straight and crossover cables', () => {
        assert.equal(testCable(wired('T568B', 'T568B')).type, 'straight');
        assert.equal(testCable(wired('T568A', 'T568A')).type, 'straight');
        assert.equal(testCable(wired('T568A', 'T568B')).type, 'crossover');
        assert.deepEqual(testCable(wired('T568A', 'T568B')).standards, ['T568A', 'T568B']);
    });

    it('finds open, shorted, swapped and split pairs', () => {
        const open = wired('T568B', 'T568B');
        open.b[0] = '';
        assert.equal(testCable(open).pins[0].state, 'open');
        const short = {...wired('T568B', 'T568B'), shorts: [[1, 2]]};
        assert.deepEqual([testCable(short).type, testCable(short).pins[1].state], ['faulty', 'short']);
        const swapped = wired('T568B', 'T568B');
        [swapped.b[0], swapped.b[1]] = [swapped.b[1], swapped.b[0]];
        assert.equal(testCable(swapped).pins[0].state, 'swapped');
        const row = ['wo', 'o', 'wg', 'g', 'wb', 'b', 'wbr', 'br'];
        const split = testCable({a: row, b: row});
        assert.deepEqual([split.type, split.splitPair], ['faulty', true]);
    });
});

describe('Cables in the network', () => {
    it('keeps a badly made cable down and lets a good one work', () => {
        const topology = copy('cable_crossover');
        assert.equal(pings(topology, 'PC1', '192.168.1.11'), false);
        topology.links[0].wiring = wired('T568B', 'T568B');
        assert.equal(pings(topology, 'PC1', '192.168.1.11'), false, 'straight between two PCs with strict cabling');
        topology.links[0].wiring = wired('T568A', 'T568B');
        const res = gradeTopology(topology, [
            {type: 'cable_wiring', from: 'PC2', to: 'PC1', expect: 'crossover'},
            {type: 'ping', src: 'PC1', dst: 'PC2'},
        ]);
        assert.equal(res.fraction, 1, JSON.stringify(res.results));
    });

    it('repairs the faulty cables and keeps the wiring in the topology', () => {
        const topology = copy('cable_troubleshoot');
        assert.equal(pings(topology, 'PC1', '192.168.1.11'), false);
        topology.links.forEach((l) => {
            l.wiring = wired('T568B', 'T568B');
        });
        assert.equal(pings(topology, 'PC1', '192.168.1.12'), true);
        assert.deepEqual(NetworkSimulator.fromJSON(topology).toJSON().links[0].wiring, topology.links[0].wiring);
    });

    it('limits the length of a cable category', () => {
        const topology = copy('cable_choice');
        const test = {type: 'cable_media', from: 'SW1', to: 'SW2', category: 'fiber_mm,fiber_sm'};
        assert.equal(pings(topology, 'PC1', '192.168.1.11'), false);
        assert.equal(gradeTopology(topology, [test]).fraction, 0);
        topology.links[0].media.category = 'fiber_mm';
        assert.equal(pings(topology, 'PC1', '192.168.1.11'), true);
        assert.equal(gradeTopology(topology, [test]).fraction, 1);
    });

    it('runs the topology presets and survives a broken link in ring and mesh', () => {
        for (const key of ['topology_bus', 'topology_ring', 'topology_star', 'topology_extended_star', 'topology_mesh']) {
            assert.equal(pings(copy(key), 'PC1', '192.168.1.12'), true, key);
        }
        for (const key of ['topology_ring', 'topology_mesh']) {
            const topology = copy(key);
            topology.links = topology.links.filter((l) => l.id !== 'L1');
            assert.equal(pings(topology, 'PC1', '192.168.1.11'), true, key);
        }
    });
});
