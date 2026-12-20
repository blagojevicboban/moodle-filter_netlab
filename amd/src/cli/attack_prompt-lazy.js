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
 * Commands of the attacker device. The tools act on the simulated topology only.
 *
 * @module     filter_netlab/cli/attack_prompt-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {arpSpoof, changeMac, crackWireless, listWireless, scan, serviceOf, synFlood, targetsOf} from '../engine/attack-lazy';
import {parseIPv4} from '../engine/ip-lazy';

export const ATTACK_HELP = [
    '  nmap -sn <block>          Ping sweep',
    '  nmap -sS|-sV [-p list] [-D ip,ip] <target>  Port scan, with versions or decoys',
    '  arpspoof -t <victim> <gateway>  Stand between two hosts',
    '  tcpdump                   Packets seen while forwarding',
    '  macchanger -m <mac>|-r <interface>  Change a MAC address',
    '  hping3 -S -p <port> -c <count> <ip>  Flood a port with connection openings',
    '  airodump-ng               List wireless networks',
    '  aircrack-ng <ssid>        Try to find the key of a network',
];

/**
 * Value that follows an option.
 *
 * @param {string[]} args
 * @param {string} name
 * @returns {string|undefined}
 */
function option(args, name) {
    const at = args.indexOf(name);
    return at < 0 ? undefined : args[at + 1];
}

/**
 * The arguments that are neither options nor their values.
 *
 * @param {string[]} args
 * @param {string[]} valued options that take a value
 * @returns {string[]}
 */
function plain(args, valued) {
    return args.filter((a, i) => !a.startsWith('-') && !valued.includes(args[i - 1]));
}

const TOOLS = {
    nmap: (sim, dev, args) => {
        const [target] = plain(args, ['-p', '-D']);
        if (!target || !targetsOf(sim, dev, target).length && !target.includes('/')) {
            return 'Usage: nmap -sn|-sS|-sV [-p 22,80] [-D ip,ip] <address | block/24>';
        }
        const pingOnly = args.includes('-sn');
        const list = option(args, '-p');
        const hosts = scan(sim, dev, {target, pingOnly, ...(list ? {ports: list.split(',').map(Number).filter(Boolean)} : {}),
            decoys: (option(args, '-D') || '').split(',').filter(Boolean)});
        const report = hosts.map((h) => {
            const head = `Nmap scan report for ${h.ip}\nHost is up.${h.mac ? `\nMAC Address: ${h.mac}` : ''}`;
            if (pingOnly) {
                return head;
            }
            const shown = h.ports.filter((p) => p.state !== 'closed');
            const rows = shown.map((p) => {
                const [name, version] = serviceOf(p.port);
                const extra = args.includes('-sV') && p.state === 'open' ? ` ${version}` : '';
                return `${`${p.port}/tcp`.padEnd(9)} ${p.state.padEnd(9)} ${name}${extra}`;
            });
            const closed = h.ports.length - shown.length;
            return [head, `Not shown: ${closed} closed ports`, 'PORT      STATE     SERVICE', ...rows].join('\n');
        });
        return [...report, `Nmap done: ${hosts.length} host(s) up`].join('\n\n');
    },
    arpspoof: (sim, dev, args) => {
        const victim = option(args, '-t');
        const [gateway] = plain(args, ['-t', '-i']);
        if (!victim || !gateway) {
            return 'Usage: arpspoof -t <victim> <gateway>';
        }
        const res = arpSpoof(sim, dev, victim, gateway);
        return res.success ? `${victim} now believes ${gateway} is here. Traffic passes through this computer (tcpdump).`
            : `arpspoof failed: ${res.error}`;
    },
    tcpdump: (sim, dev) => dev.capturedPackets.slice(-20).map((c) => {
        const frame = c.frame;
        const data = frame.payload?.password ? ` password=${frame.payload.password}` : '';
        const request = frame.payload?.path ? ` ${frame.payload.method} ${frame.payload.path}` : '';
        return `${c.time}ms ${c.protocol} ${frame.l3?.srcIp} > ${frame.l3?.dstIp}${request}${data}`;
    }).join('\n') || 'No packets captured yet.',
    macchanger: (sim, dev, args) => {
        const random = args.includes('-r');
        const [iface = 'FastEthernet0'] = plain(args, ['-m']);
        if (!random && !option(args, '-m')) {
            return 'Usage: macchanger -m <mac> | -r <interface>';
        }
        const res = changeMac(sim, dev, iface, random ? null : option(args, '-m'));
        return res.success ? `Current MAC: ${res.before}\nNew MAC:     ${res.after}` : 'macchanger: wrong interface or address';
    },
    hping3: (sim, dev, args) => {
        const [ip] = plain(args, ['-p', '-c']);
        if (!args.includes('-S') || !ip || parseIPv4(ip) === null) {
            return 'Usage: hping3 -S -p <port> -c <count> <ip>';
        }
        const port = Number(option(args, '-p') || 80);
        const res = synFlood(sim, dev, ip, port, Number(option(args, '-c') || 100));
        return `${res.sent} SYN packets to ${ip}:${port}. Half open connections on the target: ${res.halfOpen}.`
            + `${res.refusing ? ' It no longer accepts connections.' : ' It still accepts connections.'}`;
    },
    'airodump-ng': (sim) => listWireless(sim).map((n) => `${n.ssid}${n.hidden ? ' (hidden name)' : ''}  `
        + `${n.security.toUpperCase()}  clients: ${n.clients.join(', ') || '-'}`).join('\n') || 'No wireless networks.',
    'aircrack-ng': (sim, dev, args) => {
        const res = crackWireless(sim, args.join(' '));
        return res.found && res.key ? `KEY FOUND! [ ${res.key} ]\n${res.message}` : res.message;
    },
};

/**
 * Run a command of the attacker.
 *
 * @param {object} sim
 * @param {object} dev
 * @param {string[]} tokens
 * @returns {string|null} null when the command is not one of these, or the device is not an attacker
 */
export function attackCommand(sim, dev, tokens) {
    const tool = Object.prototype.hasOwnProperty.call(TOOLS, tokens[0].toLowerCase()) ? TOOLS[tokens[0].toLowerCase()] : null;
    if (!tool || dev.type !== 'attacker') {
        return null;
    }
    return tool(sim, dev, tokens.slice(1));
}
