# Changelog

## 0.3.0 (2026-12-02)
- Added **RIPv2** (Bellman-Ford hop count, AD 120) and **eBGP** (Autonomous Systems, AS-Path loop prevention, AD 20) dynamic routing engines (`router rip`, `router bgp`, `show ip bgp`).
- Added **GRE Tunnel** (`Tunnel0`) encapsulation & decapsulation across ISP networks without private routes, visible in Simulation Mode.
- Added **Syslog** (UDP/514, `logging host`), **TFTP** (UDP/69, `copy running-config tftp`), **Email (SMTP/25 & POP3/110)** (`mail send` / `mail inbox`), and inline **Packet Sniffer** (`sniffer` device with live capture table).
- Added 4 new lab presets (#19–#22, 22 total), grading assertions (`bgp_peer`, `tftp_file`, `sniffer_captured`), and 32 passing unit tests.

## 0.2.0 (2026-12-02)
- Added **Wi-Fi / Wireless** (`ap`, `smartphone`, SSID + Open/WPA2-PSK, dynamic wireless links, DHCP over Wi-Fi).
- Added **HSRP** Active/Standby gateway redundancy, **EtherChannel (LACP)**, **Switch Port Security** (sticky + `err-disabled`), and **SSH** over TCP/22.
- Added Power ON/OFF toggle, Simulation Mode protocol filter checkboxes, and JSON/SVG export buttons.

## 0.1.0 (2026-12-02)
- Initial release of `filter_netlab`, `tiny_netlab`, and `qtype_netlab` with L1–L7 simulator, GUI + Network OS CLI, Simulation Mode, 14 presets, and deterministic Grading Engine with partial credit and VLSM checks.
