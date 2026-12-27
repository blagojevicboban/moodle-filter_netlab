# NetLab TODO: aktivne stavke

Aktuelna analiza i plan unapređenja za celu NetLab porodicu (`filter_netlab`, `tiny_netlab`, `qtype_netlab`, `assignsubmission_netlab`) nalaze se u `docs/moodle-netlab/PLAN-01-analiza-i-unapredjenja.md`.

Faze N1–N6 (nastavni plan 2024) i N7–N13 (poređenje sa Packet Tracerom: CLI dopune, show/debug, PPP/HDLC, DHCPv6/OSPFv3/EIGRPv6, route-map/PBR, VTP/SPAN/storm-control/UDLD, IPsec/QoS/PoE/voice VLAN, Inspect/pcap, IP telefon+CME, WLC+AP, štampač, home gateway, Activity Wizard i zaključavanje konfiguracije) su završene i upisane u `CHANGELOG.md`.

## Pre svake nove funkcije motora

Svaka nova funkcija motora: jedinični testovi u `tests/js`, provera u `grader-lazy.js` i na serveru (`qtype_netlab`), stringovi u `en`, `sr_lt`, `sr_cr` (abecedno sortirani, ekavica).

## Preostale dopune simulatora (iz poređenja sa Packet Tracerom)

- **N12 (preostalo):** VRF-lite, IGMP snooping; `distribute-list out`, route-map na BGP, `set metric`/`local-preference` primena u motoru; UI kontrole za `unidirectional` link i `poeRequired` (trenutno samo kroz JSON); `show udld neighbors`.
- **N8 (preostalo):** `show ip ospf database`, `debug ip routing`, `debug eigrp`, `debug all`.
- **N11 (preostalo):** DHCPv6 prefix delegation/relay, `show ipv6 protocols`, DHCPv6 CLI na domaćinu.
- **N7/N9 (preostalo):** `area N stub|nssa`, `distance`, `maximum-paths`, `variance` u motoru (trenutno se samo čuvaju/ispisuju); `speed`/`duplex` neslaganje na liniji; slanje syslog/SNMP paketa na mrežu.
- **Dugoročno:** IoT (senzori/aktuatori), Multiuser, SDN kontroler, geografski Physical view, skripting API.
