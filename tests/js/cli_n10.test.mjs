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
 * Phase N10: HDLC and PPP (PAP, CHAP) on serial links.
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
 * Two routers joined by a serial cable on 10.1.1.0/30.
 *
 * @returns {{sim: NetworkSimulator, r1: IosSession, r2: IosSession}}
 */
function wan() {
    const sim = new NetworkSimulator();
    const mk = (id) => new IosSession(sim, sim.addDevice({id, hostname: id, type: DEVICE_TYPES.ROUTER}));
    const r1 = mk('R1');
    const r2 = mk('R2');
    sim.connect('R1', 's0/0/0', 'R2', 's0/0/0', 'serial');
    run(r1, ['enable', 'configure terminal', 'interface s0/0/0', 'ip address 10.1.1.1 255.255.255.252', 'clock rate 64000',
        'no shutdown', 'end']);
    run(r2, ['enable', 'configure terminal', 'interface s0/0/0', 'ip address 10.1.1.2 255.255.255.252', 'no shutdown', 'end']);
    return {sim, r1, r2};
}

const proto = (cli) => /line protocol is (\w+)/.exec(cli.execute('show interfaces s0/0/0'))[1];

describe('N10 encapsulation', () => {
    it('HDLC is the default and the line protocol is up', () => {
        const {r1} = wan();
        assert.equal(proto(r1), 'up');
        assert.match(r1.execute('show interfaces s0/0/0'), /Encapsulation HDLC/);
    });

    it('PPP on one side only brings the line protocol down, status stays up', () => {
        const {r1, r2} = wan();
        run(r1, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', 'end']);
        assert.equal(proto(r1), 'down');
        assert.match(r1.execute('show interfaces s0/0/0'), /Serial0\/0\/0 is up, line protocol is down/);
        assert.match(r1.execute('show ip interface brief'), /Serial0\/0\/0\s+10\.1\.1\.1\s+YES up\s+down/);
        assert.equal(r1.execute('ping 10.1.1.2').includes('!'), false);
        run(r2, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', 'end']);
        assert.equal(proto(r1), 'up');
        assert.match(r1.execute('show interfaces s0/0/0'), /Encapsulation PPP, LCP Open/);
        assert.match(r1.execute('ping 10.1.1.2'), /!/);
    });

    it('encapsulation hdlc and no encapsulation go back to the default', () => {
        const {r1} = wan();
        run(r1, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', 'encapsulation hdlc', 'end']);
        assert.doesNotMatch(r1.execute('show running-config'), /encapsulation ppp/);
    });

    it('is refused on an Ethernet interface', () => {
        const {r1} = wan();
        assert.match(run(r1, ['configure terminal', 'interface g0/0', 'encapsulation ppp']), /% Encapsulation/);
    });
});

describe('N10 authentication', () => {
    const both = (r1, r2, extra1 = [], extra2 = []) => {
        run(r1, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', ...extra1, 'end']);
        run(r2, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', ...extra2, 'end']);
    };

    it('CHAP works with the same secret on both sides', () => {
        const {r1, r2} = wan();
        run(r1, ['configure terminal', 'username R2 password cisco', 'end']);
        run(r2, ['configure terminal', 'username R1 password cisco', 'end']);
        both(r1, r2, ['ppp authentication chap'], ['ppp authentication chap']);
        assert.equal(proto(r1), 'up');
        assert.match(r1.execute('show ppp all'), /Se0\/0\/0\s+LCP\+ CHAP\+ IPCP\+ CDPCP\+\s+LocalT\s+10\.1\.1\.2\s+R2/);
    });

    it('CHAP with different passwords or a missing user fails', () => {
        const {r1, r2} = wan();
        run(r1, ['configure terminal', 'username R2 password cisco', 'end']);
        run(r2, ['configure terminal', 'username R1 password other', 'end']);
        both(r1, r2, ['ppp authentication chap'], []);
        assert.equal(proto(r1), 'down');
        assert.equal(proto(r2), 'down');
        assert.match(r1.execute('show interfaces s0/0/0'), /authentication failed/);
        run(r2, ['configure terminal', 'username R1 password cisco', 'end']);
        assert.equal(proto(r1), 'up');
    });

    it('PAP needs sent-username on the peer', () => {
        const {r1, r2} = wan();
        run(r1, ['configure terminal', 'username R2 password cisco', 'end']);
        both(r1, r2, ['ppp authentication pap'], []);
        assert.equal(proto(r1), 'down');
        run(r2, ['configure terminal', 'interface s0/0/0', 'ppp pap sent-username R2 password cisco', 'end']);
        assert.equal(proto(r1), 'up');
        run(r2, ['configure terminal', 'interface s0/0/0', 'ppp pap sent-username R2 password wrong', 'end']);
        assert.equal(proto(r1), 'down');
    });

    it('ppp authentication chap pap accepts either, bad words are refused', () => {
        const {r1} = wan();
        assert.doesNotMatch(run(r1, ['configure terminal', 'interface s0/0/0', 'ppp authentication chap pap']), /%/);
        assert.match(r1.execute('ppp authentication md5'), /^% Invalid input/);
        assert.match(r1.execute('ppp authentication'), /Incomplete/);
        assert.match(r1.execute('end') + r1.execute('show running-config'), /ppp authentication chap pap/);
    });

    it('show ppp lists nothing without PPP sessions', () => {
        const {r1} = wan();
        assert.match(r1.execute('show ppp all'), /No PPP sessions/);
    });
});

describe('N10 debug and saving', () => {
    it('debug ppp authentication logs the authentication steps and show debugging lists it', () => {
        const {r1, r2} = wan();
        run(r1, ['configure terminal', 'username R2 password cisco', 'end']);
        run(r2, ['configure terminal', 'username R1 password cisco', 'end']);
        run(r1, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', 'ppp authentication chap', 'end']);
        run(r2, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', 'end']);
        assert.match(r1.execute('debug ppp authentication'), /PPP authentication debugging is on/);
        assert.match(r1.execute('show debugging'), /PPP authentication debugging is on/);
        const out = run(r1, ['configure terminal', 'interface s0/0/0', 'shutdown', 'no shutdown', 'end']);
        assert.match(out + r1.execute('show logging'), /CHAP: O CHALLENGE/);
        assert.match(out + r1.execute('show logging'), /Phase is UP/);
    });

    it('settings survive saving and loading', () => {
        const {sim, r1, r2} = wan();
        run(r1, ['configure terminal', 'username R2 password cisco', 'interface s0/0/0', 'encapsulation ppp',
            'ppp authentication chap pap', 'ppp pap sent-username R1 password cisco', 'end']);
        run(r2, ['configure terminal', 'interface s0/0/0', 'encapsulation ppp', 'end']);
        const json = JSON.parse(JSON.stringify(sim.toJSON()));
        const copy = NetworkSimulator.fromJSON(json);
        const iface = copy.getDevice('R1').getInterface('Serial0/0/0');
        assert.equal(iface.encapsulation, 'ppp');
        assert.deepEqual(iface.pppAuth, ['chap', 'pap']);
        assert.deepEqual(iface.pppPapSent, {user: 'R1', password: 'cisco'});
    });
});
