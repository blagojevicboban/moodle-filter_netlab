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

/**
 * Phase N13 part 4: network printer.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it, beforeEach} from 'node:test';
import assert from 'node:assert/strict';

import {resetPacketIds} from '../../amd/src/engine/packet-lazy.js';
import {DEVICE_TYPES, resetMacCounter} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

/**
 * A PC and a printer on one switch.
 *
 * @returns {{sim: NetworkSimulator, pc: HostPromptSession, prn: HostPromptSession}}
 */
function net() {
    const sim = new NetworkSimulator();
    sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH});
    const pc = sim.addDevice({id: 'PC1', hostname: 'PC1', type: DEVICE_TYPES.PC,
        interfaces: [{name: 'FastEthernet0', ip: '10.0.0.10', mask: '255.255.255.0'}]});
    const prn = sim.addDevice({id: 'PRN', hostname: 'Printer1', type: DEVICE_TYPES.PRINTER,
        interfaces: [{name: 'FastEthernet0', ip: '10.0.0.30', mask: '255.255.255.0'}]});
    sim.connect('PC1', 'FastEthernet0', 'SW', 'fa0/1');
    sim.connect('PRN', 'FastEthernet0', 'SW', 'fa0/2');
    return {sim, pc: new HostPromptSession(sim, pc), prn: new HostPromptSession(sim, prn)};
}

describe('printer', () => {
    it('takes a print job from a host', () => {
        const {pc, prn} = net();
        assert.match(String(pc.execute('print 10.0.0.30 Hello')), /Job sent/);
        assert.match(String(prn.execute('jobs')), /PC1 \(10.0.0.10\): Hello/);
    });

    it('refuses jobs when offline or unreachable', () => {
        const {pc, prn} = net();
        prn.execute('printer offline');
        assert.match(String(pc.execute('print 10.0.0.30')), /refused/);
        assert.match(String(pc.execute('print 10.0.0.99')), /not reachable/);
    });

    it('keeps jobs in a saved topology', () => {
        const {sim, pc} = net();
        pc.execute('print 10.0.0.30 Page');
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('PRN').printer.jobs.length, 1);
    });
});
