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
 * Export of captured frames as a pcap file (libpcap format, Ethernet) that Wireshark opens.
 *
 * @module     filter_netlab/engine/pcap-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable no-bitwise */
import {parseIPv4} from './ip-lazy';
import {parseIPv6} from './ipv6-lazy';

const ICMP_TYPES = {'echo-request': [8, 0], 'echo-reply': [0, 0], 'dest-unreachable': [3, 0], 'time-exceeded': [11, 0]};
const ICMPV6_TYPES = {
    'echo-request': 128, 'echo-reply': 129, 'neighbor-solicitation': 135, 'neighbor-advertisement': 136,
    'router-solicitation': 133, 'router-advertisement': 134,
};
const TCP_FLAGS = {FIN: 1, SYN: 2, RST: 4, PSH: 8, ACK: 16, URG: 32};
const IP_PROTOCOLS = {ICMP: 1, TCP: 6, UDP: 17, GRE: 47, ICMPv6: 58};
/** The epoch of the simulation clock: 2026-01-01 00:00:00 UTC, in seconds. */
const EPOCH_SECONDS = 1767225600;

/**
 * Bytes of a MAC address.
 *
 * @param {string|undefined} mac
 * @returns {number[]}
 */
function macBytes(mac) {
    const parts = String(mac || '00:00:00:00:00:00').split(/[:.-]/);
    const hex = parts.length === 3 ? parts.flatMap((p) => [p.slice(0, 2), p.slice(2)]) : parts;
    return hex.map((h) => parseInt(h, 16) || 0).slice(0, 6);
}

/**
 * Bytes of an IPv4 address.
 *
 * @param {string|undefined} ip
 * @returns {number[]}
 */
function ipBytes(ip) {
    const value = parseIPv4(ip || '0.0.0.0') ?? 0;
    return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

/**
 * Bytes of an IPv6 address.
 *
 * @param {string|undefined} ip
 * @returns {number[]}
 */
function ip6Bytes(ip) {
    let value = parseIPv6(ip || '::') ?? 0n;
    const out = [];
    for (let i = 0; i < 16; i++) {
        out.unshift(Number(value & 255n));
        value >>= 8n;
    }
    return out;
}

const u16 = (n) => [(n >> 8) & 255, n & 255];
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const text = (s) => Array.from(new TextEncoder().encode(String(s)));

/**
 * Internet checksum (RFC 1071) of bytes.
 *
 * @param {number[]} bytes
 * @returns {number}
 */
export function internetChecksum(bytes) {
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 2) {
        sum += (bytes[i] << 8) | (bytes[i + 1] ?? 0);
    }
    while (sum >> 16) {
        sum = (sum & 0xffff) + (sum >> 16);
    }
    return (~sum) & 0xffff;
}

/**
 * Application data of a frame as text, so that Wireshark shows something readable.
 *
 * @param {object} frame
 * @returns {number[]}
 */
function appData(frame) {
    const p = frame.payload;
    if (!p) {
        return [];
    }
    if (p.protocol === 'HTTP' || p.method || p.path) {
        return text(`${p.method || 'GET'} ${p.path || '/'} HTTP/1.1\r\nHost: ${p.host || frame.l3?.dstIp || ''}\r\n\r\n`);
    }
    const copy = {...p};
    delete copy.innerFrame;
    return text(JSON.stringify(copy));
}

/**
 * The ARP packet.
 *
 * @param {object} p
 * @returns {number[]}
 */
function arpPacket(p) {
    return [...u16(1), ...u16(0x0800), 6, 4, ...u16(p.op === 'reply' ? 2 : 1), ...macBytes(p.senderMac), ...ipBytes(p.senderIp),
        ...macBytes(p.targetMac), ...ipBytes(p.targetIp)];
}

/**
 * The ICMP message of an IPv4 packet.
 *
 * @param {object} p
 * @returns {number[]}
 */
function icmpMessage(p) {
    const [type, code] = ICMP_TYPES[p.type] || [Number(p.type) || 0, 0];
    const body = [...u16(p.icmpId ?? 1), ...u16(p.seq ?? 1), ...text('abcdefghijklmnopqrstuvwabcdefghi')];
    const head = [type, p.code ?? code, 0, 0, ...body];
    const sum = internetChecksum(head);
    head[2] = sum >> 8;
    head[3] = sum & 255;
    return head;
}

/**
 * The transport segment of an IPv4 packet.
 *
 * @param {object} frame
 * @returns {number[]}
 */
function transport(frame) {
    const proto = frame.l3.nextProto;
    const data = appData(frame);
    if (proto === 'ICMP') {
        return icmpMessage(frame.payload || {});
    }
    if (proto === 'UDP') {
        return [...u16(frame.l4?.srcPort || 0), ...u16(frame.l4?.dstPort || 0), ...u16(8 + data.length), 0, 0, ...data];
    }
    if (proto === 'TCP') {
        const flags = (frame.l4?.flags || []).reduce((acc, f) => acc | (TCP_FLAGS[f] || 0), 0);
        return [...u16(frame.l4?.srcPort || 0), ...u16(frame.l4?.dstPort || 0),
            ...u32(frame.l4?.seq || 0), ...u32(frame.l4?.ack || 0),
            0x50, flags, ...u16(64240), 0, 0, 0, 0, ...data];
    }
    return data;
}

/**
 * An IPv4 packet with a valid header checksum.
 *
 * @param {object} frame
 * @returns {number[]}
 */
function ipv4Packet(frame) {
    const body = transport(frame);
    const head = [0x45, 0, ...u16(20 + body.length), ...u16(Number(String(frame.id).replace(/\D/g, '')) & 0xffff), 0x40, 0,
        frame.l3.ttl ?? 64, IP_PROTOCOLS[frame.l3.nextProto] ?? 0, 0, 0, ...ipBytes(frame.l3.srcIp), ...ipBytes(frame.l3.dstIp)];
    const sum = internetChecksum(head);
    head[10] = sum >> 8;
    head[11] = sum & 255;
    return [...head, ...body];
}

/**
 * An IPv6 packet with an ICMPv6 message or raw data.
 *
 * @param {object} frame
 * @returns {number[]}
 */
function ipv6Packet(frame) {
    const p = frame.payload || {};
    const body = frame.l3.nextProto === 'ICMPv6'
        ? [ICMPV6_TYPES[p.type] ?? 0, 0, 0, 0, ...u16(p.icmpId ?? 1), ...u16(p.seq ?? 1), ...text('netlab')]
        : appData(frame);
    return [0x60, 0, 0, 0, ...u16(body.length), IP_PROTOCOLS[frame.l3.nextProto] ?? 59, frame.l3.ttl ?? 64,
        ...ip6Bytes(frame.l3.srcIp), ...ip6Bytes(frame.l3.dstIp), ...body];
}

/**
 * The bytes of one Ethernet frame.
 *
 * @param {object} frame
 * @returns {number[]}
 */
export function frameBytes(frame) {
    const l2 = frame.l2 || {};
    const type = {ARP: 0x0806, IPv4: 0x0800, IPv6: 0x86dd}[l2.etherType] ?? 0x0800;
    const head = [...macBytes(l2.dstMac), ...macBytes(l2.srcMac)];
    if (l2.vlanId) {
        head.push(0x81, 0x00, ...u16(l2.vlanId & 0x0fff));
    }
    head.push(...u16(type));
    let body = [];
    if (l2.etherType === 'ARP' && frame.payload) {
        body = arpPacket(frame.payload);
    } else if (frame.l3?.version === 6 || l2.etherType === 'IPv6') {
        body = ipv6Packet(frame);
    } else if (frame.l3) {
        body = ipv4Packet(frame);
    }
    const bytes = [...head, ...body];
    while (bytes.length < 60) {
        bytes.push(0);
    }
    return bytes;
}

/**
 * A pcap file (classic libpcap, microsecond timestamps, link type Ethernet) with the captured packets of a sniffer.
 *
 * @param {Array<{time: number, frame: object}>} packets Captured packets, `time` in simulated milliseconds
 * @returns {Uint8Array}
 */
export function packetsToPcap(packets) {
    const out = [...[0xd4, 0xc3, 0xb2, 0xa1], 2, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 0, 0, 1, 0, 0, 0];
    const le32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    for (const packet of packets) {
        const bytes = frameBytes(packet.frame);
        const ms = Math.max(0, Math.round(packet.time || 0));
        out.push(...le32(EPOCH_SECONDS + Math.floor(ms / 1000)), ...le32((ms % 1000) * 1000),
            ...le32(bytes.length), ...le32(bytes.length),
            ...bytes);
    }
    return Uint8Array.from(out);
}
