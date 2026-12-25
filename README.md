# NetLab Viewer Filter (`filter_netlab`)

**Website:** [NetLab on CodeLab Edu](https://codelabedu.com/netlab-moodle) · [playground](https://codelabedu.com/play-netlab) · [free question packs](https://codelabedu.com/packs)

[![Moodle Plugin CI](https://github.com/blagojevicboban/moodle-filter_netlab/actions/workflows/ci.yml/badge.svg)](https://github.com/blagojevicboban/moodle-filter_netlab/actions/workflows/ci.yml)
![Moodle 4.5 - 5.3](https://img.shields.io/badge/Moodle-4.5%20--%205.3-orange)
![PHP 8.2+](https://img.shields.io/badge/PHP-8.2%2B-777bb4)
![License GPL v3](https://img.shields.io/badge/License-GPL%20v3-blue)

Interactive, zero-install, 100% client-side computer networking simulator for Moodle (CCNA 1/2 sandbox). Turns any `.netlab-embed` container or NetLab quiz question into a live workspace with L1–L7 simulation, Cisco-like IOS CLI, hardware expansion modules, and 69 built-in lab presets.

**Live demo:** https://demo.codelabedu.com

![NetLab for Moodle interactive demo](docs/screenshots/hero.gif)

## Features

| Area | Capabilities |
|---|---|
| Devices & Hardware | PC, Laptop, Smartphone, Server, Switch (2960-24TT), L3 Switch (3560-24PS), Hub, Router (1941, 2911, 4321), Wi-Fi AP, Sniffer, Cloud; Physical tab with hot-swap-protected modules (`HWIC-2T`, `HWIC-4ESW`, `GLC-SX-MMD`, `WIC-1ENET`); exact port picker when cabling (straight, crossover, fiber, serial) |
| Layer 2 | MAC learning, VLANs, 802.1Q Trunks, STP/RSTP (`rapid-pvst`), PortFast, BPDU Guard (`err-disabled`), EtherChannel (LACP), Port Security, CDP & LLDP |
| Layer 3 & Services | Static routing, OSPFv2 (DR/BDR & redistribution), EIGRP (AD 90 & redistribution), RIPv2, eBGP, GRE Tunnel, HSRP, VRRP, NAT/PAT, Standard/Extended/Named ACLs, DHCP & Relay, DNS, HTTP, SSH, Syslog, TFTP, SMTP/POP3 Email, Wi-Fi WPA2-PSK |
| IPv6 | Dual-Stack, EUI-64, NDP, SLAAC/RA autoconfiguration, OSPFv3, ICMPv6 |
| Cabling & Virtualization | Cable making (T568A/T568B) and a cable tester; hypervisor with NAT, bridged, host-only and internal networks, port forwarding, containers |
| Security | Stateful firewall zones, DHCP snooping, ARP inspection, intrusion alerts, SYN cookies, forward proxy, wireless security, an attacker station with simplified tools that act only inside the simulation |
| IOS CLI | Modes (`>`, `#`, `(config)#`, `(config-if)#`, `(config-router)#`, `(config-line)#`, `(config-vlan)#`, `(dhcp-config)#`), contextual `?` help, full-line `Tab` completion, `interface range`, named ACLs, PortFast/BPDU Guard, DTP, duplex/speed/bandwidth, OSPF timers, `show interfaces`, `show ip interface brief`, `reload`, `erase startup-config`, `banner motd`, `service password-encryption`, persistent `startup-config`, complete `running-config` |
| Simulation Mode | Complex PDU launcher, PDU Pass/Fail scenario list, playback speed (`0.5x`–`4x`), structured OSI Layer 1–7 inspector, protocol & device filters |
| Workspace | Undo/Redo, Zoom/Pan, canvas notes, JSON import/export, SVG export, keyboard navigation & ARIA, 69 localized presets grouped by subject |
| Grading Engine | 50 assertion types (connectivity, subnetting, cabling, VLAN, routing, ACL, NAT, services, virtualization, security, `config_line`, device/link counts) |

## Screenshots

| OSPF Topology Workspace | Router Config & Interfaces |
|---|---|
| ![OSPF topology workspace](docs/screenshots/01-workspace-ospf.png) | ![Router configuration](docs/screenshots/02-router-config.png) |

| Physical Hardware Modules | Cisco-like IOS CLI |
|---|---|
| ![Physical hardware modules](docs/screenshots/03-router-physical-modules.png) | ![Cisco-like IOS CLI](docs/screenshots/04-cli.png) |

![L1–L7 Simulation Mode & OSI Inspector](docs/screenshots/05-simulation-mode.png)

## Requirements & Installation

- Moodle 4.5 to 5.3, PHP 8.2+
- Install into `filter/netlab` and enable it under *Site administration > Plugins > Filters > Manage filters*.

## The NetLab Plugin Family

- **filter_netlab** (this plugin) — Core network simulator engine, workspace UI, IOS CLI, presets, and grader.
- [tiny_netlab](https://github.com/blagojevicboban/moodle-tiny_netlab) — TinyMCE plugin for inserting and editing interactive NetLab topologies.
- [qtype_netlab](https://github.com/blagojevicboban/moodle-qtype_netlab) — Auto-graded network simulation question type with server-side verification.

## Support the project

This plugin is free and open source, and every feature in it stays free. If it is useful in your teaching, you can support its development:

- [Sponsor on GitHub](https://github.com/sponsors/blagojevicboban)
- [Donate via PayPal](https://paypal.me/blagojevicboban)

A donation is voluntary. It does not unlock features or buy support. Bug reports and ideas are just as welcome in the issue tracker of this repository.

## License

GNU GPL v3 or later. Copyright 2026 Boban Blagojević.
