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
 * Groups of the topology presets. A preset of no group is listed with the other network exercises.
 *
 * @module     filter_netlab/preset_groups-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const PRESET_GROUPS = [
    {
        // Computer networks, third year (curriculum of 2024), in the order of the exercises.
        key: 'ui_group_rm3',
        presets: [
            'topology_bus', 'topology_ring', 'topology_star', 'topology_extended_star', 'topology_mesh',
            'syslog_tftp_mail_sniffer', 'tcp_handshake', 'udp_dns', 'basic_lan', 'ipv4_classes', 'public_private_nat',
            'subnet_fixed', 'vlsm_three_subnets', 'subnet_vlsm_personal',
            'cable_choice', 'cable_straight', 'cable_crossover', 'cable_troubleshoot',
            'connect_two_lans', 'router_on_a_stick', 'wifi_wpa2_dhcp', 'ap_modes', 'troubleshooting_lab', 'troubleshooting_vlan',
            'vm_network_modes', 'vm_bridged_service', 'vm_nat_forward', 'vm_internal_lab', 'vm_vs_container',
            'dns_hierarchy', 'dns_mail_mx', 'troubleshooting_dns', 'dhcp_dora', 'troubleshooting_dhcp',
            'http_vhosts', 'reverse_proxy', 'http_load_test', 'file_service_ftp', 'email_imap',
            'capstone_school', 'capstone_cafe',
        ],
    },
    {
        // Protection of information systems, fourth year: the network part.
        key: 'ui_group_zis',
        presets: [
            'port_security_ssh', 'standard_acl', 'extended_acl_http', 'static_nat_dmz', 'firewall_dmz', 'port_scan_ids',
            'arp_mitm', 'dhcp_snooping', 'proxy_filter', 'wifi_hardening',
        ],
    },
];

/**
 * The presets in their groups, each preset once.
 *
 * @param {string[]} all keys of every preset
 * @returns {Array<{key: string, presets: string[]}>}
 */
export function groupedPresets(all) {
    const used = new Set(PRESET_GROUPS.flatMap((g) => g.presets));
    return [
        ...PRESET_GROUPS.map((g) => ({key: g.key, presets: g.presets.filter((p) => all.includes(p))})),
        {key: 'ui_group_other', presets: all.filter((p) => !used.has(p))},
    ];
}
