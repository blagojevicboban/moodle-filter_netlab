# NetLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za NetLab (`filter_netlab`, `tiny_netlab`, `qtype_netlab`). Urađena stavka se
briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG na engleskom; novi stringovi idu u `en`, `sr_lt` i `sr_cr`.

Izvor (2026-12-04): nastavni plan i program za profil elektrotehničar informacionih tehnologija (`tit_sp_12_2024.pdf`):
**Računarske mreže i internet servisi, III razred** (34 T + 68 V/UKR, pet tema), mrežni deo **Zaštite informacionih
sistema, IV razred** i HTTP deo **Veb programiranja** (III i IV).

Stanje: `filter_netlab` 0.4.4 (CCNA 1/2 sandbox, IOS CLI, 30 preseta, 28 tipova provera), `tiny_netlab` 0.4.4,
`qtype_netlab` 0.4.4, sva tri čista. Plan izričito dozvoljava simulator (Packet Tracer, GNS3) kada škola nema opremu, pa
je NetLab direktna zamena za veliki deo vežbi.

Stavke označene **[dizajn]** traže odobrenje maintainera pre koda.

---

## 1. Pokrivenost Računarskih mreža

| Tema (T + V) | Pokrivenost | Šta ima | Šta fali |
|---|---|---|---|
| 1. Osnove računarskih mreža (2 + 4) | ~40 % | hub, svič, topologija na platnu | preseti fizičkih topologija (magistrala, prsten, zvezda, proširena zvezda, mesh) i razlika fizička/logička |
| 2. Referentni modeli i adresiranje (8 + 8) | ~75 % | OSI inspektor L1–L7, enkapsulacija u Simulation mode, IPv4/IPv6, VLSM preset, statičko rutiranje, OSPF, RIP, EIGRP, BGP, ARP, ICMP | **kalkulator podmrežavanja** i vežba sa ličnim mrežama po učeniku, prikaz TCP trostrukog rukovanja i polja segmenta, UDP vs TCP poređenje, klase adresa A–E kao vežba |
| 3. Mrežni uređaji i umrežavanje (6 + 18) | ~85 % | svič, ruter, AP, bežični ruter, kablovi (pravi, ukršteni, optika, serijski), IOS konfiguracija, VLAN, dijagnostika (`troubleshooting_*`), `ipconfig`, `ping`, `tracert`, `nslookup`, `arp` | **izrada kabla** (T568A/T568B raspored žica, tester kabla), `pathping`, `netstat`, `getmac`, režimi AP-a (repeater, bridge, klijent), vežba „poveži dve LAN mreže“ |
| 4. Računarstvo u oblaku (8 + 16) | ~10 % | Cloud uređaj | **hipervizor sa VM-ovima i režimima mreže** (NAT, bridged, host-only, internal), kontejner vs VM kao poređenje; klaud skladište je van NetLab-a |
| 5. Internet tehnologije i servisi (10 + 22) | ~50 % | DHCP (i relay), DNS (A, CNAME), HTTP GET, SMTP/POP3, TFTP, SSH, Syslog, NAT | **DNS hijerarhija** (root, TLD, autoritativni, iterativno razrešavanje), zapisi **MX, NS, AAAA, PTR, SOA, TXT**, **DHCP DORA** poruke i dnevnik, **HTTP metode i statusni kodovi**, **virtuelni hostovi i DocumentRoot**, **dnevnik pristupa**, **reverzni proksi**, test opterećenja, **FTP**, IMAP |

## 2. Faze

Procena: **S** do 2 dana, **M** 3–5 dana, **L** više od nedelju dana.

### N4: Virtualizacija (`0.7.0`, M) **[dizajn]**

- Uređaj **Hipervizor** (host) u kome su VM-ovi; virtuelni svič i režimi mreže **NAT, bridged, host-only, internal**
  kao u VirtualBox-u; učenik vidi koje VM-ove vidi LAN, a koje ne. Plan: „umrežavanje virtuelnih mašina“ i vežbe
  servisa na serverskoj i klijentskoj VM.
- Kontejneri samo kao poređenje (deljeno jezgro, port mapiranje); Docker vežbe su u ShellLab-u.

### N5: Mrežna bezbednost za ZIS (`0.8.0`, L) **[dizajn]**

Dogovor iz `moodle-filter_cyberlab/TODO.md` C6: mrežni napadi i zaštita idu u NetLab jer ima uređaje, ACL, NAT i
sniffer.

- **Uređaj Napadač** (Kali) sa podskupom alata: `nmap` (ping sweep, `-sS`, `-sV`, otvoreni portovi prema servisima
  uređaja, **decoy** `-D` koje IDS vidi), `arpspoof` (ARP spoofing i MITM: saobraćaj žrtve ide preko napadača,
  vidljivo u snifferu), `macchanger`, `hping3` (SYN flood u malom, vidi se na serveru).
- **Zaštita**: port security (postoji), **DHCP snooping**, **Dynamic ARP Inspection**, ACL i stateful firewall uređaj
  (ASA podskup ili „Firewall“ uređaj sa zonama inside/outside/DMZ), **IDS** koji beleži skeniranje.
- **Proksi server** za klijente (direktni, sa filtriranjem po domenu).
- **Bežična bezbednost**: WPA2-PSK postoji; dodati WEP (i pokazati zašto ga sniffer razbija), skrivanje SSID-a, MAC
  filter (i zašto je slab).
- **Preseti „Zaštita IS IV“**: `firewall_dmz`, `port_scan_ids`, `arp_mitm`, `dhcp_snooping`, `proxy_filter`,
  `wifi_hardening`.
- Etika: napadački alati rade samo nad uređajima u topologiji; opis preseta to naglašava.

### N6: Preseti po planu i banka pitanja (S)

- Grupa **„Računarske mreže III (plan 2024)“** redom vežbi iz plana: analiza rada mreže (sniffer), adresiranje i
  podešavanje računara, podmrežavanje (fiksna i promenljiva maska), kablovi i konektori, izrada i testiranje kabla,
  svič, ruter, AP i bežični ruter, testiranje mreže, dijagnostika i otklanjanje kvarova, umrežavanje VM-ova, DNS
  (instalacija, monitoring, dijagnostika), DHCP (isto), veb servis i objavljivanje sajta, reverzni proksi, fajl servis,
  korisnički servisi (email).
- Mini projekti iz plana: „mala školska mreža“, „internet kafe“ (`capstone_school` postoji; dodati `capstone_cafe`).
- Banka pitanja (XML, `examples/rm-3/`, export-ignore): po temi 5–8 pitanja, podmrežavanje sa ličnim vrednostima.

---

## 3. Redosled

| Verzija | Faze | Zašto |
|---|---|---|
| `0.5.0` | N1, N2 | podmrežavanje i kablovi su vežbe iz plana sa najviše ponavljanja |
| `0.6.0` | N3 | tema 5 ima 22 časa vežbi; HTTP deli sa Veb programiranjem |
| `0.7.0` | N4, N6 | VM vežbe i zaokruženje plana RM |
| `0.8.0` | N5 | ZIS, posle dogovora sa CyberLab-om |

## 4. Pre početka

1. Issue „NetLab i plan Računarskih mreža / ZIS“ sa §1 i §3; dizajn-komentari za N2 (vežba kabla), N3 (test
   opterećenja), N4 (hipervizor) i N5 (napadački alati, podela sa CyberLab-om).
2. Svaka nova funkcija motora: jedinični testovi, provera u `grader.js` i na serveru (`qtype_netlab`), stringovi u
   `en`, `sr_lt`, `sr_cr`.
