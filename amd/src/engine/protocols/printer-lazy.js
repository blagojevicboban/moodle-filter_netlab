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
 * Network printer: a host that takes print jobs on TCP port 9100 (RAW) from any host that can reach it.
 *
 * @module     filter_netlab/engine/protocols/printer-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const PRINT_PORT = 9100;

/**
 * Print jobs received by a printer, oldest first.
 *
 * @param {object} printer
 * @returns {Array<{from: string, user: string, text: string, time: number}>}
 */
export function jobsOf(printer) {
    return printer.printer?.jobs || [];
}

/**
 * Send a print job from a host to a printer address.
 *
 * @param {object} sim
 * @param {object} host
 * @param {string} address
 * @param {string} text
 * @returns {string}
 */
function sendJob(sim, host, address, text) {
    const target = Array.from(sim.devices.values()).find((d) => d.type === 'printer'
        && Array.from(d.interfaces.values()).some((nic) => nic.ip === address));
    if (!sim.ping(host.id, address, {count: 1}).success) {
        return `Printing failed: ${address} is not reachable.`;
    }
    if (!target || !target.poweredOn || target.printer?.offline) {
        return `Printing failed: connection to ${address}:${PRINT_PORT} refused.`;
    }
    target.printer = target.printer || {};
    target.printer.jobs = target.printer.jobs || [];
    const from = host.getInterface(Array.from(host.interfaces.keys())[0])?.ip || host.hostname;
    target.printer.jobs.push({from, user: host.hostname, text: text || 'Test page', time: sim.time ?? 0});
    const count = target.printer.jobs.length;
    return `Job sent to ${address}:${PRINT_PORT} (${count} job${count === 1 ? '' : 's'} on the printer).`;
}

/**
 * Commands of printing: `print <ip> [text]` on any host, `jobs`, `printer online|offline` on a printer.
 *
 * @param {object} sim
 * @param {object} dev
 * @param {Array<string>} tokens
 * @returns {string|null} Output, or null when the line is not a printing command.
 */
export function printerCommand(sim, dev, tokens) {
    const cmd = tokens[0].toLowerCase();
    if (cmd === 'print' && dev.type !== 'printer') {
        return tokens[1] ? sendJob(sim, dev, tokens[1], tokens.slice(2).join(' ')) : 'Usage: print <printer ip> [text]';
    }
    if (dev.type !== 'printer') {
        return null;
    }
    if (cmd === 'jobs') {
        const jobs = jobsOf(dev);
        return jobs.length ? jobs.map((j, i) => `${i + 1}. ${j.user} (${j.from}): ${j.text}`).join('\n') : 'No print jobs.';
    }
    if (cmd === 'printer' && ['online', 'offline'].includes((tokens[1] || '').toLowerCase())) {
        dev.printer = dev.printer || {};
        dev.printer.offline = tokens[1].toLowerCase() === 'offline';
        return `Printer is ${tokens[1].toLowerCase()}.`;
    }
    return null;
}
