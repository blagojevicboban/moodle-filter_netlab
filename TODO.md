# NetLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za NetLab (`filter_netlab`, `tiny_netlab`, `qtype_netlab`). Urađena stavka se
briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG na engleskom; novi stringovi idu u `en`, `sr_lt` i `sr_cr`.

Faze N1–N6 po nastavnom planu iz 2024. (issue #4) su urađene. Plan N8–N13 iz poređenja sa Packet Tracerom je na dnu.

## Pre nove faze

Svaka nova funkcija motora: jedinični testovi, provera u `grader.js` i na serveru (`qtype_netlab`), stringovi u
`en`, `sr_lt`, `sr_cr`.

## Poređenje sa Packet Tracerom (proveren stvarni CLI, 2026-12-13)

Ono što README navodi (PortFast, BPDU Guard, named ACL, OSPF) deluje u motoru, ali veliki deo CLI sintakse koju
studenti kucaju na CCNA vežbama vraća `% Invalid input`. N7 (CLI rupe) je urađen u 0.7.0. Proveravano pokretanjem `IosSession` na ruteru 1941 i switchu 2960.

Ostalo iz N7: `area N stub|nssa`, `distance`, `maximum-paths`, `variance` se samo pamte i ispisuju, motor ih ne koristi; `redistribute` zna samo static i connected; PortFast ne skraćuje STP konvergenciju; `speed`/`duplex` ne prave neslaganje na liniji.

### N8 Show i debug komande
`show ip protocols`, `show ip ospf`, `show ip ospf interface`, `show interfaces trunk`, `show interfaces status`,
`show clock`, `show flash:`, `show controllers`, `show inventory`, `show logging`, `show users`,
`show ip dhcp binding|pool`, `show vtp status`, `show ip cef`; brojači paketa i grešaka u `show interfaces`;
`debug ip icmp|ospf|nat|packet` i `undebug all`.

### N9 Osnove upravljanja
NTP (`ntp server`, `show ntp status`), SNMP (`snmp-server community`, `show snmp`), `service timestamps`, `clock set`,
`logging` nivoi, `crypto key generate rsa` za SSH, `aaa new-model` sa lokalnom bazom, `access-class` na vty linijama,
`ip sla` (icmp-echo).

### N10 WAN: PPP i HDLC
`encapsulation ppp|hdlc`, `ppp authentication chap|pap`, `show ppp`, `debug ppp authentication`.
Serijski kabl i HWIC-2T već postoje. Frame Relay samo ako nastavnik zatraži.

### N11 IPv6 dopune
DHCPv6 (stateless i stateful, `ipv6 dhcp pool`), EIGRP za IPv6, `ipv6 enable`, `ipv6 nd ra suppress`, `show ipv6 interface`.

### N12 Usmeravanje i switch funkcije za viši nivo
`route-map`, `ip prefix-list`, `distribute-list`, policy-based routing, VRF-lite, IPsec site-to-site
(`crypto isakmp/ipsec`, `show crypto isakmp sa`), VTP, DTP, SPAN (`monitor session`), voice VLAN, PoE, `storm-control`,
UDLD, `class-map`/`policy-map` (osnovni QoS), IGMP snooping.

### N13 Uređaji i alati
- Inspect alat: lupa nad uređajem koja prikazuje ARP, MAC i tabelu rutiranja bez otvaranja CLI-ja.
- Export snimka iz sniffera u pcap (Wireshark).
- IP telefon + Call Manager, Wireless LAN Controller + lightweight AP, home gateway sa DSL/kablovskim modemom, štampač.
- Activity Wizard za nastavnika: vizuelno zadavanje početne topologije, zaključanih delova i bodova.
- Daleko: IoT (senzori, aktuatori, SBC/MCU), Multiuser, SDN kontroler, geografski Physical view, skripting API.

Redosled: N8, N9, N10, N11, pa N12 i N13 po potrebi nastave. Svaka faza: jedinični testovi u `tests/js`, nova
assertion u `grader.js` i `qtype_netlab` gde ima smisla, stringovi u `en`, `sr_lt`, `sr_cr`.
