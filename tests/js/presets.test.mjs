import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {NetworkSimulator} from '../../amd/src/engine/simulator.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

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
});
