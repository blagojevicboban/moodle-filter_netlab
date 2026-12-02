# NetLab Network Simulator (Moodle Filter)

[![Moodle Plugin CI](https://github.com/blagojevicboban/moodle-filter_netlab/actions/workflows/ci.yml/badge.svg)](https://github.com/blagojevicboban/moodle-filter_netlab/actions/workflows/ci.yml)
[![Moodle](https://img.shields.io/badge/Moodle-4.5%20to%205.3-orange.svg)](https://moodle.org)
[![PHP](https://img.shields.io/badge/PHP-8.2%2B-purple.svg)](https://php.net)
[![License](https://img.shields.io/badge/License-GPL%20v3-blue.svg)](LICENSE)

**NetLab Network Simulator** (`filter_netlab`) is a 100% client-side Moodle text filter that renders **interactive, real-time computer networking simulations** inside Moodle Pages, Lessons, Quizzes, Books, and Forums — based on open IEEE and IETF RFC standards.

- Live demo: [https://demo.codelabedu.com/](https://demo.codelabedu.com/) · Portal: [https://codelabedu.com/](https://codelabedu.com/)
- Documentation: [Teacher Guide (EN)](docs/TEACHER_GUIDE.md) · [Priručnik za nastavnike (SR)](docs/PRIRUCNIK_ZA_NASTAVNIKE.md)

---

## Features

| Feature | Description |
|---|---|
| **Zero-Install Browser Engine** | 100% client-side discrete-event simulator (SVG + ES6/AMD) — no external servers, no Docker, no API keys. |
| **Full L1–L7 Protocol Stack** | Ethernet II, Switch MAC learning (CAM), VLAN & IEEE 802.1Q Trunking, Router-on-a-Stick, L3 Switch SVI, IEEE 802.1D STP, IPv4 & IPv6 (NDP/EUI-64), ARP, ICMP, Static Routing, OSPFv2 (RFC 2328), NAT/PAT Overload, Standard & Extended ACLs, DHCPv4 (+ Relay), DNS, and HTTP over TCP. |
| **Hybrid GUI & Network OS CLI** | Bidirectional sync between visual Config panels and interactive CLI terminal (`>`, `#`, `(config)#`, `(config-if)#`, `?` help, `Tab` completion, `show running-config`). |
| **Realtime & Simulation Mode** | Animated PDU envelopes (`Ping/IPv6`, `HTTP`, `DHCP`), Event List, L2–L7 OSI/PDU Details Inspector, and hover device tooltips. |
| **14 Built-in Lab Presets** | Ready-to-use routing, switching, VLSM subnetting, and troubleshooting topologies. |
| **GDPR Compliant** | Implements Moodle's Null Privacy Provider — stores no personal data. |

---

## Companion Plugins
- [`moodle-tiny_netlab`](https://github.com/blagojevicboban/moodle-tiny_netlab) — TinyMCE visual topology builder.
- [`moodle-qtype_netlab`](https://github.com/blagojevicboban/moodle-qtype_netlab) — Auto-graded networking quiz questions with partial credit and VLSM checks.

## Running Unit Tests
```bash
node --test tests/js/*.test.mjs
```

## License
GNU GPL v3 or later. NetLab is an independent open-source educational project implementing open IEEE/IETF networking standards from scratch.
