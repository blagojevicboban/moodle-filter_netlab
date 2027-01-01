# Changelog — filter_netlab

## 0.23.0 - 2027-01-01 (stable)

- Optional Lab Tutor: with the plugin `local_labtutor` installed and switched on, a tutor character beside an exercise gives three levels of hints, never the solution. Without that plugin nothing changes.

## 0.22.3 - 2026-12-28 (stable)

- Fixed: a new cable in a loaded topology could replace a cable that was already there, so another device lost its connection. This also made some quiz questions that ask for a new cable impossible to solve.
- Fixed: Class view always said that the copies could not be loaded. The server now also returns the students who have not started, and with separate groups the teacher gets the newest copies of their own groups.
- Fixed: a command typed in the Desktop tab (for example `ipconfig /renew`) is saved with the work, also in quiz answers and assignments.
- Simulation mode: the packets of commands typed in the CLI and Desktop tabs, of the web browser and of DHCP Renew are shown in the event list.
- The Config tab and the Inspect tables show the IPv6 address of an interface.
- `show access-lists` prints addresses, wildcards and ports; the running configuration keeps `established`; the columns of `show cdp neighbors`, `show lldp neighbors` and `show ip nat translations` no longer run together; the legend of `show ip route` lists RIP, BGP and EIGRP.
- The port picker can be read in the dark and high-contrast themes, the mask field stays inside its card, and the labels of the Config tab are above their fields in a quiz.
- Opening the CLI or Desktop tab puts the cursor in the command line.
- The remaining Serbian device names in the built-in topologies are in English, and the remaining English labels are language strings.

## 0.22.2 - 2026-12-28 (stable)

- The names of VLANs, DHCP pools and one computer in the built-in topologies are in English (`STUDENTS`, `TEACHERS`, `SERVERS`, `ACCOUNTING`, `DEVELOPMENT`, `Student1`). They were Serbian for everyone.

## 0.22.1 - 2026-12-27 (stable)

- Fixed: `end` in the VRF mode (`ip vrf NAME`) returns to privileged mode (`R1#`). It returned to `R1>`, where the next `show` command was refused.
- Dark and high-contrast themes: cables are light and the coloured zones are faint, so the addresses and names on them can be read.

## 0.22.0 - 2026-12-27 (stable)

- **Performance (lazy loading):** moved `presets`, `workspace` and `grader` to `-lazy` AMD modules (with tiny compatibility shims), removing ~165 KB from Moodle's global `first.js` on pages without NetLab. Deduplicated `js_call_amd` per `$PAGE` in `text_filter`.
- **Compact toolbar & localization:** grouped 19 device buttons and 4 cable buttons into categorized `+ Device…` and `Cable…` menus; localized all remaining English labels (`en`, `sr_lt`, `sr_cr`).
- **True dark & high-contrast themes:** replaced CSS `filter: invert()` with native CSS variables so the CLI terminal stays dark and LED indicators remain crisp; added keyboard `:focus-visible` outlines and mobile (`390×844`) responsive rules.
- **Topology lock mode (`lockTopology`):** allows locking topology edits (adding/deleting devices and cables) while still allowing device configuration (used by `qtype_netlab` and `assignsubmission_netlab`).
- **Simulator & CLI additions:** VRF-lite (`ip vrf`, `rd`, `ip vrf forwarding`, `show ip vrf`, `show ip route vrf`), IGMP snooping (`ip igmp snooping [vlan]`, `show ip igmp snooping`), `show ip ospf database`, `show ipv6 protocols`, `show udld neighbors`, `debug ip routing`, `debug eigrp`, host `ipconfig /renew6` and `/release6`, and persisted `ipv6Routing` (`ipv6 unicast-routing`) in `DEVICE_SETTINGS`.
- **Modularization & tests:** extracted `ui/sim_panel-lazy.js` from `ui/workspace-lazy.js`; added PHPUnit tests for Privacy API, external work services and filter deduplication (`tests/privacy_and_external_test.php`).

## 0.21.3 - 2026-12-26 (stable)

- The zone labels and web pages of the built-in topologies follow the language of the page. Some were Serbian for everyone.

## 0.21.2 - 2026-12-26 (stable)

- In simulation mode the active OSI layers of an event now have dark text, so they can be read on their light background.

## 0.21.1 - 2026-12-20 (stable)

- Faster pages on the whole site: most of the simulator is no longer part of the JavaScript that Moodle loads on every page (first.js). It is loaded only on pages that use NetLab.

## 0.21.0 - 2026-12-13 (stable)

- A locked device now also keeps its configuration: outside the authoring mode `configure terminal` answers "% This device is locked by the teacher" and the Config and Services tabs of the right-hand panel are disabled with a notice. Show and ping commands still work. The author (wizard) can configure locked devices.
- Checked in a real browser: lock and unlock from the right-click menu, padlock, JSON, disabled Config tab and refused CLI.

## 0.20.0 - 2026-12-13 (stable)

- Authoring mode of the workspace (option `authoring: true`, used by the activity wizard of qtype_netlab 0.6.0): the right-click menu of a device and of a cable can lock and unlock it. A locked device is drawn with a padlock and students cannot move or delete it; a locked cable cannot be deleted. Locks were already saved in the topology JSON, this adds the way to set them without editing JSON.
- Not done: a locked device still lets students change its configuration in the CLI.

## 0.19.0 - 2026-12-13 (stable)

- Home gateway: the `+ Home GW` button places the three boxes of a home router at once, already wired: a router (WAN GigabitEthernet0/0 by DHCP with NAT outside, LAN GigabitEthernet0/1 192.168.1.1/24 with NAT overload and a DHCP pool), a LAN switch and a Wi-Fi access point (SSID = name of the gateway, WPA2 key `changeme123`). Each part is an ordinary device that can be opened and changed. It is a group of existing devices, not a new device type, so a saved topology holds the three parts.
- Not done: a single box with its own web page of settings, DSL/cable modem, port forwarding form.

## 0.18.0 - 2026-12-13 (stable)

- Network printer: new device type (`+ Printer`, one FastEthernet0 port, a host). Any host sends a job with `print <printer ip> [text]` (needs a ping path and an online printer, answers "refused" otherwise). On the printer: `jobs` lists the received jobs, `printer online|offline`. Jobs are saved with the topology.
- Not done: spooling and queue states, IPP, printing from a server, toner and paper.

## 0.17.0 - 2026-12-13 (stable)

- Wireless LAN controller: new device type (`+ WLC`, one FastEthernet0 port, a host with the command prompt). Commands: `config wlan create <id> <ssid>`, `config wlan security <id> open|wep|wpa2 [key]`, `config wlan vlan <id> <vlan>`, `config wlan enable|disable|delete <id>`, `show wlan summary`, `show ap summary`, `show client summary`. WLANs are saved with the topology.
- Lightweight access point: an access point with a controller address (field "Wireless LAN controller" in the security tab, `wireless.controller` in JSON) takes its SSID, security and key from the enabled WLANs of that controller. It joins when a wired path with links up connects it to the controller, otherwise it radiates nothing. A client is served by the WLAN with its own SSID, and its traffic is switched locally on the AP port in the VLAN of the WLAN.
- Not done: CAPWAP discovery, DHCP option 43, join by a routed path with ACLs, roaming between APs, WLAN profiles with several AP groups, RADIUS (802.1X), `config` commands for AP names.

## 0.16.0 - 2026-12-13 (stable)

- IP phone: new device type (`+ IP phone`, one FastEthernet0 port, treated as a host with the command prompt). It is tagged with the voice VLAN of the switch port it is plugged into (`switchport voice vlan N`), and an access port now carries its access VLAN and its voice VLAN. Shown in `show power inline` as a powered device.
- Call Manager Express on a router: `telephony-service` (`max-ephones`, `max-dn`, `ip source-address <ip> [port <p>]`), `ephone-dn N` (`number`, `name`), `ephone N` (`mac-address`, `type`, `button 1:1`), `show ephone [registered]`, `show ephone-dn`, `show telephony-service`, `show call history voice brief`, all in running-config and saved with the topology.
- A phone registers when it has an IP address and link, its call manager (`phone callmanager <ip>` or `phone.callManager` in JSON) is the `ip source-address` of a CME router it can ping, and the router has an ephone with the phone's MAC and a button with an ephone-dn number. Phone commands: `phone`, `phone callmanager <ip>`, `dial <number>`. A call connects when both phones are registered and can ping each other, and is logged.
- Not done: DHCP option 150, dial peers and calls between two CME routers, call transfer, voice quality (jitter, QoS marking is not applied).

## 0.15.0 - 2026-12-13 (stable)

- Inspect view: every device has a collapsible "Inspect" block in the right-hand panel with tables of its interfaces (status, protocol, IP, VLAN), ARP cache, MAC address table (switches) and IPv4/IPv6 routing table, without opening the CLI. It shows the state of the simulation at the moment the device is selected or redrawn.
- pcap export: the sniffer has a "Download pcap" button. The captured frames (Ethernet, 802.1Q, ARP, IPv4, ICMP, UDP, TCP, IPv6, ICMPv6) are written as a classic libpcap file with valid IP/ICMP checksums, so Wireshark opens it. Timestamps start at 2026-01-01 and follow the simulation time. Payloads are not stored by the simulator, so the files carry headers and zero-filled data.

## 0.14.0 - 2026-12-13 (stable)

- IPsec site-to-site VPN: `crypto isakmp policy N` (`encryption`, `hash`, `authentication pre-share|rsa-sig`, `group`, `lifetime`), `crypto isakmp key <key> address <ip>`, `crypto ipsec transform-set`, `crypto map NAME N ipsec-isakmp` (`set peer`, `set transform-set`, `match address`), `crypto map NAME` on an interface. Traffic that matches the crypto ACL and is routed out of that interface goes through the tunnel when both routers agree on the ISAKMP policy, the pre-shared keys, the transform sets and have a crypto map for each other; otherwise it is dropped and the reason is shown by `show crypto ipsec sa`. `show crypto isakmp sa|policy`, `show crypto ipsec sa|transform-set`, `show crypto map`. Traffic of the router itself is not tunneled.
- QoS: `class-map match-any|match-all` (`match access-group|dscp|protocol|input-interface`), `policy-map` (`class`, `priority`, `bandwidth`, `police`, `set`, `shape`, ...), `service-policy input|output`, `show class-map`, `show policy-map [name]`, `show policy-map interface`. Packets are counted in the classes that use `match access-group`; the actions are stored and printed, not applied.
- Voice VLAN and PoE: `switchport voice vlan <id>|dot1p|untagged|none`, `power inline auto|never|static`, `show power inline`. A device with `poeRequired` in the topology JSON loses its link when the port has `power inline never`.
- Everything is kept in running-config and survives saving and loading.

## 0.13.0 - 2026-12-13 (stable)

- VTP: `vtp mode server|client|transparent|off`, `vtp domain`, `vtp password`, `vtp version`, `vtp pruning`, `show vtp status|password`. A server gives its VLAN database to the clients and servers of the same domain it reaches over trunks (higher configuration revision wins, a switch without a domain takes the first one it hears); transparent switches relay and keep their own VLANs; a client refuses `vlan N` with the IOS message; every VLAN change on a server raises the revision.
- SPAN: `monitor session N source interface <list> [rx|tx|both]`, `monitor session N destination interface <name>`, `no monitor session N|all`, `show monitor`. The destination port gets a copy of the frames (a sniffer there captures them).
- Storm control: `storm-control broadcast|multicast|unicast level <0-100>` (percentage of the line rate, level 0.00 drops all of that class), `storm-control action shutdown|trap` (shutdown error-disables the port until `shutdown`, `no shutdown`), `show storm-control`.
- UDLD: `udld enable|aggressive` (fiber ports), `udld port [aggressive]`, `show udld`. A link marked `unidirectional` in the topology JSON is reported (normal) or both ports are error-disabled (aggressive).
- All of the above is kept in running-config and survives saving and loading (links keep `unidirectional`).

## 0.12.0 - 2026-12-13 (stable)

- Routing policy, part 1 of phase N12. `ip prefix-list NAME [seq N] permit|deny A.B.C.D/len [ge N] [le N]`, `show ip prefix-list [name]`.
- `route-map NAME [permit|deny] [seq]` with `match ip address <acl...>|prefix-list <name...>`, `match interface`, `set ip next-hop`, `set interface`, `set metric`, `set local-preference`, `set tag`; `show route-map [name]` (with the number of policy-routed packets).
- Policy-based routing: `ip policy route-map NAME` on an interface sends the packets that match a permit clause to the set next hop (or interface); a deny clause or no match leaves them to the routing table. `show ip policy`.
- `distribute-list [prefix] NAME in [interface]` under OSPF, EIGRP and RIP removes the learned routes the list denies (`out` is stored and printed, not applied yet).
- `redistribute static|connected route-map NAME` lets only the permitted networks into OSPF and EIGRP.
- Everything is kept in running-config and survives saving and loading.

## 0.11.0 - 2026-12-13 (stable)

- DHCPv6: `ipv6 dhcp pool <name>` (`address prefix`, `dns-server`, `domain-name`), `ipv6 dhcp server <pool>` on an interface, `ipv6 address dhcp` on a router interface (a host takes the same service with the interface setting `ipv6Dhcp`). Clients get the same address every time; stateless clients get the DNS server and domain. `show ipv6 dhcp pool|binding`.
- Router advertisements: `ipv6 nd ra suppress` (SLAAC stops), `ipv6 nd managed-config-flag`, `ipv6 nd other-config-flag`, `ipv6 address autoconfig` on routers.
- EIGRP for IPv6: `ipv6 router eigrp <as>` (starts shut down, needs `no shutdown`), `router-id`, `ipv6 eigrp <as>` on interfaces, code `D` and distance 90 in `show ipv6 route`, `show ipv6 eigrp neighbors`. The AS number must match.
- OSPFv3 now has a CLI: `ipv6 router ospf <n>`, `ipv6 ospf <n> area <a>`, `show ipv6 ospf neighbor`. Only interfaces with the command take part (presets without interface commands keep using all interfaces). When both protocols know a prefix, EIGRP wins.
- `show ipv6 interface [brief|<name>]`; all of the above is kept in running-config and survives saving and loading.

## 0.10.0 - 2026-12-13 (stable)

- WAN: `encapsulation ppp|hdlc` on serial interfaces (HDLC is the default). The line protocol goes down when the two ends differ, while the interface stays up, as on real routers; routing and ping stop until both ends agree.
- PPP authentication: `ppp authentication chap|pap [chap|pap]` and `ppp pap sent-username <name> password <pw>`. CHAP needs `username <peer hostname> password <secret>` with the same secret on both routers, PAP needs the sent username and a matching local user on the router that asks. A failed authentication keeps the line protocol down.
- `show ppp all`, the encapsulation lines of `show interfaces` (LCP state), `debug ppp authentication` (challenge, response and the result when the link changes) and `show debugging`. Settings are kept in running-config and survive saving, loading and the class view.

## 0.9.0 - 2026-12-13 (stable)

- Time: `ntp server <ip>` and `ntp master [stratum]` (a client is synchronized when the server is reachable and itself synchronized, and takes the server's clock), `show ntp status`, `show ntp associations`, `clock set hh:mm:ss day month year` (also month before day), `clock timezone`, `show clock [detail]`; the `*` in front of the time goes away once the clock is set or synchronized.
- Logging: `service timestamps log|debug datetime|uptime [msec] [year]`, `no service timestamps`, `logging buffered [size] [level]` (the level filters by severity, `no logging buffered` stops the buffer), `logging console`, `logging trap`.
- SNMP: `snmp-server community|location|contact|host|enable traps`, `show snmp [community]`.
- SSH: `crypto key generate rsa [modulus n]` (needs a domain name), `crypto key zeroize rsa` (turns SSH off), `ip ssh version|time-out|authentication-retries`, `show ip ssh`, `show crypto key mypubkey rsa`; `access-class <acl> in` on the vty lines refuses SSH from addresses the ACL denies.
- AAA: `aaa new-model` and `aaa authentication|authorization login|exec <list> <methods>` are kept and printed (they are not enforced yet), `show aaa method-lists`.
- IP SLA: `ip sla <n>`, `icmp-echo`, `frequency`, `timeout`, `ip sla schedule`, `show ip sla configuration|statistics`; a probe runs when it is scheduled and every time the statistics are shown.
- Fix: a saved workspace and a copy of a device now keep what the CLI sets. PortFast and BPDU Guard, EIGRP (it was not saved at all), the OSPF options (`redistribute`, default-information, area types, ...), named ACLs and all the settings of this and the two previous releases survive saving, loading and the class view.

## 0.8.0 - 2026-12-13 (stable)

- New show commands: `show ip protocols` (OSPF, EIGRP, RIP, BGP), `show ip ospf`, `show ip ospf interface [brief]`, `show interfaces trunk`, `show interfaces status`, `show clock`, `show flash:`, `show controllers`, `show inventory`, `show logging`, `show users`, `show ip dhcp binding|pool`, `show ip cef`, `show debugging`.
- `show interfaces` prints packet and byte counters, the real MTU, bandwidth and duplex; `clear counters [interface]` resets them. The counters come from the Simulation Mode trace, so they count every frame the simulator moves.
- Log buffer: link up/down (`%LINK-3-UPDOWN`, `%LINK-5-CHANGED`, `%LINEPROTO-5-UPDOWN`) and OSPF adjacency changes (`%OSPF-5-ADJCHG`) of routers and switches, shown by `show logging`.
- `debug ip icmp`, `debug ip packet`, `debug ip nat`, `debug arp`, `debug ip ospf adj|events`, with `undebug all` and `no debug ...`. Debug lines are printed after the command that caused them, or after the next command on the device that produced them, and are kept in `show logging`.

## 0.7.0 - 2026-12-13 (stable)

- IOS CLI: commands students type in CCNA labs that used to answer `% Invalid input`. Interface: `duplex`, `speed`, `bandwidth` (changes the OSPF cost), `clock rate`, `mtu`, `ip mtu`, `ip ospf hello-interval` and `dead-interval` (different timers stop the adjacency), `ip address dhcp` (takes a lease at once), `ipv6 enable`, `cdp enable`. Switch ports: `spanning-tree portfast`, `bpduguard enable`, `guard root`, `link-type`, `switchport mode dynamic desirable|auto` (DTP decides trunk or access from the other end), `switchport nonegotiate`, `switchport trunk encapsulation`.
- `interface range` (`f0/1 - 4`, `f0/1 - f0/4`, comma lists) with the `(config-if-range)#` prompt.
- Named ACLs: `ip access-list standard|extended NAME`, sequence numbers, `no <seq>`, `no permit ...`, `remark`; running-config prints them as blocks.
- Global: `cdp run`, `lldp run`, `no ip domain-lookup`, `ip host`, `ip name-server`, `ip classless`, `ip http server`, `boot system`.
- Routing processes: `default-information originate [always]` and `redistribute static|connected` (OSPF, EIGRP), `auto-cost reference-bandwidth`, `area N stub|nssa` (stored and shown only), `no auto-summary`, `variance`, `maximum-paths`, `distance`; EIGRP `network` now works in the CLI and EIGRP appears in running-config.

## 0.6.2 - 2026-12-10 (stable)

- Texts of the 69 built-in topology presets (title and description) moved from the JavaScript source to the language files, in English, Serbian Latin and Serbian Cyrillic (reviewer issue: hard-coded language strings).

## 0.6.1 - 2026-12-09 (stable)

- Colour theme follows the colour mode of Moodle (Moodle 5.3 and later) until the student picks a theme with the button; older Moodle stays light. The own choice, saved under codelab_theme, always wins. Inside the workspace Bootstrap stays light, so the dark theme is not inverted twice.

## 0.6.0 - 2026-12-07 (stable)

- Class view: the teacher opens a list of the copies of the exercise the students changed, shows one large and can hide the names. Students' own copies are kept on the server, so they continue on another device, and Restore original brings back the starting state.
- Follow the teacher: the teacher broadcasts an exercise live and the students are offered to follow it (never automatic, the workspace is locked while following; Take a copy keeps the teacher's work). Same as in CodeLab and Algorithm.
- New capabilities viewclasswork, sharework and broadcast (teachers and managers, students), two tables, a daily cleanup task and privacy provider; lang strings in English and Serbian.

## 0.5.2 - 2026-12-06 (stable)
- Colour theme button in the workspace toolbar: switch between light, dark and high contrast modes. The choice is saved in the browser under `codelab_theme` and shared across all lab plugins.

## 0.5.1 - 2026-12-05 (stable)
- The toolbar button that adds the attacker computer reads + Attacker, in all three languages, instead of + Kali. A newly added attacker gets the id ATT1, ATT2, ...; the KALI devices of the existing security presets keep their id.

## 0.5.0 - 2026-12-05 (stable)
- Labs for the third year curriculum of computer networks and for the protection of information systems: 39 new presets, 69 in all, grouped in the preset list.
- Addressing: subnet calculator and VLSM planner, TCP sequence numbers and the full handshake in the event list.
- Cabling: making a cable wire by wire (T568A and T568B, straight and crossover), a cable tester and the choice of the medium by length and interference.
- Services: a services panel for DNS, DHCP, web with virtual hosts, reverse proxy and load balancing, FTP and mail; DHCP DORA messages and reservations; a load test.
- Virtualization: a hypervisor with NAT, bridged, host-only and internal networks, port forwarding, and virtual machines compared with containers.
- Security, all inside the simulation: stateful firewall zones, DHCP snooping, ARP inspection, intrusion alerts, SYN cookies, a forward proxy, wireless security, and an attacker station with simplified scan, spoofing, flood and Wi-Fi tools.
- Access point modes (access point, repeater, client, bridge), the getmac, netstat and pathping commands and a capstone project.
- 22 new check types, 50 in all.
- Fixed: the link count check now sees the cable type, and the DHCP check works for a laptop on Wi-Fi.
- Fixed: technical words that were written in Cyrillic letters in the Serbian Cyrillic texts.

## 0.4.4 - 2026-12-02 (stable)
- Eight new presets: EIGRP, standard ACL, static NAT with an outside host, CDP and LLDP discovery, IPv6 routing with OSPFv3 and SLAAC, traditional inter-VLAN routing, VRRP, and a small school project (VLAN, DHCP, PAT and an ACL). 30 presets in all, with English titles and descriptions.
- Right-click menu on devices (settings, CLI or Desktop, physical, power, delete), cables, notes and the empty canvas.
- Fixed: the HSRP and VRRP virtual IP now answers ARP, so a PC can use it as its gateway; a frame routed out of an untagged port no longer keeps the 802.1Q tag of the subinterface it arrived on; static NAT no longer rewrites TCP ports with the ICMP id of an earlier ping.
- Added `show ipv6 route`.
- The HSRP lab has a redundant gateway on the server side too, so the failover test works.

## 0.4.3 - 2026-12-02 (stable)
- Fixed: the preset list no longer jumps back to the first preset after the Simulation toggle.
- The last English leftovers of the workspace (status line, Interfaces, Go, Play, Pause, Step, Reset) are language strings; the preset descriptions are available in English too.

## 0.4.2 - 2026-12-02 (stable)
- Fixed: the workspace did not start in Moodle. The relative imports in `amd/src` ended in `.js`, which RequireJS reads as a URL (404 for `filter_netlab/ui/workspace.js`); they are extension-less now, as in the other plugins.
- Node tests resolve extension-less imports through `tests/register.mjs`; CI runs them with it.

## 0.4.1 - 2026-12-02 (stable)
- All texts of the workspace (toolbar, tool hints, status messages, inspector, simulation panel, dialogs) are language strings in `lang/en`, `lang/sr_lt` and `lang/sr_cr`; the English text is also the fallback of the standalone demo.
- The new `filter_netlab/langload` module loads them; `tiny_netlab` and `qtype_netlab` use it before they build a workspace.
- Removed the emoji from the toolbar buttons.
- Added `tests/js/strings.test.mjs`: every string used by the workspace exists in all three languages with the same placeholders.

## 0.4.0 - 2026-12-02 (stable)
- **Grading engine**: added 10 new assertion types (`config_line`, `acl`, `static_route`, `etherchannel`, `port_security`, `rip_config`, `nat_config`, `gre_tunnel`, `device_count`, `link_count`) — 28 total.
- **IOS CLI & Config**: added `show interfaces`, `show startup-config`, `show history`, `reload`, `erase startup-config`, `line console/vty` mode, `banner motd`, `service password-encryption`, `ip domain-name`, `ip default-gateway`, extended `ping` (`repeat`/`size`/`source`), multi-word `?` help, full-line `Tab` completion, complete `running-config` output (RIP, BGP, HSRP, EtherChannel, Port Security, GRE, `username`, `logging`, `line`), and persistent `startup-config` snapshots.
- **Workspace & Hardware**: Packet Tracer-style port picker when cabling, device model catalog (`1941`, `2911`, `4321`, `2960-24TT`, `3560-24PS`), Physical tab with hot-swap-protected expansion modules (`HWIC-2T`, `HWIC-4ESW`, `GLC-SX-MMD`, `WIC-1ENET`), full device toolbar (`L3 Switch`, `Hub`, `Laptop`, `Phone`, `Cloud`, `Fiber`), Undo/Redo, Zoom/Pan, canvas notes, JSON import, keyboard navigation/ARIA, and localized preset titles.
- **CCNA & IPv6 Protocols**: EIGRP (AD 90 + static redistribution), VRRP Master/Backup failover, CDP and LLDP neighbor tables, RSTP (`rapid-pvst`) + PortFast + BPDU Guard (`err-disabled`), OSPF DR/BDR & `O E2` redistribution, IPv6 SLAAC/RA autoconfiguration, and OSPFv3 dynamic routing.
- **Simulation Mode**: Complex PDU launcher, PDU Pass/Fail scenario list, playback speed selector (`0.5x`–`4x`), structured OSI Layer 1–7 inspector, and device event filter.
- Expanded CI matrix to 5 Moodle/PHP/DB combinations (Moodle 4.5 to 5.3, MariaDB and PostgreSQL).

## 0.3.0 - 2026-12-02 (stable)
- Added RIPv2, eBGP, GRE Tunnel, inline Packet Sniffer, Syslog, TFTP, and SMTP/POP3 Email (22 presets).

## 0.2.0 - 2026-12-01 (stable)
- Added Wi-Fi (WPA2-PSK), HSRP, EtherChannel (LACP), Port Security, and SSH.

## 0.1.0 - 2026-12-01 (stable)
- Initial release of client-side L1–L7 network simulator filter with 14 CCNA presets.
