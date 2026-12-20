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
 * A locked device refuses configuration from the CLI when the locks are enforced (students), not when authoring.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {DEVICE_TYPES} from '../../amd/src/engine/device-lazy.js';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';

const session = (enforce) => {
    const sim = new NetworkSimulator();
    sim.enforceLocks = enforce;
    const dev = sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER, locked: true});
    const cli = new IosSession(sim, dev);
    cli.execute('enable');
    return cli;
};

describe('locked device', () => {
    it('refuses configure terminal for students', () => {
        const cli = session(true);
        assert.match(String(cli.execute('configure terminal')), /locked by the teacher/);
        assert.equal(cli.mode, 'priv');
    });

    it('still shows its state', () => {
        assert.match(String(session(true).execute('show ip interface brief')), /Interface/);
    });

    it('lets the author configure it', () => {
        const cli = session(false);
        cli.execute('configure terminal');
        assert.equal(cli.mode, 'config');
    });
});
