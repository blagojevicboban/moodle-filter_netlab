# NetLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za NetLab (`filter_netlab`, `tiny_netlab`, `qtype_netlab`). Urađena stavka se
briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG na engleskom; novi stringovi idu u `en`, `sr_lt` i `sr_cr`.

Faze N1–N6 po nastavnom planu iz 2024. (issue #4) su urađene. Plan N10–N13 iz poređenja sa Packet Tracerom je na dnu.

## Pre nove faze

Svaka nova funkcija motora: jedinični testovi, provera u `grader.js` i na serveru (`qtype_netlab`), stringovi u
`en`, `sr_lt`, `sr_cr`.

## Poređenje sa Packet Tracerom (proveren stvarni CLI, 2026-12-13)

Ono što README navodi (PortFast, BPDU Guard, named ACL, OSPF) deluje u motoru, ali veliki deo CLI sintakse koju
studenti kucaju na CCNA vežbama vraća `% Invalid input`. N7 (CLI rupe) je urađen u 0.7.0. Proveravano pokretanjem `IosSession` na ruteru 1941 i switchu 2960.

Ostalo iz N7: `area N stub|nssa`, `distance`, `maximum-paths`, `variance` se samo pamte i ispisuju, motor ih ne koristi; `redistribute` zna samo static i connected; PortFast ne skraćuje STP konvergenciju; `speed`/`duplex` ne prave neslaganje na liniji.

Ostalo iz N8: `show vtp status` čeka VTP (N12); `debug all` nije podržan, a debug pokriva icmp, packet, nat, arp i ospf adj; veličine paketa u brojačima su procena (simulator ne modelira dužine); `debug ip routing`, `debug eigrp` i `show ip ospf database` nema.

Ostalo iz N9: `aaa` liste metoda se samo pamte (ne primenjuju se), `logging trap` i `snmp-server` ne šalju poruke na mrežu (nema SNMP upita ni slanja syslog-a iz dnevnika), `ip sla` sonda se pokreće pri zakazivanju i pri svakom `show ip sla statistics` jer simulator nema pozadinski sat, `clock timezone` se samo ispisuje.

### N10 WAN: PPP i HDLC (uradjeno u 0.10.0)
`encapsulation ppp|hdlc`, `ppp authentication chap|pap`, `ppp pap sent-username`, `show ppp all`, `debug ppp authentication`.
Ostalo: `ppp multilink`, `ppp chap hostname|password`, `keepalive`, Frame Relay (samo ako nastavnik zatraži); debug ispisuje korake samo kad se promeni stanje veze.

### N11 IPv6 dopune (uradjeno u 0.11.0)
DHCPv6 (stateful i stateless, `ipv6 dhcp pool`), EIGRP za IPv6, OSPFv3 CLI, `ipv6 nd ra suppress`, `show ipv6 interface`.
Ostalo: DHCPv6 prefix delegation, relay, `ipv6 nd prefix` opcije, `show ipv6 protocols`, `ipv6 unicast-routing` se ne cuva pri snimanju, domaćin nema CLI za DHCPv6 (samo podešavanje `ipv6Dhcp`).

### N12 Usmeravanje i switch funkcije za viši nivo
Uradjeno u 0.12.0 (deo 1): `route-map`, `ip prefix-list`, `distribute-list ... in`, policy-based routing, `redistribute ... route-map`. Ostalo iz dela 1: `distribute-list out` (samo se pamti), `set metric/local-preference` se samo pamte, route-map na BGP, `ip local policy`, `set ip next-hop` bez provere dostupnosti.
Uradjeno u 0.13.0 (deo 2): VTP, SPAN, storm-control, UDLD. Ostalo iz dela 2: nema dugmeta u UI za `unidirectional` link (samo JSON), `show udld neighbors`, VTP pruning se samo pamti, VTP v3, RSPAN/ERSPAN, storm-control `falling` prag.
Uradjeno u 0.14.0 (deo 3): IPsec, QoS (class-map, policy-map, service-policy), voice VLAN, PoE. Ostalo iz dela 3: IPsec saobraćaj samog rutera, `crypto ipsec profile`/VTI, QoS akcije se ne primenjuju (samo brojači po ACL klasi), `match dscp` se ne broji, voice VLAN nema efekta bez IP telefona (N13), `poeRequired` samo kroz JSON.
Ostalo iz N12:  VRF-lite, IGMP snooping (IPsec, VTP, SPAN, QoS i PoE su gotovi).
Staro:  VRF-lite, IPsec site-to-site
(`crypto isakmp/ipsec`, `show crypto isakmp sa`), VTP, DTP, SPAN (`monitor session`), voice VLAN, PoE, `storm-control`,
UDLD, `class-map`/`policy-map` (osnovni QoS), IGMP snooping.

### N13 Uređaji i alati
- (Uradjeno u 0.15.0) Inspect alat: lupa nad uređajem koja prikazuje ARP, MAC i tabelu rutiranja bez otvaranja CLI-ja.
- (Uradjeno u 0.15.0) Export snimka iz sniffera u pcap (Wireshark).
- (IP telefon + CME uradjeno u 0.16.0, WLC + lightweight AP u 0.17.0, štampač u 0.18.0, home gateway u 0.19.0 kao grupa uređaja; Activity Wizard u 0.20.0 (zaključavanje) + qtype 0.6.0; zaključavanje konfiguracije u CLI-ju i Config tabu u 0.21.0) IP telefon + Call Manager, Wireless LAN Controller + lightweight AP, home gateway sa DSL/kablovskim modemom, štampač.
- Activity Wizard za nastavnika: vizuelno zadavanje početne topologije, zaključanih delova i bodova.
- Daleko: IoT (senzori, aktuatori, SBC/MCU), Multiuser, SDN kontroler, geografski Physical view, skripting API.

Redosled: N10, N11, pa N12 i N13 po potrebi nastave. Svaka faza: jedinični testovi u `tests/js`, nova
assertion u `grader.js` i `qtype_netlab` gde ima smisla, stringovi u `en`, `sr_lt`, `sr_cr`.
