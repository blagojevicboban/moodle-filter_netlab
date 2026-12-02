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
 * End-host (PC / Laptop / Server) Command Prompt interpreter
 * (ipconfig, ping, tracert, arp -a, nslookup, curl/http).
 *
 * @module     filter_netlab/cli/host_prompt
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {parseIPv4} from '../engine/ip.js';
import {parseIPv6} from '../engine/ipv6.js';

/**
 * Interactive Command Prompt session for PC, Laptop, or Server devices.
 */
export class HostPromptSession {
    /**
     * @param {object} sim NetworkSimulator instance
     * @param {object} device Device instance
     */
    constructor(sim, device) {
        this.sim = sim;
        this.device = device;
        this.history = [];
    }

    /**
     * Current prompt string.
     *
     * @returns {string}
     */
    getPrompt() {
        return `${this.device.hostname}> `;
    }

    /**
     * Execute a single host command line and return formatted output.
     *
     * @param {string} rawLine
     * @returns {string}
     */
    execute(rawLine) {
        const line = (rawLine || '').trim();
        if (!line) {
            return '';
        }
        this.history.push(line);
        const tokens = line.split(/\s+/);
        const cmd = tokens[0].toLowerCase();

        switch (cmd) {
            case 'help':
            case '?':
                return [
                    'Available commands:',
                    '  ipconfig [/all | /renew]  Show or renew IP configuration',
                    '  ping <ip | hostname>      Send ICMP/ICMPv6 Echo Requests',
                    '  tracert <ip>              Trace route to destination',
                    '  arp -a                    Display ARP cache',
                    '  nslookup <hostname>       Query configured DNS server',
                    '  curl <host|ip> [path]     Fetch HTTP page from web server',
                ].join('\n');

            case 'ipconfig':
                return this.cmdIpconfig(tokens.slice(1));

            case 'ping':
                return this.cmdPing(tokens.slice(1));

            case 'tracert':
            case 'traceroute':
                return this.cmdTracert(tokens.slice(1));

            case 'arp':
                return this.cmdArp();

            case 'nslookup':
                return this.cmdNslookup(tokens.slice(1));

            case 'curl':
            case 'http':
                return this.cmdHttp(tokens.slice(1));

            case 'ssh':
                return this.cmdSsh(tokens.slice(1));

            case 'mail':
                return this.cmdMail(tokens.slice(1));

            default:
                return `'${tokens[0]}' is not recognized as an internal or external command. Type 'help'.`;
        }
    }

    /**
     * Handle `ipconfig`, `ipconfig /all`, `ipconfig /renew`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdIpconfig(args) {
        const flag = (args[0] || '').toLowerCase();
        if (flag === '/renew') {
            const res = this.sim.requestDhcp(this.device.id);
            if (!res.success) {
                return 'DHCP request failed. No DHCP server reachable.';
            }
            return `DHCP lease acquired: ${res.lease.ip} / ${res.lease.mask}\n${this.cmdIpconfig(['/all'])}`;
        }

        const lines = [];
        for (const iface of this.device.interfaces.values()) {
            lines.push(`Ethernet adapter ${iface.name}:`);
            if (flag === '/all') {
                lines.push(`   Physical Address. . . . . . . . . : ${iface.mac}`);
            }
            lines.push(`   IPv4 Address. . . . . . . . . . . : ${iface.ip || '(not configured)'}`);
            lines.push(`   Subnet Mask . . . . . . . . . . . : ${iface.mask || '(not configured)'}`);
            lines.push(`   Default Gateway . . . . . . . . . : ${this.device.defaultGateway || '(none)'}`);
            if (iface.ipv6) {
                lines.push(`   IPv6 Address. . . . . . . . . . . : ${iface.ipv6}/${iface.ipv6Prefix}`);
            }
            if (flag === '/all') {
                lines.push(`   Link-local IPv6 Address . . . . . : ${iface.ipv6LinkLocal}`);
                lines.push(`   DNS Servers . . . . . . . . . . . : ${this.device.dnsServer || '(none)'}`);
            }
        }
        return lines.join('\n');
    }

    /**
     * Handle `ping <ip|ipv6|hostname>`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdPing(args) {
        const target = args[0];
        if (!target) {
            return 'Usage: ping <ip-address | hostname>';
        }

        if (parseIPv6(target) !== null) {
            const res = this.sim.ping6(this.device.id, target, {count: 4});
            const lines = [`Pinging ${target} with 32 bytes of data:`];
            for (const r of res.replies) {
                lines.push(r.status === 'reply'
                    ? `Reply from ${r.from}: time=${r.rttMs}ms HopLimit=${r.ttl}`
                    : 'Request timed out.');
            }
            lines.push(`Packets: Sent = ${res.sent}, Received = ${res.received}, Lost = ${res.lost}`);
            return lines.join('\n');
        }

        let ip = target;
        if (parseIPv4(target) === null) {
            const dns = this.sim.dnsLookup(this.device.id, target, 'A');
            if (!dns.found || !dns.value) {
                return `Ping request could not find host ${target}. Please check the name and try again.`;
            }
            ip = dns.value;
        }

        const res = this.sim.ping(this.device.id, ip, {count: 4});
        const lines = [`Pinging ${target}${target !== ip ? ` [${ip}]` : ''} with 32 bytes of data:`];
        for (const r of res.replies) {
            if (r.status === 'reply') {
                lines.push(`Reply from ${r.from}: bytes=32 time=${r.rttMs}ms TTL=${r.ttl}`);
            } else if (r.status === 'unreachable') {
                lines.push(`Reply from ${r.from}: Destination host unreachable.`);
            } else {
                lines.push('Request timed out.');
            }
        }
        lines.push(`Packets: Sent = ${res.sent}, Received = ${res.received}, Lost = ${res.lost}`);
        return lines.join('\n');
    }

    /**
     * Handle `tracert <ip>`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdTracert(args) {
        const target = args[0];
        if (!target || parseIPv4(target) === null) {
            return 'Usage: tracert <ipv4-address>';
        }
        const res = this.sim.traceroute(this.device.id, target);
        const lines = [`Tracing route to ${target}:`];
        for (const h of res.hops) {
            lines.push(h.ip
                ? `  ${String(h.hop).padStart(2)}   ${h.rttMs} ms   ${h.ip}`
                : `  ${String(h.hop).padStart(2)}     *      Request timed out.`);
        }
        lines.push(res.reached ? 'Trace complete.' : 'Destination not reached.');
        return lines.join('\n');
    }

    /**
     * Handle `arp -a`.
     *
     * @returns {string}
     */
    cmdArp() {
        if (this.device.arpTable.size === 0) {
            return 'No ARP Entries Found.';
        }
        const lines = ['Internet Address      Physical Address      Type'];
        for (const [ip, entry] of this.device.arpTable.entries()) {
            lines.push(`${ip.padEnd(22)}${entry.mac.padEnd(22)}dynamic`);
        }
        return lines.join('\n');
    }

    /**
     * Handle `nslookup <hostname>`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdNslookup(args) {
        const host = args[0];
        if (!host) {
            return 'Usage: nslookup <hostname>';
        }
        const res = this.sim.dnsLookup(this.device.id, host, 'A');
        if (!res.found) {
            return `Server:  ${this.device.dnsServer || '(none)'}\n*** Can't find ${host}: Non-existent domain`;
        }
        return [
            `Server:  ${this.device.dnsServer}`,
            `Name:    ${res.hostname}`,
            `Address: ${res.value}`,
        ].join('\n');
    }

    /**
     * Handle `curl <host> [path]`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdHttp(args) {
        const host = args[0];
        const path = args[1] || '/';
        if (!host) {
            return 'Usage: curl <host|ip> [path]';
        }
        const res = this.sim.httpGet(this.device.id, host, path);
        if (!res.success) {
            return `HTTP error: ${res.error || `Status ${res.status}`}`;
        }
        return `HTTP/1.1 ${res.status} OK\n\n${res.body}`;
    }

    /**
     * Handle `ssh <user>@<ip> <password>`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdSsh(args) {
        if (!args[0] || !args[0].includes('@')) {
            return 'Usage: ssh <user>@<ip> <password>';
        }
        const [user, ip] = args[0].split('@');
        const pass = args[1] || '';
        const res = this.sim.sshConnect(this.device.id, ip, user, pass);
        if (!res.success) {
            return `SSH failed: ${res.error}`;
        }
        return `Connected via SSH to ${res.hostname} (${ip}) as ${user}.`;
    }

    /**
     * Handle `mail send <serverIp> <to> <subject> <body>` and `mail inbox <serverIp> <user>`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdMail(args) {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'send' && args.length >= 4) {
            const [serverIp, to, subject] = [args[1], args[2], args[3]];
            const body = args.slice(4).join(' ') || '(empty)';
            const res = this.sim.sendMail(this.device.id, serverIp, to, subject, body);
            return res.success ? `Mail sent to ${to} via ${serverIp}.` : `Mail error: ${res.error}`;
        }
        if (sub === 'inbox' && args.length >= 3) {
            const res = this.sim.fetchMail(this.device.id, args[1], args[2]);
            if (!res.success) {
                return `POP3 error: could not reach mail server ${args[1]}.`;
            }
            if (res.messages.length === 0) {
                return `Inbox for ${args[2]} is empty.`;
            }
            return res.messages.map((m, i) => `#${i + 1} From: ${m.from} | Subject: ${m.subject} | ${m.body}`).join('\n');
        }
        return 'Usage: mail send <serverIp> <to> <subject> [body]  OR  mail inbox <serverIp> <user>';
    }
}
