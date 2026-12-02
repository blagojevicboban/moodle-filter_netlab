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
 * Deterministic NetLab Grading Engine for qtype_netlab and self-check exercises.
 *
 * Evaluates a student's topology against weighted assertions (connectivity,
 * troubleshooting, protocol state, VLSM/CIDR subnetting) and computes partial credit.
 *
 * @module     filter_netlab/grader
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable complexity, max-len */
import {ipInSubnet, parseCIDR, subnetInfo, subnetsOverlap} from './engine/ip.js';
import {NetworkSimulator} from './engine/simulator.js';

/**
 * Evaluate a single grading assertion against a converged NetworkSimulator.
 *
 * @param {NetworkSimulator} sim
 * @param {object} test
 * @returns {{passed: boolean, detail: string}}
 */
function evaluateSingleTest(sim, test) {
    switch (test.type) {
        case 'ping': {
            const expect = test.expectSuccess !== false;
            const res = sim.ping(test.src, test.dst, {count: test.count ?? 2});
            const passed = res.success === expect;
            return {
                passed,
                detail: passed
                    ? `Ping ${test.src} -> ${test.dst}: ${res.received}/${res.sent} (${expect ? 'OK' : 'blocked as expected'})`
                    : `Ping ${test.src} -> ${test.dst}: expected ${expect ? 'success' : 'failure'}, got ${res.received}/${res.sent}`,
            };
        }

        case 'ping6': {
            const expect = test.expectSuccess !== false;
            const res = sim.ping6(test.src, test.dst, {count: test.count ?? 2});
            const passed = res.success === expect;
            return {
                passed,
                detail: passed
                    ? `IPv6 Ping ${test.src} -> ${test.dst}: ${res.received}/${res.sent}`
                    : `IPv6 Ping ${test.src} -> ${test.dst}: expected ${expect ? 'success' : 'failure'}`,
            };
        }

        case 'traceroute': {
            const res = sim.traceroute(test.src, test.dst);
            const hopIps = res.hops.map((h) => h.ip).filter(Boolean);
            const required = test.mustPassThrough || [];
            const allHopsPresent = required.every((ip) => hopIps.includes(ip));
            const passed = res.reached && allHopsPresent;
            return {
                passed,
                detail: passed
                    ? `Traceroute ${test.src} -> ${test.dst} passed through [${hopIps.join(' -> ')}]`
                    : `Traceroute ${test.src} -> ${test.dst}: reached=${res.reached}, hops=[${hopIps.join(' -> ')}]`,
            };
        }

        case 'http': {
            const res = sim.httpGet(test.src, test.host, test.path || '/');
            const expectStatus = test.expectStatus ?? 200;
            let passed = expectStatus === 0 ? !res.success : res.status === expectStatus;
            if (passed && test.expectBodyContains && (!res.body || !res.body.includes(test.expectBodyContains))) {
                passed = false;
            }
            return {
                passed,
                detail: passed
                    ? `HTTP ${test.src} -> ${test.host}${test.path || '/'}: status ${res.status}`
                    : `HTTP ${test.src} -> ${test.host}: expected status ${expectStatus}, got ${res.status} (${res.error || 'mismatch'})`,
            };
        }

        case 'dns': {
            const res = sim.dnsLookup(test.src, test.hostname, test.recordType || 'A');
            const passed = res.found && (!test.expectValue || res.value === test.expectValue);
            return {
                passed,
                detail: passed
                    ? `DNS ${test.hostname} -> ${res.value}`
                    : `DNS lookup ${test.hostname} failed (got ${res.value || 'none'})`,
            };
        }

        case 'dhcp': {
            const res = sim.requestDhcp(test.client, test.iface || 'FastEthernet0');
            if (!res.success || !res.lease) {
                return {passed: false, detail: `DHCP request on ${test.client} failed`};
            }
            if (test.expectSubnet) {
                const cidr = parseCIDR(test.expectSubnet);
                const inSub = cidr && ipInSubnet(res.lease.ip, cidr.network, cidr.prefix);
                return {
                    passed: Boolean(inSub),
                    detail: inSub
                        ? `DHCP lease ${res.lease.ip} is in ${test.expectSubnet}`
                        : `DHCP lease ${res.lease.ip} is outside ${test.expectSubnet}`,
                };
            }
            return {passed: true, detail: `DHCP lease acquired: ${res.lease.ip}`};
        }

        case 'interface': {
            const dev = sim.getDevice(test.device);
            const iface = dev?.getInterface(test.iface);
            if (!dev || !iface) {
                return {passed: false, detail: `Interface ${test.device}:${test.iface} not found`};
            }
            const up = sim.isLinkUp(dev, iface);
            if (test.expectUp !== undefined && up !== Boolean(test.expectUp)) {
                return {passed: false, detail: `${test.device}:${iface.name} is ${up ? 'UP' : 'DOWN'} (expected ${test.expectUp ? 'UP' : 'DOWN'})`};
            }
            if (test.expectIp && iface.ip !== test.expectIp) {
                return {passed: false, detail: `${test.device}:${iface.name} IP is ${iface.ip || 'none'} (expected ${test.expectIp})`};
            }
            if (test.expectMask && iface.mask !== test.expectMask) {
                return {passed: false, detail: `${test.device}:${iface.name} mask is ${iface.mask || 'none'} (expected ${test.expectMask})`};
            }
            if (test.expectInSubnet) {
                const cidr = parseCIDR(test.expectInSubnet);
                if (!iface.ip || !cidr || !ipInSubnet(iface.ip, cidr.network, cidr.prefix)) {
                    return {passed: false, detail: `${test.device}:${iface.name} IP ${iface.ip || 'none'} not in ${test.expectInSubnet}`};
                }
            }
            return {passed: true, detail: `${test.device}:${iface.name} verified (${iface.ip || 'L2'}, ${up ? 'UP' : 'DOWN'})`};
        }

        case 'vlan': {
            const dev = sim.getDevice(test.device);
            if (!dev) {
                return {passed: false, detail: `Device ${test.device} not found`};
            }
            if (test.vlanId && !dev.vlans.has(Number(test.vlanId))) {
                return {passed: false, detail: `VLAN ${test.vlanId} does not exist on ${test.device}`};
            }
            if (test.expectPort) {
                const port = dev.getInterface(test.expectPort);
                if (!port) {
                    return {passed: false, detail: `Port ${test.expectPort} not found on ${test.device}`};
                }
                if (test.expectMode && port.mode !== test.expectMode) {
                    return {passed: false, detail: `${test.device}:${port.name} mode is ${port.mode} (expected ${test.expectMode})`};
                }
                if (port.mode === 'access' && test.vlanId && port.accessVlan !== Number(test.vlanId)) {
                    return {passed: false, detail: `${test.device}:${port.name} is in VLAN ${port.accessVlan} (expected ${test.vlanId})`};
                }
            }
            return {passed: true, detail: `VLAN ${test.vlanId || ''} verified on ${test.device}`};
        }

        case 'ospf_neighbor': {
            const dev = sim.getDevice(test.device);
            const count = dev?.ospfNeighbors?.filter((n) => n.state === 'FULL').length ?? 0;
            const min = test.expectMinNeighbors ?? 1;
            const passed = count >= min;
            return {
                passed,
                detail: `${test.device} has ${count} FULL OSPF neighbor(s) (required >= ${min})`,
            };
        }

        case 'stp_root': {
            const dev = sim.getDevice(test.device);
            const isRoot = Boolean(dev?.stpStatus?.isRoot);
            const expect = test.expectRoot !== false;
            const passed = isRoot === expect;
            return {
                passed,
                detail: `${test.device} STP Root=${isRoot} (expected ${expect})`,
            };
        }

        case 'nat_active': {
            const dev = sim.getDevice(test.device);
            const count = dev?.natTable?.length ?? 0;
            const min = test.minTranslations ?? 1;
            const passed = count >= min;
            return {
                passed,
                detail: `${test.device} has ${count} NAT translation(s) (required >= ${min})`,
            };
        }

        case 'hsrp_active': {
            const dev = sim.getDevice(test.device);
            const iface = dev?.getInterface(test.iface);
            const state = iface?.hsrp?.state || 'none';
            const expectState = test.expectState || 'Active';
            const passed = state === expectState;
            return {passed, detail: `${test.device}:${test.iface} HSRP state=${state} (expected ${expectState})`};
        }

        case 'wifi_associated': {
            const dev = sim.getDevice(test.device);
            const ap = dev?.wireless?.associatedAp || null;
            const passed = test.expectAp ? ap === test.expectAp : Boolean(ap);
            return {passed, detail: `${test.device} Wi-Fi associated AP=${ap || 'none'}`};
        }

        case 'ssh': {
            const res = sim.sshConnect(test.src, test.dst, test.username, test.password);
            const expect = test.expectSuccess !== false;
            const passed = res.success === expect;
            return {passed, detail: passed ? `SSH ${test.src} -> ${test.dst}: OK` : `SSH ${test.src} -> ${test.dst}: ${res.error || 'mismatch'}`};
        }

        case 'bgp_peer': {
            const dev = sim.getDevice(test.device);
            const count = dev?.bgpPeers?.filter((p) => p.state === 'Established').length ?? 0;
            const min = test.expectMinPeers ?? 1;
            return {passed: count >= min, detail: `${test.device} has ${count} Established BGP peer(s) (required >= ${min})`};
        }

        case 'tftp_file': {
            const srv = sim.getDevice(test.server);
            const has = Boolean(srv?.tftp?.files && Object.prototype.hasOwnProperty.call(srv.tftp.files, test.filename));
            return {passed: has, detail: `TFTP ${test.server} file '${test.filename}': ${has ? 'present' : 'missing'}`};
        }

        case 'sniffer_captured': {
            const snf = sim.getDevice(test.device);
            const count = snf?.capturedPackets?.length ?? 0;
            const min = test.minPackets ?? 1;
            return {passed: count >= min, detail: `Sniffer ${test.device} captured ${count} packet(s) (required >= ${min})`};
        }

        case 'vlsm': {
            const parent = parseCIDR(test.parentCidr);
            if (!parent) {
                return {passed: false, detail: `Invalid parentCidr: ${test.parentCidr}`};
            }
            const assignedCidrs = [];
            for (const req of (test.requirements || [])) {
                const dev = sim.getDevice(req.device);
                const iface = dev?.getInterface(req.iface);
                if (!iface || !iface.ip || !iface.mask) {
                    return {passed: false, detail: `Missing IP/mask on ${req.device}:${req.iface}`};
                }
                const info = subnetInfo(iface.ip, iface.mask);
                if (!info) {
                    return {passed: false, detail: `Invalid IP/mask on ${req.device}:${req.iface}`};
                }
                if (info.networkInt < parent.networkInt || info.broadcastInt > parent.broadcastInt) {
                    return {passed: false, detail: `${req.device}:${iface.name} (${info.network}/${info.prefix}) is outside ${test.parentCidr}`};
                }
                if (req.minHosts && info.hostCount < req.minHosts) {
                    return {passed: false, detail: `${req.device}:${iface.name} subnet /${info.prefix} has ${info.hostCount} hosts (need >= ${req.minHosts})`};
                }
                const cidrStr = `${info.network}/${info.prefix}`;
                for (const prev of assignedCidrs) {
                    if (subnetsOverlap(prev, cidrStr)) {
                        return {passed: false, detail: `VLSM overlap detected between ${prev} and ${cidrStr}`};
                    }
                }
                assignedCidrs.push(cidrStr);
            }
            return {passed: true, detail: `VLSM verified (${assignedCidrs.join(', ')}) inside ${test.parentCidr}`};
        }

        default:
            return {passed: false, detail: `Unknown assertion type: ${test.type}`};
    }
}

/**
 * Grade a student's topology (JSON or NetworkSimulator) against a list of weighted test assertions.
 *
 * @param {object|NetworkSimulator} topologyOrSim
 * @param {Array<object>} tests
 * @returns {{fraction: number, earnedWeight: number, totalWeight: number, passedCount: number, totalCount: number, results: Array<object>}}
 */
export function gradeTopology(topologyOrSim, tests = []) {
    const sim = topologyOrSim instanceof NetworkSimulator
        ? topologyOrSim
        : NetworkSimulator.fromJSON(topologyOrSim);
    sim.converge();

    let totalWeight = 0;
    let earnedWeight = 0;
    let passedCount = 0;
    const results = [];

    for (let i = 0; i < tests.length; i++) {
        const t = tests[i];
        const weight = Number(t.weight ?? 1);
        totalWeight += weight;

        const evalRes = evaluateSingleTest(sim, t);
        if (evalRes.passed) {
            earnedWeight += weight;
            passedCount++;
        }
        results.push({
            id: t.id || `T${i + 1}`,
            label: t.label || `${t.type} check`,
            weight,
            passed: evalRes.passed,
            detail: evalRes.detail,
        });
    }

    const fraction = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 10000) / 10000 : 0;
    return {
        fraction,
        earnedWeight,
        totalWeight,
        passedCount,
        totalCount: tests.length,
        results,
    };
}
