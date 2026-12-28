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
 * @module     filter_netlab/cli/ios-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable complexity, max-len, quote-props, no-nested-ternary */
import {securityGlobal, securityInterface, securityShow} from './ios_security-lazy';
import {n7Global, n7Interface, n7NamedAcl, n7Router} from './ios_n7-lazy';
import {counterLines, execExtra, showExtra} from './ios_show-lazy';
import {vtpBlock, vtpTouch} from '../engine/protocols/switchfx-lazy';
import {n12cConfig, n12cGlobal, n12cInterface, n12cPrompt, n12cShow} from './ios_n12c-lazy';
import {n12dGlobal, n12dInterface, n12dShow, n12dVrfConfig} from './ios_n12d-lazy';
import {n13Config, n13Global, n13Prompt, n13Show} from './ios_n13-lazy';
import {n12bGlobal, n12bInterface, n12bShow} from './ios_n12b-lazy';
import {n12Global, n12Interface, n12RouteMap, n12Router, n12Show} from './ios_n12-lazy';
import {n11Config, n11Global, n11Interface, n11Show} from './ios_n11-lazy';
import {n10Interface, n10InterfaceLines, n10ShowPpp} from './ios_n10-lazy';
import {n9Exec, n9Global, n9Line, n9Show, n9Sla} from './ios_n9-lazy';
import {drainDebug} from '../engine/diagnostics-lazy';
import {formatCiscoMac, isValidMask, parseIPv4} from '../engine/ip-lazy';
import {parseIPv6} from '../engine/ipv6-lazy';
import {NetworkInterface, canonicalInterfaceName} from '../engine/device-lazy';
import {formatAclRule, generateRunningConfig} from './running_config-lazy';

/**
 * A table column: the text padded to the width, always with a space before the next column.
 *
 * @param {string} text
 * @param {number} width
 * @returns {string}
 */
const column = (text, width) => `${String(text)} `.padEnd(width);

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
        ['clock', 'Manage the system clock (clock set hh:mm:ss day month year)'],
        ['debug', 'Debugging functions (ip icmp, ip packet, ip nat, ip ospf adj, arp)'],
        ['undebug', 'Disable debugging functions (undebug all)'],
        ['clear', 'Reset functions (clear counters)'],
        ['write', 'Write running configuration to memory'],
        ['copy', 'Copy from one file to another (copy running-config startup-config)'],
        ['erase', 'Erase a filesystem (erase startup-config)'],
        ['reload', 'Halt and perform a cold restart'],
        ['disable', 'Turn off privileged commands'],
        ['exit', 'Exit from the EXEC'],
    ],
    config: [
        ['hostname', 'Set system network name'],
        ['interface', 'Select an interface to configure'],
        ['line', 'Configure a terminal line (console 0, vty 0 4)'],
        ['banner', 'Define a login banner (banner motd #...#)'],
        ['service', 'Modify use of network based services (password-encryption)'],
        ['vlan', 'Configure VLAN parameters'],
        ['ip', 'Global IP configuration (route, routing, nat, dhcp, access-list, host, name-server, domain-lookup, domain-name, default-gateway, ssh)'],
        ['ipv6', 'Global IPv6 configuration (unicast-routing, route)'],
        ['router', 'Enable a routing process (router ospf/rip/bgp/eigrp)'],
        ['access-list', 'Add an access list entry'],
        ['spanning-tree', 'Spanning Tree Subsystem (spanning-tree vlan 1 priority <p>)'],
        ['ntp', 'Configure NTP (ntp server <ip>, ntp master [stratum])'],
        ['snmp-server', 'Modify SNMP parameters (community, location, contact, host)'],
        ['clock', 'Configure time-of-day clock (clock timezone)'],
        ['crypto', 'Encryption module (crypto key generate rsa)'],
        ['aaa', 'Authentication, Authorization and Accounting'],
        ['cdp', 'Global CDP configuration (cdp run)'],
        ['lldp', 'Global LLDP configuration (lldp run)'],
        ['boot', 'Modify system boot parameters (boot system flash:<image>)'],
        ['username', 'Establish user name authentication'],
        ['enable', 'Modify enable password parameters'],
        ['logging', 'Modify message logging facilities'],
        ['no', 'Negate a command or set its defaults'],
        ['do', 'Run privileged EXEC command'],
        ['exit', 'Exit from configure mode'],
        ['end', 'Exit from configure mode'],
    ],
    'config-line': [
        ['password', 'Set a password'],
        ['access-class', 'Filter connections based on an IP access list (vty lines)'],
        ['exec-timeout', 'Set the EXEC timeout (minutes seconds)'],
        ['login', 'Enable password checking (login / login local)'],
        ['transport', 'Define transport protocols (transport input ssh|telnet|all|none)'],
        ['logging', 'Modify message logging facilities (logging synchronous)'],
        ['no', 'Negate a command'],
        ['do', 'Run privileged EXEC command'],
        ['exit', 'Exit from line configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-if': [
        ['ip', 'Interface IP configuration (address, access-group, nat, helper-address, ospf)'],
        ['ipv6', 'Interface IPv6 configuration (address)'],
        ['shutdown', 'Shutdown the selected interface'],
        ['duplex', 'Configure duplex operation (full, half, auto)'],
        ['speed', 'Configure speed operation (10, 100, 1000, auto)'],
        ['bandwidth', 'Set bandwidth informational parameter (kbit/s)'],
        ['clock', 'Configure serial interface clock (clock rate <bps>)'],
        ['mtu', 'Set the interface Maximum Transmission Unit'],
        ['spanning-tree', 'Spanning Tree Subsystem (portfast, bpduguard enable, guard root, link-type)'],
        ['cdp', 'CDP interface subcommands (cdp enable)'],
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
        ['default-information', 'Control distribution of default information (originate)'],
        ['redistribute', 'Redistribute information from another routing protocol (static, connected)'],
        ['auto-cost', 'Calculate OSPF interface cost (reference-bandwidth <mbit>)'],
        ['auto-summary', 'Enable automatic network number summarization'],
        ['maximum-paths', 'Forward packets over multiple paths'],
        ['variance', 'Control load balancing variance (EIGRP)'],
        ['distance', 'Define an administrative distance'],
        ['area', 'OSPF area parameters (area <id> stub|nssa)'],
        ['no', 'Negate a command'],
        ['do', 'Run privileged EXEC command'],
        ['exit', 'Exit from routing protocol configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-ip-sla': [
        ['icmp-echo', 'ICMP echo operation (icmp-echo <ip> [source-interface <name>])'],
        ['frequency', 'Frequency of an operation (seconds)'],
        ['timeout', 'Timeout of an operation (milliseconds)'],
        ['no', 'Negate a command'],
        ['exit', 'Exit from IP SLA configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-std-nacl': [
        ['permit', 'Specify packets to forward'],
        ['deny', 'Specify packets to reject'],
        ['remark', 'Access list entry comment'],
        ['no', 'Negate a command (no <sequence> or no permit ...)'],
        ['exit', 'Exit from access-list configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-ext-nacl': [
        ['permit', 'Specify packets to forward (permit tcp|udp|icmp|ip <src> <dst> [eq <port>])'],
        ['deny', 'Specify packets to reject'],
        ['remark', 'Access list entry comment'],
        ['no', 'Negate a command (no <sequence> or no permit ...)'],
        ['exit', 'Exit from access-list configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-voice': [
        ['max-ephones', 'Maximum number of phones'],
        ['max-dn', 'Maximum number of directory numbers'],
        ['ip', 'ip source-address <ip> [port <port>]'],
        ['number', 'Directory number'],
        ['name', 'Display name'],
        ['mac-address', 'MAC address of the phone'],
        ['type', 'Phone model'],
        ['button', 'Phone buttons (button 1:1)'],
        ['exit', 'Exit from this configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-n12c': [
        ['set', 'Set values (peer, transform-set)'],
        ['match', 'Match values (address, access-group, dscp)'],
        ['class', 'Policy criteria'],
        ['exit', 'Exit from this configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-route-map': [
        ['match', 'Match values from routing table (ip address, interface)'],
        ['set', 'Set values in destination routing protocol (ip next-hop, interface, metric)'],
        ['exit', 'Exit from route-map configuration mode'],
        ['end', 'Exit to privileged EXEC mode'],
    ],
    'config-v6': [
        ['address', 'Address prefix (DHCPv6 pool)'],
        ['dns-server', 'DNS server (DHCPv6 pool)'],
        ['domain-name', 'Domain name (DHCPv6 pool)'],
        ['router-id', 'Router ID (routing process)'],
        ['shutdown', 'Shut down the routing process'],
        ['exit', 'Exit from this configuration mode'],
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
        this.currentLine = null;
        // Interfaces of `interface range`, and {name, type} of the named ACL being edited.
        this.rangeIfaces = null;
        this.currentAcl = null;
        this.currentSla = null;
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
                return this.rangeIfaces ? `${host}(config-if-range)#` : `${host}(config-if)#`;
            case 'config-ip-sla':
                return `${host}(config-ip-sla)#`;
            case 'config-std-nacl':
                return `${host}(config-std-nacl)#`;
            case 'config-ext-nacl':
                return `${host}(config-ext-nacl)#`;
            case 'config-router':
                return `${host}(config-router)#`;
            case 'config-n12c':
                return `${host}${n12cPrompt(this.n12cContext)}`;
            case 'config-vrf':
                return `${host}(config-vrf)#`;
            case 'config-voice':
                return `${host}${n13Prompt(this.n13Context)}`;
            case 'config-route-map':
                return `${host}(config-route-map)#`;
            case 'config-v6':
                return this.v6Context?.kind === 'pool' ? `${host}(config-dhcpv6)#` : `${host}(config-rtr)#`;
            case 'config-vlan':
                return `${host}(config-vlan)#`;
            case 'config-dhcp':
                return `${host}(dhcp-config)#`;
            case 'config-line':
                return `${host}(config-line)#`;
            default:
                return `${host}>`;
        }
    }

    /**
     * Return contextual `?` help for the current mode and partial input (supports multi-word prefixes).
     *
     * @param {string} [partial='']
     * @returns {string}
     */
    help(partial = '') {
        const hasTrailingSpace = /\s$/.test(partial);
        const tokens = partial.trim() ? partial.trim().split(/\s+/) : [];
        const list = MODE_HELP[this.mode] || [];

        if (tokens.length === 0) {
            return list.map(([cmd, desc]) => `  ${cmd.padEnd(20)} ${desc}`).join('\n');
        }

        const first = matchKeyword(tokens[0], list.map(([c]) => c));
        if (tokens.length === 1 && !hasTrailingSpace) {
            const prefix = tokens[0].toLowerCase();
            const filtered = list.filter(([cmd]) => cmd.startsWith(prefix));
            return filtered.length
                ? filtered.map(([cmd, desc]) => `  ${cmd.padEnd(20)} ${desc}`).join('\n')
                : '% Unrecognized command';
        }

        // Contextual subcommand help for multi-word commands.
        const subMap = {
            show: [
                ['running-config', 'Current operating configuration'],
                ['startup-config', 'Contents of startup configuration'],
                ['interfaces', 'Interface status and configuration'],
                ['ip', 'IP information (interface brief, route, ospf, bgp, nat, arp)'],
                ['ipv6', 'IPv6 information'],
                ['vlan', 'VTP VLAN status'],
                ['spanning-tree', 'Spanning tree topology'],
                ['mac', 'MAC forwarding table'],
                ['arp', 'ARP table'],
                ['access-lists', 'List access lists'],
                ['standby', 'Hot Standby Router Protocol (HSRP) information'],
                ['port-security', 'Switch port security information'],
                ['etherchannel', 'EtherChannel information'],
                ['history', 'Display the session command history'],
                ['version', 'System hardware and software status'],
            ],
            'show ip': [
                ['interface', 'IP interface status and configuration (brief)'],
                ['route', 'IP routing table'],
                ['ospf', 'OSPF information (neighbor)'],
                ['bgp', 'BGP information'],
                ['nat', 'IP NAT information (translations)'],
                ['arp', 'IP ARP table'],
            ],
            ip: [
                ['routing', 'Enable IP routing'],
                ['route', 'Establish static routes'],
                ['nat', 'NAT configuration commands'],
                ['dhcp', 'Configure DHCP server and relay parameters'],
                ['domain-name', 'Define the default domain name'],
                ['default-gateway', 'Specify default gateway (if not routing IP)'],
                ['ssh', 'Configure Secure Shell'],
            ],
            line: [
                ['console', 'Primary terminal line (console 0)'],
                ['vty', 'Virtual terminal (vty 0 4)'],
            ],
            copy: [
                ['running-config', 'Copy from current system configuration'],
            ],
            erase: [
                ['startup-config', 'Erase contents of configuration memory'],
            ],
        };

        const key2 = tokens.length >= 2 && first === 'show' && isPrefix(tokens[1], 'ip')
            ? 'show ip'
            : first;
        const candidates = subMap[key2];
        if (!candidates) {
            return `  <cr>`;
        }
        const subPrefix = hasTrailingSpace ? '' : tokens[tokens.length - 1].toLowerCase();
        const filtered = subPrefix ? candidates.filter(([c]) => c.startsWith(subPrefix)) : candidates;
        return filtered.length
            ? filtered.map(([cmd, desc]) => `  ${cmd.padEnd(20)} ${desc}`).join('\n')
            : '% Unrecognized command';
    }

    /**
     * Perform Cisco-style `Tab` completion across the entire command line.
     *
     * @param {string} input
     * @returns {string}
     */
    complete(input) {
        const list = (MODE_HELP[this.mode] || []).map(([cmd]) => cmd);
        const trimmed = input.trimStart();
        if (!trimmed) {
            return input;
        }
        const tokens = trimmed.split(/\s+/);
        const first = matchKeyword(tokens[0], list);
        if (tokens.length === 1) {
            return first ? `${first} ` : input;
        }
        const resolved = [first || tokens[0]];

        const secondDicts = {
            configure: ['terminal'],
            show: ['running-config', 'startup-config', 'interfaces', 'ip', 'ipv6', 'arp', 'mac', 'vlan',
                'spanning-tree', 'access-lists', 'standby', 'port-security', 'etherchannel', 'history', 'version', 'clock', 'flash:',
                'controllers', 'inventory', 'logging', 'users', 'debugging'],
            copy: ['running-config'],
            erase: ['startup-config'],
            line: ['console', 'vty'],
            banner: ['motd'],
            service: ['password-encryption'],
            ip: ['routing', 'route', 'nat', 'dhcp', 'domain-name', 'default-gateway', 'ssh', 'address', 'access-group', 'helper-address', 'ospf', 'access-list', 'host', 'name-server', 'domain-lookup', 'classless', 'http'],
        };

        if (tokens.length >= 2) {
            const dict2 = secondDicts[resolved[0]];
            if (dict2) {
                resolved.push(matchKeyword(tokens[1], dict2) || tokens[1]);
            } else if (resolved[0] === 'interface') {
                resolved.push(canonicalInterfaceName(tokens[1]));
            } else {
                resolved.push(tokens[1]);
            }
        }

        if (tokens.length >= 3) {
            if (resolved[0] === 'show' && resolved[1] === 'ip') {
                resolved.push(matchKeyword(tokens[2], ['interface', 'route', 'ospf', 'bgp', 'nat', 'arp']) || tokens[2]);
            } else if (resolved[0] === 'copy' && resolved[1] === 'running-config') {
                resolved.push(matchKeyword(tokens[2], ['startup-config', 'tftp']) || tokens[2]);
            } else {
                resolved.push(tokens[2]);
            }
        }

        if (tokens.length >= 4) {
            if (resolved[0] === 'show' && resolved[1] === 'ip' && resolved[2] === 'interface') {
                resolved.push(matchKeyword(tokens[3], ['brief']) || tokens[3]);
            } else {
                resolved.push(...tokens.slice(3));
            }
        }

        return `${resolved.join(' ')} `;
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
        const out = this.executeLine(rawLine);
        const debug = drainDebug(this.device);
        return debug.length ? `${out ? `${out}\n` : ''}${debug.join('\n')}` : out;
    }

    /**
     * Execute one command line without the pending debug output.
     *
     * @param {string} rawLine
     * @returns {string}
     */
    executeLine(rawLine) {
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
        if (this.mode === 'config-ip-sla') {
            return n9Sla(this, tokens);
        }
        if (this.mode === 'config-std-nacl' || this.mode === 'config-ext-nacl') {
            return n7NamedAcl(this, tokens);
        }
        if (this.mode === 'config-router') {
            return this.execRouterConfig(tokens);
        }
        if (this.mode === 'config-voice') {
            return n13Config(this, tokens);
        }
        if (this.mode === 'config-n12c') {
            return n12cConfig(this, tokens);
        }
        if (this.mode === 'config-vrf') {
            return n12dVrfConfig(this, tokens);
        }
        if (this.mode === 'config-route-map') {
            return n12RouteMap(this, tokens);
        }
        if (this.mode === 'config-v6') {
            return n11Config(this, tokens);
        }
        if (this.mode === 'config-vlan') {
            return this.execVlanConfig(tokens);
        }
        if (this.mode === 'config-dhcp') {
            return this.execDhcpConfig(tokens);
        }
        if (this.mode === 'config-line') {
            return this.execLineConfig(tokens);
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
        const extra = execExtra(this, tokens) ?? n9Exec(this, tokens);
        if (extra !== null) {
            return extra;
        }
        const cmd = matchKeyword(tokens[0], [
            'configure', 'show', 'ping', 'traceroute', 'write', 'copy', 'erase', 'reload', 'disable', 'exit', 'debug', 'undebug', 'clear',
        ]);
        if (cmd === 'configure') {
            if (this.device.locked && this.sim.enforceLocks) {
                return '% This device is locked by the teacher: its configuration cannot be changed.';
            }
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
            const text = generateRunningConfig(this.device);
            this.startupConfig = text;
            const snapshot = this.device.toJSON();
            delete snapshot.startupConfig;
            this.device.startupConfig = {text, snapshot};
            return 'Building configuration...\n[OK]';
        }
        if (cmd === 'erase' && isPrefix(tokens[1], 'startup-config')) {
            this.startupConfig = null;
            this.device.startupConfig = null;
            return 'Erasing the nvram filesystem will remove all configuration files!\n[OK]\nErase of nvram: complete';
        }
        if (cmd === 'reload') {
            this.reloadDevice();
            return 'System configuration reloaded.\nPress RETURN to get started!';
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
     * Reload the device from its saved startup-config snapshot (or reset running settings if erased).
     */
    reloadDevice() {
        const saved = this.device.startupConfig;
        if (saved && saved.snapshot) {
            const snap = saved.snapshot;
            this.device.hostname = snap.hostname || this.device.id;
            this.device.domainName = snap.domainName || null;
            this.device.bannerMotd = snap.bannerMotd || null;
            this.device.servicePasswordEncryption = Boolean(snap.servicePasswordEncryption);
            this.device.defaultGateway = snap.defaultGateway || null;
            this.device.enableSecret = snap.enableSecret || null;
            this.device.users = snap.users ? {...snap.users} : {};
            this.device.syslogServer = snap.syslogServer || null;
            this.device.staticRoutes = [];
            for (const r of (snap.staticRoutes || [])) {
                this.device.addStaticRoute(r.network, r.mask, r.nextHop ?? null, r.iface ?? null, r.ad);
            }
            for (const cfg of (snap.interfaces || [])) {
                const iface = this.device.getInterface(cfg.name);
                if (iface) {
                    iface.adminUp = cfg.adminUp !== undefined ? Boolean(cfg.adminUp) : true;
                    iface.description = cfg.description || '';
                    if (cfg.ip) {
                        iface.setIPv4(cfg.ip, cfg.mask ?? cfg.prefix ?? 24);
                    } else {
                        iface.ip = null;
                        iface.mask = null;
                        iface.prefix = null;
                    }
                }
            }
        } else {
            this.device.hostname = this.device.id;
            this.device.domainName = null;
            this.device.bannerMotd = null;
            this.device.servicePasswordEncryption = false;
            this.device.staticRoutes = [];
        }
        this.mode = 'user';
        this.currentIface = null;
        this.currentVlan = null;
        this.currentDhcpPool = null;
        this.currentLine = null;
        this.rangeIfaces = null;
        this.currentAcl = null;
        this.currentSla = null;
        this.sim.converge();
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
        const security = securityGlobal(this.device, args, negated);
        if (security !== null) {
            this.sim.converge();
            return security;
        }
        const extra = n13Global(this, args, negated) ?? n12dGlobal(this, args, negated) ?? n12cGlobal(this, args, negated) ?? n12bGlobal(this, args, negated) ?? n12Global(this, args, negated) ?? n7Global(this, args, negated) ?? n9Global(this, args, negated);
        if (extra !== null) {
            this.sim.converge();
            return extra;
        }
        const cmd = matchKeyword(args[0], [
            'hostname', 'interface', 'line', 'banner', 'service', 'vlan', 'ip', 'ipv6', 'router', 'access-list', 'spanning-tree',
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

        if (cmd === 'service' && isPrefix(args[1], 'password-encryption')) {
            this.device.servicePasswordEncryption = !negated;
            return '';
        }

        if (cmd === 'banner' && isPrefix(args[1], 'motd')) {
            if (negated) {
                this.device.bannerMotd = null;
                return '';
            }
            const rest = args.slice(2).join(' ');
            if (rest.length >= 2) {
                const delim = rest[0];
                const endIdx = rest.lastIndexOf(delim);
                this.device.bannerMotd = endIdx > 0 ? rest.slice(1, endIdx) : rest.slice(1);
            }
            return '';
        }

        if (cmd === 'line' && args[1]) {
            if (isPrefix(args[1], 'console')) {
                this.currentLine = 'console';
                this.mode = 'config-line';
                return '';
            }
            if (isPrefix(args[1], 'vty')) {
                this.currentLine = 'vty';
                this.mode = 'config-line';
                return '';
            }
            return `% Invalid line '${args[1]}'`;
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
            const blocked = vtpBlock(this.device);
            if (blocked) {
                return blocked;
            }
            if (negated) {
                if (vid !== 1) {
                    this.device.vlans.delete(vid);
                    vtpTouch(this.device);
                    this.sim.converge();
                }
                return '';
            }
            if (!this.device.vlans.has(vid)) {
                this.device.vlans.set(vid, {id: vid, name: `VLAN${String(vid).padStart(4, '0')}`});
                vtpTouch(this.device);
                this.sim.converge();
            }
            this.currentVlan = this.device.vlans.get(vid);
            this.mode = 'config-vlan';
            return '';
        }

        if (cmd === 'spanning-tree') {
            if (isPrefix(args[1], 'mode') && args[2]) {
                this.device.stpMode = args[2].toLowerCase();
                this.sim.converge();
                return '';
            }
            // `spanning-tree vlan 1 priority 4096`
            const prioIdx = args.findIndex((t) => isPrefix(t, 'priority'));
            if (prioIdx >= 0 && args[prioIdx + 1] && /^\d+$/.test(args[prioIdx + 1])) {
                this.device.stpPriority = Number(args[prioIdx + 1]);
                this.sim.converge();
                return '';
            }
            return '% Incomplete spanning-tree command';
        }

        if (cmd === 'router' && isPrefix(args[1], 'eigrp') && args[2]) {
            if (negated) {
                this.device.eigrp = null;
                this.sim.converge();
                return '';
            }
            if (!this.device.eigrp) {
                this.device.eigrp = {asNumber: Number(args[2]), networks: [], redistribute: []};
            }
            this.activeRouterProto = 'eigrp';
            this.mode = 'config-router';
            return '';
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
            return n11Global(this, args.slice(1), negated) ?? this.execGlobalIPv6(args.slice(1), negated);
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
        const sub = matchKeyword(args[0], ['routing', 'route', 'nat', 'dhcp', 'ssh', 'domain-name', 'default-gateway']);
        if (sub === 'ssh') {
            this.device.sshEnabled = !negated;
            return '';
        }
        if (sub === 'domain-name') {
            this.device.domainName = negated ? null : (args[1] || null);
            return '';
        }
        if (sub === 'default-gateway') {
            if (negated) {
                this.device.defaultGateway = null;
                return '';
            }
            if (args[1] && parseIPv4(args[1]) !== null) {
                this.device.defaultGateway = args[1];
                return '';
            }
            return '% Invalid IP address for default-gateway';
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
     * @param {string|null} [forcedType] `standard` or `extended` for a named ACL
     * @returns {string}
     */
    execAccessList(args, negated, forcedType = null) {
        const aclId = args[0];
        if (!aclId) {
            return '% Incomplete access-list command';
        }
        if (negated) {
            this.device.acls.delete(String(aclId));
            return '';
        }
        const num = Number(aclId);
        const type = forcedType || (num >= 100 ? 'extended' : 'standard');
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
        if (!this.rangeIfaces) {
            return this.execInterfaceConfigOne(tokens);
        }
        const first = matchKeyword(tokens[0], ['exit', 'end', 'interface', 'router', 'vlan']);
        if (first) {
            const out = this.execInterfaceConfigOne(tokens);
            this.rangeIfaces = null;
            return out;
        }
        const outputs = [];
        for (const iface of this.rangeIfaces) {
            this.currentIface = iface;
            const out = this.execInterfaceConfigOne(tokens);
            if (out && !outputs.includes(out)) {
                outputs.push(out);
            }
        }
        this.currentIface = this.rangeIfaces[0];
        return outputs.join('\n');
    }

    /**
     * Handle one Interface Configuration command for `currentIface`.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execInterfaceConfigOne(tokens) {
        const iface = this.currentIface;
        const negated = tokens[0].toLowerCase() === 'no';
        const args = negated ? tokens.slice(1) : tokens;
        const security = securityInterface(this.device, iface, args, negated);
        if (security !== null) {
            return security;
        }
        const extra = n7Interface(this, iface, args, negated) ?? n10Interface(this, iface, args, negated)
            ?? n11Interface(this, iface, args, negated) ?? n12Interface(this, iface, args, negated)
            ?? n12bInterface(this, iface, args, negated) ?? n12cInterface(this, iface, args, negated)
            ?? n12dInterface(this, iface, args, negated);
        if (extra !== null) {
            return extra;
        }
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
            if (negated) {
                iface.stormErrDisabled = false;
            }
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
        const extra = n12Router(this, tokens) ?? n7Router(this, tokens);
        if (extra !== null) {
            return extra;
        }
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
            vtpTouch(this.device);
            this.sim.converge();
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
     * Handle line configuration (`(config-line)#`) commands.
     *
     * @param {string[]} tokens
     * @returns {string}
     */
    execLineConfig(tokens) {
        const negated = tokens[0].toLowerCase() === 'no';
        const args = negated ? tokens.slice(1) : tokens;
        const extra = n9Line(this, args, negated);
        if (extra !== null) {
            return extra;
        }
        const cmd = matchKeyword(args[0], ['password', 'login', 'transport', 'logging', 'exit', 'end']);
        const target = this.currentLine === 'vty' ? this.device.lines.vty : this.device.lines.console;
        if (cmd === 'exit') {
            this.currentLine = null;
            this.mode = 'config';
            return '';
        }
        if (cmd === 'end') {
            this.currentLine = null;
            this.mode = 'priv';
            return '';
        }
        if (cmd === 'password') {
            target.password = negated ? null : (args[1] || null);
            return '';
        }
        if (cmd === 'login') {
            if (args[1] && isPrefix(args[1], 'local')) {
                target.loginLocal = !negated;
            } else {
                target.login = !negated;
            }
            return '';
        }
        if (cmd === 'transport' && isPrefix(args[1], 'input') && this.currentLine === 'vty') {
            target.transportInput = negated ? ['none'] : args.slice(2).map((t) => t.toLowerCase());
            if (target.transportInput.includes('ssh') || target.transportInput.includes('all')) {
                this.device.sshEnabled = true;
            }
            return '';
        }
        if (cmd === 'logging' && isPrefix(args[1], 'synchronous')) {
            target.loggingSync = !negated;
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
        const security = securityShow(this.device, args);
        if (security !== null) {
            return security;
        }
        const extra = n12dShow(this, args) ?? showExtra(this, args) ?? n9Show(this, args) ?? n11Show(this, args) ?? n12Show(this, args) ?? n12bShow(this, args) ?? n12cShow(this, args) ?? n13Show(this, args)
            ?? (args[0]?.toLowerCase() === 'ppp' ? n10ShowPpp(this, args.slice(1)) : null);
        if (extra !== null) {
            return extra;
        }
        const sub = matchKeyword(args[0], [
            'running-config', 'startup-config', 'interfaces', 'ip', 'ipv6', 'arp', 'mac', 'vlan', 'spanning-tree',
            'access-lists', 'standby', 'vrrp', 'cdp', 'lldp', 'port-security', 'etherchannel', 'history', 'version',
        ]);

        if (sub === 'vrrp') {
            const lines = ['Interface            Grp  Pri  State    Virtual IP'];
            for (const iface of this.device.interfaces.values()) {
                if (iface.vrrp?.virtualIp) {
                    lines.push(
                        `${iface.name.padEnd(21)}${String(iface.vrrp.group).padEnd(5)}`
                        + `${String(iface.vrrp.priority).padEnd(5)}${String(iface.vrrp.state).padEnd(9)}${iface.vrrp.virtualIp}`
                    );
                }
            }
            return lines.join('\n');
        }

        if (sub === 'cdp' || sub === 'lldp') {
            const list = sub === 'cdp' ? (this.device.cdpNeighbors || []) : (this.device.lldpNeighbors || []);
            const lines = ['Device ID        Local Intrfce         Holdtme    Capability  Platform     Port ID'];
            for (const n of list) {
                lines.push(
                    `${column(n.deviceId, 17)}${column(n.localIface, 22)}${String(n.holdtime).padEnd(11)}`
                    + `${column(n.capability, 12)}${column(n.platform, 13)}${n.portId}`
                );
            }
            return lines.join('\n');
        }

        if (sub === 'startup-config') {
            const text = this.device.startupConfig?.text || this.startupConfig;
            return text || 'startup-config is not present';
        }

        if (sub === 'history') {
            return this.history.map((h) => `  ${h}`).join('\n');
        }

        if (sub === 'interfaces') {
            const filterName = args[1] ? canonicalInterfaceName(args.slice(1).join('')) : null;
            const list = filterName
                ? [this.device.getInterface(filterName)].filter(Boolean)
                : Array.from(this.device.interfaces.values());
            if (list.length === 0) {
                return `% Invalid interface '${args.slice(1).join(' ')}'`;
            }
            const lines = [];
            for (const iface of list) {
                const up = this.sim.isLinkUp(this.device, iface);
                const physical = this.sim.isLinkUp(this.device, iface, true);
                const status = !iface.adminUp ? 'administratively down' : (physical ? 'up' : 'down');
                const proto = up ? 'up' : 'down';
                lines.push(`${iface.name} is ${status}, line protocol is ${proto}`);
                lines.push(`  Hardware is ${iface.media === 'serial' ? 'HD64570' : 'NetLab NIC'}, address is ${formatCiscoMac(iface.mac)}`);
                if (iface.description) {
                    lines.push(`  Description: ${iface.description}`);
                }
                if (iface.ip && iface.prefix) {
                    lines.push(`  Internet address is ${iface.ip}/${iface.prefix}`);
                }
                lines.push(`  MTU ${iface.mtu || 1500} bytes, BW ${iface.bandwidth || (iface.speed || 100) * 1000} Kbit, `
                    + `${iface.duplex === 'half' ? 'Half' : 'Full'}-duplex, ${iface.speed || 100}Mb/s`);
                lines.push(...n10InterfaceLines(this.sim, this.device, iface), ...counterLines(iface));
            }
            return lines.join('\n');
        }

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

        if (sub === 'ipv6' && isPrefix(args[1], 'route')) {
            const dev = this.device;
            const lines = ['IPv6 Routing Table', 'Codes: C - Connected, S - Static, O - OSPF, D - EIGRP', ''];
            for (const iface of dev.interfaces.values()) {
                if (iface.ipv6 && iface.ipv6Prefix && this.sim.isLinkUp(dev, iface)) {
                    lines.push(`C   ${iface.ipv6}/${iface.ipv6Prefix} is directly connected, ${iface.name}`);
                }
            }
            for (const r of dev.ipv6StaticRoutes || []) {
                lines.push(`S   ${r.network}/${r.prefix} [${r.ad ?? 1}/0] via ${r.nextHop || r.iface}`);
            }
            for (const r of dev.ipv6DynamicRoutes || []) {
                if (r.type !== 'C6') {
                    lines.push(`${(r.type || 'O').padEnd(4)}${r.network}/${r.prefix} [${r.ad}/${r.metric}] via ${r.nextHop}, ${r.iface}`);
                }
            }
            return lines.join('\n');
        }

        if (sub === 'ip') {
            const sub2 = matchKeyword(args[1], ['interface', 'route', 'ospf', 'eigrp', 'bgp', 'nat', 'arp']);
            if (sub2 === 'eigrp') {
                const lines = ['EIGRP-IPv4 Neighbors for AS(' + (this.device.eigrp?.asNumber || '-') + ')', 'Address         Interface'];
                for (const n of (this.device.eigrpNeighbors || [])) {
                    lines.push(`${n.address.padEnd(16)}${n.iface}`);
                }
                return lines.join('\n');
            }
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
                    const physical = this.sim.isLinkUp(this.device, iface, true);
                    const status = !iface.adminUp ? 'administratively down' : (physical ? 'up' : 'down');
                    const proto = up ? 'up' : 'down';
                    lines.push(`${iface.name.padEnd(27)}${(iface.ip || 'unassigned').padEnd(16)}YES ${status.padEnd(22)}${proto}`);
                }
                return lines.join('\n');
            }
            if (sub2 === 'route') {
                const routes = this.device.getRoutingTable((d, i) => this.sim.isLinkUp(d, i));
                const lines = ['Codes: C - connected, S - static, R - RIP, B - BGP, D - EIGRP, O - OSPF', ''];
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
                const lines = ['Pro  Inside global          Inside local           Outside local      Outside global'];
                for (const e of (this.device.natTable || [])) {
                    lines.push(
                        `${column(e.protocol, 5)}`
                        + `${column(`${e.insideGlobal}:${e.globalPort}`, 23)}`
                        + `${column(`${e.insideLocal}:${e.localPort}`, 23)}`
                        + `${column(e.outsideLocal, 19)}${e.outsideGlobal}`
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
                    lines.push(`    ${(idx + 1) * 10} ${formatAclRule(acl.type, r)} (${r.hits || 0} matches)`);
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
     * Handle `ping <ip> [repeat <n>] [source <ip|iface>] [size <bytes>]` from IOS EXEC mode.
     *
     * @param {string[]} args
     * @returns {string}
     */
    handlePing(args) {
        const target = args[0];
        if (!target) {
            return '% Incomplete command: ping <ip> [repeat <n>] [source <ip|iface>] [size <bytes>]';
        }
        let count = 5;
        let size = 100;
        let source = null;
        for (let i = 1; i < args.length; i++) {
            if (isPrefix(args[i], 'repeat') && args[i + 1] && /^\d+$/.test(args[i + 1])) {
                count = Math.max(1, Math.min(20, Number(args[i + 1])));
                i++;
            } else if (isPrefix(args[i], 'size') && args[i + 1] && /^\d+$/.test(args[i + 1])) {
                size = Number(args[i + 1]);
                i++;
            } else if (isPrefix(args[i], 'source') && args[i + 1]) {
                source = args[i + 1];
                i++;
            }
        }
        const isV6 = parseIPv6(target) !== null;
        const res = isV6
            ? this.sim.ping6(this.device.id, target, {count})
            : this.sim.ping(this.device.id, target, {count, source});
        const symbols = res.replies.map((r) => (r.status === 'reply' ? '!' : (r.status === 'unreachable' ? 'U' : '.'))).join('');
        const pct = Math.round((res.received / (res.sent || 1)) * 100);
        const srcInfo = source ? `, source ${source}` : '';
        return `Sending ${res.sent}, ${size}-byte ICMP Echoes to ${target}${srcInfo}:\n${symbols}\nSuccess rate is ${pct} percent (${res.received}/${res.sent})`;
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
