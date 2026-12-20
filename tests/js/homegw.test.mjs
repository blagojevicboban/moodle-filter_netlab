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
 * Phase N13 part 5: home gateway.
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
import {addHomeGateway} from '../../amd/src/engine/homegw-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

describe('home gateway', () => {
    it('adds a wired router, switch and access point', () => {
        const sim = new NetworkSimulator();
        const gw = addHomeGateway(sim, 100, 100);
        assert.equal(gw.router.type, 'router');
        assert.equal(sim.links.size, 2);
        assert.equal(addHomeGateway(sim, 300, 100).router.id, 'HGW2');
    });

    it('gives a PC and a Wi-Fi laptop an address by DHCP', () => {
        const sim = new NetworkSimulator();
        const gw = addHomeGateway(sim, 100, 100);
        sim.addDevice({id: 'PC1', hostname: 'PC1', type: DEVICE_TYPES.PC, x: 0, y: 0, interfaces: [{name: 'FastEthernet0', dhcpClient: true}]});
        sim.addDevice({id: 'L1', hostname: 'L1', type: DEVICE_TYPES.LAPTOP, x: 210, y: 210,
            wireless: {ssid: 'HomeGW1', security: 'wpa2', passphrase: 'changeme123'},
            interfaces: [{name: 'Wireless0', dhcpClient: true}]});
        sim.connect('PC1', 'FastEthernet0', gw.lan.id, 'FastEthernet0/3', 'straight');
        sim.converge();
        new HostPromptSession(sim, sim.getDevice('PC1')).execute('ipconfig /renew');
        new HostPromptSession(sim, sim.getDevice('L1')).execute('ipconfig /renew');
        assert.match(sim.getDevice('PC1').getInterface('FastEthernet0').ip, /^192\.168\.1\./);
        assert.match(sim.getDevice('L1').getInterface('Wireless0').ip, /^192\.168\.1\./);
        assert.equal(sim.getDevice('L1').wireless.associatedAp, gw.ap.id);
        assert.equal(sim.ping('PC1', '192.168.1.1', {count: 1}).success, true);
    });

    it('keeps the parts in a saved topology', () => {
        const sim = new NetworkSimulator();
        addHomeGateway(sim, 100, 100);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('HGW1').nat.overloadRules.length, 1);
        assert.equal(copy.getDevice('HGW1-AP').wireless.ssid, 'HomeGW1');
    });
});
