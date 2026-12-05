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
 * Strings for component 'filter_netlab', language 'sr_lt'.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['filtername'] = 'NetLab simulator računarskih mreža';
$string['pluginname'] = 'NetLab simulator računarskih mreža';
$string['privacy:metadata'] = 'Filter NetLab simulator računarskih mreža ne čuva nikakve lične podatke.';
$string['ui_access'] = 'Access';
$string['ui_access_vlan_id'] = 'ID access VLAN-a';
$string['ui_add_hub_to_canvas'] = 'Dodaj hub na platno';
$string['ui_add_inline_packet_sniffer_tap'] = 'Dodaj sniffer između dva uređaja na platno';
$string['ui_add_l2_switch_to_canvas'] = 'Dodaj L2 switch na platno';
$string['ui_add_l3_switch_to_canvas'] = 'Dodaj L3 switch na platno';
$string['ui_add_pc_to_canvas'] = 'Dodaj računar na platno';
$string['ui_add_router_to_canvas'] = 'Dodaj ruter na platno';
$string['ui_add_server_to_canvas'] = 'Dodaj server na platno';
$string['ui_add_smartphone_to_canvas'] = 'Dodaj pametni telefon na platno';
$string['ui_add_wan_cloud_to_canvas'] = 'Dodaj WAN oblak na platno';
$string['ui_add_wireless_access_point_to'] = 'Dodaj bežičnu pristupnu tačku na platno';
$string['ui_add_wireless_laptop_to_canvas'] = 'Dodaj bežični laptop na platno';
$string['ui_added'] = 'Dodat je uređaj {$a->id} ({$a->type}).';
$string['ui_added_canvas_note'] = 'Dodata je beleška na platnu.';
$string['ui_all_devices'] = 'Svi uređaji';
$string['ui_application'] = 'Aplikacioni';
$string['ui_cable'] = 'Kabl ({$a->cable}):';
$string['ui_cable_tool_click_first_device'] = 'Alat za kabl: kliknite prvi, pa drugi uređaj da ih povežete.';
$string['ui_calc'] = 'Podmreže';
$string['ui_calc_address'] = 'Adresa i prefiks ili maska';
$string['ui_calc_block'] = 'Blok koji se deli';
$string['ui_calc_broadcast'] = 'Broadcast';
$string['ui_calc_class'] = 'Klasa';
$string['ui_calc_close'] = 'Zatvori';
$string['ui_calc_hosts'] = 'Broj hostova';
$string['ui_calc_invalid'] = 'Unesite ispravnu IPv4 adresu i prefiks, na primer 10.0.0.5/24.';
$string['ui_calc_ip_binary'] = 'Adresa binarno';
$string['ui_calc_mask'] = 'Maska';
$string['ui_calc_mask_binary'] = 'Maska binarno';
$string['ui_calc_name'] = 'Naziv';
$string['ui_calc_network'] = 'Mreža';
$string['ui_calc_nofit'] = 'ne staje';
$string['ui_calc_open'] = 'Kalkulator podmreža i VLSM planer';
$string['ui_calc_plan'] = 'Napravi VLSM plan';
$string['ui_calc_range'] = 'Opseg hostova';
$string['ui_calc_requirements'] = 'Potrebne podmreže, po jedna u redu: naziv i broj hostova';
$string['ui_calc_scope'] = 'Vrsta';
$string['ui_calc_title'] = 'Kalkulator podmreža';
$string['ui_calc_used'] = 'Iskorišćeno {$a->used} od {$a->total} adresa.';
$string['ui_calc_wanted'] = 'Hostova';
$string['ui_calc_wildcard'] = 'Wildcard maska';
$string['ui_cancel'] = 'Otkaži';
$string['ui_clear'] = 'Obriši';
$string['ui_click_a_device_on_the'] = 'Kliknite uređaj na topologiji da pregledate njegove interfejse, CLI terminal ili alate za radnu površinu.';
$string['ui_click_a_pc_to_request'] = 'Kliknite računar da zatraži DHCP adresu';
$string['ui_click_any_event_to_inspect'] = 'Kliknite bilo koji događaj da pregledate OSI slojeve 1-7.';
$string['ui_click_anywhere_on_the_canvas'] = 'Kliknite bilo gde na platnu da postavite novi uređaj.';
$string['ui_close_inspector'] = 'Zatvori pregled';
$string['ui_cloud'] = '+ Oblak';
$string['ui_command_prompt_type_help_for'] = '{$a->hostname} komandna linija. Ukucajte \'help\' za spisak komandi.';
$string['ui_complex_pdu'] = 'Složeni PDU:';
$string['ui_config'] = 'Podešavanje';
$string['ui_config_error'] = 'Greška u podešavanju: {$a->message}';
$string['ui_connect'] = 'Poveži';
$string['ui_connect_with_crossover_cable'] = 'Poveži ukrštenim kablom';
$string['ui_connect_with_fiber_optic_cable'] = 'Poveži optičkim kablom';
$string['ui_connect_with_serial_cable'] = 'Poveži serijskim kablom';
$string['ui_connect_with_straight_through_cable'] = 'Poveži pravim kablom';
$string['ui_connected'] = 'Povezano {$a->hostname}:{$a->value} <-> {$a->hostname2}:{$a->value2}.';
$string['ui_converge'] = 'Konvergiraj';
$string['ui_cross'] = 'Ukršteni';
$string['ui_ctx_add_note'] = 'Dodaj belešku ovde';
$string['ui_ctx_cli'] = 'Otvori CLI';
$string['ui_ctx_config'] = 'Podešavanja (Config)';
$string['ui_ctx_delete_cable'] = 'Obriši kabl';
$string['ui_ctx_delete_device'] = 'Obriši uređaj';
$string['ui_ctx_delete_note'] = 'Obriši belešku';
$string['ui_ctx_desktop'] = 'Otvori Desktop';
$string['ui_ctx_physical'] = 'Fizički prikaz (moduli)';
$string['ui_ctx_power_off'] = 'Isključi napajanje';
$string['ui_ctx_power_on'] = 'Uključi napajanje';
$string['ui_data_link'] = 'Sloj veze podataka';
$string['ui_default_gateway'] = 'Podrazumevani gejtvej';
$string['ui_delete'] = 'Obriši';
$string['ui_delete_device_cable_or_note'] = 'Obriši uređaj, kabl ili belešku';
$string['ui_delete_tool_click_a_device'] = 'Alat za brisanje: kliknite uređaj ili kabl da ga uklonite.';
$string['ui_desktop'] = 'Radna površina';
$string['ui_destination_has_no_ipv4_address'] = 'Odredište {$a->hostname} nema IPv4 adresu za HTTP.';
$string['ui_destination_has_no_ipv4_or'] = 'Odredište {$a->hostname} nema podešenu IPv4 ni IPv6 adresu.';
$string['ui_device'] = 'Uređaj:';
$string['ui_device_is_locked'] = 'Uređaj {$a->hostname} je zaključan.';
$string['ui_dhcp'] = 'DHCP';
$string['ui_dhcp_failed_on_no_dhcp'] = '✕ DHCP nije uspeo na uređaju {$a->hostname} (nema dostupnog DHCP servera ni relaya).';
$string['ui_dhcp_lease_on_gw'] = '✓ DHCP zakup na uređaju {$a->hostname}: {$a->ip}/{$a->prefix} (GW {$a->defaultRouter})';
$string['ui_dhcp_renew'] = 'Obnovi DHCP';
$string['ui_dhcp_request_click_any_client'] = 'DHCP zahtev: kliknite bilo koji klijentski računar da zatraži IP adresu.';
$string['ui_disconnected_cable'] = 'Kabl {$a->linkId} je isključen.';
$string['ui_dns_server'] = 'DNS server';
$string['ui_download_topology_as_netlab_v1'] = 'Preuzmi topologiju kao netlab/v1 JSON';
$string['ui_download_topology_diagram_as_svg'] = 'Preuzmi dijagram topologije kao SVG';
$string['ui_e_g_school_wifi'] = 'npr. Školska-WiFi';
$string['ui_empty_slot'] = '-- Prazan slot --';
$string['ui_encoding_mime_tls_framing'] = 'Kodiranje / MIME / TLS okviri';
$string['ui_enter_cli_command'] = 'Unesite CLI komandu...';
$string['ui_error'] = 'Greška: {$a->status}';
$string['ui_exitfullscreen'] = 'Izađi iz celog ekrana';
$string['ui_failed'] = '✕ Neuspešno: {$a->hostname} → {$a->hostname2} ({$a->ip}){$a->reason}';
$string['ui_failed_to_parse_json_file'] = 'JSON datoteka se ne može pročitati.';
$string['ui_fiber'] = 'Optički';
$string['ui_filter'] = 'Filter:';
$string['ui_filter_events_by_device'] = 'Filtriraj događaje po uređaju';
$string['ui_flow'] = 'Tok #{$a->flowId}';
$string['ui_fullscreen'] = 'Ceo ekran';
$string['ui_go'] = 'Idi';
$string['ui_hardware_model'] = 'Model uređaja';
$string['ui_hostname'] = 'Ime uređaja';
$string['ui_http'] = 'HTTP {$a->status}';
$string['ui_http_2'] = 'HTTP {$a->error}';
$string['ui_http_failed'] = '✕ HTTP nije uspeo: {$a->hostname} → {$a->hostname2} ({$a->status})';
$string['ui_http_from'] = '[HTTP {$a->status} sa {$a->serverIp}] {$a->body}';
$string['ui_http_ok'] = '✓ HTTP {$a->status} OK: {$a->hostname} → {$a->hostname2} ({$a->ip})';
$string['ui_http_pdu'] = 'HTTP PDU';
$string['ui_http_pdu_tcp_80_click'] = 'HTTP PDU (TCP/80): kliknite klijentski računar, pa veb server.';
$string['ui_http_www_tsp_edu_rs'] = 'http://www.tsp.edu.rs ili IP';
$string['ui_hub'] = '+ Hub';
$string['ui_import_a_netlab_v1_topology'] = 'Uvezi netlab/v1 JSON datoteku sa topologijom';
$string['ui_import_json'] = 'Uvezi JSON';
$string['ui_imported_topology_devices'] = 'Uvezena je topologija ({$a->devices} uređaja).';
$string['ui_installed_in_slot'] = 'Modul {$a->chosen} je instaliran u slot {$a->s}.';
$string['ui_interfaces'] = 'Interfejsi';
$string['ui_invalid_netlab_json_file'] = 'Neispravna NetLab JSON datoteka.';
$string['ui_ipv4_address'] = 'IPv4 adresa';
$string['ui_ipv6_failed'] = '✕ IPv6 nije uspeo: {$a->hostname} → {$a->hostname2} ({$a->ipv6})';
$string['ui_ipv6_successful_rtt_ms_hoplimit'] = '✓ IPv6 uspešno: {$a->hostname} → {$a->hostname2} ({$a->ipv6}), RTT={$a->rttMs}ms, HopLimit={$a->ttl}';
$string['ui_json'] = 'JSON';
$string['ui_laptop'] = '+ Laptop';
$string['ui_layer'] = 'Sloj {$a->num} ({$a->name}): ';
$string['ui_load_topology_preset'] = 'Učitaj šablon topologije';
$string['ui_netlab_cli_type_for_help'] = 'NetLab CLI — {$a->hostname}. Ukucajte \'?\' za pomoć ili \'enable\' za početak.';
$string['ui_netlab_network_topology_canvas'] = 'Platno NetLab mrežne topologije';
$string['ui_network'] = 'Mrežni';
$string['ui_no_free_port_available_on'] = 'Nema slobodnog porta tipa {$a->mediaNeeded} na uređaju {$a->hostname} ni na uređaju {$a->hostname2}.';
$string['ui_no_packets_captured_yet_send'] = 'Još nema uhvaćenih paketa. Pošaljite Ping, HTTP ili GRE paket preko ovog linka.';
$string['ui_note'] = '+ Beleška';
$string['ui_note_2'] = 'Beleška {$a->notes}';
$string['ui_pause'] = 'Pauziraj';
$string['ui_pdu_list'] = 'Lista PDU-ova';
$string['ui_phone'] = '+ Telefon';
$string['ui_physical'] = 'Fizički';
$string['ui_ping_pdu'] = 'Ping PDU';
$string['ui_ping_pdu_icmp_ipv6_click'] = 'Ping PDU (ICMP/IPv6): kliknite izvorni, pa odredišni uređaj.';
$string['ui_place_a_text_note_on'] = 'Postavi tekstualnu belešku na platno';
$string['ui_play'] = 'Pokreni';
$string['ui_power_off_the_device_top'] = 'Isključite uređaj (dugme gore desno) da biste instalirali ili uklonili module za proširenje.';
$string['ui_powered_converged_stp_ospf_hsrp'] = 'Uređaj {$a->hostname}: napajanje {$a->state} (STP/OSPF/HSRP/Wi-Fi su konvergirali).';
$string['ui_presentation'] = 'Prezentacioni';
$string['ui_re_run_wireless_stp_ospfv2'] = 'Ponovo izračunaj konvergenciju bežične mreže, STP, OSPFv2 i HSRP';
$string['ui_ready_status'] = 'Spremno: kliknite na uređaj da ga podesite ili koristite Send PDU za proveru povezanosti.';
$string['ui_realtime_mode'] = 'Realno vreme';
$string['ui_redo'] = 'Ponovi';
$string['ui_redo_applied'] = 'Ponovo primenjeno.';
$string['ui_redo_change_ctrl_y'] = 'Ponovi promenu (Ctrl+Y)';
$string['ui_removed'] = 'Uklonjen je uređaj {$a->hostname}.';
$string['ui_removed_canvas_note'] = 'Uklonjena je beleška sa platna.';
$string['ui_removed_module_from_slot'] = 'Modul je uklonjen iz slota {$a->s}.';
$string['ui_reset'] = 'Resetuj';
$string['ui_reset_zoom_and_pan'] = 'Vrati zumiranje i pomeranje';
$string['ui_router'] = '+ Ruter';
$string['ui_rtt_ms'] = 'RTT {$a->rttMs}ms';
$string['ui_scope_linklocal'] = 'link-local';
$string['ui_scope_loopback'] = 'loopback';
$string['ui_scope_multicast'] = 'multicast';
$string['ui_scope_private'] = 'privatna (RFC 1918)';
$string['ui_scope_public'] = 'javna';
$string['ui_scope_reserved'] = 'rezervisana';
$string['ui_select'] = 'Izbor';
$string['ui_select_and_inspect_devices'] = 'Izaberite i pregledajte uređaje';
$string['ui_select_destination_device_to_connect'] = 'Izaberite odredišni uređaj za povezivanje sa {$a->hostname} ({$a->cable}).';
$string['ui_select_ports_to_connect'] = 'Izaberite portove za povezivanje';
$string['ui_select_tool_click_a_device'] = 'Alat za izbor: kliknite uređaj da ga pregledate ili ga prevucite da ga pomerite.';
$string['ui_send_complex_pdu'] = 'Pošalji složeni PDU';
$string['ui_send_icmp_icmpv6_ping_between'] = 'Pošalji ICMP / ICMPv6 ping između dva uređaja';
$string['ui_send_tcp_http_get_from'] = 'Pošalji TCP/HTTP GET sa računara na veb server';
$string['ui_server'] = '+ Server';
$string['ui_session'] = 'Sesijski';
$string['ui_simulation_event_list'] = 'Lista događaja simulacije';
$string['ui_simulation_mode'] = 'Simulacija';
$string['ui_simulation_speed'] = 'Brzina simulacije';
$string['ui_slot'] = 'Slot {$a->s}';
$string['ui_sniffer'] = '+ Sniffer';
$string['ui_source_now_click_destination_device'] = '{$a->proto} izvor: {$a->hostname}. Sada kliknite odredišni uređaj.';
$string['ui_speed'] = 'Brzina:';
$string['ui_step'] = 'Korak';
$string['ui_stp_root_bridge_prio'] = 'STP: root bridge (prioritet {$a->stpPriority})';
$string['ui_straight'] = 'Pravi';
$string['ui_subnet_mask'] = 'Maska podmreže';
$string['ui_successful_rtt_ms_ttl'] = '✓ Uspešno: {$a->hostname} → {$a->hostname2} ({$a->ip}), RTT={$a->rttMs}ms, TTL={$a->ttl}';
$string['ui_svg'] = 'SVG';
$string['ui_switch'] = '+ Switch';
$string['ui_toggle_device_power_test_failover'] = 'Uključi ili isključi uređaj (provera prelaska na rezervni)';
$string['ui_toggle_realtime_vs_step_by'] = 'Prebaci između rada u realnom vremenu i simulacije korak po korak';
$string['ui_transport'] = 'Transportni';
$string['ui_trunk'] = 'Trunk';
$string['ui_undo'] = 'Poništi';
$string['ui_undo_applied'] = 'Poništeno.';
$string['ui_undo_last_change_ctrl_z'] = 'Poništi poslednju promenu (Ctrl+Z)';
$string['ui_wi_fi_ssid'] = 'Wi-Fi SSID';
$string['ui_wireless_stp_ospfv2_and_hsrp'] = 'Bežična mreža, STP, OSPFv2 i HSRP su konvergirali.';
$string['ui_wpa2_passphrase_blank_open'] = 'WPA2 lozinka (prazno = otvorena mreža)';
$string['ui_wpa2_password'] = 'WPA2 lozinka';
$string['ui_zoom'] = 'Zumiraj +';
$string['ui_zoom_2'] = 'Zumiraj -';
$string['ui_zoom_in'] = 'Uvećaj';
$string['ui_zoom_out'] = 'Umanji';
