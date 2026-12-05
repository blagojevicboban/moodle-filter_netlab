# NetLab – Pedagoški i tehnički priručnik za nastavnike
## Integracija interaktivnih simulacija računarskih mreža u Moodle

*Porodica plugina:* **NetLab** (`filter_netlab`, `tiny_netlab`, `qtype_netlab`)  
*Demo i portal:* [https://demo.codelabedu.com/](https://demo.codelabedu.com/) · [https://codelabedu.com/](https://codelabedu.com/)  
*Verzija priručnika:* 1.0 (decembar 2026)  
*Kompatibilnost:* Moodle 4.5 LTS, 5.0, 5.1, 5.2, 5.3+  
*Licenca:* GNU GPL v3 ili novija (100% open-source, zasnovano na otvorenim IEEE i IETF RFC standardima)

---

## Sadržaj
1. [Uvod i pedagoški okvir](#1-uvod-i-pedagoški-okvir)
   - 1.1. Zašto simulator računarskih mreža direktno u Moodle-u?
   - 1.2. Arhitektura NetLab trijade plugina
2. [Pedagoški vodič kroz 14 ugrađenih mrežnih vežbi](#2-pedagoški-vodič-kroz-14-ugrađenih-mrežnih-vežbi)
3. [Tehnička uputstva za nastavnike](#3-tehnička-uputstva-za-nastavnike)
   - 3.1. Instalacija i uključivanje
   - 3.2. Ubacivanje topologija u lekcije i stranice (`tiny_netlab`)
   - 3.3. Kreiranje automatski ocenjivanih zadataka na kvizu (`qtype_netlab`)
   - 3.4. Pregled svih tipova provera za ocenjivanje
4. [Organizacija časa (blok od 90 minuta)](#4-organizacija-časa-blok-od-90-minuta)
5. [Dodatak: Podsetnik za mrežni CLI i komandnu liniju računara](#5-dodatak-podsetnik-za-mrežni-cli-i-komandnu-liniju-računara)

---

## 1. Uvod i pedagoški okvir

### 1.1. Zašto simulator računarskih mreža direktno u Moodle-u?
Nastava računarskih mreža često nailazi na problem skupih fizičkih kabineta ili glomaznih desktop instalacija koje je teško automatski ocenjivati. **NetLab** rešava oba problema:
- **Rad bez instalacije (100% u pregledaču):** Radi odmah na računaru, laptopu ili tabletu bez spoljnog servera i bez virtuelnih mašina.
- **Most između GUI-ja i CLI-ja:** Svaka promena u kartici *Config* trenutno ažurira `show running-config` i obrnuto, pa učenici prirodno prelaze sa vizuelne konfiguracije na komandnu liniju.
- **Vidljivost paketa po slojevima (Simulation Mode):** Učenici uživo prate ARP, ICMP, ICMPv6, DHCP, DNS, TCP 3-way handshake i HTTP pakete od čvora do čvora i čitaju L2–L7 zaglavlja i tačan razlog odbacivanja paketa (STP blocking, ACL deny, nepostojeća ruta).
- **Automatsko ocenjivanje sa parcijalnim bodovima:** Nastavnik automatski ocenjuje izgrađene mreže, popravku kvarova (troubleshooting) i VLSM podmrežavanje bez preklapanja direktno u Moodle kvizu.

### 1.2. Arhitektura NetLab trijade plugina
- **`filter_netlab`** (Jezgro i simulator): Renderuje `data-netlab` blokove bilo gde u Moodle-u i sadrži ceo L1–L7 diskretno-događajni simulator, CLI interpreter, SVG radnu površinu i deterministički ocenjivač.
- **`tiny_netlab`** (TinyMCE dodatak): Dodaje vizuelni kreator topologija u Moodle editor kako bi nastavnici bez pisanja HTML-a ubacivali vežbe u stranice, knjige i lekcije.
- **`qtype_netlab`** (Tip pitanja za kviz): Pretvara bilo koji šablon ili sopstvenu topologiju u automatski ocenjivan zadatak sa parcijalnim bodovima, Moodle Backup/Restore podrškom i potpunim pregledom učeničke topologije.

---

## 2. Pedagoški vodič kroz 14 ugrađenih mrežnih vežbi

| # | Ključ šablona | Tema i ključni pojmovi | Predlog aktivnosti na času |
|---|---|---|---|
| 1 | `basic_lan` | Ethernet II, učenje MAC adresa (CAM), ARP broadcast vs. unicast | Pošalji **✉ Ping PDU** `PC1 → PC2` u *Simulation Mode*: uoči da `PC3` prima ARP broadcast, ali nikad unicast ICMP. |
| 2 | `router_on_a_stick` | VLAN 10/20, 802.1Q trunk, podinterfejsi `Gi0/0.10` / `.20` | Klikni događaj na linku `SW1 ↔ R1` i proveri `802.1Q VLAN=10/20` tag u L2 zaglavlju. |
| 3 | `stp_triangle` | IEEE 802.1D STP, Root Bridge, narandžasti blocking LED, failover | Obriši link `SW1–SW2`, klikni **↻ Converge** i posmatraj kako se blokirani port otvara bez petlje. |
| 4 | `ospf_triangle` | OSPFv2 (RFC 2328), `FULL` susedi, Dijkstra cena putanje | Pokreni `tracert 10.0.3.10` na `PC1` i objasni zašto OSPF bira Gigabit `R1→R2→R3` umesto sporog Serial linka. |
| 5 | `dhcp_dns_http_acl` | DHCP Relay (`ip helper-address`), DNS A-zapis, TCP/HTTP | Klikni **⚙ DHCP** na `PC1`, zatim otvori `http://www.tsp.edu.rs` u Web Browseru na `PC1`. |
| 6 | `troubleshooting_lab` | Dijagnostika L1/L3 kvarova (`shutdown` + loš gateway) | Pronađi zašto ping ne radi: uključi `R1 Gi0/1` (`no sh`) i ispravi gateway na `PC2` (`192.168.20.1`). |
| 7 | `static_routing` | Statičke rute na 2 rutera, LPM, dekrement TTL-a | Proveri `show ip route` na `R1` i `R2` i uporedi TTL na odgovoru (`62`). |
| 8 | `vlsm_three_subnets` | VLSM iz `192.168.10.0/24` (`/26`, `/27`, `/30`) bez preklapanja | Upari sa `vlsm` proverom u `qtype_netlab` da sistem automatski verifikuje maske i preklapanja. |
| 9 | `vlan_trunk_two_switches` | Proširenje VLAN-a preko 2 sviča i izolacija VLAN 10 vs. VLAN 20 | Proveri da `PC1 → PC2` radi, dok je `PC1 → PC3` izolovan iako su u istom IP opsegu. |
| 10 | `l3_switch_svi` | Višeslojni svič (`ip routing`), SVI interfejsi `Vlan10`/`Vlan20` | Uporedi SVI rutiranje sa Router-on-a-Stick arhitekturom iz vežbe 2. |
| 11 | `nat_pat_isp` | NAT `inside`/`outside`, PAT Overload, tabela translacija | Pinguj `203.0.113.2` sa `PC1` i otvori `show ip nat translations` na `R1-NAT`. |
| 12 | `extended_acl_http` | Proširena ACL 100 (blokada TCP/80, dozvola ICMP), brojači | Testiraj **✉ Ping PDU** (prolazi) i **🌐 HTTP PDU** (odbijen), zatim `show access-lists` na `R1-FW`. |
| 13 | `ipv6_dual_stack` | IPv6 GUA, EUI-64 Link-Local (`fe80::`), NDP (NS/NA), ICMPv6 | Pošalji **✉ Ping PDU** `PC1-v6 → PC2-v6` i prati NDP razmenu u *Simulation Mode*. |
| 14 | `troubleshooting_vlan` | Dijagnostika L2 kvarova (pogrešan VLAN i ugašen trunk) | Uključi trunk `SW2 Gi0/1` i prebaci `SW2 Fa0/1` iz VLAN 20 u VLAN 10. |

---

## 3. Tehnička uputstva za nastavnike

### 3.1. Instalacija i uključivanje
1. Instalirajte redom: **`filter_netlab`**, zatim **`tiny_netlab`** i **`qtype_netlab`** kroz **Administracija sajta → Dodaci → Instaliraj dodatke**.
2. Uključite filter u **Administracija sajta → Dodaci → Filteri → Upravljanje filterima** (**NetLab simulator računarskih mreža → Uključeno**).

### 3.2. Ubacivanje topologija u lekcije i stranice (`tiny_netlab`)
1. Otvorite bilo koju Moodle stranicu, knjigu ili lekciju u TinyMCE editoru.
2. Kliknite dugme **NetLab mrežna topologija** na traci alata.
3. Izaberite jedan od 69 šablona ili nacrtajte sopstvenu topologiju, po želji zaključajte izmenu za učenike i kliknite **Ubaci topologiju**.

### 3.3. Kreiranje automatski ocenjivanih zadataka na kvizu (`qtype_netlab`)
1. U banci pitanja ili kvizu kliknite **Dodaj novo pitanje → NetLab simulacija mreže**.
2. Izaberite **Osnovni šablon topologije** — polje **Testovi za automatsko ocenjivanje (JSON)** se automatski popunjava gotovim primerom testova za taj šablon.
3. Prilagodite težine (`weight`) za parcijalno bodovanje i sačuvajte pitanje.

### 3.4. Pregled svih tipova provera za ocenjivanje
| Tip | Polja | Namena |
|---|---|---|
| `ping` | `src`, `dst`, `expectSuccess` | IPv4 ICMP konektivnost (ili namerna izolacija/blokada kada je `false`) |
| `ping6` | `src`, `dst`, `expectSuccess` | IPv6 ICMPv6 konektivnost |
| `traceroute` | `src`, `dst`, `mustPassThrough` | Provera da putanja prolazi kroz određeni ruter |
| `http` | `src`, `host`, `path`, `expectStatus`, `expectBodyContains` | Provera TCP/HTTP servisa (`expectStatus: 0` za blokadu ACL-om) |
| `dns` | `src`, `hostname`, `expectValue` | Provera DNS razrešavanja |
| `dhcp` | `client`, `expectSubnet` | Provera dobijanja DHCP zakupa (direktno ili preko Relay-a) |
| `interface` | `device`, `iface`, `expectUp`, `expectIp`, `expectMask`, `expectInSubnet` | Provera stanja i IP konfiguracije interfejsa |
| `vlan` | `device`, `vlanId`, `expectPort`, `expectMode` | Provera VLAN baze i konfiguracije porta |
| `ospf_neighbor` | `device`, `expectMinNeighbors` | Provera `FULL` OSPF susedstava |
| `stp_root` | `device`, `expectRoot` | Provera STP Root Bridge izbora |
| `nat_active` | `device`, `minTranslations` | Provera aktivnih NAT/PAT translacija |
| `vlsm` | `parentCidr`, `requirements: [{device, iface, minHosts}]` | Automatska VLSM provera broja hostova i detekcija preklapanja |

### 3.5. Vežbe i provere dodate u verziji 0.5.0
Lista šablona je podeljena u grupe: *Računarske mreže III* (41 vežba), *Zaštita informacionih sistema* (10) i ostale
mrežne vežbe (18). Nove vežbe pokrivaju podmrežavanje, izradu i testiranje kablova, DNS, DHCP, veb, poštu i fajl
servise, virtuelizaciju, zaštitne zidove i napade u zatvorenoj mreži i zaštitu bežične mreže. Banka od 34 pitanja na
srpskom je u folderu `examples/rm-3/` plugina `qtype_netlab` (uvoz kao *Moodle XML*).

| Tip | Polja | Namena |
|---|---|---|
| `vlsm_plan` | `base`, `subnets`, `fixedPrefix` | Plan podmreža sa fiksnim ili promenljivim maskama, bez rasipanja i preklapanja |
| `ip_class` | `device`, `ipClass`, `scope` | Klasa i vrsta (privatna ili javna) adrese interfejsa |
| `cable_wiring` | `from`, `to`, `expect`, `standard` | Redosled boja na oba kraja kabla |
| `cable_media` | `from`, `to`, `category` | Izbor medijuma za deonicu |
| `dns_record` | `server`, `name`, `recordType`, `value` | Zapis na DNS serveru |
| `dhcp_reservation` | `server`, `ip`, `mac` | DHCP rezervacija za klijenta |
| `http_vhost` | `server`, `host`, `documentRoot` | Virtuelni host veb servera |
| `proxy_pass` | `server`, `upstream` | Pozadinski serveri reverznog proksija |
| `ftp` | `src`, `dst`, `command`, `username`, `password`, `mode`, `expectSuccess` | Prenos fajla sa klijenta |
| `ftp_file` | `server`, `filename` | Fajl na FTP serveru |
| `load_test` | `src`, `url`, `requests`, `concurrency`, `minRps` | Ponašanje veb servera pod opterećenjem |
| `vm_network` | `vm`, `mode`, `network`, `kind` | Režim mreže virtuelne mašine |
| `vm_forward` | `vm`, `hostPort`, `port` | Prosleđivanje porta na hipervizoru |
| `dhcp_snooping` | `device`, `trustedPort` | DHCP snooping i poverljivi portovi sviča |
| `arp_inspection` | `device` | Dinamička ARP inspekcija na sviču |
| `arp_attack` | `attacker`, `victim`, `gateway`, `expectSuccess` | Da li ARP spoofing napad i dalje uspeva |
| `port_zone` | `device`, `iface`, `zone` | Zona zaštitnog zida na interfejsu |
| `port_scan` | `attacker`, `target`, `ids`, `expectDetected` | Šta pronalazi skeniranje portova |
| `ids_enabled` | `device` | Uključena detekcija upada |
| `syn_cookies` | `server` | SYN kolačići na serveru |
| `proxy_block` | `server`, `domain` | Sajt blokiran na proksiju |
| `wifi_security` | `device`, `security`, `hidden`, `macFilter` | Zaštita bežične mreže |

---

## 4. Organizacija časa (blok od 90 minuta)
1. **0–15 min (Demonstracija u Simulation Mode-u):** Nastavnik projektuje šablon i korak-po-korak objašnjava L2–L7 zaglavlja.
2. **15–55 min (Samostalna vežba na Moodle stranici):** Učenici istražuju topologiju, čitaju `show` tabele i testiraju konfiguraciju.
3. **55–85 min (Automatski ocenjivan kviz):** Učenici rešavaju `qtype_netlab` zadatak (troubleshooting ili VLSM) uz trenutnu povratnu informaciju po testu.
4. **85–90 min (Analiza grešaka):** Zajednički pregled najčešćih razloga odbacivanja paketa u Event List-u.

---

## 5. Dodatak: Podsetnik za mrežni CLI i komandnu liniju računara

### Ruter / Svič CLI
- Režimi: `enable` (`en`), `configure terminal` (`conf t`), `interface <naziv>` (`int g0/0`, `int g0/0.10`, `int vlan 10`), `exit`, `end`, `do <komanda>`
- Interfejsi: `ip address <ip> <mask>`, `ipv6 address <ip/prefix>`, `no shutdown` (`no sh`), `encapsulation dot1Q <vlan>`, `ip helper-address <ip>`, `ip nat inside|outside`, `ip access-group <id> in|out`
- Svičing: `vlan <id>`, `name <naziv>`, `switchport mode access|trunk`, `switchport access vlan <id>`, `spanning-tree vlan 1 priority <p>`
- Rutiranje i bezbednost: `ip route <net> <mask> <nh>`, `ipv6 route <net/p> <nh>`, `router ospf <id>` (`router-id`, `network <net> <wc> area <id>`, `passive-interface`), `access-list <1-199> permit|deny ...`, `ip nat inside source ...`, `ip dhcp pool <naziv>`
- Dijagnostika: `show ip interface brief` (`sh ip int br`), `show ip route`, `show vlan brief`, `show spanning-tree`, `show mac address-table`, `show arp`, `show ip ospf neighbor`, `show access-lists`, `show ip nat translations`, `show running-config` (`sh run`), `write` (`wr`), `?` pomoć, `Tab` dopunjavanje.

### Komandna linija računara (PC / Laptop / Server)
- `ipconfig`, `ipconfig /all`, `ipconfig /renew`
- `ping <ipv4 | ipv6 | hostname>`, `tracert <ipv4>`, `arp -a`, `nslookup <hostname>`, `curl <host|ip> [putanja]`
