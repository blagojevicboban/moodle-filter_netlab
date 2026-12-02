# NetLab — Priručnik za nastavnike

NetLab donosi interaktivnu laboratoriju za učenje računarskih mreža direktno u Moodle — 100% u pregledaču, bez potrebe za spoljnim serverom.

## 1. Instalacija i uključivanje
1. Prvo instalirajte **`filter_netlab`**, a zatim **`tiny_netlab`** i **`qtype_netlab`**.
2. U **Administracija sajta → Dodaci → Filteri → Upravljanje filterima** uključite **NetLab simulator računarskih mreža** na **Uključeno**.

## 2. Ubacivanje interaktivnih vežbi u lekcije i stranice (`tiny_netlab`)
1. Otvorite Moodle stranicu, knjigu ili lekciju u TinyMCE editoru.
2. Kliknite dugme **NetLab mrežna topologija**.
3. Izaberite jedan od **14 gotovih šablona** ili nacrtajte sopstvenu topologiju prevlačenjem uređaja i kabliranjem.
4. Po potrebi označite **Zaključaj izmenu topologije za učenike** ako želite samo pregled u Simulation Mode-u.
5. Kliknite **Ubaci topologiju**.

## 3. Automatski ocenjivani zadaci na kvizu (`qtype_netlab`)
1. U banci pitanja ili kvizu kliknite **Dodaj novo pitanje → NetLab simulacija mreže**.
2. Izaberite **Osnovni šablon topologije** — polje sa JSON testovima za ocenjivanje se automatski popunjava odgovarajućim primerom za taj šablon!
3. Prilagodite težine (`weight`) za **parcijalne bodove**. Podržani tipovi provera: `ping`, `ping6`, `traceroute`, `http`, `dns`, `dhcp`, `interface`, `vlan`, `ospf_neighbor`, `stp_root`, `nat_active` i `vlsm` (provera broja hostova i detekcija preklapanja podmreža).
4. Na pregledu pokušaja nastavnik vidi konačnu topologiju učenika i tabelu svih položenih/nepoloženih testova.

## 4. Rad sa učenicima na času
- **Hover tooltip**: prelazak mišem preko uređaja odmah prikazuje interfejse, IPv4/IPv6 adrese, VLAN i STP status.
- **GUI + CLI sinhronizacija**: svaka promena u kartici *Config* odmah se vidi u `show running-config` i obrnuto — idealno za postepeni prelazak sa vizuelne konfiguracije na komandnu liniju.
- **Simulation Mode**: klik na **✉ Ping PDU**, **🌐 HTTP PDU** ili **⚙ DHCP** animira pakete hop-po-hop i otvara **OSI/PDU Details** prozor sa L2–L7 zaglavljima i tačnim razlogom odbacivanja paketa (npr. ACL ili STP blocking).
