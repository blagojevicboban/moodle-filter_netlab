# NetLab – Pedagogical and Technical Guide for Teachers
## Integrating Interactive Computer Networking Simulations into Moodle

*Suite:* **NetLab** (`filter_netlab`, `tiny_netlab`, `qtype_netlab`)  
*Demo & Portal:* [https://demo.codelabedu.com/](https://demo.codelabedu.com/) · [https://codelabedu.com/](https://codelabedu.com/)  
*Guide Version:* 1.0 (December 2026)  
*Compatibility:* Moodle 4.5 LTS, 5.0, 5.1, 5.2, 5.3+  
*License:* GNU GPL v3 or later (100% open-source, based on open IEEE and IETF RFC standards)

---

## Table of Contents
1. [Introduction and Pedagogical Framework](#1-introduction-and-pedagogical-framework)
   - 1.1. Why Browser-Based Network Simulation in Moodle?
   - 1.2. Architecture of the NetLab Moodle Suite
2. [Pedagogical Guide Across the 14 Built-in Networking Labs](#2-pedagogical-guide-across-the-14-built-in-networking-labs)
   - 2.1. Lab 1: Basic LAN (`basic_lan`)
   - 2.2. Lab 2: VLAN + Router-on-a-Stick (`router_on_a_stick`)
   - 2.3. Lab 3: STP 802.1D Loop Prevention (`stp_triangle`)
   - 2.4. Lab 4: OSPFv2 Dynamic Routing (`ospf_triangle`)
   - 2.5. Lab 5: DHCP Relay + DNS + HTTP + ACL (`dhcp_dns_http_acl`)
   - 2.6. Lab 6: Troubleshooting 1 — Router & Gateway (`troubleshooting_lab`)
   - 2.7. Lab 7: Static Routing (`static_routing`)
   - 2.8. Lab 8: VLSM Subnetting (`vlsm_three_subnets`)
   - 2.9. Lab 9: VLAN + 802.1Q Trunk Across Two Switches (`vlan_trunk_two_switches`)
   - 2.10. Lab 10: L3 Switch — Inter-VLAN Routing via SVI (`l3_switch_svi`)
   - 2.11. Lab 11: NAT / PAT Overload to ISP (`nat_pat_isp`)
   - 2.12. Lab 12: Extended ACL — Block HTTP, Allow Ping (`extended_acl_http`)
   - 2.13. Lab 13: IPv6 Dual-Stack + NDP + EUI-64 (`ipv6_dual_stack`)
   - 2.14. Lab 14: Troubleshooting 2 — Wrong VLAN & Shutdown Trunk (`troubleshooting_vlan`)
3. [Technical Instructions for Educators](#3-technical-instructions-for-educators)
   - 3.1. Installing and Enabling the Suite
   - 3.2. Embedding Labs with TinyMCE (`tiny_netlab`)
   - 3.3. Creating Auto-Graded Networking Quiz Questions (`qtype_netlab`)
   - 3.4. Reference of Grading Assertion Types
4. [Classroom Organization & 90-Minute Lab Workflow](#4-classroom-organization--90-minute-lab-workflow)
5. [Appendix: Network OS CLI & Host Command Cheat Sheet](#5-appendix-network-os-cli--host-command-cheat-sheet)

---

## 1. Introduction and Pedagogical Framework

### 1.1. Why Browser-Based Network Simulation in Moodle?
Teaching computer networking traditionally requires either expensive physical racks or heavy desktop installers that are difficult to grade automatically. **NetLab** solves both challenges:
- **Zero-Install Client Execution:** Runs 100% in the student's browser (desktop, Chromebook, tablet) with no external backend or virtual machines.
- **Bridging GUI and CLI:** Every GUI configuration change updates the live `show running-config` and vice versa, allowing students to transition smoothly from visual forms to command-line administration.
- **Packet-Level Visibility (Simulation Mode):** Students watch ARP, ICMP, ICMPv6, DHCP, DNS, TCP 3-way handshake, and HTTP packets travel hop-by-hop and inspect L2–L7 headers and exact drop reasons (e.g., STP blocking, ACL deny, missing route).
- **Automated Partial-Credit Grading:** Teachers grade real configured topologies, troubleshooting fixes, and non-overlapping VLSM designs directly inside Moodle Quizzes.

### 1.2. Architecture of the NetLab Moodle Suite
- **`filter_netlab`** (Core Filter & Simulator Engine): Renders `data-netlab` containers anywhere in Moodle and houses the L1–L7 discrete-event engine, CLI interpreter, SVG canvas, and deterministic grading engine.
- **`tiny_netlab`** (TinyMCE Editor Plugin): Adds a visual Topology Builder modal to Moodle's TinyMCE editor so teachers can pick a preset, customize devices/links, optionally lock editing, and insert the lab with one click.
- **`qtype_netlab`** (Quiz Question Type): Turns any preset or custom topology into an auto-graded Moodle Quiz question with weighted assertions, partial credit, Moodle Backup/Restore support, and full topology review.

---

## 2. Pedagogical Guide Across the 14 Built-in Networking Labs

### 2.1. Lab 1: Basic LAN (`basic_lan`)
- **Key Concepts:** Ethernet II frames, MAC address learning (CAM table), ARP broadcast vs. unicast forwarding.
- **Classroom Activity:** Switch to *Simulation Mode*, send a **Ping PDU** from `PC1` to `PC2`, and observe that `PC3` receives the ARP broadcast but *never* receives the unicast ICMP packets once `SW1` learns the MAC addresses.

### 2.2. Lab 2: VLAN + Router-on-a-Stick (`router_on_a_stick`)
- **Key Concepts:** IEEE 802.1Q VLAN tagging, trunk ports, router subinterfaces (`Gi0/0.10`, `Gi0/0.20`).
- **Classroom Activity:** Inspect an event on the `SW1 ↔ R1` link in *Simulation Mode* to see the `802.1Q VLAN=10` and `VLAN=20` tags in the L2 header.

### 2.3. Lab 3: STP 802.1D Loop Prevention (`stp_triangle`)
- **Key Concepts:** Root Bridge election (Bridge Priority + MAC), Root/Designated/Blocking port roles, redundant link failover.
- **Classroom Activity:** Notice the orange LED on the blocked port (`show spanning-tree`). Delete the active `SW1–SW2` cable, click **↻ Converge**, and verify that the blocked port turns green and connectivity recovers automatically.

### 2.4. Lab 4: OSPFv2 Dynamic Routing (`ospf_triangle`)
- **Key Concepts:** Link-state routing (RFC 2328), `FULL` neighbor adjacencies, Dijkstra SPF cost (`ref-bw / speed`).
- **Classroom Activity:** Run `tracert 10.0.3.10` from `PC1` and observe why OSPF routes `R1 → R2 → R3` (Gigabit) instead of the slower direct Serial link `R1 → R3`.

### 2.5. Lab 5: DHCP Relay + DNS + HTTP + ACL (`dhcp_dns_http_acl`)
- **Key Concepts:** DHCP DORA cycle across routed subnets (`ip helper-address`), DNS A-record resolution, TCP 3-way handshake, HTTP GET.
- **Classroom Activity:** Click **⚙ DHCP** on `PC1`, then open `http://www.tsp.edu.rs` in `PC1` Desktop Web Browser (or use **🌐 HTTP PDU**).

### 2.6. Lab 6: Troubleshooting 1 — Router & Gateway (`troubleshooting_lab`)
- **Key Concepts:** Systematic bottom-up troubleshooting (L1/L2 port status, L3 default gateway).
- **Faults to Find:** `R1 Gi0/1` is administratively down (`shutdown`), and `PC2` has the wrong default gateway (`192.168.20.254` instead of `192.168.20.1`).

### 2.7. Lab 7: Static Routing (`static_routing`)
- **Key Concepts:** Longest Prefix Match, next-hop resolution, bidirectional routing, TTL decrement.
- **Classroom Activity:** Inspect `show ip route` on `R1` and `R2`, then run `tracert 10.0.2.10` from `PC1`.

### 2.8. Lab 8: VLSM Subnetting (`vlsm_three_subnets`)
- **Key Concepts:** Variable-Length Subnet Masking (`192.168.10.0/24` divided into `/26`, `/27`, `/30`), non-overlapping address allocation.
- **Quiz Tip:** Pair with the `vlsm` assertion in `qtype_netlab` to automatically check host counts and reject overlapping subnets.

### 2.9. Lab 9: VLAN + 802.1Q Trunk Across Two Switches (`vlan_trunk_two_switches`)
- **Key Concepts:** Multi-switch VLAN extension over 802.1Q trunk and L2 isolation between VLAN 10 and VLAN 20.
- **Classroom Activity:** Verify `PC1 → PC2` succeeds while `PC1 → PC3` fails despite sharing the same IP subnet.

### 2.10. Lab 10: L3 Switch — Inter-VLAN Routing via SVI (`l3_switch_svi`)
- **Key Concepts:** Multilayer switching, `ip routing`, Switched Virtual Interfaces (`Vlan10`, `Vlan20`).

### 2.11. Lab 11: NAT / PAT Overload to ISP (`nat_pat_isp`)
- **Key Concepts:** Private vs. public IPv4 addressing, `ip nat inside`/`outside`, PAT port translation (`overload`).
- **Classroom Activity:** Ping `203.0.113.2` from `PC1` and inspect `show ip nat translations` on `R1-NAT` (notice `ISP-Router` has no route back to `192.168.1.0/24`).

### 2.12. Lab 12: Extended ACL — Block HTTP, Allow Ping (`extended_acl_http`)
- **Key Concepts:** Extended ACLs (protocol + source/destination + L4 port), implicit `deny any`, rule hit counters.
- **Classroom Activity:** Send **✉ Ping PDU** (succeeds) and **🌐 HTTP PDU** (blocked by ACL 100), then run `show access-lists` on `R1-FW`.

### 2.13. Lab 13: IPv6 Dual-Stack + NDP + EUI-64 (`ipv6_dual_stack`)
- **Key Concepts:** 128-bit IPv6 GUA addressing, Modified EUI-64 Link-Local (`fe80::`), Neighbor Discovery Protocol (NS/NA), ICMPv6.
- **Classroom Activity:** Send **✉ Ping PDU** from `PC1-v6` to `PC2-v6` and inspect NDP Neighbor Solicitation/Advertisement in *Simulation Mode*.

### 2.14. Lab 14: Troubleshooting 2 — Wrong VLAN & Shutdown Trunk (`troubleshooting_vlan`)
- **Key Concepts:** Diagnosing L2 switchport misconfigurations (`show vlan brief`, `show ip interface brief`).
- **Faults to Find:** `SW2 Gi0/1` trunk is `shutdown` and `SW2 Fa0/1` is assigned to VLAN 20 instead of VLAN 10.

---

## 3. Technical Instructions for Educators

### 3.1. Installing and Enabling the Suite
1. Install **`filter_netlab`** first, then **`tiny_netlab`** and **`qtype_netlab`** via **Site administration → Plugins → Install plugins**.
2. Enable the filter under **Site administration → Plugins → Filters → Manage filters** (**NetLab Viewer → On**).

### 3.2. Embedding Labs with TinyMCE (`tiny_netlab`)
1. Open any Moodle Page, Lesson, Book, or Assignment description.
2. Click the **NetLab Network Topology** button on the TinyMCE toolbar.
3. Choose a preset or build a topology, optionally check **Lock topology editing for students**, and click **Insert topology**.

### 3.3. Creating Auto-Graded Networking Quiz Questions (`qtype_netlab`)
1. In your Quiz or Question Bank, select **Add a new question → NetLab Network Simulation**.
2. Pick a **Base topology preset** — the **Grading assertions (JSON)** box automatically populates with starter assertions for that preset.
3. Adjust weights (`weight`) for partial credit and save.

### 3.4. Reference of Grading Assertion Types
| Type | Example Fields | Purpose |
|---|---|---|
| `ping` | `src`, `dst`, `expectSuccess` | IPv4 ICMP reachability (or intentional isolation/blocking when `false`) |
| `ping6` | `src`, `dst`, `expectSuccess` | IPv6 ICMPv6 reachability |
| `traceroute` | `src`, `dst`, `mustPassThrough` | Verify routing path crosses specific router hop(s) |
| `http` | `src`, `host`, `path`, `expectStatus`, `expectBodyContains` | End-to-end TCP/HTTP verification (use `expectStatus: 0` for ACL block) |
| `dns` | `src`, `hostname`, `expectValue` | DNS A/AAAA/CNAME resolution check |
| `dhcp` | `client`, `expectSubnet` | Verify DHCP/Relay lease acquisition |
| `interface` | `device`, `iface`, `expectUp`, `expectIp`, `expectMask`, `expectInSubnet` | Verify interface operational status and IP config |
| `vlan` | `device`, `vlanId`, `expectPort`, `expectMode` | Verify VLAN existence and switchport assignment |
| `ospf_neighbor` | `device`, `expectMinNeighbors` | Verify OSPF `FULL` adjacencies |
| `stp_root` | `device`, `expectRoot` | Verify STP Root Bridge election |
| `nat_active` | `device`, `minTranslations` | Verify active NAT/PAT translations |
| `vlsm` | `parentCidr`, `requirements: [{device, iface, minHosts}]` | Verify host capacity and zero subnet overlap |

### 3.5. Labs and checks added in 0.5.0
The preset list is grouped: *Computer networks III* (41 labs), *Protection of information systems* (10) and the other
network exercises (18). The new labs cover subnetting, cable making and testing, DNS, DHCP, web, mail and file
services, virtualization, firewalls and attacks in a closed network, and wireless security. A bank of 34 questions in
Serbian is in `examples/rm-3/` of `qtype_netlab` (import as *Moodle XML*).

| Type | Fields | Purpose |
|---|---|---|
| `vlsm_plan` | `base`, `subnets`, `fixedPrefix` | A subnet plan with fixed or variable masks, without waste or overlap |
| `ip_class` | `device`, `ipClass`, `scope` | Class and kind (private or public) of the address of an interface |
| `cable_wiring` | `from`, `to`, `expect`, `standard` | Colour order of both ends of a cable |
| `cable_media` | `from`, `to`, `category` | Choice of the medium for a run |
| `dns_record` | `server`, `name`, `recordType`, `value` | A record on a DNS server |
| `dhcp_reservation` | `server`, `ip`, `mac` | A DHCP reservation for a client |
| `http_vhost` | `server`, `host`, `documentRoot` | A virtual host of a web server |
| `proxy_pass` | `server`, `upstream` | Backends of a reverse proxy |
| `ftp` | `src`, `dst`, `command`, `username`, `password`, `mode`, `expectSuccess` | A file transfer from a client |
| `ftp_file` | `server`, `filename` | A file on an FTP server |
| `load_test` | `src`, `url`, `requests`, `concurrency`, `minRps` | Behaviour of a web server under load |
| `vm_network` | `vm`, `mode`, `network`, `kind` | Network mode of a virtual machine |
| `vm_forward` | `vm`, `hostPort`, `port` | A port forward of a hypervisor |
| `dhcp_snooping` | `device`, `trustedPort` | DHCP snooping and trusted ports of a switch |
| `arp_inspection` | `device` | Dynamic ARP inspection of a switch |
| `arp_attack` | `attacker`, `victim`, `gateway`, `expectSuccess` | Whether an ARP spoofing attack still succeeds |
| `port_zone` | `device`, `iface`, `zone` | Firewall zone of an interface |
| `port_scan` | `attacker`, `target`, `ids`, `expectDetected` | What a port scan finds |
| `ids_enabled` | `device` | Intrusion detection is switched on |
| `syn_cookies` | `server` | SYN cookies of a server |
| `proxy_block` | `server`, `domain` | A site blocked by a forward proxy |
| `wifi_security` | `device`, `security`, `hidden`, `macFilter` | Protection of a wireless network |

---

## 4. Classroom Organization & 90-Minute Lab Workflow
1. **0–15 min (Concept & Simulation Mode):** Project one of the 69 presets in *Simulation Mode* and step through the packet headers together.
2. **15–55 min (Guided Practice in Moodle Page):** Students explore the embedded lab, inspect `show` outputs, and test breaking/fixing links.
3. **55–85 min (Auto-Graded Quiz Assessment):** Students solve a `qtype_netlab` troubleshooting or VLSM task with immediate per-assertion feedback.
4. **85–90 min (Debrief):** Review common drop reasons from the Simulation Event List.

---

## 5. Appendix: Network OS CLI & Host Command Cheat Sheet

### Router / Switch CLI
- Modes: `enable` (`en`), `configure terminal` (`conf t`), `interface <name>` (`int g0/0`, `int g0/0.10`, `int vlan 10`), `exit`, `end`, `do <exec-cmd>`
- Interfaces: `ip address <ip> <mask>`, `ipv6 address <ip/prefix>`, `no shutdown` (`no sh`), `encapsulation dot1Q <vlan>`, `ip helper-address <ip>`, `ip nat inside|outside`, `ip access-group <id> in|out`
- Switching: `vlan <id>`, `name <name>`, `switchport mode access|trunk`, `switchport access vlan <id>`, `spanning-tree vlan 1 priority <p>`
- Routing & Security: `ip route <net> <mask> <nh>`, `ipv6 route <net/p> <nh>`, `router ospf <id>` (`router-id`, `network <net> <wc> area <id>`, `passive-interface`), `access-list <1-199> permit|deny ...`, `ip nat inside source ...`, `ip dhcp pool <name>`
- Diagnostics: `show ip interface brief` (`sh ip int br`), `show ip route`, `show vlan brief`, `show spanning-tree`, `show mac address-table`, `show arp`, `show ip ospf neighbor`, `show access-lists`, `show ip nat translations`, `show running-config` (`sh run`), `write` (`wr`), `?` help, `Tab` completion.

### Host Command Prompt (PC / Laptop / Server)
- `ipconfig`, `ipconfig /all`, `ipconfig /renew`
- `ping <ipv4 | ipv6 | hostname>`, `tracert <ipv4>`, `arp -a`, `nslookup <hostname>`, `curl <host|ip> [path]`
