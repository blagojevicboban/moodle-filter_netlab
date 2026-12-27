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
 * More IOS EXEC commands: `show ip protocols`, `show ip ospf [interface]`, `show interfaces trunk|status`, `show clock`,
 * `show flash:`, `show controllers`, `show inventory`, `show logging`, `show users`, `show ip dhcp binding|pool`,
 * `show ip cef`, `show debugging`, `debug`, `undebug` and `clear counters`.
 *
 * @module     filter_netlab/cli/ios_show-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable complexity */
import {DEBUG_FLAGS, clockText, counters} from '../engine/diagnostics-lazy';
import {canonicalInterfaceName} from '../engine/device-lazy';
import {formatCiscoMac, subnetInfo} from '../engine/ip-lazy';
import {getInterfaceOspfArea, ospfInterfaceCost} from '../engine/protocols/ospf-lazy';

const is = (token, keyword) => Boolean(token) && keyword.startsWith(token.toLowerCase());

/**
 * Short interface name as Cisco prints it in tables (`Fa0/1`, `Gi0/0`, `Se0/0/0`).
 *
 * @param {string} name
 * @returns {string}
 */
function shortName(name) {
    return name.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi').replace('Serial', 'Se');
}

/**
 * Compress a sorted list of VLAN ids into `1-4,10`.
 *
 * @param {number[]} ids
 * @returns {string}
 */
function vlanRanges(ids) {
    const out = [];
    let i = 0;
    while (i < ids.length) {
        let j = i;
        while (j + 1 < ids.length && ids[j + 1] === ids[j] + 1) {
            j++;
        }
        out.push(j > i ? `${ids[i]}-${ids[j]}` : String(ids[i]));
        i = j + 1;
    }
    return out.join(',') || 'none';
}

/**
 * `show ip protocols`.
 *
 * @param {object} session
 * @returns {string}
 */
function showProtocols(session) {
    const dev = session.device;
    const lines = [];
    if (dev.ospf) {
        const o = dev.ospf;
        const areas = [...new Set((o.networks || []).map((n) => Number(n.area ?? 0)))];
        const nonNormal = (kind) => Object.values(o.areaTypes || {}).filter((t) => t === kind).length;
        lines.push(`Routing Protocol is "ospf ${o.processId ?? 1}"`,
            '  Outgoing update filter list for all interfaces is not set',
            '  Incoming update filter list for all interfaces is not set',
            `  Router ID ${o.effectiveRouterId || o.routerId || dev.id}`,
            `  Number of areas in this router is ${areas.length}. ${areas.length - nonNormal('stub') - nonNormal('nssa')} normal `
            + `${nonNormal('stub')} stub ${nonNormal('nssa')} nssa`,
            `  Maximum path: ${o.maximumPaths || 4}`,
            '  Routing for Networks:');
        for (const n of (o.networks || [])) {
            lines.push(`    ${n.network} ${n.wildcard} area ${n.area}`);
        }
        if ((o.passiveInterfaces || []).length) {
            lines.push('  Passive Interface(s):', ...o.passiveInterfaces.map((p) => `    ${p}`));
        }
        lines.push('  Routing Information Sources:', '    Gateway         Distance      Last Update');
        for (const n of (dev.ospfNeighbors || [])) {
            lines.push(`    ${n.neighborId.padEnd(16)}${String(o.distance || 110).padEnd(14)}00:00:10`);
        }
        lines.push(`  Distance: (default is ${o.distance || 110})`, '');
    }
    if (dev.eigrp) {
        const e = dev.eigrp;
        lines.push(`Routing Protocol is "eigrp ${e.asNumber}"`,
            '  Outgoing update filter list for all interfaces is not set',
            '  Incoming update filter list for all interfaces is not set',
            '  Default networks flagged in outgoing updates',
            '  Default networks accepted from incoming updates',
            `  EIGRP-IPv4 Protocol for AS(${e.asNumber})`,
            '    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0',
            `    Maximum path: ${e.maximumPaths || 4}`,
            `    Maximum hopcount 100`,
            `    Maximum metric variance ${e.variance || 1}`,
            '  Automatic Summarization: ' + (e.autoSummary === false ? 'disabled' : 'enabled'),
            '  Routing for Networks:');
        for (const n of (e.networks || [])) {
            lines.push(`    ${n.network || n}${n.wildcard ? ` ${n.wildcard}` : ''}`);
        }
        lines.push('  Routing Information Sources:', '    Gateway         Distance      Last Update');
        for (const n of (dev.eigrpNeighbors || [])) {
            lines.push(`    ${String(n.address).padEnd(16)}${'90'.padEnd(14)}00:00:10`);
        }
        lines.push('  Distance: internal 90 external 170', '');
    }
    if (dev.rip) {
        const summary = dev.rip.autoSummary === false || dev.rip.version === 2;
        lines.push('Routing Protocol is "rip"',
            '  Outgoing update filter list for all interfaces is not set',
            '  Sending updates every 30 seconds, next due in 12 seconds',
            `  Default version control: send version ${dev.rip.version ?? 2}, receive version ${dev.rip.version ?? 2}`,
            `  Automatic network summarization is ${summary ? 'not in effect' : 'in effect'}`,
            '  Routing for Networks:', ...(dev.rip.networks || []).map((n) => `    ${n}`),
            '  Distance: (default is 120)', '');
    }
    if (dev.bgp) {
        lines.push(`Routing Protocol is "bgp ${dev.bgp.asNumber}"`, '  Routing Information Sources:',
            '    Gateway         Distance      Last Update');
        for (const p of (dev.bgpPeers || [])) {
            lines.push(`    ${String(p.neighborIp).padEnd(16)}${'20'.padEnd(14)}00:00:10`);
        }
        lines.push('  Distance: external 20 internal 200 local 200', '');
    }
    return lines.length ? lines.join('\n').trimEnd() : '';
}

/**
 * `show ip ospf` and `show ip ospf interface`.
 *
 * @param {object} session
 * @param {string[]} args tokens after `ospf`
 * @returns {string}
 */
function showOspf(session, args) {
    const dev = session.device;
    const o = dev.ospf;
    if (!o) {
        return '';
    }
    const rid = o.effectiveRouterId || o.routerId || dev.id;
    const refBw = o.referenceBandwidth ?? 100;
    if (is(args[0], 'interface')) {
        const brief = is(args[1], 'brief');
        const lines = brief ? ['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C'] : [];
        for (const iface of dev.interfaces.values()) {
            const area = getInterfaceOspfArea(dev, iface);
            if (area === null) {
                continue;
            }
            const cost = ospfInterfaceCost(iface, refBw);
            const up = session.sim.isLinkUp(dev, iface);
            const nbrs = (dev.ospfNeighbors || []).filter((n) => n.iface === iface.name);
            const role = nbrs[0]?.role || (nbrs.length ? 'BDR' : 'DR');
            if (brief) {
                const address = `${iface.ip}/${iface.prefix}`;
                lines.push(`${shortName(iface.name).padEnd(13)}${String(o.processId ?? 1).padEnd(6)}${String(area).padEnd(16)}`
                    + `${address.padEnd(19)}${String(cost).padEnd(6)}${(up ? role : 'DOWN').padEnd(6)}`
                    + `${nbrs.length}/${nbrs.length}`);
                continue;
            }
            const hello = iface.ospfHello || 10;
            const dead = iface.ospfDead || hello * 4;
            lines.push(`${iface.name} is ${up ? 'up' : 'down'}, line protocol is ${up ? 'up' : 'down'}`,
                `  Internet Address ${iface.ip}/${iface.prefix}, Area ${area}`,
                `  Process ID ${o.processId ?? 1}, Router ID ${rid}, Network Type BROADCAST, Cost: ${cost}`,
                `  Transmit Delay is 1 sec, State ${up ? role : 'DOWN'}, Priority 1`,
                `  Timer intervals configured, Hello ${hello}, Dead ${dead}, Wait ${dead}, Retransmit 5`,
                `  Neighbor Count is ${nbrs.length}, Adjacent neighbor count is ${nbrs.length}`);
            if (new Set((o.passiveInterfaces || []).map((p) => p.toLowerCase())).has(iface.name.toLowerCase())) {
                lines.push('  No Hellos (Passive interface)');
            }
        }
        return lines.join('\n');
    }
    const areas = [...new Set((o.networks || []).map((n) => Number(n.area ?? 0)))].sort((a, b) => a - b);
    const lines = [` Routing Process "ospf ${o.processId ?? 1}" with ID ${rid}`,
        ' Supports only single TOS(TOS0) routes',
        ...(o.isAbr ? [' It is an area border router'] : []),
        ...(o.defaultOriginate ? [' It is an autonomous system boundary router'] : []),
        ` Reference bandwidth unit is ${refBw} mbps`,
        ` Number of areas in this router is ${areas.length}. ${areas.length} normal 0 stub 0 nssa`];
    for (const area of areas) {
        const count = Array.from(dev.interfaces.values()).filter((i) => getInterfaceOspfArea(dev, i) === area).length;
        lines.push(`    Area ${area === 0 ? 'BACKBONE(0)' : area}`, `        Number of interfaces in this area is ${count}`);
    }
    return lines.join('\n');
}

/**
 * `show interfaces trunk`.
 *
 * @param {object} dev
 * @param {object} sim
 * @returns {string}
 */
function showTrunk(dev, sim) {
    const trunks = Array.from(dev.interfaces.values()).filter((i) => i.mode === 'trunk');
    if (!trunks.length) {
        return '';
    }
    const allowed = (i) => (Array.isArray(i.allowedVlans) ? i.allowedVlans.join(',') : '1-4094');
    const vlanIds = Array.from(dev.vlans.keys()).sort((a, b) => a - b);
    const active = (i) => vlanRanges(vlanIds.filter((v) => dev.isVlanAllowedOnTrunk(i, v)));
    const mode = (i) => (i.dtp ? i.dtp : 'on');
    const status = (i) => (sim.isLinkUp(dev, i) && i.linkId ? 'trunking' : 'not-trunking');
    return [
        'Port        Mode         Encapsulation  Status        Native vlan',
        ...trunks.map((i) => `${shortName(i.name).padEnd(12)}${mode(i).padEnd(13)}${'802.1q'.padEnd(15)}`
            + `${status(i).padEnd(14)}${i.nativeVlan || 1}`),
        '', 'Port        Vlans allowed on trunk',
        ...trunks.map((i) => `${shortName(i.name).padEnd(12)}${allowed(i)}`),
        '', 'Port        Vlans allowed and active in management domain',
        ...trunks.map((i) => `${shortName(i.name).padEnd(12)}${active(i)}`),
    ].join('\n');
}

/**
 * `show interfaces status`.
 *
 * @param {object} dev
 * @param {object} sim
 * @returns {string}
 */
function showStatus(dev, sim) {
    const lines = ['Port      Name               Status       Vlan       Duplex  Speed Type'];
    for (const i of dev.interfaces.values()) {
        if (i.isSvi || i.parentInterface || i.isTunnel) {
            continue;
        }
        let status = 'notconnect';
        if (!i.adminUp) {
            status = 'disabled';
        } else if (i.portSecurity?.errDisabled || i.bpduErrDisabled) {
            status = 'err-disabled';
        } else if (i.linkId && sim.isLinkUp(dev, i)) {
            status = 'connected';
        }
        let vlan = String(i.accessVlan);
        if (i.mode === 'trunk' || i.mode === 'routed') {
            vlan = i.mode;
        }
        const auto = (flag, value) => (flag === false ? value : `a-${value}`);
        const type = {fiber: '1000BaseSX', serial: 'Serial'}[i.media] || '10/100BaseTX';
        const name = String(i.description || '').slice(0, 18);
        lines.push(`${shortName(i.name).padEnd(10)}${name.padEnd(19)}${status.padEnd(13)}${vlan.padEnd(11)}`
            + `${auto(i.duplexAuto, i.duplex).padEnd(8)}${auto(i.speedAuto, i.speed).padEnd(6)}${type}`);
    }
    return lines.join('\n');
}

/**
 * Counter lines of `show interfaces`.
 *
 * @param {object} iface
 * @returns {string[]}
 */
export function counterLines(iface) {
    const c = counters(iface);
    return [
        `  Input queue: 0/75/${c.inDrops}/0 (size/max/drops/flushes); Total output drops: 0`,
        `     ${c.inPackets} packets input, ${c.inBytes} bytes, 0 no buffer`,
        '     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored',
        `     ${c.outPackets} packets output, ${c.outBytes} bytes, 0 underruns`,
        '     0 output errors, 0 collisions, 0 interface resets',
    ];
}

/**
 * `show flash:`.
 *
 * @param {object} dev
 * @returns {string}
 */
function showFlash(dev) {
    const image = dev.type === 'router' ? 'c1900-universalk9-mz.SPA.152-4.M1.bin' : 'c2960-lanbasek9-mz.150-2.SE4.bin';
    const size = dev.type === 'router' ? 80561428 : 4414921;
    const total = dev.type === 'router' ? 255744000 : 32514048;
    return ['System flash directory:', 'File  Length   Name/status', `  1   ${String(size).padEnd(9)}${image}`,
        `[${size} bytes used, ${total - size} available, ${total} total]`].join('\n');
}

/**
 * `show controllers [serial N]`.
 *
 * @param {object} dev
 * @param {string[]} args tokens after `controllers`
 * @returns {string}
 */
function showControllers(dev, args) {
    const want = args.length ? canonicalInterfaceName(args.join('')) : null;
    const serial = Array.from(dev.interfaces.values()).filter((i) => i.name.startsWith('Serial') && (!want || i.name === want));
    if (!serial.length) {
        return want ? '% Invalid interface' : 'No serial controllers installed.';
    }
    return serial.map((i) => [`Interface ${i.name}`, 'Hardware is PowerQUICC MPC860',
        i.clockRate ? `DCE V.35, clock rate ${i.clockRate}` : 'DTE V.35 TX and RX clocks detected.'].join('\n')).join('\n');
}

/**
 * `show inventory`.
 *
 * @param {object} dev
 * @returns {string}
 */
function showInventory(dev) {
    const pid = (dev.model || dev.type).toUpperCase();
    const lines = [`NAME: "Chassis", DESCR: "NetLab ${[dev.type, dev.model].filter(Boolean).join(' ')}"`,
        `PID: ${pid}/K9 , VID: V01 , SN: NL${String(dev.id).replace(/\W/g, '').toUpperCase().padEnd(8, '0').slice(0, 8)}`];
    for (const [slot, name] of Object.entries(dev.modules || {})) {
        lines.push('', `NAME: "${name} in slot ${slot}", DESCR: "${name}"`,
            `PID: ${name} , VID: V01 , SN: NLMOD${String(slot).padStart(3, '0')}`);
    }
    return lines.join('\n');
}

/**
 * `show logging`.
 *
 * @param {object} dev
 * @returns {string}
 */
function showLogging(dev) {
    const log = dev.logBuffer || [];
    return ['Syslog logging: enabled (0 messages dropped, 0 messages rate-limited, 0 flushes, 0 overruns)',
        `    Console logging: level debugging, ${log.length} messages logged`,
        `    Buffer logging: level debugging, ${log.length} messages logged`,
        dev.syslogServer ? `    Logging to ${dev.syslogServer}` : '    No active filter modules.',
        '', 'Log Buffer (8192 bytes):', '', ...log].join('\n');
}

/**
 * `show ip dhcp binding|pool`.
 *
 * @param {object} dev
 * @param {string} what
 * @returns {string}
 */
function showDhcp(dev, what) {
    const pools = dev.dhcp?.pools || [];
    if (what === 'binding') {
        const lines = ['Bindings from all pools not associated with VRF:',
            'IP address      Client-ID/              Lease expiration        Type',
            '                Hardware address/'];
        for (const pool of pools) {
            for (const [ip, mac] of Object.entries(pool.leases || {})) {
                lines.push(`${ip.padEnd(16)}${formatCiscoMac(mac).padEnd(24)}${'Infinite'.padEnd(24)}Automatic`);
            }
        }
        return lines.join('\n');
    }
    return pools.map((p) => {
        const info = p.network ? subnetInfo(p.network, p.mask) : null;
        const total = info ? Math.max(0, 2 ** (32 - info.prefix) - 2) : 0;
        const leased = Object.keys(p.leases || {}).length;
        return [`Pool ${p.name} :`, ' Utilization mark (high/low)    : 100 / 0', ' Subnet size (first/next)       : 0 / 0',
            ` Total addresses                : ${total}`, ` Leased addresses               : ${leased}`,
            ` Excluded addresses             : ${(dev.dhcp.excludedAddresses || []).length}`,
            ' Pending event                  : none', ' 1 subnet is currently in the pool :',
            ` ${p.network || '0.0.0.0'}  ${info ? info.firstHost : ''}  - ${info ? info.lastHost : ''}`.trimEnd()].join('\n');
    }).join('\n\n');
}

/**
 * `show ip cef`: the forwarding table taken from the routing table.
 *
 * @param {object} session
 * @returns {string}
 */
function showCef(session) {
    const lines = ['Prefix               Next Hop             Interface'];
    for (const r of session.device.getRoutingTable((d, i) => session.sim.isLinkUp(d, i))) {
        lines.push(`${`${r.network}/${r.prefix}`.padEnd(21)}${(r.nextHop || 'attached').padEnd(21)}${r.iface || ''}`);
    }
    return lines.join('\n');
}

/**
 * Show commands handled here.
 *
 * @param {object} session IosSession
 * @param {string[]} args tokens after `show`
 * @returns {string|null} null when the command is not handled here
 */
export function showExtra(session, args) {
    const dev = session.device;
    const word = (args[0] || '').toLowerCase();
    if (word === 'ip' && is(args[1], 'protocols') && args[1].length >= 2) {
        return showProtocols(session);
    }
    if (word === 'ip' && is(args[1], 'ospf') && (!args[2] || is(args[2], 'interface'))) {
        return showOspf(session, args.slice(2));
    }
    if (word === 'ip' && is(args[1], 'dhcp') && (is(args[2], 'binding') || is(args[2], 'pool'))) {
        return showDhcp(dev, is(args[2], 'binding') ? 'binding' : 'pool');
    }
    if (word === 'ip' && args[1]?.toLowerCase() === 'cef') {
        return showCef(session);
    }
    if (word.length >= 3 && 'interfaces'.startsWith(word) && is(args[1], 'trunk')) {
        return showTrunk(dev, session.sim);
    }
    if (word.length >= 3 && 'interfaces'.startsWith(word) && is(args[1], 'status')) {
        return showStatus(dev, session.sim);
    }
    if (word === 'clock' && !args[1]) {
        return clockText(dev, session.sim.now);
    }
    if (word === 'flash:' || word === 'flash' || word === 'flash0:') {
        return showFlash(dev);
    }
    if (word.length >= 4 && 'controllers'.startsWith(word)) {
        return showControllers(dev, args.slice(1));
    }
    if (word.length >= 3 && 'inventory'.startsWith(word)) {
        return showInventory(dev);
    }
    if (word.length >= 3 && 'logging'.startsWith(word)) {
        return showLogging(dev);
    }
    if (word === 'users') {
        return ['    Line       User       Host(s)              Idle       Location',
            '*  0 con 0                idle                 00:00:00'].join('\n');
    }
    if (word.length >= 3 && 'debugging'.startsWith(word)) {
        return debuggingText(dev);
    }
    return null;
}

/**
 * Text of `show debugging`.
 *
 * @param {object} dev
 * @returns {string}
 */
function debuggingText(dev) {
    const labels = {
        icmp: 'ICMP packet debugging is on', packet: 'IP packet debugging is on', nat: 'IP NAT debugging is on',
        routing: 'IP routing debugging is on', eigrp: 'EIGRP packet debugging is on',
        arp: 'IP ARP debugging is on', 'ospf-adj': 'OSPF adjacency debugging is on',
        'ppp-auth': 'PPP authentication debugging is on',
    };
    const lines = Object.entries(labels).filter(([flag]) => dev.debugFlags?.has(flag)).map(([, text]) => `  ${text}`);
    return lines.length ? ['', ...lines].join('\n') : '';
}

/**
 * `debug ...`, `undebug ...`, `no debug ...` and `clear counters`.
 *
 * @param {object} session
 * @param {string[]} tokens complete command line
 * @returns {string|null} null when the command is not handled here
 */
export function execExtra(session, tokens) {
    const dev = session.device;
    let words = tokens.map((t) => t.toLowerCase());
    let off = false;
    if (words[0] === 'no') {
        off = true;
        words = words.slice(1);
    }
    if (words[0] === 'undebug' || words[0] === 'u') {
        off = true;
        words = ['debug', ...words.slice(1)];
    }
    if (words[0] === 'clear') {
        if (is(words[1], 'counters')) {
            const want = words.length > 2 ? canonicalInterfaceName(tokens.slice(2).join('')) : null;
            for (const iface of dev.interfaces.values()) {
                if (!want || iface.name === want) {
                    iface.counters = undefined;
                }
            }
            return '';
        }
        return null;
    }
    if (!(words[0] && words[0].length >= 3 && 'debug'.startsWith(words[0]))) {
        return null;
    }
    dev.debugFlags = dev.debugFlags || new Set();
    const rest = words.slice(1);
    if (rest[0] === 'all' || (off && rest.length === 0)) {
        if (!off) {
            return '% debug all is not supported; enable single features (icmp, packet, nat, arp, ospf adj)';
        }
        dev.debugFlags.clear();
        return 'All possible debugging has been turned off';
    }
    const path = Object.keys(DEBUG_FLAGS).find((p) => {
        const parts = p.split(' ');
        const matches = (part, i) => is(rest[i], part) && rest[i].length >= Math.min(2, part.length);
        return parts.length <= rest.length && parts.every(matches);
    });
    if (!path) {
        const bad = tokens[tokens.length - rest.length] || tokens[1];
        return rest.length ? `% Invalid input detected at '${bad}'` : '% Incomplete command.';
    }
    const flag = DEBUG_FLAGS[path];
    const label = {
        icmp: 'ICMP packet debugging', packet: 'IP packet debugging', nat: 'IP NAT debugging',
        routing: 'IP routing debugging', eigrp: 'EIGRP packet debugging', arp: 'IP ARP',
        'ospf-adj': 'OSPF adjacency events', 'ppp-auth': 'PPP authentication debugging',
    }[flag];
    if (off) {
        dev.debugFlags.delete(flag);
        return `${label} is off`;
    }
    dev.debugFlags.add(flag);
    return `${label} is on`;
}
