# NetLab Network Simulator (`filter_netlab`)

100% client-side, interactive computer networking simulator for Moodle based on open IEEE and IETF RFC networking standards.

## Features
- **L1–L7 Discrete-Event Simulator** running entirely in the browser (no external backend required):
  - Physical cabling (Straight-through, Crossover, Serial, Fiber) with optional strict cabling validation and live link LEDs.
  - Ethernet II, Switch MAC learning (CAM), VLAN & IEEE 802.1Q Trunking, Router-on-a-Stick, L3 Switch SVIs, and IEEE 802.1D STP loop prevention with automatic failover.
  - IPv4 + IPv6 (EUI-64, NDP), ARP, ICMP (`ping`, `traceroute`), Longest Prefix Match routing, Static routes, OSPFv2 (Dijkstra SPF), NAT/PAT Overload, Standard & Extended ACLs, DHCPv4 + DHCP Relay (`ip helper-address`), DNS, and HTTP over TCP 3-way handshake.
- **Hybrid GUI + Network OS CLI**:
  - EXEC & configuration modes (`>`, `#`, `(config)#`, `(config-if)#`, `(config-router)#`, `(config-vlan)#`, `(dhcp-config)#`), command abbreviations, `?` contextual help, `Tab` completion, and live `show running-config`.
  - Host Desktop tools: IP Configuration, DHCP Renew, Command Prompt (`ipconfig`, `ping`, `tracert`, `arp -a`, `nslookup`, `curl`), and Web Browser.
- **Realtime & Simulation Mode**:
  - Animated PDU envelopes along SVG wires, Event List, and L2–L7 OSI/PDU Details Inspector.

## Companion Plugins
- [`tiny_netlab`](https://github.com/blagojevicboban/moodle-tiny_netlab) — TinyMCE visual topology builder.
- [`qtype_netlab`](https://github.com/blagojevicboban/moodle-qtype_netlab) — Auto-graded networking quiz questions with partial credit and VLSM validation.

## Running Unit Tests
```bash
node --test tests/js/*.test.mjs
```

## License & Independence Notice
NetLab is an independent open-source educational project licensed under the **GNU GPL v3 or later**, implementing open IEEE/IETF networking standards from scratch.
