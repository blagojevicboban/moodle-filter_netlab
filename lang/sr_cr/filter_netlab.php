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
 * Strings for component 'filter_netlab', language 'sr_cr'.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['filtername'] = 'NetLab симулатор рачунарских мрежа';
$string['pluginname'] = 'NetLab симулатор рачунарских мрежа';
$string['privacy:metadata'] = 'Филтер NetLab симулатор рачунарских мрежа не чува никакве личне податке.';
$string['ui_access'] = 'Access';
$string['ui_access_vlan_id'] = 'ИД аццесс VLAN-а';
$string['ui_add_hub_to_canvas'] = 'Додај хаб на платно';
$string['ui_add_inline_packet_sniffer_tap'] = 'Додај снифер између два уређаја на платно';
$string['ui_add_l2_switch_to_canvas'] = 'Додај L2 свич на платно';
$string['ui_add_l3_switch_to_canvas'] = 'Додај L3 свич на платно';
$string['ui_add_pc_to_canvas'] = 'Додај рачунар на платно';
$string['ui_add_router_to_canvas'] = 'Додај рутер на платно';
$string['ui_add_server_to_canvas'] = 'Додај сервер на платно';
$string['ui_add_smartphone_to_canvas'] = 'Додај паметни телефон на платно';
$string['ui_add_wan_cloud_to_canvas'] = 'Додај WAN облак на платно';
$string['ui_add_wireless_access_point_to'] = 'Додај бежичну приступну тачку на платно';
$string['ui_add_wireless_laptop_to_canvas'] = 'Додај бежични лаптоп на платно';
$string['ui_added'] = 'Додат је уређај {$a->id} ({$a->type}).';
$string['ui_added_canvas_note'] = 'Додата је белешка на платну.';
$string['ui_all_devices'] = 'Сви уређаји';
$string['ui_application'] = 'Апликациони';
$string['ui_cable'] = 'Кабл ({$a->cable}):';
$string['ui_cable_tool_click_first_device'] = 'Алат за кабл: кликните први, па други уређај да их повежете.';
$string['ui_calc'] = 'Подмреже';
$string['ui_calc_address'] = 'Адреса и префикс или маска';
$string['ui_calc_block'] = 'Блок који се дели';
$string['ui_calc_broadcast'] = 'Broadcast';
$string['ui_calc_class'] = 'Класа';
$string['ui_calc_close'] = 'Затвори';
$string['ui_calc_hosts'] = 'Број хостова';
$string['ui_calc_invalid'] = 'Унесите исправну IPv4 адресу и префикс, на пример 10.0.0.5/24.';
$string['ui_calc_ip_binary'] = 'Адреса бинарно';
$string['ui_calc_mask'] = 'Маска';
$string['ui_calc_mask_binary'] = 'Маска бинарно';
$string['ui_calc_name'] = 'Назив';
$string['ui_calc_network'] = 'Мрежа';
$string['ui_calc_nofit'] = 'не стаје';
$string['ui_calc_open'] = 'Калкулатор подмрежа и VLSM планер';
$string['ui_calc_plan'] = 'Направи VLSM план';
$string['ui_calc_range'] = 'Опсег хостова';
$string['ui_calc_requirements'] = 'Потребне подмреже, по једна у реду: назив и број хостова';
$string['ui_calc_scope'] = 'Врста';
$string['ui_calc_title'] = 'Калкулатор подмрежа';
$string['ui_calc_used'] = 'Искоришћено {$a->used} од {$a->total} адреса.';
$string['ui_calc_wanted'] = 'Хостова';
$string['ui_calc_wildcard'] = 'Wildcard маска';
$string['ui_cancel'] = 'Откажи';
$string['ui_clear'] = 'Обриши';
$string['ui_click_a_device_on_the'] = 'Кликните уређај на топологији да прегледате његове интерфејсе, CLI терминал или алате за радну површину.';
$string['ui_click_a_pc_to_request'] = 'Кликните рачунар да затражи DHCP адресу';
$string['ui_click_any_event_to_inspect'] = 'Кликните било који догађај да прегледате OSI слојеве 1-7.';
$string['ui_click_anywhere_on_the_canvas'] = 'Кликните било где на платну да поставите нови уређај.';
$string['ui_close_inspector'] = 'Затвори преглед';
$string['ui_cloud'] = '+ Облак';
$string['ui_command_prompt_type_help_for'] = '{$a->hostname} командна линија. Укуцајте \'help\' за списак команди.';
$string['ui_complex_pdu'] = 'Сложени PDU:';
$string['ui_config'] = 'Подешавање';
$string['ui_config_error'] = 'Грешка у подешавању: {$a->message}';
$string['ui_connect'] = 'Повежи';
$string['ui_connect_with_crossover_cable'] = 'Повежи укрштеним каблом';
$string['ui_connect_with_fiber_optic_cable'] = 'Повежи оптичким каблом';
$string['ui_connect_with_serial_cable'] = 'Повежи серијским каблом';
$string['ui_connect_with_straight_through_cable'] = 'Повежи правим каблом';
$string['ui_connected'] = 'Повезано {$a->hostname}:{$a->value} <-> {$a->hostname2}:{$a->value2}.';
$string['ui_converge'] = 'Конвергирај';
$string['ui_cross'] = 'Укрштени';
$string['ui_ctx_add_note'] = 'Додај белешку овде';
$string['ui_ctx_cli'] = 'Отвори CLI';
$string['ui_ctx_config'] = 'Подешавања (Config)';
$string['ui_ctx_delete_cable'] = 'Обриши кабл';
$string['ui_ctx_delete_device'] = 'Обриши уређај';
$string['ui_ctx_delete_note'] = 'Обриши белешку';
$string['ui_ctx_desktop'] = 'Отвори Desktop';
$string['ui_ctx_physical'] = 'Физички приказ (модули)';
$string['ui_ctx_power_off'] = 'Искључи напајање';
$string['ui_ctx_power_on'] = 'Укључи напајање';
$string['ui_data_link'] = 'Слој везе података';
$string['ui_default_gateway'] = 'Подразумевани гејтвеј';
$string['ui_delete'] = 'Обриши';
$string['ui_delete_device_cable_or_note'] = 'Обриши уређај, кабл или белешку';
$string['ui_delete_tool_click_a_device'] = 'Алат за брисање: кликните уређај или кабл да га уклоните.';
$string['ui_desktop'] = 'Радна површина';
$string['ui_destination_has_no_ipv4_address'] = 'Одредиште {$a->hostname} нема IPv4 адресу за HTTP.';
$string['ui_destination_has_no_ipv4_or'] = 'Одредиште {$a->hostname} нема подешену IPv4 ни IPv6 адресу.';
$string['ui_device'] = 'Уређај:';
$string['ui_device_is_locked'] = 'Уређај {$a->hostname} је закључан.';
$string['ui_dhcp'] = 'DHCP';
$string['ui_dhcp_failed_on_no_dhcp'] = '✕ DHCP није успео на уређају {$a->hostname} (нема доступног DHCP сервера ни релеја).';
$string['ui_dhcp_lease_on_gw'] = '✓ DHCP закуп на уређају {$a->hostname}: {$a->ip}/{$a->prefix} (GW {$a->defaultRouter})';
$string['ui_dhcp_renew'] = 'Обнови DHCP';
$string['ui_dhcp_request_click_any_client'] = 'DHCP захтев: кликните било који клијентски рачунар да затражи IP адресу.';
$string['ui_disconnected_cable'] = 'Кабл {$a->linkId} је искључен.';
$string['ui_dns_server'] = 'DNS сервер';
$string['ui_download_topology_as_netlab_v1'] = 'Преузми топологију као netlab/v1 JSON';
$string['ui_download_topology_diagram_as_svg'] = 'Преузми дијаграм топологије као SVG';
$string['ui_e_g_school_wifi'] = 'нпр. Школска-WiFi';
$string['ui_empty_slot'] = '-- Празан слот --';
$string['ui_encoding_mime_tls_framing'] = 'Кодирање / MIME / TLS оквири';
$string['ui_enter_cli_command'] = 'Унесите CLI команду...';
$string['ui_error'] = 'Грешка: {$a->status}';
$string['ui_exitfullscreen'] = 'Изађи из целог екрана';
$string['ui_failed'] = '✕ Неуспешно: {$a->hostname} → {$a->hostname2} ({$a->ip}){$a->reason}';
$string['ui_failed_to_parse_json_file'] = 'JSON датотека се не може прочитати.';
$string['ui_fiber'] = 'Оптички';
$string['ui_filter'] = 'Филтер:';
$string['ui_filter_events_by_device'] = 'Филтрирај догађаје по уређају';
$string['ui_flow'] = 'Ток #{$a->flowId}';
$string['ui_fullscreen'] = 'Цео екран';
$string['ui_go'] = 'Иди';
$string['ui_hardware_model'] = 'Модел уређаја';
$string['ui_hostname'] = 'Име уређаја';
$string['ui_http'] = 'HTTP {$a->status}';
$string['ui_http_2'] = 'HTTP {$a->error}';
$string['ui_http_failed'] = '✕ HTTP није успео: {$a->hostname} → {$a->hostname2} ({$a->status})';
$string['ui_http_from'] = '[HTTP {$a->status} са {$a->serverIp}] {$a->body}';
$string['ui_http_ok'] = '✓ HTTP {$a->status} OK: {$a->hostname} → {$a->hostname2} ({$a->ip})';
$string['ui_http_pdu'] = 'HTTP PDU';
$string['ui_http_pdu_tcp_80_click'] = 'HTTP PDU (TCP/80): кликните клијентски рачунар, па веб сервер.';
$string['ui_http_www_tsp_edu_rs'] = 'http://www.tsp.edu.rs или IP';
$string['ui_hub'] = '+ Хаб';
$string['ui_import_a_netlab_v1_topology'] = 'Увези netlab/v1 JSON датотеку са топологијом';
$string['ui_import_json'] = 'Увези JSON';
$string['ui_imported_topology_devices'] = 'Увезена је топологија ({$a->devices} уређаја).';
$string['ui_installed_in_slot'] = 'Модул {$a->chosen} је инсталиран у слот {$a->s}.';
$string['ui_interfaces'] = 'Интерфејси';
$string['ui_invalid_netlab_json_file'] = 'Неисправна NetLab JSON датотека.';
$string['ui_ipv4_address'] = 'IPv4 адреса';
$string['ui_ipv6_failed'] = '✕ IPv6 није успео: {$a->hostname} → {$a->hostname2} ({$a->ipv6})';
$string['ui_ipv6_successful_rtt_ms_hoplimit'] = '✓ IPv6 успешно: {$a->hostname} → {$a->hostname2} ({$a->ipv6}), RTT={$a->rttMs}ms, HopLimit={$a->ttl}';
$string['ui_json'] = 'JSON';
$string['ui_laptop'] = '+ Лаптоп';
$string['ui_layer'] = 'Слој {$a->num} ({$a->name}): ';
$string['ui_load_topology_preset'] = 'Учитај шаблон топологије';
$string['ui_netlab_cli_type_for_help'] = 'NetLab CLI — {$a->hostname}. Укуцајте \'?\' за помоћ или \'enable\' за почетак.';
$string['ui_netlab_network_topology_canvas'] = 'Платно NetLab мрежне топологије';
$string['ui_network'] = 'Мрежни';
$string['ui_no_free_port_available_on'] = 'Нема слободног порта типа {$a->mediaNeeded} на уређају {$a->hostname} ни на уређају {$a->hostname2}.';
$string['ui_no_packets_captured_yet_send'] = 'Још нема ухваћених пакета. Пошаљите Пинг, HTTP или GRE пакет преко овог линка.';
$string['ui_note'] = '+ Белешка';
$string['ui_note_2'] = 'Белешка {$a->notes}';
$string['ui_pause'] = 'Паузирај';
$string['ui_pdu_list'] = 'Листа PDU-ова';
$string['ui_phone'] = '+ Телефон';
$string['ui_physical'] = 'Физички';
$string['ui_ping_pdu'] = 'Пинг PDU';
$string['ui_ping_pdu_icmp_ipv6_click'] = 'Пинг PDU (ICMP/IPv6): кликните изворни, па одредишни уређај.';
$string['ui_place_a_text_note_on'] = 'Постави текстуалну белешку на платно';
$string['ui_play'] = 'Покрени';
$string['ui_power_off_the_device_top'] = 'Искључите уређај (дугме горе десно) да бисте инсталирали или уклонили модуле за проширење.';
$string['ui_powered_converged_stp_ospf_hsrp'] = 'Уређај {$a->hostname}: напајање {$a->state} (STP/ОСПФ/HSRP/Wi-Fi су конвергирали).';
$string['ui_presentation'] = 'Презентациони';
$string['ui_re_run_wireless_stp_ospfv2'] = 'Поново израчунај конвергенцију бежичне мреже, STP, OSPFv2 и HSRP';
$string['ui_ready_status'] = 'Спремно: кликните на уређај да га подесите или користите Send PDU за проверу повезаности.';
$string['ui_realtime_mode'] = 'Реално време';
$string['ui_redo'] = 'Понови';
$string['ui_redo_applied'] = 'Поново примењено.';
$string['ui_redo_change_ctrl_y'] = 'Понови промену (Ctrl+Y)';
$string['ui_removed'] = 'Уклоњен је уређај {$a->hostname}.';
$string['ui_removed_canvas_note'] = 'Уклоњена је белешка са платна.';
$string['ui_removed_module_from_slot'] = 'Модул је уклоњен из слота {$a->s}.';
$string['ui_reset'] = 'Ресетуј';
$string['ui_reset_zoom_and_pan'] = 'Врати зумирање и померање';
$string['ui_router'] = '+ Рутер';
$string['ui_rtt_ms'] = 'RTT {$a->rttMs}ms';
$string['ui_scope_linklocal'] = 'линк-лоцал';
$string['ui_scope_loopback'] = 'loopback';
$string['ui_scope_multicast'] = 'multicast';
$string['ui_scope_private'] = 'приватна (RFC 1918)';
$string['ui_scope_public'] = 'јавна';
$string['ui_scope_reserved'] = 'резервисана';
$string['ui_select'] = 'Избор';
$string['ui_select_and_inspect_devices'] = 'Изаберите и прегледајте уређаје';
$string['ui_select_destination_device_to_connect'] = 'Изаберите одредишни уређај за повезивање са {$a->hostname} ({$a->cable}).';
$string['ui_select_ports_to_connect'] = 'Изаберите портове за повезивање';
$string['ui_select_tool_click_a_device'] = 'Алат за избор: кликните уређај да га прегледате или га превуците да га померите.';
$string['ui_send_complex_pdu'] = 'Пошаљи сложени PDU';
$string['ui_send_icmp_icmpv6_ping_between'] = 'Пошаљи ICMP / ICMPv6 пинг између два уређаја';
$string['ui_send_tcp_http_get_from'] = 'Пошаљи TCP/HTTP GET са рачунара на веб сервер';
$string['ui_server'] = '+ Сервер';
$string['ui_session'] = 'Сесијски';
$string['ui_simulation_event_list'] = 'Листа догађаја симулације';
$string['ui_simulation_mode'] = 'Симулација';
$string['ui_simulation_speed'] = 'Брзина симулације';
$string['ui_slot'] = 'Слот {$a->s}';
$string['ui_sniffer'] = '+ Снифер';
$string['ui_source_now_click_destination_device'] = '{$a->proto} извор: {$a->hostname}. Сада кликните одредишни уређај.';
$string['ui_speed'] = 'Брзина:';
$string['ui_step'] = 'Корак';
$string['ui_stp_root_bridge_prio'] = 'STP: root bridge (приоритет {$a->stpPriority})';
$string['ui_straight'] = 'Прави';
$string['ui_subnet_mask'] = 'Маска подмреже';
$string['ui_successful_rtt_ms_ttl'] = '✓ Успешно: {$a->hostname} → {$a->hostname2} ({$a->ip}), RTT={$a->rttMs}ms, TTL={$a->ttl}';
$string['ui_svg'] = 'SVG';
$string['ui_switch'] = '+ Свич';
$string['ui_toggle_device_power_test_failover'] = 'Укључи или искључи уређај (провера преласка на резервни)';
$string['ui_toggle_realtime_vs_step_by'] = 'Пребаци између рада у реалном времену и симулације корак по корак';
$string['ui_transport'] = 'Транспортни';
$string['ui_trunk'] = 'Trunk';
$string['ui_undo'] = 'Поништи';
$string['ui_undo_applied'] = 'Поништено.';
$string['ui_undo_last_change_ctrl_z'] = 'Поништи последњу промену (Ctrl+Z)';
$string['ui_wi_fi_ssid'] = 'Wi-Fi SSID';
$string['ui_wireless_stp_ospfv2_and_hsrp'] = 'Бежична мрежа, STP, OSPFv2 и HSRP су конвергирали.';
$string['ui_wpa2_passphrase_blank_open'] = 'WPA2 лозинка (празно = отворена мрежа)';
$string['ui_wpa2_password'] = 'WPA2 лозинка';
$string['ui_zoom'] = 'Зумирај +';
$string['ui_zoom_2'] = 'Зумирај -';
$string['ui_zoom_in'] = 'Увећај';
$string['ui_zoom_out'] = 'Умањи';
