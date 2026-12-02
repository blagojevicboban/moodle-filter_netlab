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
 * Cisco-like IOS CLI interpreter with modes, command abbreviations, `?` help,
 * `Tab` completion, and full CCNA command coverage.
 *
 * @module     filter_netlab/cli/ios
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable complexity, max-len, quote-props, no-nested-ternary */
import {formatCiscoMac, isValidMask, parseIPv4} from '../engine/ip.js';
import {parseIPv6} from '../engine/ipv6.js';
import {NetworkInterface, canonicalInterfaceName} from '../engine/device.js';
import {generateRunningConfig} from './running_config.js';

const MODE_HELP = {
    user: [
        ['enable', 'Turn on privileged commands'],
        ['ping', 'Send echo messages'],
        ['traceroute', 'Trace route to destination'],
        ['show', 'Show running system information'],
        ['exit', 'Exit from the EXEC'],
    ],
    priv: [
        ['configure', 'Enter configuration mode (configure terminal)'],
        ['show', 'Show running system information'],
        ['ping', 'Send echo messages'],
        ['traceroute', 'Trace route to destination'],
        ['write', 'Write running configuration to memory'],
        ['copy', 'Copy from one file to another (copy running-config startup-config)'],
        ['disable', 'Turn off privileged commands'],
        ['exit', 'Exit from the EXEC'],
    ],
    config: [
        ['hostname', 'Set system network name'],
        ['interface', 'Select an interface to configure'],
        ['vlan', 'Configure VLAN parameters'],
        ['ip', 'Global IP configuration (route, routing, nat, dhcp)'],
        ['ipv6', 'Global IPv6 configuration (unicast-routing, route)'],
        ['router', 'Enable a routing process (router ospf <id>)'],
        ['access-list', 'Add an access list entry'],
        ['spanning-tree', 'Spanning Tree Subsystem (spanning-tree vlan 1 priority <p>)'],
        ['no', 'Negate a command or set its defaults'],
        ['do', 'Run privileged EXEC command'],
        ['exit', 'Exit from configure mode'],
        ['end', 'Exit from configure mode'],
    ],
    'config-if': [
        ['ip', 'Interface IP configuration (address, access-group, nat, helper-address, ospf)'],
        ['ipv6', 'Interface IPv6 configuration (address)'],
        ['shutdown', 'Shutdown the selected interface'],
        ['no', 'Negate a command (no shutdown, no ip address)'],
        ['description', 'Interface specific description'],
        ['encapsulation', 'Set encapsulation type (encapsulation dot1Q <vlan>)'],
        ['switchport', 'Set switching mode characteristics (mode, access, trunk)'],
        ['do', 'Run privileged EXEC command'],
        ['exit', 'Exit from interface configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-router': [
        ['router-id', 'Router-id for this OSPF process'],
        ['network', 'Enable routing on an IP network (network <ip> <wildcard> area <id>)'],
        ['passive-interface', 'Suppress routing updates on an interface'],
        ['do', 'Run privileged EXEC command'],
        ['exit', 'Exit from routing protocol configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-vlan': [
        ['name', 'ASCII name of the VLAN'],
        ['exit', 'Apply changes and exit VLAN mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-dhcp': [
        ['network', 'Network number and mask'],
        ['default-router', 'Default routers'],
        ['dns-server', 'DNS servers'],
        ['exit', 'Exit from DHCP pool configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
};

/**
 * Match a token against a list of full keyword names using Cisco unambiguous prefix matching.
 *
 * @param {string} token
 * @param {string[]} candidates
 * @returns {string|null}
 */
function matchKeyword(token, candidates) {
    if (!token) {
        return null;
    }
    const low = token.toLowerCase();
    const exact = candidates.find((c) => c === low);
    if (exact) {
        return exact;
    }
    const matches = candidates.filter((c) => c.startsWith(low));
    return matches.length === 1 ? matches[0] : null;
}

/**
 * Check if `token` is a prefix of `keyword`.
 *
 * @param {string} token
 * @param {string} keyword
 * @returns {boolean}
 */
function isPrefix(token, keyword) {
    return Boolean(token) && keyword.startsWith(token.toLowerCase());
}

/**
 * Parse an ACL address expression starting at `tokens[idx]`.
 * Supports `any`, `host <ip>`, or `<ip> <wildcard>`.
 *
 * @param {string[]} tokens
 * @param {number} idx
 * @returns {{spec: string|object, nextIdx: number}|null}
 */
function parseAclAddr(tokens, idx) {
    const t = (tokens[idx] || '').toLowerCase();
    if (!t) {
        return null;
    }
    if (t === 'any') {
        return {spec: 'any', nextIdx: idx + 1};
    }
    if (t === 'host' && tokens[idx + 1] && parseIPv4(tokens[idx + 1]) !== null) {
        return {spec: tokens[idx + 1], nextIdx: idx + 2};
    }
    if (parseIPv4(tokens[idx]) !== null) {
        if (tokens[idx + 1] && parseIPv4(tokens[idx + 1]) !== null) {
            return {spec: {ip: tokens[idx], wildcard: tokens[idx + 1]}, nextIdx: idx + 2};
        }
        return {spec: tokens[idx], nextIdx: idx + 1};
    }
    return null;
}

/**
 * Stateful Cisco-like IOS CLI session bound to a simulator and a Router/Switch device.
 */
export class IosSession {
    /**
     * @param {object} sim NetworkSimulator instance
     * @param {object} device Device instance
     */
    constructor(sim, device) {
        this.sim = sim;
        this.device = device;
        this.mode = 'user'; // 'user' | 'priv' | 'config' | 'config-if' | 'config-router' | 'config-vlan' | 'config-dhcp'
        this.currentIface = null;
        this.currentVlan = null;
        this.currentDhcpPool = null;
        this.history = [];
        this.startupConfig = null;
    }

    /**
     * Return the current IOS prompt string.
     *
     * @returns {string}
     */
    getPrompt() {
        const host = this.device.hostname;
        switch (this.mode) {
            case 'user':
                return `${host}>`;
            case 'priv':
                return `${host}#`;
            case 'config':
                return `${host}(config)#`;
            case 'config-if':
                return `${host}(config-if)#`;
            case 'config-router':
                return `${host}(config-router)#`;
            case 'config-vlan':
                return `${host}(config-vlan)#`;
            case 'config-dhcp':
                return `${host}(dhcp-config)#`;
            default:
                return `${host}>`;
        }
    }

    /**
     * Return contextual `?` help for the current mode and partial input.
     *
     * @param {string} [partial='']
     * @returns {string}
     */
    help(partial = '') {
        const list = MODE_HELP[this.mode] || [];
        const prefix = partial.trim().toLowerCase();
        const filtered = prefix ? list.filter(([cmd]) => cmd.startsWith(prefix)) : list;
        if (filtered.length === 0) {
            return '% Unrecognized command';
        }
        return filtered.map(([cmd, desc]) => `  ${cmd.padEnd(20)} ${desc}`).join('\n');
    }

    /**
     * Perform Cisco-style `Tab` completion on the last token of `input`.
     *
     * @param {string} input
     * @returns {string}
     */
    complete(input) {
        const list = (MODE_HELP[this.mode] || []).map(([cmd]) => cmd);
        const trimmed = input.trimStart();
        const tokens = trimmed.split(/\s+/);
        if (tokens.length === 1) {
            const match = matchKeyword(tokens[0], list);
            return match ? `${match} ` : input;
        }
        // Complete common second-word subcommands.
        const first = matchKeyword(tokens[0], list) || tokens[0].toLowerCase();
        if (first === 'configure' && tokens.length === 2 && isPrefix(tokens[1], 'terminal')) {
            return 'configure terminal ';
        }
        if (first === 'show' && tokens.length === 2) {
            const sub = matchKeyword(tokens[1], [
                'running-config', 'ip', 'ipv6', 'arp', 'mac', 'vlan', 'spanning-tree', 'access-lists', 'version',
            ]);
            return sub ? `show ${sub} ` : input;
        }
        return input;
    }

    /**
     * Execute multiple lines of IOS commands (e.g. a startup script or grading test).
     *
     * @param {string} script
     * @returns {string[]} Output lines
     */
    executeBatch(script) {
        const outputs = [];
        for (const rawLine of script.split(/\r?\n/)) {
            const line = rawLine.trim();
            if (!line || line.startsWith('!')) {
                continue;
            }
            const out = this.execute(line);
            if (out) {
                outputs.push(out);
            }
        }
        return outputs;
    }

    /**
     * Execute a single IOS command line and return terminal output.
     *
     * @param {string} rawLine
     * @returns {string}
     */
    execute(rawLine) {
        const line = (rawLine || '').trim();
        if (!line) {
            return '';
        }
        if (line.endsWith('?')) {
            return this.help(line.slice(0, -1));
        }

        this.history.push(line);
        const tokens = line.split(/\s+/);

        // `do <exec-cmd>` allowed from any config* mode.
        if (this.mode.startsWith('config') && tokens[0].toLowerCase() === 'do') {
            return this.execPrivileged(tokens.slice(1));
        }

        if (this.mode === 'user') {
            return this.execUser(tokens);
        }
        if (this.mode === 'priv') {
            return this.execPrivileged(tokens);
        }
        if (this.mode === 'config') {
            return this.execGlobalConfig(tokens);
        }
        if (this.mode === 'config-if') {
            return this.execInterfaceConfig(tokens);
        }
        if (this.mode === 'config-router') {
            return this.execRouterConfig(tokens);
        }
        if (this.mode === 'config-vlan') {
            return this.execVlanConfig(tokens);
        }
        if (this.mode === 'config-dhcp') {
            return this.execDhcpConfig(tokens);
        }
        return '% Invalid mode';
    }

    /**
     * Handle User EXEC (`>`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execUser(tokens) {
        const cmd = matchKeyword(tokens[0], ['enable', 'ping', 'traceroute', 'show', 'exit']);
        if (cmd === 'enable') {
            this.mode = 'priv';
            return '';
        }
        if (cmd === 'show') {
            return this.handleShow(tokens.slice(1));
        }
        if (cmd === 'ping') {
            return this.handlePing(tokens.slice(1));
        }
        if (cmd === 'traceroute') {
            return this.handleTraceroute(tokens.slice(1));
        }
        if (cmd === 'exit') {
            return '';
        }
        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle Privileged EXEC (`#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execPrivileged(tokens) {
        const cmd = matchKeyword(tokens[0], [
            'configure', 'show', 'ping', 'traceroute', 'write', 'copy', 'disable', 'exit',
        ]);
        if (cmd === 'configure') {
            if (!tokens[1] || isPrefix(tokens[1], 'terminal')) {
                this.mode = 'config';
                return 'Enter configuration commands, one per line. End with CNTL/Z.';
            }
            return `% Invalid input detected at '${tokens[1]}'`;
        }
        if (cmd === 'show') {
            return this.handleShow(tokens.slice(1));
        }
        if (cmd === 'ping') {
            return this.handlePing(tokens.slice(1));
        }
        if (cmd === 'traceroute') {
            return this.handleTraceroute(tokens.slice(1));
        }
        if (cmd === 'copy' && isPrefix(tokens[1], 'running-config') && isPrefix(tokens[2], 'tftp') && tokens[3]) {
            const serverIp = tokens[3];
            const filename = tokens[4] || `${this.device.hostname}-confg`;
            const res = this.sim.tftpUpload(this.device.id, serverIp, filename, generateRunningConfig(this.device));
            return res.success
                ? `!\n[OK - copied running-config to tftp://${serverIp}/${filename}]`
                : `%Error opening tftp://${serverIp}/${filename} (${res.error})`;
        }
        if (cmd === 'write' || (cmd === 'copy' && isPrefix(tokens[1], 'running-config') && isPrefix(tokens[2], 'startup-config'))) {
            this.startupConfig = generateRunningConfig(this.device);
            return 'Building configuration...\n[OK]';
        }
        if (cmd === 'disable') {
            this.mode = 'user';
            return '';
        }
        if (cmd === 'exit') {
            this.mode = 'user';
            return '';
        }
        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle Global Configuration (`(config)#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execGlobalConfig(tokens) {
        const negated = tokens[0].toLowerCase() === 'no';
        const args = negated ? tokens.slice(1) : tokens;
        const cmd = matchKeyword(args[0], [
            'hostname', 'interface', 'vlan', 'ip', 'ipv6', 'router', 'access-list', 'spanning-tree',
            'username', 'enable', 'logging', 'exit', 'end',
        ]);

        if (cmd === 'exit' || cmd === 'end') {
            this.mode = 'priv';
            return '';
        }

        if (cmd === 'hostname' && args[1]) {
            this.device.hostname = args[1];
            return '';
        }

        if (cmd === 'username' && args[1] && args[3]) {
            this.device.users[args[1]] = args[3];
            return '';
        }

        if (cmd === 'enable' && isPrefix(args[1], 'secret') && args[2]) {
            this.device.enableSecret = args[2];
            return '';
        }

        if (cmd === 'logging' && (isPrefix(args[1], 'host') || parseIPv4(args[1]) !== null)) {
            const ip = isPrefix(args[1], 'host') ? args[2] : args[1];
            this.device.syslogServer = negated ? null : ip;
            return '';
        }

        if (cmd === 'interface' && args[1]) {
            const rawName = args.slice(1).join('');
            const canon = canonicalInterfaceName(rawName);
            let iface = this.device.getInterface(canon);
            if (!iface) {
                // Allow dynamic creation of subinterfaces (g0/0.10), SVIs (Vlan10), Loopbacks, and Tunnels.
                if (/^(GigabitEthernet|FastEthernet|Serial).+\.\d+$/.test(canon) || /^(Vlan|Loopback|Tunnel)\d+$/.test(canon)) {
                    iface = new NetworkInterface({name: canon, adminUp: true});
                    this.device.interfaces.set(iface.name, iface);
                } else {
                    return `% Invalid interface '${rawName}'`;
                }
            }
            this.currentIface = iface;
            this.mode = 'config-if';
            return '';
        }

        if (cmd === 'vlan' && args[1] && /^\d+$/.test(args[1])) {
            const vid = Number(args[1]);
            if (negated) {
                if (vid !== 1) {
                    this.device.vlans.delete(vid);
                }
                return '';
            }
            if (!this.device.vlans.has(vid)) {
                this.device.vlans.set(vid, {id: vid, name: `VLAN${String(vid).padStart(4, '0')}`});
            }
            this.currentVlan = this.device.vlans.get(vid);
            this.mode = 'config-vlan';
            return '';
        }

        if (cmd === 'spanning-tree') {
            // `spanning-tree vlan 1 priority 4096`
            const prioIdx = args.findIndex((t) => isPrefix(t, 'priority'));
            if (prioIdx >= 0 && args[prioIdx + 1] && /^\d+$/.test(args[prioIdx + 1])) {
                this.device.stpPriority = Number(args[prioIdx + 1]);
                this.sim.converge();
                return '';
            }
            return '% Incomplete spanning-tree command';
        }

        if (cmd === 'router' && isPrefix(args[1], 'ospf') && args[2]) {
            const pid = Number(args[2]) || 1;
            if (negated) {
                this.device.ospf = null;
                this.sim.converge();
                return '';
            }
            if (!this.device.ospf) {
                this.device.ospf = {processId: pid, routerId: null, referenceBandwidth: 100, networks: [], passiveInterfaces: []};
            }
            this.activeRouterProto = 'ospf';
            this.mode = 'config-router';
            return '';
        }

        if (cmd === 'router' && isPrefix(args[1], 'rip')) {
            if (negated) {
                this.device.rip = null;
                this.sim.converge();
                return '';
            }
            if (!this.device.rip) {
                this.device.rip = {version: 2, networks: []};
            }
            this.activeRouterProto = 'rip';
            this.mode = 'config-router';
            return '';
        }

        if (cmd === 'router' && isPrefix(args[1], 'bgp') && args[2]) {
            if (negated) {
                this.device.bgp = null;
                this.sim.converge();
                return '';
            }
            if (!this.device.bgp) {
                this.device.bgp = {asNumber: Number(args[2]), neighbors: [], networks: []};
            }
            this.activeRouterProto = 'bgp';
            this.mode = 'config-router';
            return '';
        }

        if (cmd === 'ip') {
            return this.execGlobalIp(args.slice(1), negated);
        }

        if (cmd === 'ipv6') {
            return this.execGlobalIPv6(args.slice(1), negated);
        }

        if (cmd === 'access-list') {
            return this.execAccessList(args.slice(1), negated);
        }

        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle `ip ...` global config commands (routing, route, nat, dhcp).
     *
     * @param {string[]} args
     * @param {boolean} negated
     * @returns {string}
     */
    execGlobalIp(args, negated) {
        const sub = matchKeyword(args[0], ['routing', 'route', 'nat', 'dhcp', 'ssh']);
        if (sub === 'ssh') {
            this.device.sshEnabled = !negated;
            return '';
        }
        if (sub === 'routing') {
            this.device.ipRouting = !negated;
            return '';
        }

        if (sub === 'route' && args.length >= 4) {
            const [net, mask, target] = [args[1], args[2], args[3]];
            if (parseIPv4(net) === null || !isValidMask(mask)) {
                return '% Invalid network or subnet mask';
            }
            const isNextHopIp = parseIPv4(target) !== null;
            if (negated) {
                this.device.removeStaticRoute(net, mask, isNextHopIp ? target : null);
            } else {
                this.device.addStaticRoute(net, mask, isNextHopIp ? target : null, isNextHopIp ? null : target);
            }
            return '';
        }

        if (sub === 'nat' && isPrefix(args[1], 'inside') && isPrefix(args[2], 'source')) {
            if (!this.device.nat) {
                this.device.nat = {staticRules: [], overloadRules: []};
            }
            if (isPrefix(args[3], 'static') && args[4] && args[5]) {
                this.device.nat.staticRules.push({insideLocal: args[4], insideGlobal: args[5]});
                return '';
            }
            if (isPrefix(args[3], 'list') && args[4] && isPrefix(args[5], 'interface') && args[6]) {
                const overload = args.some((t) => isPrefix(t, 'overload'));
                this.device.nat.overloadRules.push({
                    aclId: String(args[4]),
                    interface: canonicalInterfaceName(args[6]),
                    overload,
                });
                return '';
            }
            return '% Incomplete ip nat command';
        }

        if (sub === 'dhcp') {
            if (!this.device.dhcp) {
                this.device.dhcp = {enabled: true, excludedAddresses: [], pools: []};
            }
            if (isPrefix(args[1], 'excluded-address') && args[2]) {
                this.device.dhcp.excludedAddresses.push(args[2]);
                return '';
            }
            if (isPrefix(args[1], 'pool') && args[2]) {
                let pool = this.device.dhcp.pools.find((p) => p.name === args[2]);
                if (!pool) {
                    pool = {name: args[2], network: null, mask: null, defaultRouter: null, dnsServer: null, leases: {}};
                    this.device.dhcp.pools.push(pool);
                }
                this.currentDhcpPool = pool;
                this.mode = 'config-dhcp';
                return '';
            }
        }

        return `% Invalid input detected at '${args[0] || ''}'`;
    }

    /**
     * Handle `ipv6 ...` global config commands.
     *
     * @param {string[]} args
     * @param {boolean} negated
     * @returns {string}
     */
    execGlobalIPv6(args, negated) {
        const sub = matchKeyword(args[0], ['unicast-routing', 'route']);
        if (sub === 'unicast-routing') {
            this.device.ipv6Routing = !negated;
            return '';
        }
        if (sub === 'route' && args[1] && args[2]) {
            const isNextHop = parseIPv6(args[2]) !== null;
            this.device.addIPv6StaticRoute(args[1], null, isNextHop ? args[2] : null, isNextHop ? null : args[2]);
            return '';
        }
        return `% Invalid input detected at '${args[0] || ''}'`;
    }

    /**
     * Handle `access-list <1-199> permit|deny ...`.
     *
     * @param {string[]} args
     * @param {boolean} negated
     * @returns {string}
     */
    execAccessList(args, negated) {
        const aclId = args[0];
        if (!aclId) {
            return '% Incomplete access-list command';
        }
        if (negated) {
            this.device.acls.delete(String(aclId));
            return '';
        }
        const num = Number(aclId);
        const type = num >= 100 ? 'extended' : 'standard';
        const action = matchKeyword(args[1], ['permit', 'deny']);
        if (!action) {
            return `% Invalid action '${args[1] || ''}'`;
        }

        if (type === 'standard') {
            const srcRes = parseAclAddr(args, 2);
            if (!srcRes) {
                return '% Invalid source address in standard ACL';
            }
            this.device.addAclRule(aclId, 'standard', {action, src: srcRes.spec});
            return '';
        }

        // Extended ACL: `access-list 100 deny tcp any host 10.0.2.50 eq 80`
        const proto = matchKeyword(args[2], ['ip', 'icmp', 'tcp', 'udp']);
        if (!proto) {
            return `% Invalid protocol '${args[2] || ''}'`;
        }
        const srcRes = parseAclAddr(args, 3);
        if (!srcRes) {
            return '% Invalid source address in extended ACL';
        }
        const dstRes = parseAclAddr(args, srcRes.nextIdx);
        if (!dstRes) {
            return '% Invalid destination address in extended ACL';
        }
        let dstPort = null;
        let idx = dstRes.nextIdx;
        if (args[idx] && ['eq', 'neq', 'gt', 'lt'].includes(args[idx].toLowerCase()) && args[idx + 1]) {
            const portToken = args[idx + 1].toLowerCase();
            const wellKnown = {www: 80, http: 80, https: 443, domain: 53, dns: 53, ssh: 22, telnet: 23};
            const portNum = wellKnown[portToken] ?? Number(portToken);
            dstPort = {op: args[idx].toLowerCase(), port: portNum};
            idx += 2;
        }
        const established = args.slice(idx).some((t) => isPrefix(t, 'established'));
        this.device.addAclRule(aclId, 'extended', {
            action,
            protocol: proto,
            src: srcRes.spec,
            dst: dstRes.spec,
            dstPort,
            established,
        });
        return '';
    }

    /**
     * Handle Interface Configuration (`(config-if)#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execInterfaceConfig(tokens) {
        const iface = this.currentIface;
        const negated = tokens[0].toLowerCase() === 'no';
        const args = negated ? tokens.slice(1) : tokens;
        const cmd = matchKeyword(args[0], [
            'ip', 'ipv6', 'shutdown', 'description', 'encapsulation', 'switchport',
            'standby', 'channel-group', 'tunnel', 'interface', 'router', 'vlan', 'exit', 'end',
        ]);

        // Cisco IOS allows jumping directly from (config-if)# to another interface, router, or vlan.
        if (cmd === 'interface' || cmd === 'router' || cmd === 'vlan') {
            this.currentIface = null;
            this.mode = 'config';
            return this.execGlobalConfig(tokens);
        }

        if (cmd === 'exit') {
            this.currentIface = null;
            this.mode = 'config';
            return '';
        }
        if (cmd === 'end') {
            this.currentIface = null;
            this.mode = 'priv';
            return '';
        }

        if (cmd === 'shutdown') {
            iface.adminUp = negated;
            if (negated && iface.portSecurity) {
                iface.portSecurity.errDisabled = false;
            }
            this.sim.converge();
            return `%LINK-5-CHANGED: Interface ${iface.name}, changed state to ${iface.adminUp ? 'up' : 'administratively down'}`;
        }

        if (cmd === 'standby' && args[1]) {
            const grp = Number(args[1]) || 1;
            if (!iface.hsrp) {
                iface.hsrp = {group: grp, virtualIp: null, priority: 100, preempt: false, state: 'Init', virtualMac: null};
            }
            iface.hsrp.group = grp;
            if (isPrefix(args[2], 'ip') && args[3]) {
                iface.hsrp.virtualIp = args[3];
            } else if (isPrefix(args[2], 'priority') && args[3]) {
                iface.hsrp.priority = Number(args[3]) || 100;
            } else if (isPrefix(args[2], 'preempt')) {
                iface.hsrp.preempt = !negated;
            }
            this.sim.converge();
            return '';
        }

        if (cmd === 'channel-group' && args[1]) {
            iface.channelGroup = negated ? null : (Number(args[1]) || 1);
            this.sim.converge();
            return '';
        }

        if (cmd === 'tunnel' && args[1] && args[2]) {
            if (isPrefix(args[1], 'source')) {
                iface.tunnelSource = parseIPv4(args[2]) !== null ? args[2] : canonicalInterfaceName(args[2]);
                return '';
            }
            if (isPrefix(args[1], 'destination')) {
                iface.tunnelDestination = args[2];
                return '';
            }
        }

        if (cmd === 'description') {
            iface.description = negated ? '' : args.slice(1).join(' ');
            return '';
        }

        if (cmd === 'encapsulation' && isPrefix(args[1], 'dot1q') && args[2]) {
            iface.encapsulationVlan = Number(args[2]);
            return '';
        }

        if (cmd === 'ip') {
            const sub = matchKeyword(args[1], ['address', 'access-group', 'nat', 'helper-address', 'ospf']);
            if (sub === 'address') {
                if (negated) {
                    iface.setIPv4(null);
                    this.sim.converge();
                    return '';
                }
                if (!args[2] || !args[3] || parseIPv4(args[2]) === null || !isValidMask(args[3])) {
                    return '% Invalid IP address or subnet mask';
                }
                iface.setIPv4(args[2], args[3]);
                this.sim.converge();
                return '';
            }
            if (sub === 'access-group' && args[2] && args[3]) {
                const dir = args[3].toLowerCase();
                if (dir === 'in') {
                    iface.aclIn = negated ? null : String(args[2]);
                    return '';
                }
                if (dir === 'out') {
                    iface.aclOut = negated ? null : String(args[2]);
                    return '';
                }
            }
            if (sub === 'nat' && args[2]) {
                const dir = matchKeyword(args[2], ['inside', 'outside']);
                if (dir) {
                    iface.natDirection = negated ? null : dir;
                    return '';
                }
            }
            if (sub === 'helper-address' && args[2]) {
                iface.helperAddress = negated ? null : args[2];
                return '';
            }
            if (sub === 'ospf' && isPrefix(args[2], 'cost') && args[3]) {
                iface.ospfCost = negated ? null : Number(args[3]);
                this.sim.converge();
                return '';
            }
        }

        if (cmd === 'ipv6' && isPrefix(args[1], 'address')) {
            if (negated) {
                iface.setIPv6(null);
                return '';
            }
            if (args[2]) {
                iface.setIPv6(args[2]);
                return '';
            }
        }

        if (cmd === 'switchport') {
            const sub = matchKeyword(args[1], ['mode', 'access', 'trunk', 'port-security']);
            if (sub === 'port-security') {
                if (!iface.portSecurity) {
                    iface.portSecurity = {
                        enabled: true, maximum: 1, sticky: false, violation: 'shutdown',
                        allowedMacs: [], errDisabled: false, violationCount: 0,
                    };
                }
                if (negated && !args[2]) {
                    iface.portSecurity.enabled = false;
                    return '';
                }
                iface.portSecurity.enabled = true;
                if (isPrefix(args[2], 'maximum') && args[3]) {
                    iface.portSecurity.maximum = Number(args[3]) || 1;
                } else if (isPrefix(args[2], 'mac-address') && isPrefix(args[3], 'sticky')) {
                    iface.portSecurity.sticky = true;
                } else if (isPrefix(args[2], 'violation') && args[3]) {
                    iface.portSecurity.violation = args[3].toLowerCase();
                }
                return '';
            }
            if (sub === 'mode' && args[2]) {
                const mode = matchKeyword(args[2], ['access', 'trunk']);
                if (mode) {
                    iface.mode = mode;
                    return '';
                }
            }
            if (sub === 'access' && isPrefix(args[2], 'vlan') && args[3]) {
                const vid = Number(args[3]);
                iface.mode = 'access';
                iface.accessVlan = vid;
                if (!this.device.vlans.has(vid)) {
                    this.device.vlans.set(vid, {id: vid, name: `VLAN${String(vid).padStart(4, '0')}`});
                }
                return '';
            }
            if (sub === 'trunk') {
                if (isPrefix(args[2], 'native') && isPrefix(args[3], 'vlan') && args[4]) {
                    iface.nativeVlan = Number(args[4]);
                    return '';
                }
                if (isPrefix(args[2], 'allowed') && isPrefix(args[3], 'vlan') && args[4]) {
                    iface.allowedVlans = args[4].toLowerCase() === 'all'
                        ? 'all'
                        : args[4].split(',').map(Number).filter((n) => !Number.isNaN(n));
                    return '';
                }
            }
        }

        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle Router OSPF (`(config-router)#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execRouterConfig(tokens) {
        const cmd = matchKeyword(tokens[0], [
            'router-id', 'network', 'passive-interface', 'version', 'neighbor', 'interface', 'exit', 'end',
        ]);
        if (cmd === 'interface') {
            this.mode = 'config';
            return this.execGlobalConfig(tokens);
        }
        if (cmd === 'exit') {
            this.mode = 'config';
            return '';
        }
        if (cmd === 'end') {
            this.mode = 'priv';
            return '';
        }
        if (this.activeRouterProto === 'rip') {
            if (cmd === 'version' && tokens[1]) {
                this.device.rip.version = Number(tokens[1]) || 2;
                return '';
            }
            if (cmd === 'network' && tokens[1]) {
                this.device.rip.networks.push(tokens[1]);
                this.sim.converge();
                return '';
            }
        }
        if (this.activeRouterProto === 'bgp') {
            if (cmd === 'neighbor' && tokens[1] && isPrefix(tokens[2], 'remote-as') && tokens[3]) {
                this.device.bgp.neighbors.push({ip: tokens[1], remoteAs: Number(tokens[3])});
                this.sim.converge();
                return '';
            }
            if (cmd === 'network' && tokens[1]) {
                const mask = isPrefix(tokens[2], 'mask') && tokens[3] ? tokens[3] : '255.255.255.0';
                this.device.bgp.networks.push({network: tokens[1], mask});
                this.sim.converge();
                return '';
            }
        }
        if (cmd === 'router-id' && tokens[1] && parseIPv4(tokens[1]) !== null) {
            this.device.ospf.routerId = tokens[1];
            this.sim.converge();
            return '';
        }
        if (cmd === 'network' && tokens.length >= 5 && isPrefix(tokens[3], 'area')) {
            this.device.ospf.networks.push({
                network: tokens[1],
                wildcard: tokens[2],
                area: Number(tokens[4]),
            });
            this.sim.converge();
            return '';
        }
        if (cmd === 'passive-interface' && tokens[1]) {
            this.device.ospf.passiveInterfaces.push(canonicalInterfaceName(tokens[1]));
            this.sim.converge();
            return '';
        }
        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle VLAN (`(config-vlan)#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execVlanConfig(tokens) {
        const cmd = matchKeyword(tokens[0], ['name', 'exit', 'end']);
        if (cmd === 'name' && tokens[1] && this.currentVlan) {
            this.currentVlan.name = tokens[1];
            return '';
        }
        if (cmd === 'exit') {
            this.currentVlan = null;
            this.mode = 'config';
            return '';
        }
        if (cmd === 'end') {
            this.currentVlan = null;
            this.mode = 'priv';
            return '';
        }
        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle DHCP pool (`(dhcp-config)#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execDhcpConfig(tokens) {
        const cmd = matchKeyword(tokens[0], ['network', 'default-router', 'dns-server', 'exit', 'end']);
        if (cmd === 'exit') {
            this.currentDhcpPool = null;
            this.mode = 'config';
            return '';
        }
        if (cmd === 'end') {
            this.currentDhcpPool = null;
            this.mode = 'priv';
            return '';
        }
        if (cmd === 'network' && tokens[1] && tokens[2] && this.currentDhcpPool) {
            this.currentDhcpPool.network = tokens[1];
            this.currentDhcpPool.mask = tokens[2];
            return '';
        }
        if (cmd === 'default-router' && tokens[1] && this.currentDhcpPool) {
            this.currentDhcpPool.defaultRouter = tokens[1];
            return '';
        }
        if (cmd === 'dns-server' && tokens[1] && this.currentDhcpPool) {
            this.currentDhcpPool.dnsServer = tokens[1];
            return '';
        }
        return `% Invalid input detected at '${tokens[0]}'`;
    }

    /**
     * Handle `show ...` commands.
     *
     * @param {string[]} args
     * @returns {string}
     */
    handleShow(args) {
        const sub = matchKeyword(args[0], [
            'running-config', 'ip', 'ipv6', 'arp', 'mac', 'vlan', 'spanning-tree',
            'access-lists', 'standby', 'port-security', 'etherchannel', 'version',
        ]);

        if (sub === 'standby') {
            const lines = ['Interface            Grp  Pri  State    Virtual IP'];
            for (const iface of this.device.interfaces.values()) {
                if (iface.hsrp?.virtualIp) {
                    lines.push(
                        `${iface.name.padEnd(21)}${String(iface.hsrp.group).padEnd(5)}`
                        + `${String(iface.hsrp.priority).padEnd(5)}${String(iface.hsrp.state).padEnd(9)}${iface.hsrp.virtualIp}`
                    );
                }
            }
            return lines.join('\n');
        }

        if (sub === 'port-security') {
            const lines = ['Secure Port          MaxAddr  CurrAddr  Violations  Action     Status'];
            for (const iface of this.device.interfaces.values()) {
                if (iface.portSecurity?.enabled) {
                    const ps = iface.portSecurity;
                    const st = ps.errDisabled ? 'err-disabled' : 'secure-up';
                    lines.push(
                        `${iface.name.padEnd(21)}${String(ps.maximum).padEnd(9)}`
                        + `${String(ps.allowedMacs.length).padEnd(10)}${String(ps.violationCount).padEnd(12)}`
                        + `${ps.violation.padEnd(11)}${st}`
                    );
                }
            }
            return lines.join('\n');
        }

        if (sub === 'etherchannel') {
            const groups = new Map();
            for (const iface of this.device.interfaces.values()) {
                if (iface.channelGroup) {
                    const list = groups.get(iface.channelGroup) || [];
                    list.push(iface.name);
                    groups.set(iface.channelGroup, list);
                }
            }
            const lines = ['Group  Port-channel  Protocol  Ports'];
            for (const [grp, ports] of groups.entries()) {
                lines.push(`${String(grp).padEnd(7)}${`Po${grp}(SU)`.padEnd(14)}LACP      ${ports.join(', ')}`);
            }
            return lines.join('\n');
        }

        if (sub === 'running-config') {
            return generateRunningConfig(this.device);
        }

        if (sub === 'version') {
            return `NetLab NOS (Network OS), Device ${this.device.hostname} (${this.device.type.toUpperCase()}), Version 1.0`;
        }

        if (sub === 'ip') {
            const sub2 = matchKeyword(args[1], ['interface', 'route', 'ospf', 'bgp', 'nat', 'arp']);
            if (sub2 === 'bgp') {
                const lines = ['BGP table (AS ' + (this.device.bgp?.asNumber || '-') + ')', 'Neighbor        AS      State'];
                for (const p of (this.device.bgpPeers || [])) {
                    lines.push(`${p.neighborIp.padEnd(16)}${String(p.remoteAs).padEnd(8)}${p.state}`);
                }
                return lines.join('\n');
            }
            if (sub2 === 'interface') {
                const lines = ['Interface                  IP-Address      OK? Status                Protocol'];
                for (const iface of this.device.interfaces.values()) {
                    const up = this.sim.isLinkUp(this.device, iface);
                    const status = !iface.adminUp ? 'administratively down' : (up ? 'up' : 'down');
                    const proto = up ? 'up' : 'down';
                    lines.push(`${iface.name.padEnd(27)}${(iface.ip || 'unassigned').padEnd(16)}YES ${status.padEnd(22)}${proto}`);
                }
                return lines.join('\n');
            }
            if (sub2 === 'route') {
                const routes = this.device.getRoutingTable((d, i) => this.sim.isLinkUp(d, i));
                const lines = ['Codes: C - connected, S - static, O - OSPF', ''];
                for (const r of routes) {
                    if (r.type === 'C') {
                        lines.push(`C    ${r.network}/${r.prefix} is directly connected, ${r.iface}`);
                    } else {
                        const via = r.nextHop ? `via ${r.nextHop}` : `is directly connected, ${r.iface}`;
                        lines.push(`${r.type.padEnd(5)}${r.network}/${r.prefix} [${r.ad}/${r.metric}] ${via}`);
                    }
                }
                return lines.join('\n');
            }
            if (sub2 === 'ospf' && isPrefix(args[2], 'neighbor')) {
                const lines = ['Neighbor ID     State     Address         Interface'];
                for (const n of (this.device.ospfNeighbors || [])) {
                    lines.push(`${n.neighborId.padEnd(16)}${n.state.padEnd(10)}${n.address.padEnd(16)}${n.iface}`);
                }
                return lines.join('\n');
            }
            if (sub2 === 'nat' && isPrefix(args[2], 'translations')) {
                const lines = ['Pro Inside global      Inside local       Outside local      Outside global'];
                for (const e of (this.device.natTable || [])) {
                    lines.push(
                        `${e.protocol.padEnd(4)}`
                        + `${`${e.insideGlobal}:${e.globalPort}`.padEnd(19)}`
                        + `${`${e.insideLocal}:${e.localPort}`.padEnd(19)}`
                        + `${e.outsideLocal.padEnd(19)}${e.outsideGlobal}`
                    );
                }
                return lines.join('\n');
            }
            if (sub2 === 'arp') {
                return this.formatArp();
            }
        }

        if (sub === 'arp') {
            return this.formatArp();
        }

        if (sub === 'mac') {
            const lines = ['Vlan    Mac Address       Type        Ports', '----    -----------       --------    -----'];
            for (const entry of this.device.macTable.values()) {
                lines.push(`${String(entry.vlan).padEnd(8)}${formatCiscoMac(entry.mac).padEnd(18)}DYNAMIC     ${entry.iface}`);
            }
            return lines.join('\n');
        }

        if (sub === 'vlan') {
            const lines = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
            for (const v of this.device.vlans.values()) {
                const ports = Array.from(this.device.interfaces.values())
                    .filter((i) => i.mode === 'access' && i.accessVlan === v.id)
                    .map((i) => i.name.replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi'));
                lines.push(`${String(v.id).padEnd(5)}${v.name.padEnd(33)}active    ${ports.join(', ')}`);
            }
            return lines.join('\n');
        }

        if (sub === 'spanning-tree') {
            const st = this.device.stpStatus;
            if (!st) {
                return 'Spanning tree not converged yet.';
            }
            const lines = [
                'VLAN0001',
                `  Root ID    Priority ${st.rootBridgeId.priority}, Address ${formatCiscoMac(st.rootBridgeId.mac)}${st.isRoot ? ' (This bridge is the root)' : ''}`,
                `  Bridge ID  Priority ${st.bridgeId.priority}, Address ${formatCiscoMac(st.bridgeId.mac)}`,
                '',
                'Interface           Role Sts  Cost',
            ];
            for (const iface of this.device.interfaces.values()) {
                if (iface.linkId && this.sim.isLinkUp(this.device, iface)) {
                    const role = (iface.stpRole || 'designated').slice(0, 4).toUpperCase();
                    const sts = iface.stpState === 'blocking' ? 'BLK' : 'FWD';
                    lines.push(`${iface.name.padEnd(20)}${role.padEnd(5)}${sts}`);
                }
            }
            return lines.join('\n');
        }

        if (sub === 'access-lists') {
            const lines = [];
            for (const acl of this.device.acls.values()) {
                lines.push(`${acl.type === 'extended' ? 'Extended' : 'Standard'} IP access list ${acl.id}`);
                acl.rules.forEach((r, idx) => {
                    lines.push(`    ${(idx + 1) * 10} ${r.action} ${r.protocol || 'ip'} (${r.hits || 0} matches)`);
                });
            }
            return lines.join('\n') || 'No access lists configured.';
        }

        return `% Invalid show command: '${args.join(' ')}'`;
    }

    /**
     * Format ARP table in Cisco IOS style.
     *
     * @returns {string}
     */
    formatArp() {
        const lines = ['Protocol  Address          Hardware Addr   Interface'];
        for (const [ip, entry] of this.device.arpTable.entries()) {
            lines.push(`Internet  ${ip.padEnd(17)}${formatCiscoMac(entry.mac).padEnd(16)}${entry.iface}`);
        }
        return lines.join('\n');
    }

    /**
     * Handle `ping <ip>` from IOS EXEC mode.
     *
     * @param {string[]} args
     * @returns {string}
     */
    handlePing(args) {
        const target = args[0];
        if (!target) {
            return '% Incomplete command: ping <ip>';
        }
        const isV6 = parseIPv6(target) !== null;
        const res = isV6
            ? this.sim.ping6(this.device.id, target, {count: 5})
            : this.sim.ping(this.device.id, target, {count: 5});
        const symbols = res.replies.map((r) => (r.status === 'reply' ? '!' : (r.status === 'unreachable' ? 'U' : '.'))).join('');
        const pct = Math.round((res.received / (res.sent || 1)) * 100);
        return `Sending ${res.sent} ICMP Echoes to ${target}:\n${symbols}\nSuccess rate is ${pct} percent (${res.received}/${res.sent})`;
    }

    /**
     * Handle `traceroute <ip>` from IOS EXEC mode.
     *
     * @param {string[]} args
     * @returns {string}
     */
    handleTraceroute(args) {
        const target = args[0];
        if (!target) {
            return '% Incomplete command: traceroute <ip>';
        }
        const res = this.sim.traceroute(this.device.id, target);
        const lines = [`Tracing the route to ${target}`];
        for (const h of res.hops) {
            lines.push(`  ${h.hop} ${h.ip ? `${h.ip} ${h.rttMs} msec` : '*'}`);
        }
        return lines.join('\n');
    }
}
