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
 * Unit tests for device model catalog and modular hardware slots (Phase 3).
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {Device, DEVICE_TYPES, DEVICE_MODELS, HARDWARE_MODULES} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';

test('Device model catalog creates Cisco 1941 with 2 Gigabit ports and 2 slots', () => {
    assert.ok(DEVICE_MODELS.router['1941']);
    assert.ok(HARDWARE_MODULES['HWIC-2T']);
    const r = new Device({id: 'R1', type: DEVICE_TYPES.ROUTER, model: '1941'});
    assert.equal(r.model, '1941');
    assert.equal(r.slotCount, 2);
    assert.ok(r.getInterface('g0/0'));
    assert.ok(r.getInterface('g0/1'));
    assert.equal(r.getInterface('s0/0/0'), null);
});

test('installModule enforces power-off, adds ports, and survives JSON round-trip', () => {
    const r = new Device({id: 'R1', type: DEVICE_TYPES.ROUTER, model: '1941', poweredOn: true});
    const fail = r.installModule(1, 'HWIC-2T');
    assert.equal(fail.ok, false);

    r.poweredOn = false;
    const ok = r.installModule(1, 'HWIC-2T');
    assert.equal(ok.ok, true);
    assert.ok(r.getInterface('Serial0/1/0'));
    assert.ok(r.getInterface('Serial0/1/1'));

    const fiber = r.installModule(2, 'GLC-SX-MMD');
    assert.equal(fiber.ok, true);
    assert.equal(r.getInterface('GigabitEthernet0/2/0').media, 'fiber');

    const sim = new NetworkSimulator();
    sim.devices.set('R1', r);
    const restored = NetworkSimulator.fromJSON(sim.toJSON());
    const r2 = restored.getDevice('R1');
    assert.equal(r2.model, '1941');
    assert.equal(r2.modules[1], 'HWIC-2T');
    assert.ok(r2.getInterface('Serial0/1/0'));
    assert.equal(r2.getInterface('GigabitEthernet0/2/0').media, 'fiber');
});
