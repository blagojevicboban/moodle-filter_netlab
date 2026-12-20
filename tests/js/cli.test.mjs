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
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';

beforeEach(() => {
    resetPacketIds();
    resetMacCounter();
});

describe('Cisco-like IOS CLI Interpreter', () => {
    it('supports mode prompts, abbreviations, ? help, Tab completion, and do commands', () => {
        const sim = new NetworkSimulator();
        const r1 = sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER});
        const cli = new IosSession(sim, r1);

        assert.equal(cli.getPrompt(), 'R1>');
        assert.match(cli.help(), /enable/);
        assert.equal(cli.complete('en'), 'enable ');

        cli.execute('en');
        assert.equal(cli.getPrompt(), 'R1#');
        assert.equal(cli.complete('conf t'), 'configure terminal ');

        cli.execute('conf t');
        assert.equal(cli.getPrompt(), 'R1(config)#');

        cli.execute('hostname CoreRouter');
        assert.equal(cli.getPrompt(), 'CoreRouter(config)#');

        cli.execute('int g0/0');
        assert.equal(cli.getPrompt(), 'CoreRouter(config-if)#');

        const doOut = cli.execute('do sh ip int br');
        assert.match(doOut, /GigabitEthernet0\/0/);

        cli.execute('end');
        assert.equal(cli.getPrompt(), 'CoreRouter#');
        assert.match(cli.execute('wr'), /\[OK\]/);
    });

    it('configures Router-on-a-Stick + Switch VLANs + DHCP pool entirely via IOS CLI', () => {
        const sim = new NetworkSimulator();
        const sw = sim.addDevice({id: 'SW1', type: DEVICE_TYPES.SWITCH});
        const r1 = sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER});
        const pc1 = sim.addDevice({id: 'PC1', type: DEVICE_TYPES.PC, interfaces: [{name: 'eth0'}]});
        const pc2 = sim.addDevice({
            id: 'PC2',
            type: DEVICE_TYPES.PC,
            defaultGateway: '10.20.0.1',
            interfaces: [{name: 'eth0', ip: '10.20.0.10', mask: '255.255.255.0'}],
        });

        sim.connect('PC1', 'eth0', 'SW1', 'fa0/1');
        sim.connect('PC2', 'eth0', 'SW1', 'fa0/2');
        sim.connect('SW1', 'g0/1', 'R1', 'g0/0');

        const swCli = new IosSession(sim, sw);
        swCli.executeBatch(`
            en
            conf t
            vlan 10
             name STUDENTS
            exit
            vlan 20
             name TEACHERS
            exit
            int fa0/1
             sw mo acc
             sw acc vl 10
            exit
            int fa0/2
             sw mo acc
             sw acc vl 20
            exit
            int g0/1
             sw mo tr
            end
        `);

        const r1Cli = new IosSession(sim, r1);
        r1Cli.executeBatch(`
            en
            conf t
            int g0/0
             no sh
            exit
            int g0/0.10
             enc dot1q 10
             ip add 10.10.0.1 255.255.255.0
            exit
            int g0/0.20
             enc dot1q 20
             ip add 10.20.0.1 255.255.255.0
            exit
            ip dhcp excluded-address 10.10.0.1
            ip dhcp pool VLAN10_POOL
             network 10.10.0.0 255.255.255.0
             default-router 10.10.0.1
            end
        `);

        // Verify `show vlan brief` and `show running-config`.
        assert.match(swCli.execute('sh vl br'), /STUDENTS/);
        assert.match(r1Cli.execute('sh run'), /encapsulation dot1Q 10/);
        assert.match(r1Cli.execute('sh ip rou'), /10\.20\.0\.0\/24/);

        // PC1 acquires IP via DHCP from R1 over VLAN 10, then pings PC2 on VLAN 20!
        const pc1Prompt = new HostPromptSession(sim, pc1);
        const renewOut = pc1Prompt.execute('ipconfig /renew');
        assert.match(renewOut, /10\.10\.0\.2/);

        const pingOut = pc1Prompt.execute('ping 10.20.0.10');
        assert.match(pingOut, /Received = 4/);

        const arpOut = pc1Prompt.execute('arp -a');
        assert.match(arpOut, /10\.10\.0\.1/);
    });

    it('configures OSPFv2 and Extended ACL via IOS CLI and verifies show outputs', () => {
        const sim = new NetworkSimulator();
        const r1 = sim.addDevice({id: 'R1', type: DEVICE_TYPES.ROUTER});
        const r2 = sim.addDevice({id: 'R2', type: DEVICE_TYPES.ROUTER});
        const pc1 = sim.addDevice({
            id: 'PC1',
            type: DEVICE_TYPES.PC,
            defaultGateway: '192.168.1.1',
            interfaces: [{name: 'eth0', ip: '192.168.1.10', mask: '255.255.255.0'}],
        });
        const srv = sim.addDevice({
            id: 'SRV',
            type: DEVICE_TYPES.SERVER,
            defaultGateway: '192.168.2.1',
            interfaces: [{name: 'eth0', ip: '192.168.2.50', mask: '255.255.255.0'}],
            http: {enabled: true, pages: {'/': '<h1>OK</h1>'}},
        });

        sim.connect('PC1', 'eth0', 'R1', 'g0/0');
        sim.connect('R1', 'g0/1', 'R2', 'g0/0');
        sim.connect('R2', 'g0/1', 'SRV', 'eth0');

        const c1 = new IosSession(sim, r1);
        c1.executeBatch(`
            en
            conf t
            int g0/0
             ip add 192.168.1.1 255.255.255.0
             no sh
            int g0/1
             ip add 10.0.0.1 255.255.255.252
             no sh
            router ospf 1
             router-id 1.1.1.1
             network 192.168.1.0 0.0.0.255 area 0
             network 10.0.0.0 0.0.0.3 area 0
            end
        `);

        const c2 = new IosSession(sim, r2);
        c2.executeBatch(`
            en
            conf t
            int g0/0
             ip add 10.0.0.2 255.255.255.252
             no sh
            int g0/1
             ip add 192.168.2.1 255.255.255.0
             no sh
            router ospf 1
             router-id 2.2.2.2
             network 10.0.0.0 0.0.0.3 area 0
             network 192.168.2.0 0.0.0.255 area 0
            end
        `);

        assert.match(c1.execute('sh ip ospf nei'), /2\.2\.2\.2\s+FULL/);
        const host = new HostPromptSession(sim, pc1);
        assert.match(host.execute('curl 192.168.2.50'), /HTTP\/1\.1 200 OK/);

        // Now add Extended ACL 100 via CLI to block HTTP to SRV.
        c1.executeBatch(`
            conf t
            access-list 100 deny tcp any host 192.168.2.50 eq http
            access-list 100 permit ip any any
            int g0/0
             ip access-group 100 in
            end
        `);

        assert.match(host.execute('curl 192.168.2.50'), /HTTP error/);
        assert.match(c1.execute('sh acc'), /1 matches/);
    });
});
