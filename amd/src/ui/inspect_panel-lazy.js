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
 * Inspect view: the ARP, MAC address and routing tables of a device without opening the CLI, and the pcap download of a sniffer.
 *
 * @module     filter_netlab/ui/inspect_panel-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {inspectDevice} from '../engine/inspect-lazy';
import {packetsToPcap} from '../engine/pcap-lazy';
import {str} from '../strings-lazy';

/**
 * A table with a caption, or a short "Empty" note.
 *
 * @param {string} caption
 * @param {Array<Array<string>>} columns key and header text
 * @param {object[]} rows
 * @returns {HTMLElement}
 */
function table(caption, columns, rows) {
    const wrap = document.createElement('div');
    wrap.className = 'netlab-inspect-table';
    const title = document.createElement('div');
    title.className = 'netlab-inspect-caption';
    title.textContent = `${caption} (${rows.length})`;
    wrap.appendChild(title);
    if (!rows.length) {
        const empty = document.createElement('div');
        empty.className = 'netlab-empty-inspector';
        empty.textContent = str('ui_inspect_empty');
        wrap.appendChild(empty);
        return wrap;
    }
    const t = document.createElement('table');
    t.className = 'netlab-table';
    const head = t.createTHead().insertRow();
    columns.forEach(([, text]) => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = text;
        head.appendChild(th);
    });
    const body = t.createTBody();
    for (const row of rows) {
        const tr = body.insertRow();
        columns.forEach(([key]) => {
            tr.insertCell().textContent = row[key] === undefined || row[key] === null ? '' : String(row[key]);
        });
    }
    wrap.appendChild(t);
    return wrap;
}

/**
 * Route row with the "AD/metric" text.
 *
 * @param {object} r
 * @returns {object}
 */
function withMetric(r) {
    return {...r, metric: `${r.ad}/${r.metric}`};
}

/**
 * The Inspect section of a device (a collapsible block with the tables).
 *
 * @param {HTMLElement} container
 * @param {object} sim NetworkSimulator
 * @param {object} dev
 */
export function renderInspect(container, sim, dev) {
    const tables = inspectDevice(sim, dev);
    const details = document.createElement('details');
    details.className = 'netlab-inspect';
    const summary = document.createElement('summary');
    summary.textContent = str('ui_inspect_title');
    details.appendChild(summary);
    details.appendChild(table(str('ui_inspect_interfaces'), [
        ['name', str('ui_inspect_col_interface')], ['status', str('ui_inspect_col_status')],
        ['protocol', str('ui_inspect_col_protocol')],
        ['ip', str('ui_inspect_col_ip')],
        ...(tables.interfaces.some((i) => i.ipv6) ? [['ipv6', str('ui_ipv6_address')]] : []),
        ['vlan', str('ui_inspect_col_vlan')],
    ], tables.interfaces));
    details.appendChild(table(str('ui_inspect_arp'), [['ip', str('ui_inspect_col_ip')], ['mac', str('ui_inspect_col_mac')],
        ['iface', str('ui_inspect_col_interface')]], tables.arp));
    if (dev.isSwitch()) {
        details.appendChild(table(str('ui_inspect_mac'), [['vlan', str('ui_inspect_col_vlan')], ['mac', str('ui_inspect_col_mac')],
            ['iface', str('ui_inspect_col_interface')]], tables.mac));
    }
    const routeColumns = [['code', str('ui_inspect_col_type')], ['network', str('ui_inspect_col_network')], ['prefix', '/'],
        ['via', str('ui_inspect_col_via')], ['iface', str('ui_inspect_col_interface')], ['metric', str('ui_inspect_col_metric')]];
    if (tables.routes.length) {
        details.appendChild(table(str('ui_inspect_routes'), routeColumns, tables.routes.map(withMetric)));
    }
    if (tables.routes6.length) {
        details.appendChild(table(str('ui_inspect_routes6'), routeColumns, tables.routes6.map(withMetric)));
    }
    container.appendChild(details);
}

/**
 * The button that downloads the packets captured by a sniffer as a pcap file.
 *
 * @param {object} dev Sniffer
 * @returns {HTMLButtonElement}
 */
export function pcapButton(dev) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'netlab-btn';
    button.textContent = str('ui_download_pcap');
    button.title = str('ui_download_pcap_title');
    button.addEventListener('click', () => {
        const blob = new Blob([packetsToPcap(dev.capturedPackets)], {type: 'application/vnd.tcpdump.pcap'});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${dev.hostname || dev.id}.pcap`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    });
    return button;
}
