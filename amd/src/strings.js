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
 * Moodle AMD viewer entrypoint for filter_netlab.
 * Finds all `[data-netlab]` containers on the page and mounts NetLabWorkspace.
 *
 * @module     filter_netlab/strings
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */


/**
 * Texts of the NetLab workspace: the English fallback (also used by the Node tests and the standalone demo page)
 * and the texts loaded from the language files of filter_netlab by filter_netlab/langload.
 */

/* eslint-disable max-len */
export const STR = {
    'ui_ctx_config': 'Settings (Config)',
    'ui_ctx_cli': 'Open CLI',
    'ui_ctx_desktop': 'Open Desktop',
    'ui_ctx_physical': 'Physical (modules)',
    'ui_ctx_power_on': 'Power on',
    'ui_ctx_power_off': 'Power off',
    'ui_ctx_delete_device': 'Delete device',
    'ui_ctx_delete_cable': 'Delete cable',
    'ui_ctx_delete_note': 'Delete note',
    'ui_ctx_add_note': 'Add note here',
    'ui_ready_status': 'Ready: click any device to configure it or use Send PDU to test connectivity.',
    'ui_interfaces': 'Interfaces',
    'ui_go': 'Go',
    'ui_fullscreen': 'Full screen',
    'ui_exitfullscreen': 'Exit full screen',
    'ui_play': 'Play',
    'ui_pause': 'Pause',
    'ui_step': 'Step',
    'ui_reset': 'Reset',
    'ui_undo_applied': 'Undo applied.',
    'ui_redo_applied': 'Redo applied.',
    'ui_removed': 'Removed {$a->hostname}.',
    'ui_load_topology_preset': 'Load topology preset',
    'ui_ping_pdu_icmp_ipv6_click': 'Ping PDU (ICMP/IPv6): Click source device, then destination device.',
    'ui_http_pdu_tcp_80_click': 'HTTP PDU (TCP/80): Click client PC, then Web Server.',
    'ui_dhcp_request_click_any_client': 'DHCP Request: Click any client PC to request an IP lease.',
    'ui_cable_tool_click_first_device': 'Cable tool: Click first device, then second device to connect.',
    'ui_click_anywhere_on_the_canvas': 'Click anywhere on the canvas to place the new device.',
    'ui_delete_tool_click_a_device': 'Delete tool: Click a device or cable to remove it.',
    'ui_select_tool_click_a_device': 'Select tool: Click a device to inspect or drag to reposition.',
    'ui_select_and_inspect_devices': 'Select and inspect devices',
    'ui_select': 'Select',
    'ui_send_icmp_icmpv6_ping_between': 'Send ICMP / ICMPv6 Ping between two devices',
    'ui_ping_pdu': 'Ping PDU',
    'ui_send_tcp_http_get_from': 'Send TCP/HTTP GET from PC to Web Server',
    'ui_http_pdu': 'HTTP PDU',
    'ui_click_a_pc_to_request': 'Click a PC to request a DHCP lease',
    'ui_dhcp': 'DHCP',
    'ui_add_pc_to_canvas': 'Add PC to canvas',
    'ui_add_wireless_laptop_to_canvas': 'Add Wireless Laptop to canvas',
    'ui_laptop': '+ Laptop',
    'ui_add_smartphone_to_canvas': 'Add Smartphone to canvas',
    'ui_phone': '+ Phone',
    'ui_add_l2_switch_to_canvas': 'Add L2 Switch to canvas',
    'ui_switch': '+ Switch',
    'ui_add_l3_switch_to_canvas': 'Add L3 Switch to canvas',
    'ui_add_hub_to_canvas': 'Add Hub to canvas',
    'ui_hub': '+ Hub',
    'ui_add_router_to_canvas': 'Add Router to canvas',
    'ui_router': '+ Router',
    'ui_add_wireless_access_point_to': 'Add Wireless Access Point to canvas',
    'ui_add_inline_packet_sniffer_tap': 'Add inline Packet Sniffer tap to canvas',
    'ui_sniffer': '+ Sniffer',
    'ui_add_server_to_canvas': 'Add Server to canvas',
    'ui_server': '+ Server',
    'ui_add_wan_cloud_to_canvas': 'Add WAN Cloud to canvas',
    'ui_cloud': '+ Cloud',
    'ui_place_a_text_note_on': 'Place a text note on the canvas',
    'ui_note': '+ Note',
    'ui_connect_with_straight_through_cable': 'Connect with straight-through cable',
    'ui_straight': '— Straight',
    'ui_connect_with_crossover_cable': 'Connect with crossover cable',
    'ui_cross': '⋯ Cross',
    'ui_connect_with_fiber_optic_cable': 'Connect with fiber-optic cable',
    'ui_fiber': '═ Fiber',
    'ui_connect_with_serial_cable': 'Connect with serial cable',
    'ui_delete_device_cable_or_note': 'Delete device, cable, or note',
    'ui_delete': '✕ Delete',
    'ui_undo': 'Undo',
    'ui_undo_last_change_ctrl_z': 'Undo last change (Ctrl+Z)',
    'ui_redo': 'Redo',
    'ui_redo_change_ctrl_y': 'Redo change (Ctrl+Y)',
    'ui_zoom': 'Zoom +',
    'ui_zoom_in': 'Zoom in',
    'ui_zoom_2': 'Zoom -',
    'ui_zoom_out': 'Zoom out',
    'ui_reset_zoom_and_pan': 'Reset zoom and pan',
    'ui_realtime_mode': 'Realtime Mode',
    'ui_simulation_mode': 'Simulation Mode',
    'ui_toggle_realtime_vs_step_by': 'Toggle Realtime vs step-by-step Simulation Mode',
    'ui_converge': '↻ Converge',
    'ui_re_run_wireless_stp_ospfv2': 'Re-run Wireless, STP, OSPFv2, and HSRP convergence',
    'ui_wireless_stp_ospfv2_and_hsrp': 'Wireless, STP, OSPFv2, and HSRP converged.',
    'ui_json': 'JSON',
    'ui_download_topology_as_netlab_v1': 'Download topology as netlab/v1 JSON',
    'ui_imported_topology_devices': 'Imported topology ({$a->devices} devices).',
    'ui_invalid_netlab_json_file': 'Invalid NetLab JSON file.',
    'ui_failed_to_parse_json_file': 'Failed to parse JSON file.',
    'ui_import_json': 'Import JSON',
    'ui_import_a_netlab_v1_topology': 'Import a netlab/v1 topology JSON file',
    'ui_svg': 'SVG',
    'ui_download_topology_diagram_as_svg': 'Download topology diagram as SVG',
    'ui_note_2': 'Note {$a->notes}',
    'ui_added_canvas_note': 'Added canvas note.',
    'ui_added': 'Added {$a->id} ({$a->type}).',
    'ui_removed_canvas_note': 'Removed canvas note.',
    'ui_disconnected_cable': 'Disconnected cable {$a->linkId}.',
    'ui_device_is_locked': 'Device {$a->hostname} is locked.',
    'ui_select_destination_device_to_connect': 'Select destination device to connect to {$a->hostname} ({$a->cable}).',
    'ui_dhcp_lease_on_gw': '✓ DHCP Lease on {$a->hostname}: {$a->ip}/{$a->prefix} (GW {$a->defaultRouter})',
    'ui_dhcp_failed_on_no_dhcp': '✕ DHCP failed on {$a->hostname} (no DHCP server or relay reachable).',
    'ui_source_now_click_destination_device': '{$a->proto} source: {$a->hostname}. Now click destination device.',
    'ui_destination_has_no_ipv4_address': 'Destination {$a->hostname} has no IPv4 address for HTTP.',
    'ui_http': 'HTTP {$a->status}',
    'ui_http_ok': '✓ HTTP {$a->status} OK: {$a->hostname} → {$a->hostname2} ({$a->ip})',
    'ui_http_failed': '✕ HTTP Failed: {$a->hostname} → {$a->hostname2} ({$a->status})',
    'ui_ipv6_successful_rtt_ms_hoplimit': '✓ IPv6 Successful: {$a->hostname} → {$a->hostname2} ({$a->ipv6}), RTT={$a->rttMs}ms, HopLimit={$a->ttl}',
    'ui_ipv6_failed': '✕ IPv6 Failed: {$a->hostname} → {$a->hostname2} ({$a->ipv6})',
    'ui_rtt_ms': 'RTT {$a->rttMs}ms',
    'ui_successful_rtt_ms_ttl': '✓ Successful: {$a->hostname} → {$a->hostname2} ({$a->ip}), RTT={$a->rttMs}ms, TTL={$a->ttl}',
    'ui_failed': '✕ Failed: {$a->hostname} → {$a->hostname2} ({$a->ip}){$a->reason}',
    'ui_destination_has_no_ipv4_or': 'Destination {$a->hostname} has no IPv4 or IPv6 address configured.',
    'ui_no_free_port_available_on': 'No free {$a->mediaNeeded} port available on {$a->hostname} or {$a->hostname2}.',
    'ui_connect': 'Connect',
    'ui_connected': 'Connected {$a->hostname}:{$a->value} <-> {$a->hostname2}:{$a->value2}.',
    'ui_cancel': 'Cancel',
    'ui_select_ports_to_connect': 'Select ports to connect',
    'ui_cable': 'Cable ({$a->cable}):',
    'ui_click_a_device_on_the': 'Click a device on the topology to inspect its interfaces, CLI terminal, or Desktop tools.',
    'ui_toggle_device_power_test_failover': 'Toggle device power (test failover)',
    'ui_powered_converged_stp_ospf_hsrp': '{$a->hostname} powered {$a->state} (converged STP/OSPF/HSRP/Wi-Fi).',
    'ui_close_inspector': 'Close inspector',
    'ui_physical': 'Physical',
    'ui_config': 'Config',
    'ui_desktop': 'Desktop',
    'ui_hardware_model': 'Hardware Model',
    'ui_power_off_the_device_top': 'Power OFF the device (top-right button) to install or remove expansion modules.',
    'ui_removed_module_from_slot': 'Removed module from Slot {$a->s}.',
    'ui_installed_in_slot': 'Installed {$a->chosen} in Slot {$a->s}.',
    'ui_empty_slot': '-- Empty Slot --',
    'ui_slot': 'Slot {$a->s}',
    'ui_config_error': 'Config error: {$a->message}',
    'ui_hostname': 'Hostname',
    'ui_default_gateway': 'Default Gateway',
    'ui_dns_server': 'DNS Server',
    'ui_wi_fi_ssid': 'Wi-Fi SSID',
    'ui_e_g_school_wifi': 'e.g. School-WiFi',
    'ui_wpa2_passphrase_blank_open': 'WPA2 Passphrase (blank = Open)',
    'ui_wpa2_password': 'WPA2 password',
    'ui_no_packets_captured_yet_send': 'No packets captured yet. Send a Ping/HTTP/GRE packet across this link.',
    'ui_ipv4_address': 'IPv4 Address',
    'ui_subnet_mask': 'Subnet Mask',
    'ui_access': 'Access',
    'ui_trunk': 'Trunk',
    'ui_access_vlan_id': 'Access VLAN ID',
    'ui_netlab_cli_type_for_help': 'NetLab CLI — {$a->hostname}. Type \'?\' for help or \'enable\' to begin.',
    'ui_enter_cli_command': 'Enter CLI command...',
    'ui_command_prompt_type_help_for': '{$a->hostname} Command Prompt. Type \'help\' for commands.',
    'ui_http_www_tsp_edu_rs': 'http://www.tsp.edu.rs or IP',
    'ui_http_from': '[HTTP {$a->status} from {$a->serverIp}] {$a->body}',
    'ui_error': 'Error: {$a->status}',
    'ui_dhcp_renew': 'DHCP Renew',
    'ui_application': 'Application',
    'ui_encoding_mime_tls_framing': 'Encoding / MIME / TLS framing',
    'ui_presentation': 'Presentation',
    'ui_flow': 'Flow #{$a->flowId}',
    'ui_session': 'Session',
    'ui_transport': 'Transport',
    'ui_network': 'Network',
    'ui_data_link': 'Data Link',
    'ui_layer': 'Layer {$a->num} ({$a->name}): ',
    'ui_simulation_speed': 'Simulation speed',
    'ui_filter_events_by_device': 'Filter events by device',
    'ui_all_devices': 'All devices',
    'ui_simulation_event_list': 'Simulation Event List',
    'ui_speed': 'Speed:',
    'ui_device': 'Device:',
    'ui_send_complex_pdu': 'Send Complex PDU',
    'ui_http_2': 'HTTP {$a->error}',
    'ui_complex_pdu': 'Complex PDU:',
    'ui_filter': 'Filter:',
    'ui_click_any_event_to_inspect': 'Click any event to inspect OSI Layers 1-7.',
    'ui_pdu_list': 'PDU List',
    'ui_clear': 'Clear',
    'ui_netlab_network_topology_canvas': 'NetLab network topology canvas',
    'ui_stp_root_bridge_prio': 'STP: Root Bridge (prio {$a->stpPriority})',
    'ui_calc': 'Subnets',
    'ui_calc_open': 'Subnet calculator and VLSM planner',
    'ui_calc_title': 'Subnet calculator',
    'ui_calc_close': 'Close',
    'ui_calc_address': 'Address and prefix or mask',
    'ui_calc_invalid': 'Enter a valid IPv4 address and prefix, for example 10.0.0.5/24.',
    'ui_calc_network': 'Network',
    'ui_calc_mask': 'Mask',
    'ui_calc_wildcard': 'Wildcard mask',
    'ui_calc_broadcast': 'Broadcast',
    'ui_calc_range': 'Host range',
    'ui_calc_hosts': 'Usable hosts',
    'ui_calc_class': 'Class',
    'ui_calc_scope': 'Type',
    'ui_calc_ip_binary': 'Address in binary',
    'ui_calc_mask_binary': 'Mask in binary',
    'ui_calc_block': 'Block to divide',
    'ui_calc_requirements': 'Subnets needed, one per line: name and number of hosts',
    'ui_calc_plan': 'Plan VLSM',
    'ui_calc_name': 'Name',
    'ui_calc_wanted': 'Hosts',
    'ui_calc_nofit': 'does not fit',
    'ui_calc_used': 'Used {$a->used} of {$a->total} addresses.',
    'ui_scope_public': 'public',
    'ui_scope_private': 'private (RFC 1918)',
    'ui_scope_loopback': 'loopback',
    'ui_scope_linklocal': 'link-local',
    'ui_scope_multicast': 'multicast',
    'ui_scope_reserved': 'reserved',
};
/* eslint-enable max-len */

/**
 * Use the texts loaded from the language files. They are kept on globalThis so that every copy of this module
 * (relative and by-name imports are separate modules in the AMD loader) sees them.
 *
 * @param {Object} map key to text
 */
export const setStrings = (map) => {
    globalThis.netlabStrings = map;
};

/**
 * Get a text with its {$a->name} placeholders filled in.
 *
 * @param {string} key string key (ui_...)
 * @param {Object} [a] placeholder values
 * @returns {string}
 */
export const str = (key, a) => {
    let text = globalThis.netlabStrings?.[key] ?? STR[key] ?? key;
    if (a) {
        text = text.replace(/\{\$a->(\w+)\}/g, (all, name) => (a[name] === undefined ? all : String(a[name])));
    }
    return text;
};
