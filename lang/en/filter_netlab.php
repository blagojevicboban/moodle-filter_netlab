<?php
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
 * Strings for component 'filter_netlab', language 'en'.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['filtername'] = 'NetLab Viewer';
$string['pluginname'] = 'NetLab Viewer';
$string['privacy:metadata'] = 'The NetLab Viewer filter does not store any personal data.';
$string['ui_access'] = 'Access';
$string['ui_access_vlan_id'] = 'Access VLAN ID';
$string['ui_add_hub_to_canvas'] = 'Add Hub to canvas';
$string['ui_add_inline_packet_sniffer_tap'] = 'Add inline Packet Sniffer tap to canvas';
$string['ui_add_l2_switch_to_canvas'] = 'Add L2 Switch to canvas';
$string['ui_add_l3_switch_to_canvas'] = 'Add L3 Switch to canvas';
$string['ui_add_pc_to_canvas'] = 'Add PC to canvas';
$string['ui_add_router_to_canvas'] = 'Add Router to canvas';
$string['ui_add_server_to_canvas'] = 'Add Server to canvas';
$string['ui_add_smartphone_to_canvas'] = 'Add Smartphone to canvas';
$string['ui_add_wan_cloud_to_canvas'] = 'Add WAN Cloud to canvas';
$string['ui_add_wireless_access_point_to'] = 'Add Wireless Access Point to canvas';
$string['ui_add_wireless_laptop_to_canvas'] = 'Add Wireless Laptop to canvas';
$string['ui_added'] = 'Added {$a->id} ({$a->type}).';
$string['ui_added_canvas_note'] = 'Added canvas note.';
$string['ui_all_devices'] = 'All devices';
$string['ui_application'] = 'Application';
$string['ui_cable'] = 'Cable ({$a->cable}):';
$string['ui_cable_tool_click_first_device'] = 'Cable tool: Click first device, then second device to connect.';
$string['ui_calc'] = 'Subnets';
$string['ui_calc_address'] = 'Address and prefix or mask';
$string['ui_calc_block'] = 'Block to divide';
$string['ui_calc_broadcast'] = 'Broadcast';
$string['ui_calc_class'] = 'Class';
$string['ui_calc_close'] = 'Close';
$string['ui_calc_hosts'] = 'Usable hosts';
$string['ui_calc_invalid'] = 'Enter a valid IPv4 address and prefix, for example 10.0.0.5/24.';
$string['ui_calc_ip_binary'] = 'Address in binary';
$string['ui_calc_mask'] = 'Mask';
$string['ui_calc_mask_binary'] = 'Mask in binary';
$string['ui_calc_name'] = 'Name';
$string['ui_calc_network'] = 'Network';
$string['ui_calc_nofit'] = 'does not fit';
$string['ui_calc_open'] = 'Subnet calculator and VLSM planner';
$string['ui_calc_plan'] = 'Plan VLSM';
$string['ui_calc_range'] = 'Host range';
$string['ui_calc_requirements'] = 'Subnets needed, one per line: name and number of hosts';
$string['ui_calc_scope'] = 'Type';
$string['ui_calc_title'] = 'Subnet calculator';
$string['ui_calc_used'] = 'Used {$a->used} of {$a->total} addresses.';
$string['ui_calc_wanted'] = 'Hosts';
$string['ui_calc_wildcard'] = 'Wildcard mask';
$string['ui_cancel'] = 'Cancel';
$string['ui_clear'] = 'Clear';
$string['ui_click_a_device_on_the'] = 'Click a device on the topology to inspect its interfaces, CLI terminal, or Desktop tools.';
$string['ui_click_a_pc_to_request'] = 'Click a PC to request a DHCP lease';
$string['ui_click_any_event_to_inspect'] = 'Click any event to inspect OSI Layers 1-7.';
$string['ui_click_anywhere_on_the_canvas'] = 'Click anywhere on the canvas to place the new device.';
$string['ui_close_inspector'] = 'Close inspector';
$string['ui_cloud'] = '+ Cloud';
$string['ui_command_prompt_type_help_for'] = '{$a->hostname} Command Prompt. Type \'help\' for commands.';
$string['ui_complex_pdu'] = 'Complex PDU:';
$string['ui_config'] = 'Config';
$string['ui_config_error'] = 'Config error: {$a->message}';
$string['ui_connect'] = 'Connect';
$string['ui_connect_with_crossover_cable'] = 'Connect with crossover cable';
$string['ui_connect_with_fiber_optic_cable'] = 'Connect with fiber-optic cable';
$string['ui_connect_with_serial_cable'] = 'Connect with serial cable';
$string['ui_connect_with_straight_through_cable'] = 'Connect with straight-through cable';
$string['ui_connected'] = 'Connected {$a->hostname}:{$a->value} <-> {$a->hostname2}:{$a->value2}.';
$string['ui_converge'] = '↻ Converge';
$string['ui_cross'] = '⋯ Cross';
$string['ui_ctx_add_note'] = 'Add note here';
$string['ui_ctx_cli'] = 'Open CLI';
$string['ui_ctx_config'] = 'Settings (Config)';
$string['ui_ctx_delete_cable'] = 'Delete cable';
$string['ui_ctx_delete_device'] = 'Delete device';
$string['ui_ctx_delete_note'] = 'Delete note';
$string['ui_ctx_desktop'] = 'Open Desktop';
$string['ui_ctx_physical'] = 'Physical (modules)';
$string['ui_ctx_power_off'] = 'Power off';
$string['ui_ctx_power_on'] = 'Power on';
$string['ui_data_link'] = 'Data Link';
$string['ui_default_gateway'] = 'Default Gateway';
$string['ui_delete'] = '✕ Delete';
$string['ui_delete_device_cable_or_note'] = 'Delete device, cable, or note';
$string['ui_delete_tool_click_a_device'] = 'Delete tool: Click a device or cable to remove it.';
$string['ui_desktop'] = 'Desktop';
$string['ui_destination_has_no_ipv4_address'] = 'Destination {$a->hostname} has no IPv4 address for HTTP.';
$string['ui_destination_has_no_ipv4_or'] = 'Destination {$a->hostname} has no IPv4 or IPv6 address configured.';
$string['ui_device'] = 'Device:';
$string['ui_device_is_locked'] = 'Device {$a->hostname} is locked.';
$string['ui_dhcp'] = 'DHCP';
$string['ui_dhcp_failed_on_no_dhcp'] = '✕ DHCP failed on {$a->hostname} (no DHCP server or relay reachable).';
$string['ui_dhcp_lease_on_gw'] = '✓ DHCP Lease on {$a->hostname}: {$a->ip}/{$a->prefix} (GW {$a->defaultRouter})';
$string['ui_dhcp_renew'] = 'DHCP Renew';
$string['ui_dhcp_request_click_any_client'] = 'DHCP Request: Click any client PC to request an IP lease.';
$string['ui_disconnected_cable'] = 'Disconnected cable {$a->linkId}.';
$string['ui_dns_server'] = 'DNS Server';
$string['ui_download_topology_as_netlab_v1'] = 'Download topology as netlab/v1 JSON';
$string['ui_download_topology_diagram_as_svg'] = 'Download topology diagram as SVG';
$string['ui_e_g_school_wifi'] = 'e.g. School-WiFi';
$string['ui_empty_slot'] = '-- Empty Slot --';
$string['ui_encoding_mime_tls_framing'] = 'Encoding / MIME / TLS framing';
$string['ui_enter_cli_command'] = 'Enter CLI command...';
$string['ui_error'] = 'Error: {$a->status}';
$string['ui_exitfullscreen'] = 'Exit full screen';
$string['ui_failed'] = '✕ Failed: {$a->hostname} → {$a->hostname2} ({$a->ip}){$a->reason}';
$string['ui_failed_to_parse_json_file'] = 'Failed to parse JSON file.';
$string['ui_fiber'] = '═ Fiber';
$string['ui_filter'] = 'Filter:';
$string['ui_filter_events_by_device'] = 'Filter events by device';
$string['ui_flow'] = 'Flow #{$a->flowId}';
$string['ui_fullscreen'] = 'Full screen';
$string['ui_go'] = 'Go';
$string['ui_hardware_model'] = 'Hardware Model';
$string['ui_hostname'] = 'Hostname';
$string['ui_http'] = 'HTTP {$a->status}';
$string['ui_http_2'] = 'HTTP {$a->error}';
$string['ui_http_failed'] = '✕ HTTP Failed: {$a->hostname} → {$a->hostname2} ({$a->status})';
$string['ui_http_from'] = '[HTTP {$a->status} from {$a->serverIp}] {$a->body}';
$string['ui_http_ok'] = '✓ HTTP {$a->status} OK: {$a->hostname} → {$a->hostname2} ({$a->ip})';
$string['ui_http_pdu'] = 'HTTP PDU';
$string['ui_http_pdu_tcp_80_click'] = 'HTTP PDU (TCP/80): Click client PC, then Web Server.';
$string['ui_http_www_tsp_edu_rs'] = 'http://www.tsp.edu.rs or IP';
$string['ui_hub'] = '+ Hub';
$string['ui_import_a_netlab_v1_topology'] = 'Import a netlab/v1 topology JSON file';
$string['ui_import_json'] = 'Import JSON';
$string['ui_imported_topology_devices'] = 'Imported topology ({$a->devices} devices).';
$string['ui_installed_in_slot'] = 'Installed {$a->chosen} in Slot {$a->s}.';
$string['ui_interfaces'] = 'Interfaces';
$string['ui_invalid_netlab_json_file'] = 'Invalid NetLab JSON file.';
$string['ui_ipv4_address'] = 'IPv4 Address';
$string['ui_ipv6_failed'] = '✕ IPv6 Failed: {$a->hostname} → {$a->hostname2} ({$a->ipv6})';
$string['ui_ipv6_successful_rtt_ms_hoplimit'] = '✓ IPv6 Successful: {$a->hostname} → {$a->hostname2} ({$a->ipv6}), RTT={$a->rttMs}ms, HopLimit={$a->ttl}';
$string['ui_json'] = 'JSON';
$string['ui_laptop'] = '+ Laptop';
$string['ui_layer'] = 'Layer {$a->num} ({$a->name}): ';
$string['ui_load_topology_preset'] = 'Load topology preset';
$string['ui_netlab_cli_type_for_help'] = 'NetLab CLI — {$a->hostname}. Type \'?\' for help or \'enable\' to begin.';
$string['ui_netlab_network_topology_canvas'] = 'NetLab network topology canvas';
$string['ui_network'] = 'Network';
$string['ui_no_free_port_available_on'] = 'No free {$a->mediaNeeded} port available on {$a->hostname} or {$a->hostname2}.';
$string['ui_no_packets_captured_yet_send'] = 'No packets captured yet. Send a Ping/HTTP/GRE packet across this link.';
$string['ui_note'] = '+ Note';
$string['ui_note_2'] = 'Note {$a->notes}';
$string['ui_pause'] = 'Pause';
$string['ui_pdu_list'] = 'PDU List';
$string['ui_phone'] = '+ Phone';
$string['ui_physical'] = 'Physical';
$string['ui_ping_pdu'] = 'Ping PDU';
$string['ui_ping_pdu_icmp_ipv6_click'] = 'Ping PDU (ICMP/IPv6): Click source device, then destination device.';
$string['ui_place_a_text_note_on'] = 'Place a text note on the canvas';
$string['ui_play'] = 'Play';
$string['ui_power_off_the_device_top'] = 'Power OFF the device (top-right button) to install or remove expansion modules.';
$string['ui_powered_converged_stp_ospf_hsrp'] = '{$a->hostname} powered {$a->state} (converged STP/OSPF/HSRP/Wi-Fi).';
$string['ui_presentation'] = 'Presentation';
$string['ui_re_run_wireless_stp_ospfv2'] = 'Re-run Wireless, STP, OSPFv2, and HSRP convergence';
$string['ui_ready_status'] = 'Ready: click any device to configure it or use Send PDU to test connectivity.';
$string['ui_realtime_mode'] = 'Realtime Mode';
$string['ui_redo'] = 'Redo';
$string['ui_redo_applied'] = 'Redo applied.';
$string['ui_redo_change_ctrl_y'] = 'Redo change (Ctrl+Y)';
$string['ui_removed'] = 'Removed {$a->hostname}.';
$string['ui_removed_canvas_note'] = 'Removed canvas note.';
$string['ui_removed_module_from_slot'] = 'Removed module from Slot {$a->s}.';
$string['ui_reset'] = 'Reset';
$string['ui_reset_zoom_and_pan'] = 'Reset zoom and pan';
$string['ui_router'] = '+ Router';
$string['ui_rtt_ms'] = 'RTT {$a->rttMs}ms';
$string['ui_scope_linklocal'] = 'link-local';
$string['ui_scope_loopback'] = 'loopback';
$string['ui_scope_multicast'] = 'multicast';
$string['ui_scope_private'] = 'private (RFC 1918)';
$string['ui_scope_public'] = 'public';
$string['ui_scope_reserved'] = 'reserved';
$string['ui_select'] = 'Select';
$string['ui_select_and_inspect_devices'] = 'Select and inspect devices';
$string['ui_select_destination_device_to_connect'] = 'Select destination device to connect to {$a->hostname} ({$a->cable}).';
$string['ui_select_ports_to_connect'] = 'Select ports to connect';
$string['ui_select_tool_click_a_device'] = 'Select tool: Click a device to inspect or drag to reposition.';
$string['ui_send_complex_pdu'] = 'Send Complex PDU';
$string['ui_send_icmp_icmpv6_ping_between'] = 'Send ICMP / ICMPv6 Ping between two devices';
$string['ui_send_tcp_http_get_from'] = 'Send TCP/HTTP GET from PC to Web Server';
$string['ui_server'] = '+ Server';
$string['ui_session'] = 'Session';
$string['ui_simulation_event_list'] = 'Simulation Event List';
$string['ui_simulation_mode'] = 'Simulation Mode';
$string['ui_simulation_speed'] = 'Simulation speed';
$string['ui_slot'] = 'Slot {$a->s}';
$string['ui_sniffer'] = '+ Sniffer';
$string['ui_source_now_click_destination_device'] = '{$a->proto} source: {$a->hostname}. Now click destination device.';
$string['ui_speed'] = 'Speed:';
$string['ui_step'] = 'Step';
$string['ui_stp_root_bridge_prio'] = 'STP: Root Bridge (prio {$a->stpPriority})';
$string['ui_straight'] = '— Straight';
$string['ui_subnet_mask'] = 'Subnet Mask';
$string['ui_successful_rtt_ms_ttl'] = '✓ Successful: {$a->hostname} → {$a->hostname2} ({$a->ip}), RTT={$a->rttMs}ms, TTL={$a->ttl}';
$string['ui_svg'] = 'SVG';
$string['ui_switch'] = '+ Switch';
$string['ui_toggle_device_power_test_failover'] = 'Toggle device power (test failover)';
$string['ui_toggle_realtime_vs_step_by'] = 'Toggle Realtime vs step-by-step Simulation Mode';
$string['ui_transport'] = 'Transport';
$string['ui_trunk'] = 'Trunk';
$string['ui_undo'] = 'Undo';
$string['ui_undo_applied'] = 'Undo applied.';
$string['ui_undo_last_change_ctrl_z'] = 'Undo last change (Ctrl+Z)';
$string['ui_wi_fi_ssid'] = 'Wi-Fi SSID';
$string['ui_wireless_stp_ospfv2_and_hsrp'] = 'Wireless, STP, OSPFv2, and HSRP converged.';
$string['ui_wpa2_passphrase_blank_open'] = 'WPA2 Passphrase (blank = Open)';
$string['ui_wpa2_password'] = 'WPA2 password';
$string['ui_zoom'] = 'Zoom +';
$string['ui_zoom_2'] = 'Zoom -';
$string['ui_zoom_in'] = 'Zoom in';
$string['ui_zoom_out'] = 'Zoom out';
