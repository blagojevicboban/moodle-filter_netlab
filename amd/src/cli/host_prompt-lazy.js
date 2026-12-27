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
 * @module     filter_netlab/cli/host_prompt-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable complexity */
import {parseIPv4} from '../engine/ip-lazy';
import {guestsOf} from '../engine/virtualization-lazy';
import {ATTACK_HELP, attackCommand} from './attack_prompt-lazy';
import {SCAN_DEFAULT_PORTS, serviceOf} from '../engine/attack-lazy';
import {listens} from '../engine/protocols/apps-lazy';
import {phoneCommand} from '../engine/protocols/voice-lazy';
import {wlcCommand} from '../engine/protocols/wlc-lazy';
import {printerCommand} from '../engine/protocols/printer-lazy';
import {parseIPv6} from '../engine/ipv6-lazy';

/**
 * Words of a command line; text in double or single quotes is one word.
 *
 * @param {string} line
 * @returns {string[]}
 */
function splitWords(line) {
    return (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((w) => w.replace(/^(["'])(.*)\1$/, '$2'));
}

/**
 * Options of a curl command line.
 *
 * @param {string[]} args
 * @returns {object|null}
 */
function parseCurl(args) {
    const options = {method: null, headers: {}, body: null, include: false, headersOnly: false};
    const plain = [];
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '-i') {
            options.include = true;
        } else if (arg === '-I') {
            options.headersOnly = true;
            options.method = options.method || 'HEAD';
        } else if (arg === '-X') {
            options.method = args[++i];
        } else if (arg === '-d') {
            options.body = args[++i] || '';
        } else if (arg === '-u') {
            options.headers.Authorization = `Basic ${args[++i] || ''}`;
        } else if (arg === '-H') {
            const [name, ...value] = String(args[++i] || '').split(':');
            options.headers[name.trim()] = value.join(':').trim();
        } else {
            plain.push(arg);
        }
    }
    if (!plain.length) {
        return null;
    }
    const url = plain[0].replace(/^https?:\/\//i, '');
    const slash = url.indexOf('/');
    return {
        ...options,
        method: options.method || (options.body === null ? 'GET' : 'POST'),
        host: slash < 0 ? url : url.slice(0, slash),
        path: plain[1] || (slash < 0 ? '/' : url.slice(slash)),
    };
}

/**
 * `getmac`: the physical addresses of the adapters.
 *
 * @param {object} dev
 * @returns {string}
 */
function getMac(dev) {
    const rows = Array.from(dev.interfaces.values()).map((i) => `${i.mac.toUpperCase().replace(/:/g, '-')}   ${i.name}`);
    return ['Physical Address    Adapter', ...rows].join('\n');
}

/**
 * `netstat`: the ports that listen, or with -r the routing table.
 *
 * @param {object} sim
 * @param {object} dev
 * @param {string[]} args
 * @returns {string}
 */
function netStat(sim, dev, args) {
    if (args.includes('-r')) {
        const routes = dev.getRoutingTable((d, i) => sim.isLinkUp(d, i));
        return ['Network            Gateway           Interface',
            ...routes.map((r) => `${`${r.network}/${r.prefix}`.padEnd(19)}${(r.nextHop || 'On-link').padEnd(18)}${r.iface || ''}`)]
            .join('\n');
    }
    const ports = SCAN_DEFAULT_PORTS.concat(20, 143, 8080).filter((p, i, all) => all.indexOf(p) === i && listens(dev, p));
    const rows = ports.sort((a, b) => a - b).map((p) => `  TCP    0.0.0.0:${String(p).padEnd(8)}LISTENING   ${serviceOf(p)[0]}`);
    return ['Active Connections', '', '  Proto  Local Address   State', ...rows,
        ...(dev.dns?.enabled ? ['  UDP    0.0.0.0:53                  domain'] : []),
        ...(dev.dhcp?.enabled ? ['  UDP    0.0.0.0:67                  dhcps'] : [])].join('\n');
}

/**
 * `pathping`: the hops to a destination, then the answers of each of them.
 *
 * @param {object} sim
 * @param {object} dev
 * @param {string} target
 * @returns {string}
 */
function pathPing(sim, dev, target) {
    if (!target || parseIPv4(target) === null) {
        return 'Usage: pathping <ipv4-address>';
    }
    const {hops, reached} = sim.traceroute(dev.id, target);
    const rows = hops.map((h) => {
        if (!h.ip) {
            return `  ${String(h.hop).padStart(2)}   -                 no answer`;
        }
        const res = sim.ping(dev.id, h.ip, {count: 10});
        const lost = Math.round((res.lost / res.sent) * 100);
        const times = res.replies.map((r) => r.rttMs);
        const mean = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : '-';
        const loss = `${res.lost}/${res.sent} = ${lost}% lost`;
        return `  ${String(h.hop).padStart(2)}   ${h.ip.padEnd(17)} ${String(mean).padStart(4)} ms   ${loss}`;
    });
    return [`Tracing route to ${target}:`, 'Hop  Address              RTT     Lost/Sent', ...rows,
        reached ? 'Trace complete.' : 'Destination not reached.'].join('\n');
}

/**
 * The virtual machines or containers of a hypervisor.
 *
 * @param {object} sim
 * @param {object} dev
 * @param {boolean} containers
 * @returns {string}
 */
function listGuests(sim, dev, containers) {
    if (dev.type !== 'hypervisor') {
        return 'This computer runs no hypervisor.';
    }
    const rows = guestsOf(sim, dev).filter((g) => (g.vm.kind === 'container') === containers).map((g) => {
        const ip = Array.from(g.interfaces.values()).find((i) => i.ip)?.ip || '-';
        const ports = (g.vm.forwards || []).map((f) => `0.0.0.0:${f.hostPort}->${f.port}/tcp`).join(', ');
        const state = g.poweredOn && dev.poweredOn ? 'running' : 'poweroff';
        const where = g.vm.mode === 'internal' ? `intnet ${g.vm.network || 'intnet'}` : g.vm.mode;
        return `${g.hostname.padEnd(12)} ${state.padEnd(9)} ${where.padEnd(14)} ${ip.padEnd(15)} ${ports}`.trim();
    });
    return rows.length ? rows.join('\n') : `No ${containers ? 'containers' : 'virtual machines'} on this computer.`;
}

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
        const tokens = splitWords(line);
        const cmd = tokens[0].toLowerCase();
        const phone = this.device.type === 'ipphone' ? phoneCommand(this.sim, this.device, tokens) : null;
        if (phone !== null) {
            return phone;
        }
        const wlc = this.device.type === 'wlc' ? wlcCommand(this.sim, this.device, tokens) : null;
        if (wlc !== null) {
            return wlc;
        }
        const printing = printerCommand(this.sim, this.device, tokens);
        if (printing !== null) {
            return printing;
        }
        const attack = attackCommand(this.sim, this.device, tokens);
        if (attack !== null) {
            return attack;
        }

        switch (cmd) {
            case 'help':
            case '?':
                return [
                    'Available commands:',
                    '  getmac | netstat [-an|-r] | pathping <ip>',
                    ...(this.device.type === 'attacker' ? ATTACK_HELP : []),
                    ...(this.device.type === 'wlc' ? [
                        '  config wlan create|delete|enable|disable|security|vlan ...',
                        '  show wlan summary | ap summary | client summary',
                    ] : []),
                    '  print <printer ip> [text]   Send a print job',
                    ...(this.device.type === 'printer' ? ['  jobs | printer online|offline'] : []),
                    ...(this.device.type === 'ipphone' ? ['  phone [callmanager <ip>] | dial <number>   IP phone'] : []),
                    '  ipconfig [/all | /renew | /renew6 | /release6]  Show or renew IP configuration',
                    '  ping <ip | hostname>      Send ICMP/ICMPv6 Echo Requests',
                    '  tracert <ip>              Trace route to destination',
                    '  arp -a                    Display ARP cache',
                    '  nslookup [-type=mx] <name> [server]   Query a DNS server',
                    '  curl [-i|-I] [-X METHOD] [-d data] [-H "Name: value"] [-u user:pass] <url>',
                    '  ab -n <requests> -c <concurrency> <url>   Load test of a web server',
                    '  ftp <ip> <user> <password> ls | get <file> | put <file> <text> [active]',
                    '  mail send <ip|mx> <to> <subject> [body] | mail inbox <ip> <user> | mail imap <ip> <user> [folder]',
                    '  accesslog | dnslog | dhcplog   Logs of the services of this server',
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

            case 'ab':
                return this.cmdLoadTest(tokens.slice(1));

            case 'ftp':
                return this.cmdFtp(tokens.slice(1));

            case 'accesslog':
                return this.device.http?.log.join('\n') || 'The access log is empty.';

            case 'dnslog':
                return this.device.dnsLog.map((q) => `${q.time}ms ${q.client} ${q.type} ${q.name} -> ${q.result}`).join('\n')
                    || 'The query log is empty.';

            case 'ids':
                return this.device.idsAlerts.map((a) => `${a.time}ms ${a.text}`).join('\n') || 'No alerts.';

            case 'getmac':
                return getMac(this.device);

            case 'netstat':
                return netStat(this.sim, this.device, tokens.slice(1));

            case 'pathping':
                return pathPing(this.sim, this.device, tokens[1]);

            case 'vms':
                return listGuests(this.sim, this.device, false);

            case 'docker':
                return tokens[1] === 'ps' ? listGuests(this.sim, this.device, true) : 'Usage: docker ps';

            case 'dhcplog':
                return this.device.dhcpLog.map((l) => `${l.time}ms ${l.text}`).join('\n') || 'The DHCP log is empty.';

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
        if (flag === '/renew6' || flag === '/release6') {
            const iface = Array.from(this.device.interfaces.values())[0];
            if (!iface) {
                return 'No network adapter found.';
            }
            if (flag === '/release6') {
                iface.ipv6Dhcp = false;
                iface.setIPv6(null);
                this.sim.converge();
                return 'DHCPv6 lease released.';
            }
            iface.ipv6Dhcp = true;
            this.sim.converge();
            return iface.ipv6
                ? `DHCPv6 lease acquired: ${iface.ipv6}/${iface.ipv6Prefix || 64}`
                : 'DHCPv6 request failed. No DHCPv6 server reachable.';
        }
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
     * Handle `nslookup [-type=mx] <hostname> [server]`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdNslookup(args) {
        const option = args.find((a) => /^-(type|q|querytype)=/i.test(a));
        const [host, server] = args.filter((a) => !a.startsWith('-'));
        if (!host) {
            return 'Usage: nslookup [-type=A|AAAA|CNAME|MX|NS|PTR|SOA|TXT] <name> [server]';
        }
        let type = option ? option.split('=')[1].toUpperCase() : 'A';
        if (!option && parseIPv4(host) !== null) {
            type = 'PTR';
        }
        const res = this.sim.dnsLookup(this.device.id, host, type, server || null);
        const head = `Server:  ${res.server || '(none)'}`;
        if (!res.found) {
            const {zone, server: ns, ip} = res.referral || {};
            const referral = res.referral ? `\nReferral: ${zone} nameserver ${ns} (${ip})` : '';
            return `${head}\n*** Can't find ${host}: Non-existent domain${referral}`;
        }
        const label = {A: 'Address:', AAAA: 'Address:', CNAME: 'Canonical name:', NS: 'Nameserver:', PTR: 'Name:',
            SOA: 'Start of authority:', TXT: 'Text:', MX: 'Mail exchanger:'}[res.type] || 'Value:';
        const preference = (a) => (a.priority === undefined ? '' : `preference ${a.priority}, `);
        const answers = res.answers.map((a) => `${label} ${preference(a)}${a.value}`);
        return [head, res.authoritative ? 'Authoritative answer:' : 'Non-authoritative answer:', `Name:    ${res.hostname}`,
            ...answers].join('\n');
    }

    /**
     * Handle `curl [options] <url>`, or the short form `curl <host> [path]`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdHttp(args) {
        const options = parseCurl(args);
        if (!options) {
            return 'Usage: curl [-i|-I] [-X METHOD] [-d data] [-H "Name: value"] [-u user:pass] <url>';
        }
        const res = this.sim.httpRequest(this.device.id, options);
        if (!res.status) {
            return `HTTP error: ${res.error}`;
        }
        const status = `HTTP/1.1 ${res.status} ${res.statusText}`;
        if (options.headersOnly || options.include) {
            const head = [status, ...Object.entries(res.headers).map(([k, v]) => `${k}: ${v}`)].join('\n');
            return options.headersOnly ? head : `${head}\n\n${res.body}`;
        }
        if (!res.success) {
            return `HTTP error: Status ${res.status}`;
        }
        return `${status}\n\n${res.body}`;
    }

    /**
     * Handle `ab -n <requests> -c <concurrency> <url>`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdLoadTest(args) {
        const value = (flag, fallback) => {
            const i = args.indexOf(flag);
            return i >= 0 ? Number(args[i + 1]) : fallback;
        };
        const url = args[args.length - 1];
        if (!url || url.startsWith('-') || args.length < 1) {
            return 'Usage: ab -n <requests> -c <concurrency> <url>';
        }
        const res = this.sim.loadTest(this.device.id, url, value('-n', 100), value('-c', 10));
        if (!res.success) {
            return `ab: ${res.error}`;
        }
        return [
            `Concurrency Level:      ${res.concurrency}`,
            `Complete requests:      ${res.completed}`,
            `Failed requests:        ${res.failed}`,
            `Status code:            ${res.status}`,
            `Time taken for tests:   ${res.totalMs} ms`,
            `Requests per second:    ${res.rps}`,
            `Time per request:       ${res.meanMs} ms (mean), ${res.maxMs} ms (longest)`,
        ].join('\n');
    }

    /**
     * Handle `ftp <ip> <user> <password> ls|get <file>|put <file> <text> [active]`.
     *
     * @param {string[]} args
     * @returns {string}
     */
    cmdFtp(args) {
        const active = args[args.length - 1] === 'active';
        const words = active || args[args.length - 1] === 'passive' ? args.slice(0, -1) : args;
        const [ip, user, password, command = 'ls', name, ...content] = words;
        if (!ip || !user || password === undefined) {
            return 'Usage: ftp <ip> <user> <password> ls | get <file> | put <file> <text> [active]';
        }
        const res = this.sim.ftp(this.device.id, ip, {command, user, password, name, content: content.join(' '),
            mode: active ? 'active' : 'passive'});
        if (!res.success) {
            return `ftp: ${res.text}`;
        }
        if (command === 'ls') {
            return [res.text, ...(res.files || [])].join('\n');
        }
        return command === 'get' ? `${res.text}\n${res.content}` : res.text;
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
            const [where, to, subject] = [args[1], args[2], args[3]];
            const serverIp = where === 'mx' ? this.mailExchanger(to) : where;
            if (!serverIp) {
                return `Mail error: no mail exchanger found for ${to}`;
            }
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
        if (sub === 'imap' && args.length >= 3) {
            const res = this.sim.imap(this.device.id, args[1], {command: 'fetch', user: args[2], folder: args[3]});
            if (!res.success) {
                return `IMAP error: could not reach mail server ${args[1]}.`;
            }
            const rows = res.messages.map((m, i) => `#${i + 1} ${m.seen ? ' ' : 'N'} From: ${m.from} | Subject: ${m.subject}`);
            return [`Folders: ${res.folders.join(', ')}`, ...(rows.length ? rows : ['The folder is empty.'])].join('\n');
        }
        if (sub === 'move' && args.length >= 5) {
            const res = this.sim.imap(this.device.id, args[1], {command: 'move', user: args[2], folder: 'INBOX',
                index: Number(args[3]) - 1, target: args[4]});
            return res.success ? `Message moved to ${args[4]}.` : 'IMAP error: message not found.';
        }
        return 'Usage: mail send <ip|mx> <to> <subject> [body] | mail inbox <ip> <user> | mail imap <ip> <user> [folder]'
            + ' | mail move <ip> <user> <number> <folder>';
    }

    /**
     * Address of the preferred mail exchanger of the domain of a mail address.
     *
     * @param {string} to
     * @returns {string|null}
     */
    mailExchanger(to) {
        const domain = String(to).split('@')[1];
        const mx = domain ? this.sim.dnsLookup(this.device.id, domain, 'MX') : null;
        const address = mx?.found ? this.sim.dnsLookup(this.device.id, mx.value, 'A') : null;
        return address?.found ? address.value : null;
    }
}
