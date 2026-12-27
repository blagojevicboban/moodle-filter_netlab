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
 * Unit tests for VRF-lite, IGMP snooping, OSPF database, IPv6 protocols, UDLD neighbors,
 * debug routing/eigrp, and host DHCPv6 CLI.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {DEVICE_TYPES} from '../../amd/src/engine/device-lazy.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';

const run = (cli, lines) => lines.map((l) => cli.execute(l)).filter(Boolean).join('\n');

describe('N12d VRF-lite and IGMP snooping', () => {
    it('configures VRF-lite, binds interface, shows tables and survives save/reload', () => {
        const sim = new NetworkSimulator();
        const r1 = sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER});
        const cli = new IosSession(sim, r1);
        run(cli, [
            'enable', 'configure terminal',
            'ip vrf CUSTA', 'rd 65001:100', 'end',
        ]);
        assert.equal(cli.getPrompt(), 'R1#');
        run(cli, [
            'configure terminal',
            'interface g0/0', 'ip vrf forwarding CUSTA', 'ip address 10.10.1.1 255.255.255.0', 'no shutdown',
            'end',
        ]);
        assert.match(cli.execute('show ip vrf'), /CUSTA\s+65001:100\s+Gi0\/0/);
        assert.match(cli.execute('show ip vrf interfaces'), /Gi0\/0\s+10\.10\.1\.1\s+CUSTA/);
        assert.match(cli.execute('show ip route vrf CUSTA'), /10\.10\.1\.0\/24/);
        const cfg = cli.execute('show running-config');
        assert.match(cfg, /ip vrf CUSTA[\s\S]*rd 65001:100/);
        assert.match(cfg, /ip vrf forwarding CUSTA/);

        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('R1').vrfs.CUSTA.rd, '65001:100');
        assert.equal(copy.getDevice('R1').getInterface('GigabitEthernet0/0').vrf, 'CUSTA');
    });

    it('configures IGMP snooping globally and per VLAN and persists', () => {
        const sim = new NetworkSimulator();
        const sw = sim.addDevice({id: 'SW1', hostname: 'SW1', type: DEVICE_TYPES.SWITCH});
        const cli = new IosSession(sim, sw);
        run(cli, ['enable', 'configure terminal', 'no ip igmp snooping', 'ip igmp snooping vlan 10', 'end']);
        assert.match(cli.execute('show ip igmp snooping'), /Disabled/);
        assert.match(cli.execute('show ip igmp snooping vlan 10'), /Enabled/);
        assert.match(cli.execute('show running-config'), /no ip igmp snooping/);
        const copy = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(sim.toJSON())));
        assert.equal(copy.getDevice('SW1').igmpSnooping.enabled, false);
        assert.equal(copy.getDevice('SW1').igmpSnooping.vlans['10'], true);
    });
});

describe('N8/N11/N12b show & debug additions and host DHCPv6 CLI', () => {
    it('supports show ip ospf database, show ipv6 protocols, debug ip routing/eigrp and show udld neighbors', () => {
        const sim = new NetworkSimulator();
        const r1 = sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER});
        const sw1 = sim.addDevice({id: 'SW1', hostname: 'SW1', type: DEVICE_TYPES.SWITCH});
        const sw2 = sim.addDevice({id: 'SW2', hostname: 'SW2', type: DEVICE_TYPES.SWITCH});
        sim.connect('SW1', 'FastEthernet0/1', 'SW2', 'FastEthernet0/1');
        const rcli = new IosSession(sim, r1);
        run(rcli, [
            'enable', 'configure terminal',
            'router ospf 1', 'router-id 1.1.1.1', 'network 10.0.0.0 0.0.0.255 area 0', 'exit',
            'ipv6 unicast-routing', 'ipv6 router ospf 1', 'router-id 1.1.1.1', 'end',
        ]);
        assert.match(rcli.execute('show ip ospf database'), /Router Link States \(Area 0\)/);
        assert.match(rcli.execute('show ipv6 protocols'), /ospf 1/);
        assert.match(rcli.execute('debug ip routing'), /debugging is on/i);
        assert.match(rcli.execute('debug eigrp'), /debugging is on/i);

        const scli = new IosSession(sim, sw1);
        run(scli, ['enable', 'configure terminal', 'udld enable', 'interface fa0/1', 'udld port', 'end']);
        assert.match(scli.execute('show udld neighbors'), /SW2.*Bidirectional/);
    });

    it('host ipconfig /renew6 and /release6 toggle DHCPv6 lease', () => {
        const sim = new NetworkSimulator();
        const r1 = sim.addDevice({id: 'R1', hostname: 'R1', type: DEVICE_TYPES.ROUTER});
        const pc = sim.addDevice({id: 'PC1', hostname: 'PC1', type: DEVICE_TYPES.PC});
        sim.connect('R1', 'GigabitEthernet0/0', 'PC1', 'FastEthernet0');
        const rcli = new IosSession(sim, r1);
        run(rcli, [
            'enable', 'configure terminal',
            'ipv6 dhcp pool LAN', 'address prefix 2001:db8:55::/64', 'exit',
            'interface g0/0', 'ipv6 address 2001:db8:55::1/64', 'ipv6 dhcp server LAN', 'no shutdown', 'end',
        ]);
        const host = new HostPromptSession(sim, pc);
        assert.match(host.execute('ipconfig /renew6'), /2001:db8:55::100/i);
        assert.match(host.execute('ipconfig /release6'), /released/i);
        assert.equal(pc.getInterface('FastEthernet0').ipv6, null);
    });
});
