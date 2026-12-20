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
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {NETLAB_PRESETS, getPresetTitle, getPresetDescription} from '../../amd/src/presets.js';

describe('Built-in CCNA Topology Presets', () => {
    it('loads and verifies basic_lan, router_on_a_stick, stp_triangle, ospf_triangle, dhcp_dns_http_acl, and troubleshooting_lab', () => {
        // 1. basic_lan
        const lan = NetworkSimulator.fromJSON(NETLAB_PRESETS.basic_lan.topology);
        lan.converge();
        assert.equal(lan.ping('PC1', '192.168.1.20', {count: 1}).success, true);

        // 2. router_on_a_stick
        const roas = NetworkSimulator.fromJSON(NETLAB_PRESETS.router_on_a_stick.topology);
        roas.converge();
        assert.equal(roas.ping('PC1', '10.10.20.10', {count: 1}).success, true);

        // 3. stp_triangle
        const stp = NetworkSimulator.fromJSON(NETLAB_PRESETS.stp_triangle.topology);
        const {stp: stpSummary} = stp.converge();
        assert.equal(stpSummary.SW1.isRoot, true);
        assert.equal(stp.ping('PC1', '10.0.0.20', {count: 1}).success, true);

        // 4. ospf_triangle
        const ospf = NetworkSimulator.fromJSON(NETLAB_PRESETS.ospf_triangle.topology);
        ospf.converge();
        const tr = ospf.traceroute('PC1', '10.0.3.10');
        assert.equal(tr.reached, true);
        assert.equal(tr.hops[1].ip, '172.16.12.2');

        // 5. dhcp_dns_http_acl
        const web = NetworkSimulator.fromJSON(NETLAB_PRESETS.dhcp_dns_http_acl.topology);
        web.converge();
        assert.equal(web.requestDhcp('PC1').success, true);
        assert.equal(web.httpGet('PC1', 'www.tsp.edu.rs').status, 200);

        // 6. troubleshooting_lab (broken initially, works after fixing both faults!)
        const ts = NetworkSimulator.fromJSON(NETLAB_PRESETS.troubleshooting_lab.topology);
        assert.equal(ts.ping('PC1', '192.168.20.10', {count: 1}).success, false);
        ts.getDevice('R1').getInterface('g0/1').adminUp = true;
        ts.getDevice('PC2').defaultGateway = '192.168.20.1';
        assert.equal(ts.ping('PC1', '192.168.20.10', {count: 1}).success, true);
    });

    it('loads and verifies presets 7 through 14 (static, VLSM, VLAN trunk, L3 SVI, NAT/PAT, ACL, IPv6, troubleshooting 2)', () => {
        // 7. static_routing
        const sr = NetworkSimulator.fromJSON(NETLAB_PRESETS.static_routing.topology);
        assert.equal(sr.traceroute('PC1', '10.0.2.10').reached, true);

        // 8. vlsm_three_subnets
        const vlsm = NetworkSimulator.fromJSON(NETLAB_PRESETS.vlsm_three_subnets.topology);
        assert.equal(vlsm.ping('PC1', '192.168.10.70', {count: 1}).success, true);

        // 9. vlan_trunk_two_switches
        const vt = NetworkSimulator.fromJSON(NETLAB_PRESETS.vlan_trunk_two_switches.topology);
        assert.equal(vt.ping('PC1', '10.0.10.2', {count: 1}).success, true);
        assert.equal(vt.ping('PC1', '10.0.10.3', {count: 1}).success, false);

        // 10. l3_switch_svi
        const l3 = NetworkSimulator.fromJSON(NETLAB_PRESETS.l3_switch_svi.topology);
        assert.equal(l3.ping('PC1', '192.168.20.10', {count: 1}).success, true);

        // 11. nat_pat_isp
        const nat = NetworkSimulator.fromJSON(NETLAB_PRESETS.nat_pat_isp.topology);
        assert.equal(nat.ping('PC1', '203.0.113.2', {count: 1}).success, true);
        assert.equal(nat.getDevice('R1').natTable.length, 1);

        // 12. extended_acl_http
        const acl = NetworkSimulator.fromJSON(NETLAB_PRESETS.extended_acl_http.topology);
        assert.equal(acl.ping('PC1', '10.0.2.50', {count: 1}).success, true);
        assert.equal(acl.httpGet('PC1', '10.0.2.50').success, false);

        // 13. ipv6_dual_stack
        const v6 = NetworkSimulator.fromJSON(NETLAB_PRESETS.ipv6_dual_stack.topology);
        assert.equal(v6.ping6('PC1', '2001:db8:2::10', {count: 1}).success, true);

        // 14. troubleshooting_vlan (broken initially, works after fixing SW2 trunk & VLAN!)
        const tv = NetworkSimulator.fromJSON(NETLAB_PRESETS.troubleshooting_vlan.topology);
        assert.equal(tv.ping('PC1', '10.10.0.2', {count: 1}).success, false);
        tv.getDevice('SW2').getInterface('g0/1').adminUp = true;
        tv.getDevice('SW2').getInterface('fa0/1').accessVlan = 10;
        assert.equal(tv.ping('PC1', '10.10.0.2', {count: 1}).success, true);
    });

    it('loads and verifies presets 23 through 30 (EIGRP, standard ACL, static NAT, CDP, OSPFv3, inter-VLAN, VRRP, school project)', () => {
        const load = (key) => {
            const sim = NetworkSimulator.fromJSON(NETLAB_PRESETS[key].topology);
            sim.converge();
            return sim;
        };
        const ip = (sim, id) => sim.getDevice(id).getInterface('FastEthernet0').ip;

        const eigrp = load('eigrp_triangle');
        assert.equal(eigrp.getDevice('R1').eigrpNeighbors.length, 2);
        assert.equal(eigrp.ping('PC1', '10.0.3.10', {count: 1}).success, true);

        const std = load('standard_acl');
        assert.equal(std.ping('PC1', '10.0.2.50', {count: 1}).success, true);
        assert.equal(std.ping('PC2', '10.0.2.50', {count: 1}).success, false);

        const snat = load('static_nat_dmz');
        assert.equal(snat.ping('EXT', '203.0.113.10', {count: 1}).success, true);
        assert.equal(snat.httpGet('EXT', '203.0.113.10').status, 200);

        const cdp = load('cdp_lldp_discovery');
        assert.equal(cdp.getDevice('SW1').cdpNeighbors.length, 3);
        assert.equal(cdp.getDevice('SW1').lldpNeighbors.length, 3);

        const v3 = load('ospfv3_ipv6');
        assert.equal(v3.ping6('PC1', '2001:db8:2::10', {count: 1}).success, true);

        const ivl = load('inter_vlan_traditional');
        assert.equal(ivl.ping('PC1', '10.10.20.10', {count: 1}).success, true);

        const vrrp = load('vrrp_failover');
        assert.equal(vrrp.ping('PC1', '10.0.100.50', {count: 1}).success, true);
        vrrp.getDevice('R1').poweredOn = false;
        vrrp.converge();
        assert.equal(vrrp.ping('PC1', '10.0.100.50', {count: 1}).success, true);

        const hsrp = load('hsrp_failover');
        hsrp.getDevice('R1').poweredOn = false;
        hsrp.converge();
        assert.equal(hsrp.ping('PC1', '10.0.100.50', {count: 1}).success, true);

        const school = load('capstone_school');
        assert.equal(school.requestDhcp('STU1').success, true);
        assert.equal(school.requestDhcp('TEA1').success, true);
        assert.equal(school.ping('STU1', '10.0.30.50', {count: 1}).success, true);
        assert.equal(school.ping('TEA1', '10.0.30.50', {count: 1}).success, true);
        assert.equal(school.ping('STU1', ip(school, 'TEA1'), {count: 1}).success, false);
        assert.equal(school.ping('TEA1', '203.0.113.2', {count: 1}).success, true);
        assert.equal(school.ping('STU1', '203.0.113.2', {count: 1}).success, true);
        assert.equal(school.httpGet('TEA1', '10.0.30.50').status, 200);
    });

    it('has a title and a description for every preset', () => {
        for (const key of Object.keys(NETLAB_PRESETS)) {
            assert.notEqual(getPresetTitle(key), `preset_${key}_title`, `title ${key}`);
            assert.notEqual(getPresetDescription(key), `preset_${key}_desc`, `description ${key}`);
            assert.equal(NETLAB_PRESETS[key].title, undefined, `no text in the preset ${key}`);
        }
        assert.equal(getPresetTitle('basic_lan'), 'Basic LAN (Switch + 3 PCs)');
    });
});
