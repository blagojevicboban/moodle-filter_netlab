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
 * Phase N13 part 3: wireless LAN controller and lightweight access points.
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
 * WLC and a lightweight AP on one switch, a laptop in the AP radio range.
 *
 * @param {object} laptopWifi
 * @returns {{sim: NetworkSimulator, wlc: HostPromptSession}}
 */
function net(laptopWifi = {ssid: 'Corp', security: 'wpa2', passphrase: 'secret12'}) {
    const sim = new NetworkSimulator();
    sim.addDevice({id: 'SW', hostname: 'SW', type: DEVICE_TYPES.SWITCH});
    const dev = sim.addDevice({id: 'WLC', hostname: 'WLC1', type: DEVICE_TYPES.WLC,
        interfaces: [{name: 'FastEthernet0', ip: '10.0.0.5', mask: '255.255.255.0'}]});
    sim.addDevice({id: 'AP1', hostname: 'AP1', type: DEVICE_TYPES.AP, x: 100, y: 100,
        wireless: {ssid: '', security: 'open', controller: '10.0.0.5'}});
    sim.addDevice({id: 'L1', hostname: 'L1', type: DEVICE_TYPES.LAPTOP, x: 120, y: 100, wireless: laptopWifi,
        interfaces: [{name: 'Wireless0', ip: '10.0.0.20', mask: '255.255.255.0'}]});
    sim.connect('WLC', 'FastEthernet0', 'SW', 'fa0/1');
    sim.connect('AP1', 'GigabitEthernet0/0', 'SW', 'fa0/2');
    return {sim, wlc: new HostPromptSession(sim, dev)};
}

const cmd = (cli, ...lines) => lines.map((l) => String(cli.execute(l))).join('\n');

describe('wlc', () => {
    it('keeps a WLAN disabled until it is enabled', () => {
        const {sim, wlc} = net();
        cmd(wlc, 'config wlan create 1 Corp', 'config wlan security 1 wpa2 secret12');
        sim.converge();
        assert.equal(sim.getDevice('AP1').wireless.ssid, '');
        assert.equal(sim.getDevice('L1').wireless.associatedAp, null);
    });

    it('lets the lightweight AP radiate an enabled WLAN and join the client', () => {
        const {sim, wlc} = net();
        cmd(wlc, 'config wlan create 1 Corp', 'config wlan security 1 wpa2 secret12', 'config wlan enable 1');
        sim.converge();
        assert.equal(sim.getDevice('AP1').wireless.ssid, 'Corp');
        assert.equal(sim.getDevice('L1').wireless.associatedAp, 'AP1');
        assert.match(cmd(wlc, 'show ap summary'), /Number of APs: 1/);
        assert.match(cmd(wlc, 'show client summary'), /Number of clients: 1/);
        assert.match(cmd(wlc, 'show wlan summary'), /Corp\s+wpa2\s+1\s+Enabled/);
    });

    it('refuses a client with the wrong key', () => {
        const {sim, wlc} = net({ssid: 'Corp', security: 'wpa2', passphrase: 'wrong'});
        cmd(wlc, 'config wlan create 1 Corp', 'config wlan security 1 wpa2 secret12', 'config wlan enable 1');
        sim.converge();
        assert.equal(sim.getDevice('L1').wireless.associatedAp, null);
    });

    it('puts the client on the VLAN of the WLAN', () => {
        const {sim, wlc} = net();
        cmd(wlc, 'config wlan create 1 Corp', 'config wlan security 1 wpa2 secret12', 'config wlan vlan 1 20', 'config wlan enable 1');
        sim.converge();
        assert.equal(sim.getDevice('AP1').getInterface('Wireless0/L1').accessVlan, 20);
    });

    it('does not join when no wired path reaches the controller', () => {
        const {sim, wlc} = net();
        cmd(wlc, 'config wlan create 1 Corp', 'config wlan enable 1');
        sim.disconnect(sim.getDevice('AP1').getInterface('GigabitEthernet0/0').linkId);
        sim.converge();
        assert.equal(sim.getDevice('AP1').wireless.ssid, '');
    });

    it('rejects bad input', () => {
        const {wlc} = net();
        assert.match(cmd(wlc, 'config wlan create 0 X'), /1-512/);
        assert.match(cmd(wlc, 'config wlan enable 9'), /does not exist/);
        assert.match(cmd(wlc, 'config wlan create 1 Corp', 'config wlan security 1 wpa2'), /Usage/);
    });

    it('survives a save and load', () => {
        const {sim, wlc} = net();
        cmd(wlc, 'config wlan create 1 Corp', 'config wlan enable 1');
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('WLC').wlans[1].ssid, 'Corp');
        assert.equal(copy.getDevice('AP1').wireless.controller, '10.0.0.5');
    });
});
