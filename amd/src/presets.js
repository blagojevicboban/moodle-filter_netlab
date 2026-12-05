// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Built-in CCNA & school networking topology presets (netlab/v1 schema).
 *
 * @module     filter_netlab/presets
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable camelcase, max-len, quote-props */
export const NETLAB_PRESETS = {
    basic_lan: {
        title: '1. Osnovni LAN (Switch + 3 PC)',
        description: 'Učenje MAC adresa, ARP broadcast i unicast prosleđivanje na L2 sviču.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [{id: 'z1', label: 'LAN 192.168.1.0/24', x: 60, y: 40, w: 620, h: 300, color: '#e0f2fe'}],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 150, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 370, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 590, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.30', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'PC3:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
            ],
        },
    },

    router_on_a_stick: {
        title: '2. VLAN + Router-on-a-Stick (Inter-VLAN)',
        description: 'VLAN 10 (Učenici) i VLAN 20 (Nastavnici) preko 802.1Q trunka do rutera R1.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z10', label: 'VLAN 10 (10.10.10.0/24)', x: 40, y: 210, w: 280, h: 150, color: '#dcfce7'},
                {id: 'z20', label: 'VLAN 20 (10.10.20.0/24)', x: 420, y: 210, w: 280, h: 150, color: '#fef3c7'},
            ],
            devices: [
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 370, y: 65,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', adminUp: true},
                        {name: 'GigabitEthernet0/0.10', ip: '10.10.10.1', mask: '255.255.255.0', encapsulationVlan: 10, adminUp: true},
                        {name: 'GigabitEthernet0/0.20', ip: '10.10.20.1', mask: '255.255.255.0', encapsulationVlan: 20, adminUp: true},
                    ],
                },
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 185,
                    vlans: [{id: 10, name: 'UCENICI'}, {id: 20, name: 'NASTAVNICI'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'FastEthernet0/2', mode: 'access', accessVlan: 20},
                        {name: 'GigabitEthernet0/1', mode: 'trunk'},
                    ],
                },
                {
                    id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 295,
                    defaultGateway: '10.10.10.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.10.10.10', mask: '255.255.255.0'}],
                },
                {
                    id: 'PC2', hostname: 'PC2', type: 'pc', x: 560, y: 295,
                    defaultGateway: '10.10.20.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.10.20.10', mask: '255.255.255.0'}],
                },
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L2', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L3', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },

    stp_triangle: {
        title: '3. STP (802.1D) — Zaštita od L2 petlje',
        description: 'Tri sviča u trouglu: SW1 je Root Bridge (prio 4096), jedan redundantni port je blokiran (narandžasti LED).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1-Root', type: 'switch', x: 370, y: 70, stpPriority: 4096},
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 200, y: 205, stpPriority: 32768},
                {id: 'SW3', hostname: 'SW3', type: 'switch', x: 540, y: 205, stpPriority: 32768},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 110, y: 315, interfaces: [{name: 'FastEthernet0', ip: '10.0.0.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 630, y: 315, interfaces: [{name: 'FastEthernet0', ip: '10.0.0.20', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L2', from: 'SW1:GigabitEthernet0/2', to: 'SW3:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L3', from: 'SW2:GigabitEthernet0/2', to: 'SW3:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L4', from: 'PC1:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
                {id: 'L5', from: 'PC2:FastEthernet0', to: 'SW3:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },

    ospf_triangle: {
        title: '4. OSPFv2 dinamičko rutiranje (3 rutera)',
        description: 'OSPF bira bržu Gigabit putanju R1→R2→R3 umesto sporog Serial linka R1→R3.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 210, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '172.16.12.1', mask: '255.255.255.252', adminUp: true},
                        {name: 'Serial0/0/0', ip: '172.16.13.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    ospf: {
                        processId: 1, routerId: '1.1.1.1',
                        networks: [
                            {network: '10.0.1.0', wildcard: '0.0.0.255', area: 0},
                            {network: '172.16.12.0', wildcard: '0.0.0.3', area: 0},
                            {network: '172.16.13.0', wildcard: '0.0.0.3', area: 0},
                        ],
                    },
                },
                {
                    id: 'R2', hostname: 'R2', type: 'router', x: 370, y: 80,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '172.16.12.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '172.16.23.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    ospf: {
                        processId: 1, routerId: '2.2.2.2',
                        networks: [
                            {network: '172.16.12.0', wildcard: '0.0.0.3', area: 0},
                            {network: '172.16.23.0', wildcard: '0.0.0.3', area: 0},
                        ],
                    },
                },
                {
                    id: 'R3', hostname: 'R3', type: 'router', x: 530, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '172.16.23.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'Serial0/0/0', ip: '172.16.13.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.0.3.1', mask: '255.255.255.0', adminUp: true},
                    ],
                    ospf: {
                        processId: 1, routerId: '3.3.3.3',
                        networks: [
                            {network: '172.16.23.0', wildcard: '0.0.0.3', area: 0},
                            {network: '172.16.13.0', wildcard: '0.0.0.3', area: 0},
                            {network: '10.0.3.0', wildcard: '0.0.0.255', area: 0},
                        ],
                    },
                },
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 295, defaultGateway: '10.0.1.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.1.10', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 650, y: 295, defaultGateway: '10.0.3.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.3.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'R2:GigabitEthernet0/1', to: 'R3:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L4', from: 'R1:Serial0/0/0', to: 'R3:Serial0/0/0', cable: 'serial'},
                {id: 'L5', from: 'R3:GigabitEthernet0/1', to: 'PC3:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    dhcp_dns_http_acl: {
        title: '5. DHCP Relay + DNS + HTTP Web Server + ACL',
        description: 'PC1 dobija IP preko DHCP Relay-a, zatim otvara http://www.tsp.edu.rs u Web Browseru.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: 'Klijenti (DHCP 10.0.1.0/24)', x: 40, y: 110, w: 230, h: 210, color: '#e0f2fe'},
                {id: 'z2', label: 'Serveri (10.0.2.0/24)', x: 470, y: 110, w: 230, h: 210, color: '#fce7f3'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 150, y: 220, interfaces: [{name: 'FastEthernet0'}]},
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 370, y: 220,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true, helperAddress: '10.0.2.50'},
                        {name: 'GigabitEthernet0/1', ip: '10.0.2.1', mask: '255.255.255.0', adminUp: true},
                    ],
                },
                {
                    id: 'SRV', hostname: 'Web-DNS-DHCP', type: 'server', x: 585, y: 220,
                    defaultGateway: '10.0.2.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.0.2.50', mask: '255.255.255.0'}],
                    dhcp: {
                        enabled: true,
                        excludedAddresses: ['10.0.1.1', '10.0.1.2'],
                        pools: [{name: 'LAN1', network: '10.0.1.0', mask: '255.255.255.0', defaultRouter: '10.0.1.1', dnsServer: '10.0.2.50'}],
                    },
                    dns: {enabled: true, records: [{name: 'www.tsp.edu.rs', type: 'A', value: '10.0.2.50'}]},
                    http: {enabled: true, pages: {'/': '<h2>Dobrodošli na TSP NetLab!</h2><p>DNS, TCP 3-way handshake i HTTP rade ispravno.</p>'}},
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    troubleshooting_lab: {
        title: '6. Troubleshooting: Popravi pokvarenu mrežu!',
        description: 'PC1 ne može da pinguje PC2. Pronađi dva kvara (ugašen interfejs na R1 i pogrešan gateway na PC2).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 130, y: 200, defaultGateway: '192.168.10.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.10.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 370, y: 200,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.10.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '192.168.20.1', mask: '255.255.255.0', adminUp: false},
                    ],
                },
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 610, y: 200, defaultGateway: '192.168.20.254', interfaces: [{name: 'FastEthernet0', ip: '192.168.20.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    static_routing: {
        title: '7. Statičko rutiranje (2 rutera, 3 mreže)',
        description: 'PC1 i PC2 komuniciraju preko dva rutera (R1 i R2) pomoću statičkih ruta. Probaj tracert 10.0.2.10!',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: 'LAN 1 (10.0.1.0/24)', x: 30, y: 120, w: 190, h: 170, color: '#e0f2fe'},
                {id: 'z2', label: 'WAN (172.16.0.0/30)', x: 245, y: 120, w: 270, h: 170, color: '#fef9c3'},
                {id: 'z3', label: 'LAN 2 (10.0.2.0/24)', x: 540, y: 120, w: 190, h: 170, color: '#dcfce7'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 110, y: 215, defaultGateway: '10.0.1.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.1.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 295, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '172.16.0.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    staticRoutes: [{network: '10.0.2.0', mask: '255.255.255.0', nextHop: '172.16.0.2'}],
                },
                {
                    id: 'R2', hostname: 'R2', type: 'router', x: 465, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '172.16.0.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.0.2.1', mask: '255.255.255.0', adminUp: true},
                    ],
                    staticRoutes: [{network: '10.0.1.0', mask: '255.255.255.0', nextHop: '172.16.0.1'}],
                },
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 645, y: 215, defaultGateway: '10.0.2.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.2.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'R2:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    vlsm_three_subnets: {
        title: '8. VLSM podmrežavanje (192.168.10.0/24 → /26, /27, /30)',
        description: 'Tri podmreže bez preklapanja iz bloka 192.168.10.0/24: 60 hostova (/26), 25 hostova (/27) i P2P link (/30).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zA', label: 'Mreža A: 192.168.10.0/26 (62 hosta)', x: 30, y: 185, w: 245, h: 175, color: '#dbeafe'},
                {id: 'zW', label: 'WAN: 192.168.10.96/30', x: 280, y: 40, w: 200, h: 120, color: '#fef3c7'},
                {id: 'zB', label: 'Mreža B: 192.168.10.64/27 (30 hostova)', x: 485, y: 185, w: 245, h: 175, color: '#dcfce7'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC-A', type: 'pc', x: 145, y: 290, defaultGateway: '192.168.10.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.10.10', mask: '255.255.255.192'}]},
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 315, y: 110,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.10.1', mask: '255.255.255.192', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '192.168.10.97', mask: '255.255.255.252', adminUp: true},
                    ],
                    staticRoutes: [{network: '192.168.10.64', mask: '255.255.255.224', nextHop: '192.168.10.98'}],
                },
                {
                    id: 'R2', hostname: 'R2', type: 'router', x: 445, y: 110,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.10.98', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '192.168.10.65', mask: '255.255.255.224', adminUp: true},
                    ],
                    staticRoutes: [{network: '192.168.10.0', mask: '255.255.255.192', nextHop: '192.168.10.97'}],
                },
                {id: 'PC2', hostname: 'PC-B', type: 'pc', x: 615, y: 290, defaultGateway: '192.168.10.65', interfaces: [{name: 'FastEthernet0', ip: '192.168.10.70', mask: '255.255.255.224'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'R2:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    vlan_trunk_two_switches: {
        title: '9. VLAN + 802.1Q Trunk (2 sviča, izolacija)',
        description: 'PC1 (VLAN 10) pinguje PC2 (VLAN 10) preko 802.1Q trunka, ali ne može da pinguje PC3 (VLAN 20).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: 'Zgrada A (SW1)', x: 40, y: 50, w: 280, h: 300, color: '#e0f2fe'},
                {id: 'z2', label: 'Zgrada B (SW2)', x: 440, y: 50, w: 280, h: 300, color: '#f3e8ff'},
            ],
            devices: [
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 220, y: 130,
                    vlans: [{id: 10, name: 'RACUNOVODSTVO'}, {id: 20, name: 'RAZVOJ'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'GigabitEthernet0/1', mode: 'trunk', nativeVlan: 1, allowedVlans: 'all'},
                    ],
                },
                {
                    id: 'SW2', hostname: 'SW2', type: 'switch', x: 540, y: 130,
                    vlans: [{id: 10, name: 'RACUNOVODSTVO'}, {id: 20, name: 'RAZVOJ'}],
                    interfaces: [
                        {name: 'GigabitEthernet0/1', mode: 'trunk', nativeVlan: 1, allowedVlans: 'all'},
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'FastEthernet0/2', mode: 'access', accessVlan: 20},
                    ],
                },
                {id: 'PC1', hostname: 'PC1-V10', type: 'pc', x: 150, y: 275, interfaces: [{name: 'FastEthernet0', ip: '10.0.10.1', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2-V10', type: 'pc', x: 500, y: 275, interfaces: [{name: 'FastEthernet0', ip: '10.0.10.2', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3-V20', type: 'pc', x: 645, y: 275, interfaces: [{name: 'FastEthernet0', ip: '10.0.10.3', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L2', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L3', from: 'PC2:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
                {id: 'L4', from: 'PC3:FastEthernet0', to: 'SW2:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },

    l3_switch_svi: {
        title: '10. L3 Switch — Inter-VLAN rutiranje (SVI)',
        description: 'Višeslojni svič (L3SW) rutira direktno između VLAN 10 i VLAN 20 preko Vlan10 i Vlan20 SVI interfejsa.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z10', label: 'VLAN 10 (192.168.10.0/24)', x: 50, y: 200, w: 270, h: 155, color: '#dcfce7'},
                {id: 'z20', label: 'VLAN 20 (192.168.20.0/24)', x: 440, y: 200, w: 270, h: 155, color: '#fef3c7'},
            ],
            devices: [
                {
                    id: 'L3SW', hostname: 'L3SW-Core', type: 'l3switch', x: 380, y: 105,
                    ipRouting: true,
                    vlans: [{id: 10, name: 'OFFICE'}, {id: 20, name: 'SERVERS'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'FastEthernet0/2', mode: 'access', accessVlan: 20},
                        {name: 'Vlan10', ip: '192.168.10.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'Vlan20', ip: '192.168.20.1', mask: '255.255.255.0', adminUp: true},
                    ],
                },
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 185, y: 290, defaultGateway: '192.168.10.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.10.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 575, y: 290, defaultGateway: '192.168.20.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.20.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'L3SW:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'L3SW:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },

    nat_pat_isp: {
        title: '11. NAT / PAT Overload ka ISP ruteru',
        description: 'Privatni PC1 (192.168.1.10) izlazi ka ISP-u (203.0.113.2) preko PAT translacije na R1. Proveri: show ip nat translations.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zIn', label: 'NAT Inside (Privatna mreža)', x: 40, y: 110, w: 250, h: 200, color: '#dcfce7'},
                {id: 'zOut', label: 'NAT Outside (Javni Internet / ISP)', x: 470, y: 110, w: 250, h: 200, color: '#fee2e2'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 155, y: 215, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'R1-NAT', type: 'router', x: 380, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true, natDirection: 'inside'},
                        {name: 'GigabitEthernet0/1', ip: '203.0.113.1', mask: '255.255.255.252', adminUp: true, natDirection: 'outside'},
                    ],
                    staticRoutes: [{network: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.2'}],
                    acls: [{id: '1', type: 'standard', rules: [{action: 'permit', src: {ip: '192.168.1.0', wildcard: '0.0.0.255'}}]}],
                    nat: {overloadRules: [{aclId: '1', 'interface': 'GigabitEthernet0/1', overload: true}]},
                },
                {
                    id: 'ISP', hostname: 'ISP-Router', type: 'cloud', x: 600, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '203.0.113.2', mask: '255.255.255.252', adminUp: true},
                    ],
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'ISP:GigabitEthernet0/0', cable: 'crossover'},
            ],
        },
    },

    extended_acl_http: {
        title: '12. Proširena ACL — Blokada HTTP-a, dozvola Ping-a',
        description: 'ACL 100 na R1 Gi0/0 blokira TCP/80 ka Web serveru (10.0.2.50), ali dozvoljava ICMP. Proveri: show access-lists.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 130, y: 205, defaultGateway: '10.0.1.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.1.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'R1-FW', type: 'router', x: 380, y: 205,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true, aclIn: '100'},
                        {name: 'GigabitEthernet0/1', ip: '10.0.2.1', mask: '255.255.255.0', adminUp: true},
                    ],
                    acls: [{
                        id: '100',
                        type: 'extended',
                        rules: [
                            {action: 'deny', protocol: 'tcp', src: 'any', dst: '10.0.2.50', dstPort: {op: 'eq', port: 80}},
                            {action: 'permit', protocol: 'ip', src: 'any', dst: 'any'},
                        ],
                    }],
                },
                {
                    id: 'SRV', hostname: 'WebServer', type: 'server', x: 630, y: 205,
                    defaultGateway: '10.0.2.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.0.2.50', mask: '255.255.255.0'}],
                    http: {enabled: true, pages: {'/': '<h2>Tajni intranet portal</h2>'}},
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    ipv6_dual_stack: {
        title: '13. IPv6 Dual-Stack + NDP + EUI-64',
        description: 'IPv6 mreže 2001:db8:1::/64 i 2001:db8:2::/64 preko rutera R1. Probaj u PC1 Desktopu: ping 2001:db8:2::10.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: '2001:db8:1::/64', x: 45, y: 120, w: 230, h: 175, color: '#e0e7ff'},
                {id: 'z2', label: '2001:db8:2::/64', x: 485, y: 120, w: 230, h: 175, color: '#fce7f3'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1-v6', type: 'pc', x: 155, y: 215, ipv6DefaultGateway: '2001:db8:1::1', interfaces: [{name: 'FastEthernet0', ipv6: '2001:db8:1::10/64'}]},
                {
                    id: 'R1', hostname: 'R1-v6', type: 'router', x: 380, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ipv6: '2001:db8:1::1/64', adminUp: true},
                        {name: 'GigabitEthernet0/1', ipv6: '2001:db8:2::1/64', adminUp: true},
                    ],
                },
                {id: 'PC2', hostname: 'PC2-v6', type: 'pc', x: 605, y: 215, ipv6DefaultGateway: '2001:db8:2::1', interfaces: [{name: 'FastEthernet0', ipv6: '2001:db8:2::10/64'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    troubleshooting_vlan: {
        title: '14. Troubleshooting 2: Pogrešan VLAN i ugašen trunk',
        description: 'PC1 i PC2 treba da budu u VLAN 10, ali ping ne prolazi. Proveri VLAN na SW2 Fa0/1 i status trunka SW2 Gi0/1!',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 140,
                    vlans: [{id: 10, name: 'LAB'}, {id: 20, name: 'GUEST'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'GigabitEthernet0/1', mode: 'trunk'},
                    ],
                },
                {
                    id: 'SW2', hostname: 'SW2', type: 'switch', x: 510, y: 140,
                    vlans: [{id: 10, name: 'LAB'}, {id: 20, name: 'GUEST'}],
                    interfaces: [
                        {name: 'GigabitEthernet0/1', mode: 'trunk', adminUp: false},
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 20},
                    ],
                },
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 160, y: 280, interfaces: [{name: 'FastEthernet0', ip: '10.10.0.1', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 600, y: 280, interfaces: [{name: 'FastEthernet0', ip: '10.10.0.2', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L2', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L3', from: 'PC2:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },

    wifi_wpa2_dhcp: {
        title: '15. Wi-Fi (WPA2-PSK) + DHCP + Web Server',
        description: 'Laptop i Smartphone se povezuju na AP (SSID: School-WiFi, WPA2: netlab123), dobijaju IP preko DHCP-a i pristupaju serveru.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [{id: 'zW', label: 'Wi-Fi: School-WiFi (WPA2-PSK)', x: 40, y: 175, w: 320, h: 195, color: '#e0f2fe'}],
            devices: [
                {id: 'LAP1', hostname: 'Laptop1', type: 'laptop', x: 120, y: 295, wireless: {ssid: 'School-WiFi', security: 'wpa2', passphrase: 'netlab123'}},
                {id: 'PH1', hostname: 'Phone1', type: 'smartphone', x: 280, y: 295, wireless: {ssid: 'School-WiFi', security: 'wpa2', passphrase: 'netlab123'}},
                {id: 'AP1', hostname: 'WiFi-AP', type: 'ap', x: 200, y: 120, wireless: {ssid: 'School-WiFi', security: 'wpa2', passphrase: 'netlab123'}},
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 410, y: 120},
                {
                    id: 'SRV', hostname: 'DHCP-Web', type: 'server', x: 615, y: 120,
                    interfaces: [{name: 'FastEthernet0', ip: '192.168.50.10', mask: '255.255.255.0'}],
                    dhcp: {enabled: true, pools: [{name: 'WIFI', network: '192.168.50.0', mask: '255.255.255.0', defaultRouter: '192.168.50.1'}]},
                    http: {enabled: true, pages: {'/': '<h2>Wi-Fi Portal OK!</h2>'}},
                },
            ],
            links: [
                {id: 'L1', from: 'AP1:GigabitEthernet0/0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },

    hsrp_failover: {
        title: '16. HSRP — Redundansa Default Gateway-a (Active/Standby)',
        description: 'R1 (prio 120, Active) i R2 (prio 100, Standby) dele virtuelni gateway 192.168.1.254. Isključi napajanje R1 (⏻ OFF) i probaj ping!',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 110, y: 205, defaultGateway: '192.168.1.254', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 255, y: 205},
                {
                    id: 'R1', hostname: 'R1-Active', type: 'router', x: 420, y: 105,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true, hsrp: {group: 1, virtualIp: '192.168.1.254', priority: 120, preempt: true}},
                        {name: 'GigabitEthernet0/1', ip: '10.0.100.1', mask: '255.255.255.0', adminUp: true, hsrp: {group: 2, virtualIp: '10.0.100.254', priority: 120, preempt: true}},
                    ],
                },
                {
                    id: 'R2', hostname: 'R2-Standby', type: 'router', x: 420, y: 305,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.2', mask: '255.255.255.0', adminUp: true, hsrp: {group: 1, virtualIp: '192.168.1.254', priority: 100}},
                        {name: 'GigabitEthernet0/1', ip: '10.0.100.2', mask: '255.255.255.0', adminUp: true, hsrp: {group: 2, virtualIp: '10.0.100.254', priority: 100}},
                    ],
                },
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 560, y: 205},
                {id: 'SRV', hostname: 'CoreSrv', type: 'server', x: 675, y: 205, defaultGateway: '10.0.100.254', interfaces: [{name: 'FastEthernet0', ip: '10.0.100.50', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/2', to: 'R2:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L4', from: 'R1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'straight'},
                {id: 'L5', from: 'R2:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/2', cable: 'straight'},
                {id: 'L6', from: 'SRV:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },

    etherchannel_lacp: {
        title: '17. EtherChannel (LACP) — Agregacija paralelnih linkova',
        description: 'Dva Gigabit linka između SW1 i SW2 grupisana su u Port-channel 1 (oba LED-a su zelena, STP ne blokira drugi kabl).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 110, y: 205, interfaces: [{name: 'FastEthernet0', ip: '10.5.0.1', mask: '255.255.255.0'}]},
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 270, y: 205,
                    interfaces: [
                        {name: 'GigabitEthernet0/1', channelGroup: 1},
                        {name: 'GigabitEthernet0/2', channelGroup: 1},
                    ],
                },
                {
                    id: 'SW2', hostname: 'SW2', type: 'switch', x: 490, y: 205,
                    interfaces: [
                        {name: 'GigabitEthernet0/1', channelGroup: 1},
                        {name: 'GigabitEthernet0/2', channelGroup: 1},
                    ],
                },
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 650, y: 205, interfaces: [{name: 'FastEthernet0', ip: '10.5.0.2', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/2', to: 'SW2:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L4', from: 'PC2:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },

    port_security_ssh: {
        title: '18. Port Security + SSH daljinsko upravljanje',
        description: 'SW1 Fa0/1 ima Port Security (max 1, sticky), a R1 ima uključen SSH (admin / netlab2026). Probaj u PC1 Desktopu: ssh admin@10.99.0.1 netlab2026.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'AdminPC', type: 'pc', x: 140, y: 205, defaultGateway: '10.99.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.99.0.10', mask: '255.255.255.0'}]},
                {
                    id: 'SW1', hostname: 'SW1-Sec', type: 'switch', x: 375, y: 205,
                    interfaces: [
                        {name: 'FastEthernet0/1', portSecurity: {enabled: true, maximum: 1, sticky: true, violation: 'shutdown'}},
                    ],
                },
                {
                    id: 'R1', hostname: 'R1-SSH', type: 'router', x: 610, y: 205,
                    sshEnabled: true,
                    users: {admin: 'netlab2026'},
                    interfaces: [{name: 'GigabitEthernet0/0', ip: '10.99.0.1', mask: '255.255.255.0', adminUp: true}],
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
            ],
        },
    },

    ripv2_chain: {
        title: '19. RIPv2 dinamičko rutiranje (Hop Count)',
        description: 'Tri rutera razmenjuju rute pomoću RIPv2 (AD 120, metrika = broj skokova). Proveri: show ip route.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 75, y: 210, defaultGateway: '10.1.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.1.0.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'R1-RIP', type: 'router', x: 220, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.1.0.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.12.0.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    rip: {version: 2, networks: ['10.0.0.0']},
                },
                {
                    id: 'R2', hostname: 'R2-RIP', type: 'router', x: 380, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.12.0.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.23.0.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    rip: {version: 2, networks: ['10.0.0.0']},
                },
                {
                    id: 'R3', hostname: 'R3-RIP', type: 'router', x: 540, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.23.0.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.3.0.1', mask: '255.255.255.0', adminUp: true},
                    ],
                    rip: {version: 2, networks: ['10.0.0.0']},
                },
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 685, y: 210, defaultGateway: '10.3.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.3.0.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'R2:GigabitEthernet0/1', to: 'R3:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L4', from: 'R3:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    ebgp_two_as: {
        title: '20. eBGP između dva autonomna sistema (AS 65001 ↔ AS 65002)',
        description: 'Granični ruteri R1 (AS 65001) i ISP (AS 65002) razmenjuju prefikse preko eBGP-a. Proveri: show ip bgp.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zAS1', label: 'AS 65001 (Kompanija)', x: 35, y: 110, w: 300, h: 205, color: '#dbeafe'},
                {id: 'zAS2', label: 'AS 65002 (ISP)', x: 425, y: 110, w: 300, h: 205, color: '#fef3c7'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC-AS1', type: 'pc', x: 115, y: 215, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'R1-AS65001', type: 'router', x: 265, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '198.51.100.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    bgp: {asNumber: 65001, neighbors: [{ip: '198.51.100.2', remoteAs: 65002}], networks: [{network: '192.168.1.0', mask: '255.255.255.0'}]},
                },
                {
                    id: 'ISP', hostname: 'ISP-AS65002', type: 'router', x: 495, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '198.51.100.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '203.0.113.1', mask: '255.255.255.0', adminUp: true},
                    ],
                    bgp: {asNumber: 65002, neighbors: [{ip: '198.51.100.1', remoteAs: 65001}], networks: [{network: '203.0.113.0', mask: '255.255.255.0'}]},
                },
                {id: 'SRV', hostname: 'CloudSrv', type: 'server', x: 645, y: 215, defaultGateway: '203.0.113.1', interfaces: [{name: 'FastEthernet0', ip: '203.0.113.50', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'ISP:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'ISP:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    gre_tunnel_isp: {
        title: '21. GRE Tunel (Site-to-Site preko javnog ISP-a)',
        description: 'Privatne mreže 10.1.0.0/24 i 10.2.0.0/24 komuniciraju kroz GRE Tunnel0 preko ISP-a koji uopšte nema rute za 10.x.x.x!',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [{id: 'zISP', label: 'Javni ISP (bez privatnih ruta)', x: 300, y: 120, w: 160, h: 170, color: '#fee2e2'}],
            devices: [
                {id: 'PC1', hostname: 'HQ-PC', type: 'pc', x: 80, y: 210, defaultGateway: '10.1.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.1.0.10', mask: '255.255.255.0'}]},
                {
                    id: 'R1', hostname: 'HQ-Router', type: 'router', x: 215, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.1.0.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '198.51.100.1', mask: '255.255.255.252', adminUp: true},
                        {name: 'Tunnel0', ip: '172.16.99.1', mask: '255.255.255.252', tunnelSource: '198.51.100.1', tunnelDestination: '203.0.113.2', adminUp: true},
                    ],
                    staticRoutes: [
                        {network: '203.0.113.0', mask: '255.255.255.252', nextHop: '198.51.100.2'},
                        {network: '10.2.0.0', mask: '255.255.255.0', iface: 'Tunnel0'},
                    ],
                },
                {
                    id: 'ISP', hostname: 'ISP', type: 'cloud', x: 380, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '198.51.100.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '203.0.113.1', mask: '255.255.255.252', adminUp: true},
                    ],
                },
                {
                    id: 'R2', hostname: 'Branch-R', type: 'router', x: 545, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '203.0.113.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.2.0.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'Tunnel0', ip: '172.16.99.2', mask: '255.255.255.252', tunnelSource: '203.0.113.2', tunnelDestination: '198.51.100.1', adminUp: true},
                    ],
                    staticRoutes: [
                        {network: '198.51.100.0', mask: '255.255.255.252', nextHop: '203.0.113.1'},
                        {network: '10.1.0.0', mask: '255.255.255.0', iface: 'Tunnel0'},
                    ],
                },
                {id: 'PC2', hostname: 'Branch-PC', type: 'pc', x: 680, y: 210, defaultGateway: '10.2.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.2.0.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'ISP:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'ISP:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L4', from: 'R2:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    syslog_tftp_mail_sniffer: {
        title: '22. Packet Sniffer + Syslog + TFTP + Email (SMTP/POP3)',
        description: 'Inline Sniffer hvata sve pakete na linku! Na R1 probaj copy run tftp 10.50.0.50 r1.cfg, a na PC1 mail send/inbox.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 95, y: 210, defaultGateway: '10.50.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.50.0.10', mask: '255.255.255.0'}]},
                {id: 'SNF', hostname: 'Sniffer1', type: 'sniffer', x: 265, y: 210},
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 435, y: 210,
                    syslogServer: '10.60.0.50',
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.50.0.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.60.0.1', mask: '255.255.255.0', adminUp: true},
                    ],
                },
                {
                    id: 'SRV', hostname: 'OpsServer', type: 'server', x: 635, y: 210,
                    defaultGateway: '10.60.0.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.60.0.50', mask: '255.255.255.0'}],
                    syslogEnabled: true,
                    tftp: {enabled: true, files: {}},
                    mail: {enabled: true, domain: 'tsp.edu.rs', mailboxes: {}},
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SNF:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SNF:FastEthernet0/2', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L3', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    eigrp_triangle: {
        title: '23. EIGRP dinamičko rutiranje (AS 100)',
        description: 'Tri rutera razmenjuju rute pomoću EIGRP-a (AD 90, AS 100). Proveri: show ip eigrp neighbors i show ip route (oznaka D).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 210, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.0.1.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '172.16.12.1', mask: '255.255.255.252', adminUp: true},
                        {name: 'Serial0/0/0', ip: '172.16.13.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    eigrp: {asNumber: 100, networks: ['10.0.0.0', '172.16.0.0']},
                },
                {
                    id: 'R2', hostname: 'R2', type: 'router', x: 370, y: 80,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '172.16.12.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '172.16.23.1', mask: '255.255.255.252', adminUp: true},
                    ],
                    eigrp: {asNumber: 100, networks: ['172.16.0.0']},
                },
                {
                    id: 'R3', hostname: 'R3', type: 'router', x: 530, y: 210,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '172.16.23.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'Serial0/0/0', ip: '172.16.13.2', mask: '255.255.255.252', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.0.3.1', mask: '255.255.255.0', adminUp: true},
                    ],
                    eigrp: {asNumber: 100, networks: ['172.16.0.0', '10.0.0.0']},
                },
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 295, defaultGateway: '10.0.1.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.1.10', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 650, y: 295, defaultGateway: '10.0.3.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.3.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'R2:GigabitEthernet0/1', to: 'R3:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L4', from: 'R1:Serial0/0/0', to: 'R3:Serial0/0/0', cable: 'serial'},
                {id: 'L5', from: 'R3:GigabitEthernet0/1', to: 'PC3:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    standard_acl: {
        title: '24. Standardna ACL — samo administrator ide na server',
        description: 'Standardna ACL 10 na izlazu R1 Gi0/1 propušta samo PC1 (192.168.1.10) ka serveru; PC2 je blokiran. Proveri: show access-lists.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zLan', label: 'Škola (192.168.1.0/24)', x: 30, y: 110, w: 270, h: 220, color: '#e0f2fe'},
                {id: 'zSrv', label: 'Server (10.0.2.0/24)', x: 500, y: 110, w: 220, h: 220, color: '#fce7f3'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1-Admin', type: 'pc', x: 90, y: 160, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2-Ucenik', type: 'pc', x: 90, y: 275, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 215, y: 215},
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 380, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.0.2.1', mask: '255.255.255.0', adminUp: true, aclOut: '10'},
                    ],
                    acls: [{id: '10', type: 'standard', rules: [{action: 'permit', src: {ip: '192.168.1.10', wildcard: '0.0.0.0'}}]}],
                },
                {
                    id: 'SRV', hostname: 'Server', type: 'server', x: 610, y: 215, defaultGateway: '10.0.2.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.0.2.50', mask: '255.255.255.0'}],
                    http: {enabled: true, pages: {'/': '<h2>Server za administratore</h2>'}},
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L4', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    static_nat_dmz: {
        title: '25. Statički NAT — veb server iza rutera',
        description: 'Server 192.168.1.50 je spolja vidljiv kao 203.0.113.10 (statički NAT). Sa EXT računara probaj ping i HTTP na 203.0.113.10. Proveri: show ip nat translations.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zIn', label: 'NAT Inside (192.168.1.0/24)', x: 30, y: 110, w: 290, h: 230, color: '#dcfce7'},
                {id: 'zOut', label: 'NAT Outside (203.0.113.0/29)', x: 500, y: 110, w: 220, h: 230, color: '#fee2e2'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 160, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {
                    id: 'WEB', hostname: 'WebServer', type: 'server', x: 90, y: 285, defaultGateway: '192.168.1.1',
                    interfaces: [{name: 'FastEthernet0', ip: '192.168.1.50', mask: '255.255.255.0'}],
                    http: {enabled: true, pages: {'/': '<h2>Skolski veb server (iza statickog NAT-a)</h2>'}},
                },
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 215, y: 215},
                {
                    id: 'R1', hostname: 'R1-NAT', type: 'router', x: 380, y: 215,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true, natDirection: 'inside'},
                        {name: 'GigabitEthernet0/1', ip: '203.0.113.1', mask: '255.255.255.248', adminUp: true, natDirection: 'outside'},
                    ],
                    nat: {staticRules: [{insideLocal: '192.168.1.50', insideGlobal: '203.0.113.10'}], overloadRules: []},
                },
                {id: 'EXT', hostname: 'EXT-Internet', type: 'pc', x: 610, y: 215, defaultGateway: '203.0.113.1', interfaces: [{name: 'FastEthernet0', ip: '203.0.113.2', mask: '255.255.255.248'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'WEB:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L4', from: 'R1:GigabitEthernet0/1', to: 'EXT:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    cdp_lldp_discovery: {
        title: '26. CDP i LLDP — otkrivanje suseda',
        description: 'Uređaji sami saznaju susede, bez podešavanja. Na SW1 probaj: show cdp neighbors i show lldp neighbors (vidi R1, R2 i SW2).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {
                    id: 'R1', hostname: 'R1-Direkcija', type: 'router', x: 120, y: 120,
                    interfaces: [{name: 'GigabitEthernet0/0', ip: '10.0.0.1', mask: '255.255.255.0', adminUp: true}],
                },
                {
                    id: 'R2', hostname: 'R2-Filijala', type: 'router', x: 620, y: 120,
                    interfaces: [{name: 'GigabitEthernet0/0', ip: '10.0.0.2', mask: '255.255.255.0', adminUp: true}],
                },
                {id: 'SW1', hostname: 'SW1-Centralni', type: 'switch', x: 370, y: 215},
                {id: 'SW2', hostname: 'SW2-Pristup', type: 'switch', x: 370, y: 330},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 190, y: 330, defaultGateway: '10.0.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.0.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'R1:GigabitEthernet0/0', to: 'SW1:GigabitEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'R2:GigabitEthernet0/0', to: 'SW1:GigabitEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SW1:FastEthernet0/24', to: 'SW2:FastEthernet0/24', cable: 'crossover'},
                {id: 'L4', from: 'PC1:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },

    ospfv3_ipv6: {
        title: '27. IPv6 rutiranje — OSPFv3 i SLAAC',
        description: 'R1 i R2 razmenjuju IPv6 prefikse preko OSPFv3; PC1 sam dobija adresu (SLAAC). Proveri: show ipv6 route i ping 2001:db8:2::10 sa PC1.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: '2001:db8:1::/64', x: 30, y: 120, w: 200, h: 175, color: '#e0e7ff'},
                {id: 'zT', label: '2001:db8:12::/64', x: 290, y: 120, w: 200, h: 175, color: '#fef3c7'},
                {id: 'z2', label: '2001:db8:2::/64', x: 550, y: 120, w: 200, h: 175, color: '#fce7f3'},
            ],
            devices: [
                {id: 'PC1', hostname: 'PC1-v6', type: 'pc', x: 120, y: 215, interfaces: [{name: 'FastEthernet0', ipv6Autoconfig: true}]},
                {
                    id: 'R1', hostname: 'R1-v6', type: 'router', x: 270, y: 215,
                    ospfv3: {processId: 1},
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ipv6: '2001:db8:1::1/64', adminUp: true},
                        {name: 'GigabitEthernet0/1', ipv6: '2001:db8:12::1/64', adminUp: true},
                    ],
                },
                {
                    id: 'R2', hostname: 'R2-v6', type: 'router', x: 510, y: 215,
                    ospfv3: {processId: 1},
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ipv6: '2001:db8:12::2/64', adminUp: true},
                        {name: 'GigabitEthernet0/1', ipv6: '2001:db8:2::1/64', adminUp: true},
                    ],
                },
                {id: 'PC2', hostname: 'PC2-v6', type: 'pc', x: 660, y: 215, ipv6DefaultGateway: '2001:db8:2::1', interfaces: [{name: 'FastEthernet0', ipv6: '2001:db8:2::10/64'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'R2:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L3', from: 'R2:GigabitEthernet0/1', to: 'PC2:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    inter_vlan_traditional: {
        title: '28. Klasično inter-VLAN rutiranje (jedan kabl po VLAN-u)',
        description: 'Svaki VLAN ima svoj kabl do rutera: Gi0/0 za VLAN 10, Gi0/1 za VLAN 20. Uporedi sa router-on-a-stick: ovde nema trunka ni podinterfejsa.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z10', label: 'VLAN 10 (10.10.10.0/24)', x: 40, y: 210, w: 280, h: 150, color: '#dcfce7'},
                {id: 'z20', label: 'VLAN 20 (10.10.20.0/24)', x: 420, y: 210, w: 280, h: 150, color: '#fef3c7'},
            ],
            devices: [
                {
                    id: 'R1', hostname: 'R1', type: 'router', x: 370, y: 65,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '10.10.10.1', mask: '255.255.255.0', adminUp: true},
                        {name: 'GigabitEthernet0/1', ip: '10.10.20.1', mask: '255.255.255.0', adminUp: true},
                    ],
                },
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 185,
                    vlans: [{id: 10, name: 'UCENICI'}, {id: 20, name: 'NASTAVNICI'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'FastEthernet0/2', mode: 'access', accessVlan: 20},
                        {name: 'FastEthernet0/23', mode: 'access', accessVlan: 10},
                        {name: 'FastEthernet0/24', mode: 'access', accessVlan: 20},
                    ],
                },
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 295, defaultGateway: '10.10.10.1', interfaces: [{name: 'FastEthernet0', ip: '10.10.10.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 560, y: 295, defaultGateway: '10.10.20.1', interfaces: [{name: 'FastEthernet0', ip: '10.10.20.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'R1:GigabitEthernet0/0', to: 'SW1:FastEthernet0/23', cable: 'straight'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'SW1:FastEthernet0/24', cable: 'straight'},
                {id: 'L3', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L4', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },

    vrrp_failover: {
        title: '29. VRRP — redundantni gateway (Master/Backup)',
        description: 'R1 (prioritet 150, Master) i R2 (prioritet 100, Backup) dele virtuelni gateway 192.168.1.254. Isključi napajanje R1 i probaj ping; proveri show vrrp.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 110, y: 205, defaultGateway: '192.168.1.254', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 255, y: 205},
                {
                    id: 'R1', hostname: 'R1-Master', type: 'router', x: 420, y: 105,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.1', mask: '255.255.255.0', adminUp: true, vrrp: {group: 1, virtualIp: '192.168.1.254', priority: 150}},
                        {name: 'GigabitEthernet0/1', ip: '10.0.100.1', mask: '255.255.255.0', adminUp: true, vrrp: {group: 2, virtualIp: '10.0.100.254', priority: 150}},
                    ],
                },
                {
                    id: 'R2', hostname: 'R2-Backup', type: 'router', x: 420, y: 305,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.2', mask: '255.255.255.0', adminUp: true, vrrp: {group: 1, virtualIp: '192.168.1.254', priority: 100}},
                        {name: 'GigabitEthernet0/1', ip: '10.0.100.2', mask: '255.255.255.0', adminUp: true, vrrp: {group: 2, virtualIp: '10.0.100.254', priority: 100}},
                    ],
                },
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 560, y: 205},
                {id: 'SRV', hostname: 'CoreSrv', type: 'server', x: 675, y: 205, defaultGateway: '10.0.100.254', interfaces: [{name: 'FastEthernet0', ip: '10.0.100.50', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/2', to: 'R2:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L4', from: 'R1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'straight'},
                {id: 'L5', from: 'R2:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/2', cable: 'straight'},
                {id: 'L6', from: 'SRV:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },

    capstone_school: {
        title: '30. Projekat: mala škola (VLAN + DHCP + NAT + ACL)',
        description: 'Ruter R1 povezuje VLAN 10 (učenici), VLAN 20 (nastavnici) i VLAN 30 (server) i izlazi ka ISP-u preko PAT-a. Učenici ne smeju do nastavnika (ACL 110 na izlazu Gi0/0.20; pošto ACL nema stanje, ne prolaze ni odgovori). Klijenti uzimaju adrese preko DHCP-a.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zS', label: 'Škola', x: 20, y: 90, w: 470, h: 290, color: '#e0f2fe'},
                {id: 'zI', label: 'Internet (203.0.113.0/30)', x: 560, y: 90, w: 180, h: 290, color: '#fee2e2'},
            ],
            devices: [
                {id: 'STU1', hostname: 'Ucenik1', type: 'pc', x: 70, y: 160, interfaces: [{name: 'FastEthernet0'}]},
                {id: 'TEA1', hostname: 'Nastavnik1', type: 'pc', x: 70, y: 255, interfaces: [{name: 'FastEthernet0'}]},
                {
                    id: 'SRV', hostname: 'SkolskiServer', type: 'server', x: 70, y: 340, defaultGateway: '10.0.30.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.0.30.50', mask: '255.255.255.0'}],
                    http: {enabled: true, pages: {'/': '<h2>Skolski intranet</h2>'}},
                },
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 230, y: 245,
                    vlans: [{id: 10, name: 'UCENICI'}, {id: 20, name: 'NASTAVNICI'}, {id: 30, name: 'SERVERI'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'FastEthernet0/2', mode: 'access', accessVlan: 20},
                        {name: 'FastEthernet0/3', mode: 'access', accessVlan: 30},
                        {name: 'GigabitEthernet0/1', mode: 'trunk'},
                    ],
                },
                {
                    id: 'R1', hostname: 'R1-Skola', type: 'router', x: 410, y: 245,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', adminUp: true},
                        {name: 'GigabitEthernet0/0.10', ip: '10.0.10.1', mask: '255.255.255.0', encapsulationVlan: 10, adminUp: true, natDirection: 'inside'},
                        {name: 'GigabitEthernet0/0.20', ip: '10.0.20.1', mask: '255.255.255.0', encapsulationVlan: 20, adminUp: true, natDirection: 'inside', aclOut: '110'},
                        {name: 'GigabitEthernet0/0.30', ip: '10.0.30.1', mask: '255.255.255.0', encapsulationVlan: 30, adminUp: true, natDirection: 'inside'},
                        {name: 'GigabitEthernet0/1', ip: '203.0.113.1', mask: '255.255.255.252', adminUp: true, natDirection: 'outside'},
                    ],
                    staticRoutes: [{network: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.2'}],
                    dhcp: {
                        enabled: true,
                        excludedAddresses: ['10.0.10.1', '10.0.20.1'],
                        pools: [
                            {name: 'UCENICI', network: '10.0.10.0', mask: '255.255.255.0', defaultRouter: '10.0.10.1'},
                            {name: 'NASTAVNICI', network: '10.0.20.0', mask: '255.255.255.0', defaultRouter: '10.0.20.1'},
                        ],
                    },
                    acls: [
                        {id: '1', type: 'standard', rules: [{action: 'permit', src: {ip: '10.0.0.0', wildcard: '0.255.255.255'}}]},
                        {
                            id: '110',
                            type: 'extended',
                            rules: [
                                {action: 'deny', protocol: 'ip', src: {ip: '10.0.10.0', wildcard: '0.0.0.255'}, dst: 'any'},
                                {action: 'permit', protocol: 'ip', src: 'any', dst: 'any'},
                            ],
                        },
                    ],
                    nat: {overloadRules: [{aclId: '1', 'interface': 'GigabitEthernet0/1', overload: true}]},
                },
                {
                    id: 'ISP', hostname: 'ISP', type: 'cloud', x: 650, y: 245,
                    interfaces: [{name: 'GigabitEthernet0/0', ip: '203.0.113.2', mask: '255.255.255.252', adminUp: true}],
                },
            ],
            links: [
                {id: 'L1', from: 'STU1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'TEA1:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
                {id: 'L4', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L5', from: 'R1:GigabitEthernet0/1', to: 'ISP:GigabitEthernet0/0', cable: 'crossover'},
            ],
        },
    },
    tcp_handshake: {
        title: 'TCP: trostruko rukovanje (SYN, SYN-ACK, ACK)',
        description: 'Uključi Simulation mode i pošalji HTTP PDU sa PC1 na SRV: u listi događaja prate se SYN, SYN-ACK i ACK sa brojevima sekvenci i portovima.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.100'},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], http: {enabled: true}, dns: {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.100'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    udp_dns: {
        title: 'UDP: DNS upit bez rukovanja',
        description: 'U Simulation mode-u pošalji DNS PDU sa PC1 za www.skola.rs: jedan UDP upit i jedan odgovor, bez rukovanja. Uporedi sa HTTP PDU (TCP).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.100'},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 270, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], http: {enabled: true}, dns: {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.100'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    subnet_fixed: {
        title: 'Podmrežavanje: fiksna maska (/26)',
        description: 'Blok 192.168.50.0/24 podeli na jednake podmreže /26: dodeli adrese interfejsima R1 g0/0 i g0/1 i računarima PC1 i PC2 (sa gateway-em) tako da se vide.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'R1', hostname: 'R1', type: 'router', x: 370, y: 90, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true}, {name: 'GigabitEthernet0/1', adminUp: true}]},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 170, y: 260},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 570, y: 260},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'R1:GigabitEthernet0/1', cable: 'crossover'},
            ],
        },
    },
    subnet_vlsm_personal: {
        title: 'Podmrežavanje: VLSM plan (3 LAN-a)',
        description: 'Blok 10.20.0.0/22 podeli VLSM-om: LAN A 200 hostova (R1 g0/0, PC1), LAN B 100 (R1 g0/1, PC2), LAN C 50 (R1 g0/2, PC3). Ne rasipaj adrese. U pitanju tipa NetLab blok i brojevi mogu biti lični za svakog učenika.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false, hideCalculator: true},
            zones: [],
            devices: [
                {id: 'R1', hostname: 'R1', type: 'router', x: 380, y: 80, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true}, {name: 'GigabitEthernet0/1', adminUp: true}, {name: 'GigabitEthernet0/2', adminUp: true}]},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 150, y: 280},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 380, y: 280},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 610, y: 280},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'R1:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L3', from: 'PC3:FastEthernet0', to: 'R1:GigabitEthernet0/2', cable: 'crossover'},
            ],
        },
    },
    ipv4_classes: {
        title: 'IPv4 klase adresa A, B i C',
        description: 'Dodeli parovima računara privatne adrese klase A, B i C sa podrazumevanom maskom tako da se računari istog para vide.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false, hideCalculator: true},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 90},
                {id: 'PC-A1', hostname: 'PC-A1', type: 'pc', x: 90, y: 280},
                {id: 'PC-A2', hostname: 'PC-A2', type: 'pc', x: 205, y: 280},
                {id: 'PC-B1', hostname: 'PC-B1', type: 'pc', x: 320, y: 280},
                {id: 'PC-B2', hostname: 'PC-B2', type: 'pc', x: 435, y: 280},
                {id: 'PC-C1', hostname: 'PC-C1', type: 'pc', x: 550, y: 280},
                {id: 'PC-C2', hostname: 'PC-C2', type: 'pc', x: 665, y: 280},
            ],
            links: [
                {id: 'L1', from: 'PC-A1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC-A2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'PC-B1:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
                {id: 'L4', from: 'PC-B2:FastEthernet0', to: 'SW1:FastEthernet0/4', cable: 'straight'},
                {id: 'L5', from: 'PC-C1:FastEthernet0', to: 'SW1:FastEthernet0/5', cable: 'straight'},
                {id: 'L6', from: 'PC-C2:FastEthernet0', to: 'SW1:FastEthernet0/6', cable: 'straight'},
            ],
        },
    },
    public_private_nat: {
        title: 'Javne i privatne adrese: zašto treba NAT',
        description: 'PC1 i PC2 imaju privatne adrese i ne mogu do ISP-a (203.0.113.2), jer ISP nema rutu ka privatnim mrežama. Podesi PAT na R1 (inside Gi0/0, outside Gi0/1).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 190},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 100, y: 90, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 100, y: 290, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'R1', hostname: 'R1', type: 'router', x: 420, y: 190, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true, ip: '192.168.1.1', mask: '255.255.255.0'}, {name: 'GigabitEthernet0/1', adminUp: true, ip: '203.0.113.1', mask: '255.255.255.252'}]},
                {id: 'ISP', hostname: 'ISP', type: 'cloud', x: 610, y: 190, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true, ip: '203.0.113.2', mask: '255.255.255.252'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L4', from: 'R1:GigabitEthernet0/1', to: 'ISP:GigabitEthernet0/0', cable: 'crossover'},
            ],
        },
    },
    cable_straight: {
        title: 'Izrada kabla: pravi (T568B)',
        description: 'Otvori Kablovi, rasporedi žice na oba kraja po T568B i proveri kabl testerom. PC1 mora da pinguje PC2.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight', wiring: {a: ['', '', '', '', '', '', '', ''], b: ['', '', '', '', '', '', '', '']}},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    cable_crossover: {
        title: 'Izrada kabla: ukršteni (T568A / T568B)',
        description: 'Dva računara su spojena direktno: napravi ukršteni kabl (jedan kraj T568A, drugi T568B).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: true},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 200, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 560, y: 200, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'PC2:FastEthernet0', cable: 'crossover', wiring: {a: ['', '', '', '', '', '', '', ''], b: ['', '', '', '', '', '', '', '']}},
            ],
        },
    },
    cable_troubleshoot: {
        title: 'Tester kabla: pronađi neispravan kabl',
        description: 'PC1 ne vidi PC2 i PC3. Testerom ispitaj oba kabla (otvoren, kratak spoj, zamenjen par) i ispravi ih.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 150, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 370, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 590, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.12', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight', wiring: {a: ['wo', 'o', 'wg', 'b', 'wb', 'g', 'wbr', 'br'], b: ['wo', 'o', 'b', 'wg', 'wb', 'g', 'wbr', 'br']}},
                {id: 'L3', from: 'PC3:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight', wiring: {a: ['wo', 'o', 'wg', 'b', 'wb', 'g', 'wbr', 'br'], b: ['wo', 'o', 'wg', 'b', 'wb', 'g', 'wbr', 'br'], shorts: [[1, 2]]}},
            ],
        },
    },
    cable_choice: {
        title: 'Izbor kabla: dužina i smetnje',
        description: 'SW1-SW2 je 400 m između zgrada, a PC2 je 60 m od sviča pored elektromotora. Izaberi kategoriju kablova (Kablovi) tako da veze rade i budu otporne na smetnje.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 120},
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 510, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 250, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 510, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/1', cable: 'crossover', media: {category: 'cat5e', length: 400, fixed: true}},
                {id: 'L2', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L3', from: 'PC2:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight', media: {category: 'cat5e', length: 60, fixed: true}},
            ],
        },
    },
    topology_bus: {
        title: 'Topologija: magistrala',
        description: 'Zajednički medijum predstavljen hub-ovima u nizu: svaki okvir stiže do svih. Obriši vezu između dva hub-a i proveri ko još koga vidi.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'H0', hostname: 'H0', type: 'hub', x: 150, y: 140},
                {id: 'H1', hostname: 'H1', type: 'hub', x: 370, y: 140},
                {id: 'H2', hostname: 'H2', type: 'hub', x: 590, y: 140},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 150, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 370, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 590, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.12', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'H0:FastEthernet0/5', to: 'H1:FastEthernet0/6', cable: 'crossover'},
                {id: 'L2', from: 'H1:FastEthernet0/5', to: 'H2:FastEthernet0/6', cable: 'crossover'},
                {id: 'L3', from: 'PC1:FastEthernet0', to: 'H0:FastEthernet0/1', cable: 'straight'},
                {id: 'L4', from: 'PC2:FastEthernet0', to: 'H1:FastEthernet0/1', cable: 'straight'},
                {id: 'L5', from: 'PC3:FastEthernet0', to: 'H2:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },
    topology_ring: {
        title: 'Topologija: prsten',
        description: 'Četiri sviča u prstenu; STP blokira jednu vezu. Obriši bilo koju vezu u prstenu, klikni Konvergencija i proveri ping.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 240, y: 90},
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 520, y: 90},
                {id: 'SW3', hostname: 'SW3', type: 'switch', x: 520, y: 260},
                {id: 'SW4', hostname: 'SW4', type: 'switch', x: 240, y: 260},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 80, y: 50, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 680, y: 50, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 680, y: 310, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.12', mask: '255.255.255.0'}]},
                {id: 'PC4', hostname: 'PC4', type: 'pc', x: 80, y: 310, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.13', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L2', from: 'SW2:GigabitEthernet0/1', to: 'SW3:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L3', from: 'SW3:GigabitEthernet0/1', to: 'SW4:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L4', from: 'SW4:GigabitEthernet0/1', to: 'SW1:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L7', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L8', from: 'PC2:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
                {id: 'L9', from: 'PC3:FastEthernet0', to: 'SW3:FastEthernet0/1', cable: 'straight'},
                {id: 'L10', from: 'PC4:FastEthernet0', to: 'SW4:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },
    topology_star: {
        title: 'Topologija: zvezda',
        description: 'Svi računari na jednom sviču. Šta se dešava kad otkaže jedan kabl, a šta kad se svič ugasi?',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 180},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 170, y: 70, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 570, y: 70, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 170, y: 300, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.12', mask: '255.255.255.0'}]},
                {id: 'PC4', hostname: 'PC4', type: 'pc', x: 570, y: 300, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.13', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'PC3:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
                {id: 'L4', from: 'PC4:FastEthernet0', to: 'SW1:FastEthernet0/4', cable: 'straight'},
            ],
        },
    },
    topology_extended_star: {
        title: 'Topologija: proširena zvezda',
        description: 'Centralni svič povezuje svičeve po učionicama. Fizička topologija je proširena zvezda; logička je jedna mreža (jedan broadcast domen).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'CORE', hostname: 'CORE', type: 'switch', x: 380, y: 70},
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 200, y: 180},
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 560, y: 180},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 100, y: 300, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 300, y: 300, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 460, y: 300, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.12', mask: '255.255.255.0'}]},
                {id: 'PC4', hostname: 'PC4', type: 'pc', x: 660, y: 300, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.13', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'CORE:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L2', from: 'SW2:GigabitEthernet0/1', to: 'CORE:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L3', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L4', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L5', from: 'PC3:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
                {id: 'L6', from: 'PC4:FastEthernet0', to: 'SW2:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    topology_mesh: {
        title: 'Topologija: potpuna mreža (mesh)',
        description: 'Svaki svič je povezan sa svakim. Obriši dve veze, klikni Konvergencija i proveri da li komunikacija i dalje radi.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 240, y: 90},
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 520, y: 90},
                {id: 'SW3', hostname: 'SW3', type: 'switch', x: 520, y: 260},
                {id: 'SW4', hostname: 'SW4', type: 'switch', x: 240, y: 260},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 80, y: 50, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 680, y: 50, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.11', mask: '255.255.255.0'}]},
                {id: 'PC3', hostname: 'PC3', type: 'pc', x: 680, y: 310, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.12', mask: '255.255.255.0'}]},
                {id: 'PC4', hostname: 'PC4', type: 'pc', x: 80, y: 310, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.13', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SW1:GigabitEthernet0/1', to: 'SW2:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L2', from: 'SW2:GigabitEthernet0/1', to: 'SW3:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L3', from: 'SW3:GigabitEthernet0/1', to: 'SW4:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L4', from: 'SW4:GigabitEthernet0/1', to: 'SW1:GigabitEthernet0/2', cable: 'crossover'},
                {id: 'L5', from: 'SW1:FastEthernet0/24', to: 'SW3:FastEthernet0/24', cable: 'crossover'},
                {id: 'L6', from: 'SW2:FastEthernet0/24', to: 'SW4:FastEthernet0/24', cable: 'crossover'},
                {id: 'L7', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L8', from: 'PC2:FastEthernet0', to: 'SW2:FastEthernet0/1', cable: 'straight'},
                {id: 'L9', from: 'PC3:FastEthernet0', to: 'SW3:FastEthernet0/1', cable: 'straight'},
                {id: 'L10', from: 'PC4:FastEthernet0', to: 'SW4:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },
    dns_hierarchy: {
        title: 'DNS hijerarhija: root, .rs, skola.rs',
        description: 'RESOLVER pita redom ROOT, TLD-RS i NS-SKOLA (iterativni upiti). Na PC1: nslookup www.skola.rs, pa ponovo (keš). Prati upite u Simulation mode-u i dnevnike (Servisi).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 80, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.2'},
                {id: 'RESOLVER', hostname: 'RESOLVER', type: 'server', x: 230, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.2', mask: '255.255.255.0'}], dns: {enabled: true, records: [], recursion: true, rootHints: ['192.168.1.3']}},
                {id: 'ROOT', hostname: 'ROOT', type: 'server', x: 380, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.3', mask: '255.255.255.0'}], dns: {enabled: true, records: [{name: 'rs', type: 'NS', value: 'a.nic.rs'}, {name: 'a.nic.rs', type: 'A', value: '192.168.1.4'}, {name: '168.192.in-addr.arpa', type: 'NS', value: 'ns.arpa.rs'}, {name: 'ns.arpa.rs', type: 'A', value: '192.168.1.5'}]}},
                {id: 'TLD-RS', hostname: 'TLD-RS', type: 'server', x: 530, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.4', mask: '255.255.255.0'}], dns: {enabled: true, records: [{name: 'skola.rs', type: 'NS', value: 'ns.skola.rs'}, {name: 'ns.skola.rs', type: 'A', value: '192.168.1.5'}]}},
                {id: 'NS-SKOLA', hostname: 'NS-SKOLA', type: 'server', x: 680, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.5', mask: '255.255.255.0'}], dns: {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.80'}, {name: 'skola.rs', type: 'MX', value: 'mail.skola.rs', priority: 10}, {name: 'mail.skola.rs', type: 'A', value: '192.168.1.25'}, {name: 'skola.rs', type: 'TXT', value: 'v=spf1 mx -all'}, {name: 'skola.rs', type: 'SOA', value: 'ns.skola.rs admin.skola.rs 2026120501'}, {name: '80.1.168.192.in-addr.arpa', type: 'PTR', value: 'www.skola.rs'}, {name: 'portal.skola.rs', type: 'CNAME', value: 'www.skola.rs'}, {name: 'www.skola.rs', type: 'AAAA', value: '2001:db8::80'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'RESOLVER:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'ROOT:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
                {id: 'L4', from: 'TLD-RS:FastEthernet0', to: 'SW1:FastEthernet0/4', cable: 'straight'},
                {id: 'L5', from: 'NS-SKOLA:FastEthernet0', to: 'SW1:FastEthernet0/5', cable: 'straight'},
            ],
        },
    },
    dns_mail_mx: {
        title: 'DNS MX zapis i pošta',
        description: 'Dodaj na SRV (Servisi, DNS) zapis: skola.rs MX 10 mail.skola.rs. Zatim na PC1: mail send mx ana@skola.rs Zdravo i mail imap 192.168.1.100 ana@skola.rs.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.100'},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], dns: {enabled: true, records: [{name: 'mail.skola.rs', type: 'A', value: '192.168.1.100'}]}, mail: {enabled: true, domain: 'skola.rs'}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    troubleshooting_dns: {
        title: 'Dijagnostika DNS-a: pogrešan zapis',
        description: 'Sajt www.skola.rs se ne otvara, a http://192.168.1.100 radi. Pronađi grešku (nslookup, dnslog) i ispravi zapis.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.100'},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], dns: {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.200'}]}, http: {enabled: true}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    dhcp_dora: {
        title: 'DHCP: DORA poruke i rezervacija',
        description: 'U Simulation mode-u pošalji DHCP PDU sa PC1 i pogledaj Discover, Offer, Request, Ack. Zatim na SRV rezerviši 192.168.1.200 za MAC 02:00:5e:aa:bb:02 (PC2).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 130, y: 280},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 300, y: 280, interfaces: [{name: 'FastEthernet0', mac: '02:00:5e:aa:bb:02'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], dhcp: {enabled: true, pools: [{network: '192.168.1.0', mask: '255.255.255.0', defaultRouter: '192.168.1.1', dnsServer: '192.168.1.100', startIp: '192.168.1.50', endIp: '192.168.1.60'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
            ],
        },
    },
    troubleshooting_dhcp: {
        title: 'Dijagnostika DHCP-a: relay, opseg i gateway',
        description: 'PC1 i PC2 ne dobijaju ispravne adrese. Na ruteru fali ip helper-address, a opseg ima pogrešan gateway i premalo adresa.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 200, y: 170},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 80, y: 300},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 300, y: 300},
                {id: 'R1', hostname: 'R1', type: 'router', x: 420, y: 90, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true, ip: '192.168.1.1', mask: '255.255.255.0'}, {name: 'GigabitEthernet0/1', adminUp: true, ip: '10.0.0.1', mask: '255.255.255.0'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 620, y: 200, defaultGateway: '10.0.0.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.0.2', mask: '255.255.255.0'}], dhcp: {enabled: true, pools: [{network: '192.168.1.0', mask: '255.255.255.0', defaultRouter: '192.168.1.254', dnsServer: '10.0.0.2', startIp: '192.168.1.50', endIp: '192.168.1.50'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L4', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },
    http_vhosts: {
        title: 'Veb server: virtuelni hostovi i dnevnik pristupa',
        description: 'Dodaj virtuelni host blog.skola.rs sa DocumentRoot /var/www/blog. Probaj curl -i http://www.skola.rs/staro i curl -i http://www.skola.rs/admin, pa pročitaj accesslog na SRV.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.100'},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], dns: {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.100'}, {name: 'blog.skola.rs', type: 'A', value: '192.168.1.100'}]}, http: {enabled: true, vhosts: [{host: 'www.skola.rs', documentRoot: '/var/www/skola', default: true}], files: {'/var/www/skola/index.html': '<h1>Skola</h1>', '/var/www/skola/docs/plan.txt': 'Plan nastave', '/var/www/blog/index.html': '<h1>Blog</h1>'}, redirects: [{from: '/staro', to: '/docs/plan.txt', status: 301}], protected: [{path: '/admin', user: 'admin', password: 'netlab2026'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    reverse_proxy: {
        title: 'Reverzni proksi i balansiranje',
        description: 'Na PROXY (Servisi) dodaj pravilo proksija: / 192.168.1.101 192.168.1.102. Pozovi curl -i http://192.168.1.100/ više puta i uporedi X-Upstream.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 220, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'PROXY', hostname: 'PROXY', type: 'server', x: 280, y: 320, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], http: {enabled: true, proxy: []}},
                {id: 'APP1', hostname: 'APP1', type: 'server', x: 470, y: 320, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.101', mask: '255.255.255.0'}], http: {enabled: true, pages: {'/': '<h1>APP1</h1>'}, workers: 2, serviceMs: 40}},
                {id: 'APP2', hostname: 'APP2', type: 'server', x: 640, y: 320, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.102', mask: '255.255.255.0'}], http: {enabled: true, pages: {'/': '<h1>APP2</h1>'}, workers: 2, serviceMs: 40}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PROXY:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'APP1:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
                {id: 'L4', from: 'APP2:FastEthernet0', to: 'SW1:FastEthernet0/4', cable: 'straight'},
            ],
        },
    },
    http_load_test: {
        title: 'Test opterećenja veb servisa',
        description: 'Na PC1: ab -n 100 -c 1 http://192.168.1.100/, pa sa -c 10 i -c 50. Posmatraj zahteve u sekundi, vreme odziva i neuspele zahteve: usko grlo su 2 radnika po 50 ms.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], http: {enabled: true, workers: 2, serviceMs: 50, backlog: 20}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    file_service_ftp: {
        title: 'Fajl servis: FTP (aktivni i pasivni)',
        description: 'Na PC1: ftp 192.168.1.100 ana tajna123 ls, zatim put domaci.txt Gotovo. Uporedi pasivni i aktivni režim u Simulation mode-u (portovi 21 i 20).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], ftp: {enabled: true, users: {ana: 'tajna123'}, files: {'raspored.txt': 'Raspored casova'}}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    email_imap: {
        title: 'Korisnički servisi: IMAP uz POP3',
        description: 'Na PC1: mail imap 192.168.1.100 ana@skola.rs (nova poruka je označena N), zatim mail move 192.168.1.100 ana@skola.rs 1 Skola.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 370, y: 120},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 180, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.100', mask: '255.255.255.0'}], mail: {enabled: true, domain: 'skola.rs', mailboxes: {'ana@skola.rs': [{from: 'profesor@skola.rs', to: 'ana@skola.rs', subject: 'Vezba', body: 'Predaja u petak'}]}}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    vm_network_modes: {
        title: 'Virtuelne mašine: režimi mreže',
        description: 'Na računaru HV rade VM-ovi u režimima bridged, NAT, host-only i internal. Sa PC1, sa svake VM i sa HV pinguj ostale: koga vidi LAN, a ko vidi LAN? Komanda vms na HV.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 70},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 170, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'HV', hostname: 'HV', type: 'hypervisor', x: 420, y: 170, interfaces: [{name: 'Vlan1', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'VM-BR', hostname: 'VM-BR', type: 'server', x: 90, y: 340, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.30', mask: '255.255.255.0'}], vm: {host: 'HV', mode: 'bridged'}},
                {id: 'VM-NAT', hostname: 'VM-NAT', type: 'server', x: 240, y: 340, defaultGateway: '10.0.2.2', interfaces: [{name: 'FastEthernet0', ip: '10.0.2.15', mask: '255.255.255.0'}], vm: {host: 'HV', mode: 'nat'}},
                {id: 'VM-HO', hostname: 'VM-HO', type: 'server', x: 390, y: 340, defaultGateway: '192.168.56.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.56.101', mask: '255.255.255.0'}], vm: {host: 'HV', mode: 'hostonly'}},
                {id: 'VM-IN1', hostname: 'VM-IN1', type: 'server', x: 540, y: 340, interfaces: [{name: 'FastEthernet0', ip: '172.16.0.1', mask: '255.255.255.0'}], vm: {host: 'HV', mode: 'internal', network: 'lab'}},
                {id: 'VM-IN2', hostname: 'VM-IN2', type: 'server', x: 690, y: 340, interfaces: [{name: 'FastEthernet0', ip: '172.16.0.2', mask: '255.255.255.0'}], vm: {host: 'HV', mode: 'internal', network: 'lab'}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'HV:GigabitEthernet0/1', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    vm_bridged_service: {
        title: 'Dijagnostika VM: veb server koji LAN ne vidi',
        description: 'Veb server na VM WEB treba da otvori PC1 na http://192.168.1.30/. Pronađi zašto ne radi i ispravi režim mreže virtuelne mašine.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 70},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 170, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'HV', hostname: 'HV', type: 'hypervisor', x: 420, y: 170, interfaces: [{name: 'Vlan1', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'WEB', hostname: 'WEB', type: 'server', x: 420, y: 340, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.30', mask: '255.255.255.0'}], http: {enabled: true, pages: {'/': '<h1>WEB</h1>'}}, vm: {host: 'HV', mode: 'hostonly'}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'HV:GigabitEthernet0/1', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    vm_nat_forward: {
        title: 'VM iza NAT-a: prosleđivanje porta',
        description: 'VM WEB je u NAT režimu. Objavi njen veb server na portu 8080 računara HV (podešavanje VM: Prosleđeni portovi 8080:80), pa na PC1: curl -i http://192.168.1.20:8080/.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 70},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 170, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'HV', hostname: 'HV', type: 'hypervisor', x: 420, y: 170, interfaces: [{name: 'Vlan1', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'WEB', hostname: 'WEB', type: 'server', x: 420, y: 340, defaultGateway: '10.0.2.2', interfaces: [{name: 'FastEthernet0', ip: '10.0.2.15', mask: '255.255.255.0'}], http: {enabled: true, pages: {'/': '<h1>WEB</h1>'}}, vm: {host: 'HV', mode: 'nat'}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'HV:GigabitEthernet0/1', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    vm_internal_lab: {
        title: 'Umrežavanje VM-ova: internal mreža sa DHCP-om',
        description: 'Serverska VM SRV-VM deli adrese, a klijentska VM KLIJENT ih ne dobija. Stavi obe u internal mrežu lab, pa na KLIJENT: ipconfig /renew i ping 172.16.0.1.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 70},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 170, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'HV', hostname: 'HV', type: 'hypervisor', x: 420, y: 170, interfaces: [{name: 'Vlan1', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'SRV-VM', hostname: 'SRV-VM', type: 'server', x: 330, y: 340, interfaces: [{name: 'FastEthernet0', ip: '172.16.0.1', mask: '255.255.255.0'}], dhcp: {enabled: true, pools: [{network: '172.16.0.0', mask: '255.255.255.0', startIp: '172.16.0.50', endIp: '172.16.0.60'}]}, vm: {host: 'HV', mode: 'internal', network: 'lab'}},
                {id: 'KLIJENT', hostname: 'KLIJENT', type: 'server', x: 520, y: 340, vm: {host: 'HV', mode: 'nat'}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'HV:GigabitEthernet0/1', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    vm_vs_container: {
        title: 'VM i kontejneri: deljeno jezgro i mapiranje portova',
        description: 'Na HV rade jedna VM i dva kontejnera (docker ps, vms). Kontejneri slušaju na portu 80 iza NAT-a: objavi web1 na portu 8081 i web2 na portu 8082 računara HV i proveri sa PC1.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 250, y: 70},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 90, y: 170, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'HV', hostname: 'HV', type: 'hypervisor', x: 420, y: 170, interfaces: [{name: 'Vlan1', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'VM1', hostname: 'VM1', type: 'server', x: 250, y: 340, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.30', mask: '255.255.255.0'}], vm: {host: 'HV', mode: 'bridged'}},
                {id: 'WEB1', hostname: 'WEB1', type: 'server', x: 420, y: 340, defaultGateway: '10.0.2.2', interfaces: [{name: 'FastEthernet0', ip: '10.0.2.101', mask: '255.255.255.0'}], http: {enabled: true, pages: {'/': '<h1>web1</h1>'}}, vm: {host: 'HV', mode: 'nat', kind: 'container'}},
                {id: 'WEB2', hostname: 'WEB2', type: 'server', x: 580, y: 340, defaultGateway: '10.0.2.2', interfaces: [{name: 'FastEthernet0', ip: '10.0.2.102', mask: '255.255.255.0'}], http: {enabled: true, pages: {'/': '<h1>web2</h1>'}}, vm: {host: 'HV', mode: 'nat', kind: 'container'}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'HV:GigabitEthernet0/1', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    firewall_dmz: {
        title: 'Firewall i DMZ: objavi samo veb server',
        description: 'Na FW dozvoli spolja samo HTTP ka serveru WEB u DMZ: firewall permit tcp outside dmz 80. SSH i unutrašnja mreža ostaju zatvoreni. Proveri sa OUT i show firewall.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'FW', hostname: 'FW', type: 'firewall', x: 380, y: 170, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true, zone: 'outside', ip: '203.0.113.1', mask: '255.255.255.0'}, {name: 'GigabitEthernet0/1', adminUp: true, zone: 'inside', ip: '192.168.1.1', mask: '255.255.255.0'}, {name: 'GigabitEthernet0/2', adminUp: true, zone: 'dmz', ip: '172.16.0.1', mask: '255.255.255.0'}]},
                {id: 'OUT', hostname: 'OUT', type: 'pc', x: 110, y: 170, defaultGateway: '203.0.113.1', interfaces: [{name: 'FastEthernet0', ip: '203.0.113.9', mask: '255.255.255.0'}]},
                {id: 'IN', hostname: 'IN', type: 'pc', x: 650, y: 90, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'WEB', hostname: 'WEB', type: 'server', x: 650, y: 300, defaultGateway: '172.16.0.1', interfaces: [{name: 'FastEthernet0', ip: '172.16.0.10', mask: '255.255.255.0'}], http: {enabled: true}, sshEnabled: true},
            ],
            links: [
                {id: 'L1', from: 'OUT:FastEthernet0', to: 'FW:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'IN:FastEthernet0', to: 'FW:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L3', from: 'WEB:FastEthernet0', to: 'FW:GigabitEthernet0/2', cable: 'crossover'},
            ],
        },
    },
    port_scan_ids: {
        title: 'Skeniranje portova i IDS',
        description: 'Na SW1 uključi IDS (ids enable). Sa KALI: nmap -sn 192.168.1.0/24, nmap -sV 192.168.1.20, pa sa mamcima -D 192.168.1.50. Pročitaj show ids na SW1. Alati za napad rade samo nad uređajima u ovoj simulaciji; na tuđoj mreži bez dozvole to je krivično delo.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 140, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 380, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.20', mask: '255.255.255.0'}], http: {enabled: true}, ftp: {enabled: true}, sshEnabled: true},
                {id: 'KALI', hostname: 'KALI', type: 'attacker', x: 620, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.66', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'KALI:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
            ],
        },
    },
    arp_mitm: {
        title: 'ARP spoofing i ARP inspekcija',
        description: 'Sa KALI: arpspoof -t 192.168.1.10 192.168.1.1, na PC1 otvori curl http://192.168.1.1/ i pogledaj tcpdump na KALI. Zatim na SW1: ip arp inspection binding za PC1 i GW (adrese i MAC iz ipconfig /all) i proveri ponovo. Alati za napad rade samo nad uređajima u ovoj simulaciji; na tuđoj mreži bez dozvole to je krivično delo.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 140, y: 290, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', mac: '02:00:00:00:00:10', ip: '192.168.1.10', mask: '255.255.255.0'}]},
                {id: 'GW', hostname: 'GW', type: 'server', x: 380, y: 290, interfaces: [{name: 'FastEthernet0', mac: '02:00:00:00:00:01', ip: '192.168.1.1', mask: '255.255.255.0'}], http: {enabled: true}},
                {id: 'KALI', hostname: 'KALI', type: 'attacker', x: 620, y: 290, defaultGateway: '192.168.1.1', interfaces: [{name: 'FastEthernet0', ip: '192.168.1.66', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'GW:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'KALI:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
            ],
        },
    },
    dhcp_snooping: {
        title: 'Lažni DHCP server i DHCP snooping',
        description: 'PC1 dobija adresu od lažnog servera na KALI (pogledaj gateway). Na SW1 uključi ip dhcp snooping i na portu ka SRV ip dhcp snooping trust, pa ipconfig /renew. Alati za napad rade samo nad uređajima u ovoj simulaciji; na tuđoj mreži bez dozvole to je krivično delo.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 140, y: 290},
                {id: 'KALI', hostname: 'KALI', type: 'attacker', x: 380, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.66', mask: '255.255.255.0'}], dhcp: {enabled: true, pools: [{network: '192.168.1.0', mask: '255.255.255.0', startIp: '192.168.1.200', endIp: '192.168.1.210', defaultRouter: '192.168.1.66'}]}},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 620, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.2', mask: '255.255.255.0'}], dhcp: {enabled: true, pools: [{network: '192.168.1.0', mask: '255.255.255.0', startIp: '192.168.1.50', endIp: '192.168.1.60', defaultRouter: '192.168.1.1'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'KALI:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
            ],
        },
    },
    proxy_filter: {
        title: 'Proksi server sa filtriranjem domena',
        description: 'Na PC1 (Config) postavi HTTP proxy 192.168.1.5:8080, a na PROXY (Servisi) blokiraj domen igre.rs. Proveri curl -i http://www.skola.rs/ i http://www.igre.rs/, pa pročitaj dnevnik proksija.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 140, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.10', mask: '255.255.255.0'}], dnsServer: '192.168.1.20'},
                {id: 'PROXY', hostname: 'PROXY', type: 'server', x: 380, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.5', mask: '255.255.255.0'}], dnsServer: '192.168.1.20', forwardProxy: {enabled: true, port: 8080, blocked: []}},
                {id: 'WEB', hostname: 'WEB', type: 'server', x: 620, y: 290, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.20', mask: '255.255.255.0'}], http: {enabled: true}, dns: {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.20'}, {name: 'www.igre.rs', type: 'A', value: '192.168.1.20'}]}},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PROXY:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'WEB:FastEthernet0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
            ],
        },
    },
    wifi_hardening: {
        title: 'Zaštita bežične mreže: WEP, skriven SSID, MAC filter',
        description: 'Mreža Skola koristi WEP. Sa KALI: airodump-ng i aircrack-ng Skola. Prebaci AP i LAP na WPA2 sa jakom lozinkom i proveri opet; isprobaj i skriven SSID i MAC filter (macchanger pokazuje zašto su slabi). Alati za napad rade samo nad uređajima u ovoj simulaciji; na tuđoj mreži bez dozvole to je krivično delo.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 380, y: 110},
                {id: 'AP', hostname: 'AP', type: 'ap', x: 250, y: 200, wireless: {ssid: 'Skola', security: 'wep', passphrase: 'abcde'}},
                {id: 'LAP', hostname: 'LAP', type: 'laptop', x: 90, y: 310, wireless: {ssid: 'Skola', security: 'wep', passphrase: 'abcde'}, interfaces: [{name: 'Wireless0', ip: '192.168.1.30', mask: '255.255.255.0'}]},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 560, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'KALI', hostname: 'KALI', type: 'attacker', x: 330, y: 320},
            ],
            links: [
                {id: 'L1', from: 'AP:GigabitEthernet0/0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
            ],
        },
    },
    ap_modes: {
        title: 'Režimi pristupne tačke: AP, repetitor, klijent',
        description: 'AP1 je osnovna pristupna tačka. AP2 treba da bude repetitor (da LAP dobije bliži signal), a AP3 klijent koji povezuje žični PC2. Promeni režim u Config i proveri ping ka SRV.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 220, y: 90},
                {id: 'SRV', hostname: 'SRV', type: 'server', x: 90, y: 90, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.20', mask: '255.255.255.0'}]},
                {id: 'AP1', hostname: 'AP1', type: 'ap', x: 220, y: 220, wireless: {ssid: 'Skola', security: 'wpa2', passphrase: 'Skola2026!'}},
                {id: 'AP2', hostname: 'AP2', type: 'ap', x: 430, y: 220, wireless: {ssid: 'Skola', security: 'wpa2', passphrase: 'Skola2026!'}},
                {id: 'LAP', hostname: 'LAP', type: 'laptop', x: 560, y: 130, wireless: {ssid: 'Skola', security: 'wpa2', passphrase: 'Skola2026!'}, interfaces: [{name: 'Wireless0', ip: '192.168.1.30', mask: '255.255.255.0'}]},
                {id: 'AP3', hostname: 'AP3', type: 'ap', x: 430, y: 340, wireless: {ssid: 'Skola', security: 'wpa2', passphrase: 'Skola2026!'}},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 640, y: 340, interfaces: [{name: 'FastEthernet0', ip: '192.168.1.31', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'SRV:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'AP1:GigabitEthernet0/0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'PC2:FastEthernet0', to: 'AP3:GigabitEthernet0/0', cable: 'straight'},
            ],
        },
    },
    connect_two_lans: {
        title: 'Poveži dve LAN mreže ruterom',
        description: 'LAN A je 192.168.10.0/24, LAN B 192.168.20.0/24. Na R1 podesi interfejse (adrese .1, no shutdown) i na računarima podrazumevani gateway, pa PC-A neka pinguje PC-B.',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC-A', hostname: 'PC-A', type: 'pc', x: 90, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.10.10', mask: '255.255.255.0'}]},
                {id: 'SW-A', hostname: 'SW-A', type: 'switch', x: 190, y: 160},
                {id: 'R1', hostname: 'R1', type: 'router', x: 380, y: 100, interfaces: [{name: 'GigabitEthernet0/0', adminUp: false}, {name: 'GigabitEthernet0/1', adminUp: false}]},
                {id: 'SW-B', hostname: 'SW-B', type: 'switch', x: 570, y: 160},
                {id: 'PC-B', hostname: 'PC-B', type: 'pc', x: 670, y: 280, interfaces: [{name: 'FastEthernet0', ip: '192.168.20.10', mask: '255.255.255.0'}]},
            ],
            links: [
                {id: 'L1', from: 'PC-A:FastEthernet0', to: 'SW-A:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'SW-A:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L3', from: 'R1:GigabitEthernet0/1', to: 'SW-B:GigabitEthernet0/1', cable: 'straight'},
                {id: 'L4', from: 'PC-B:FastEthernet0', to: 'SW-B:FastEthernet0/1', cable: 'straight'},
            ],
        },
    },
    capstone_cafe: {
        title: 'Projekat: internet kafe',
        description: 'Opremi internet kafe: na R1 napravi DHCP pool za 192.168.50.0/24 (gateway .1) i PAT ka provajderu, računari neka uzmu adrese, a Wi-Fi mrežu Kafe zaštiti WPA2 lozinkom (i na AP i na LAP).',
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [],
            devices: [
                {id: 'PC1', hostname: 'PC1', type: 'pc', x: 70, y: 300},
                {id: 'PC2', hostname: 'PC2', type: 'pc', x: 210, y: 330},
                {id: 'SW1', hostname: 'SW1', type: 'switch', x: 210, y: 180},
                {id: 'AP', hostname: 'AP', type: 'ap', x: 350, y: 280, wireless: {ssid: 'Kafe', security: 'open', passphrase: ''}},
                {id: 'LAP', hostname: 'LAP', type: 'laptop', x: 480, y: 340, wireless: {ssid: 'Kafe', security: 'open', passphrase: ''}},
                {id: 'R1', hostname: 'R1', type: 'router', x: 420, y: 120, staticRoutes: [{network: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.2'}], interfaces: [{name: 'GigabitEthernet0/0', adminUp: true, ip: '192.168.50.1', mask: '255.255.255.0'}, {name: 'GigabitEthernet0/1', adminUp: true, ip: '203.0.113.1', mask: '255.255.255.252'}]},
                {id: 'ISP', hostname: 'ISP', type: 'cloud', x: 630, y: 120, interfaces: [{name: 'GigabitEthernet0/0', adminUp: true, ip: '203.0.113.2', mask: '255.255.255.252'}]},
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'SW1:FastEthernet0/1', cable: 'straight'},
                {id: 'L2', from: 'PC2:FastEthernet0', to: 'SW1:FastEthernet0/2', cable: 'straight'},
                {id: 'L3', from: 'AP:GigabitEthernet0/0', to: 'SW1:FastEthernet0/3', cable: 'straight'},
                {id: 'L4', from: 'SW1:GigabitEthernet0/1', to: 'R1:GigabitEthernet0/0', cable: 'straight'},
                {id: 'L5', from: 'R1:GigabitEthernet0/1', to: 'ISP:GigabitEthernet0/0', cable: 'crossover'},
            ],
        },
    },
};

const PRESET_TITLES_EN = {
    basic_lan: 'Basic LAN (Switch + 3 PCs)',
    static_routing: 'Static Routing (2 Routers, 3 Networks)',
    vlsm_three_subnets: 'VLSM Subnetting (/26, /27, /30)',
    vlan_trunk_two_switches: 'VLAN + 802.1Q Trunk (2 Switches)',
    router_on_a_stick: 'VLAN + Router-on-a-Stick',
    l3_switch_svi: 'L3 Switch Inter-VLAN Routing (SVI)',
    stp_triangle: 'STP (802.1D) Loop Prevention',
    ospf_triangle: 'OSPFv2 Dynamic Routing (3 Routers)',
    nat_pat_isp: 'NAT / PAT Overload to ISP',
    extended_acl_http: 'Extended ACL (Block HTTP, Allow Ping)',
    dhcp_dns_http_acl: 'DHCP Relay + DNS + HTTP + ACL',
    ipv6_dual_stack: 'IPv6 Dual-Stack + NDP + EUI-64',
    troubleshooting_lab: 'Troubleshooting Lab 1 (Router & Gateway)',
    troubleshooting_vlan: 'Troubleshooting Lab 2 (VLAN & Trunk)',
    wifi_wpa2_dhcp: 'Wi-Fi (WPA2-PSK) + DHCP + Web Server',
    hsrp_failover: 'HSRP Gateway Redundancy (Active/Standby)',
    etherchannel_lacp: 'EtherChannel (LACP) Link Aggregation',
    port_security_ssh: 'Port Security + SSH Management',
    ripv2_chain: 'RIPv2 Dynamic Routing (Hop Count)',
    ebgp_two_as: 'eBGP Between Two Autonomous Systems',
    gre_tunnel_isp: 'GRE Tunnel (Site-to-Site over ISP)',
    syslog_tftp_mail_sniffer: 'Packet Sniffer + Syslog + TFTP + Email',
    eigrp_triangle: 'EIGRP Dynamic Routing (AS 100)',
    standard_acl: 'Standard ACL (Only the Admin Reaches the Server)',
    static_nat_dmz: 'Static NAT (Web Server Behind the Router)',
    cdp_lldp_discovery: 'CDP and LLDP Neighbor Discovery',
    ospfv3_ipv6: 'IPv6 Routing: OSPFv3 and SLAAC',
    inter_vlan_traditional: 'Traditional Inter-VLAN Routing (One Cable per VLAN)',
    vrrp_failover: 'VRRP Gateway Redundancy (Master/Backup)',
    capstone_school: 'Project: Small School (VLAN + DHCP + NAT + ACL)',
    tcp_handshake: 'TCP: Three-Way Handshake (SYN, SYN-ACK, ACK)',
    udp_dns: 'UDP: DNS Query without a Handshake',
    subnet_fixed: 'Subnetting: Fixed Length Mask (/26)',
    subnet_vlsm_personal: 'Subnetting: VLSM Plan (3 LANs)',
    ipv4_classes: 'IPv4 Address Classes A, B and C',
    public_private_nat: 'Public and Private Addresses: Why NAT',
    cable_straight: 'Cable Making: Straight-Through (T568B)',
    cable_crossover: 'Cable Making: Crossover (T568A / T568B)',
    cable_troubleshoot: 'Cable Tester: Find the Faulty Cable',
    cable_choice: 'Choosing a Cable: Length and Interference',
    topology_bus: 'Topology: Bus',
    topology_ring: 'Topology: Ring',
    topology_star: 'Topology: Star',
    topology_extended_star: 'Topology: Extended Star',
    topology_mesh: 'Topology: Full Mesh',
    dns_hierarchy: 'DNS Hierarchy: Root, .rs, skola.rs',
    dns_mail_mx: 'DNS MX Record and Mail',
    troubleshooting_dns: 'DNS Troubleshooting: Wrong Record',
    dhcp_dora: 'DHCP: DORA Messages and a Reservation',
    troubleshooting_dhcp: 'DHCP Troubleshooting: Relay, Pool and Gateway',
    http_vhosts: 'Web Server: Virtual Hosts and the Access Log',
    reverse_proxy: 'Reverse Proxy and Load Balancing',
    http_load_test: 'Load Test of a Web Service',
    file_service_ftp: 'File Service: FTP (Active and Passive)',
    email_imap: 'User Services: IMAP next to POP3',
    vm_network_modes: 'Virtual Machines: Network Modes',
    vm_bridged_service: 'VM Troubleshooting: a Web Server the LAN Cannot See',
    vm_nat_forward: 'A VM behind NAT: Port Forwarding',
    vm_internal_lab: 'Connecting VMs: an Internal Network with DHCP',
    vm_vs_container: 'VMs and Containers: a Shared Kernel and Port Mapping',
    firewall_dmz: 'Firewall and DMZ: Publish Only the Web Server',
    port_scan_ids: 'Port Scanning and an IDS',
    arp_mitm: 'ARP Spoofing and ARP Inspection',
    dhcp_snooping: 'A Rogue DHCP Server and DHCP Snooping',
    proxy_filter: 'A Proxy Server that Filters Domains',
    wifi_hardening: 'Hardening a Wireless Network: WEP, Hidden SSID, MAC Filter',
    ap_modes: 'Access Point Modes: AP, Repeater, Client',
    connect_two_lans: 'Connect Two LANs with a Router',
    capstone_cafe: 'Project: an Internet Cafe',
};

const PRESET_DESCRIPTIONS_EN = {
    basic_lan: 'Learn MAC addresses, ARP broadcast and unicast forwarding on an L2 switch.',
    router_on_a_stick: 'VLAN 10 (Students) and VLAN 20 (Teachers) over an 802.1Q trunk to router R1.',
    stp_triangle: 'Three switches in a triangle: SW1 is the Root Bridge (priority 4096) and one redundant port is blocked (orange LED).',
    ospf_triangle: 'OSPF picks the faster Gigabit path R1→R2→R3 instead of the slow Serial link R1→R3.',
    dhcp_dns_http_acl: 'PC1 gets its IP through DHCP Relay, then opens http://www.tsp.edu.rs in the Web Browser.',
    troubleshooting_lab: 'PC1 cannot ping PC2. Find two faults (a shut down interface on R1 and a wrong gateway on PC2).',
    static_routing: 'PC1 and PC2 communicate through two routers (R1 and R2) using static routes. Try tracert 10.0.2.10!',
    vlsm_three_subnets: 'Three non-overlapping subnets from the 192.168.10.0/24 block: 60 hosts (/26), 25 hosts (/27) and a P2P link (/30).',
    vlan_trunk_two_switches: 'PC1 (VLAN 10) pings PC2 (VLAN 10) over an 802.1Q trunk, but cannot ping PC3 (VLAN 20).',
    l3_switch_svi: 'The multilayer switch (L3SW) routes directly between VLAN 10 and VLAN 20 through the Vlan10 and Vlan20 SVI interfaces.',
    nat_pat_isp: 'Private PC1 (192.168.1.10) reaches the ISP (203.0.113.2) through PAT translation on R1. Check: show ip nat translations.',
    extended_acl_http: 'ACL 100 on R1 Gi0/0 blocks TCP/80 to the Web server (10.0.2.50) but allows ICMP. Check: show access-lists.',
    ipv6_dual_stack: 'IPv6 networks 2001:db8:1::/64 and 2001:db8:2::/64 through router R1. Try in the PC1 Desktop: ping 2001:db8:2::10.',
    troubleshooting_vlan: 'PC1 and PC2 should be in VLAN 10, but ping fails. Check the VLAN on SW2 Fa0/1 and the trunk status on SW2 Gi0/1!',
    wifi_wpa2_dhcp: 'A laptop and a smartphone connect to the AP (SSID: School-WiFi, WPA2: netlab123), get an IP through DHCP and reach the server.',
    hsrp_failover: 'R1 (priority 120, Active) and R2 (priority 100, Standby) share the virtual gateway 192.168.1.254. Power off R1 (⏻ OFF) and try a ping!',
    etherchannel_lacp: 'Two Gigabit links between SW1 and SW2 are bundled into Port-channel 1 (both LEDs are green, STP does not block the second cable).',
    port_security_ssh: 'SW1 Fa0/1 has Port Security (max 1, sticky) and R1 has SSH enabled (admin / netlab2026). Try in the PC1 Desktop: ssh admin@10.99.0.1 netlab2026.',
    ripv2_chain: 'Three routers exchange routes using RIPv2 (AD 120, metric = hop count). Check: show ip route.',
    ebgp_two_as: 'Border routers R1 (AS 65001) and ISP (AS 65002) exchange prefixes over eBGP. Check: show ip bgp.',
    gre_tunnel_isp: 'Private networks 10.1.0.0/24 and 10.2.0.0/24 communicate through GRE Tunnel0 over an ISP that has no routes for 10.x.x.x at all!',
    eigrp_triangle: 'Three routers exchange routes using EIGRP (AD 90, AS 100). Check: show ip eigrp neighbors and show ip route (code D).',
    standard_acl: 'Standard ACL 10 on the output of R1 Gi0/1 lets only PC1 (192.168.1.10) reach the server; PC2 is blocked. Check: show access-lists.',
    static_nat_dmz: 'The server 192.168.1.50 is visible from outside as 203.0.113.10 (static NAT). From EXT try ping and HTTP to 203.0.113.10. Check: show ip nat translations.',
    cdp_lldp_discovery: 'Devices learn their neighbors with no configuration. On SW1 try: show cdp neighbors and show lldp neighbors (you see R1, R2 and SW2).',
    ospfv3_ipv6: 'R1 and R2 exchange IPv6 prefixes over OSPFv3 and PC1 configures its own address (SLAAC). Check: show ipv6 route and ping 2001:db8:2::10 from PC1.',
    inter_vlan_traditional: 'Every VLAN has its own cable to the router: Gi0/0 for VLAN 10, Gi0/1 for VLAN 20. Compare with router-on-a-stick: no trunk and no subinterfaces here.',
    vrrp_failover: 'R1 (priority 150, Master) and R2 (priority 100, Backup) share the virtual gateway 192.168.1.254. Power off R1 and try a ping; check show vrrp.',
    capstone_school: 'R1 connects VLAN 10 (students), VLAN 20 (teachers) and VLAN 30 (server) and reaches the ISP through PAT. Students must not reach teachers (ACL 110 on the output of Gi0/0.20; an ACL has no state, so replies are blocked too). Clients get addresses through DHCP.',
    syslog_tftp_mail_sniffer: 'An inline Sniffer captures every packet on the link! On R1 try copy run tftp 10.50.0.50 r1.cfg, and on PC1 mail send/inbox.',
    tcp_handshake: 'Turn on Simulation mode and send an HTTP PDU from PC1 to SRV: the event list shows SYN, SYN-ACK and ACK with sequence numbers and ports.',
    udp_dns: 'In Simulation mode send a DNS PDU from PC1 for www.skola.rs: one UDP query and one reply, no handshake. Compare with an HTTP PDU (TCP).',
    subnet_fixed: 'Divide 192.168.50.0/24 into equal /26 subnets: address R1 g0/0 and g0/1 and PC1 and PC2 (with a gateway) so that they reach each other.',
    subnet_vlsm_personal: 'Divide 10.20.0.0/22 with VLSM: LAN A 200 hosts (R1 g0/0, PC1), LAN B 100 (R1 g0/1, PC2), LAN C 50 (R1 g0/2, PC3). Do not waste addresses. In a NetLab question the block and the numbers can differ per student.',
    ipv4_classes: 'Give each pair of PCs private addresses of class A, B and C with the default mask so that the two PCs of a pair reach each other.',
    public_private_nat: 'PC1 and PC2 have private addresses and cannot reach the ISP (203.0.113.2), which has no route to private networks. Configure PAT on R1 (inside Gi0/0, outside Gi0/1).',
    cable_straight: 'Open Cables, order the wires of both plugs by T568B and check the cable with the tester. PC1 must ping PC2.',
    cable_crossover: 'Two PCs are connected directly: make a crossover cable (one plug T568A, the other T568B).',
    cable_troubleshoot: 'PC1 cannot reach PC2 and PC3. Test the cables (open, short, swapped pair) and repair them.',
    cable_choice: 'SW1 to SW2 is 400 m between buildings, and PC2 is 60 m from the switch next to electric motors. Choose cable categories (Cables) so that the links work and resist interference.',
    topology_bus: 'A shared medium drawn as hubs in a row: every frame reaches everyone. Delete a link between two hubs and check who still reaches whom.',
    topology_ring: 'Four switches in a ring; STP blocks one link. Delete any link of the ring, press Converge and check the ping.',
    topology_star: 'All PCs on one switch. What happens when one cable fails, and what when the switch is powered off?',
    topology_extended_star: 'A central switch connects classroom switches. The physical topology is an extended star; logically it is one network (one broadcast domain).',
    topology_mesh: 'Every switch is connected to every other one. Delete two links, press Converge and check that communication still works.',
    dns_hierarchy: 'RESOLVER asks ROOT, TLD-RS and NS-SKOLA in turn (iterative queries). On PC1: nslookup www.skola.rs, then again (cache). Follow the queries in Simulation mode and in the logs (Services).',
    dns_mail_mx: 'Add the record on SRV (Services, DNS): skola.rs MX 10 mail.skola.rs. Then on PC1: mail send mx ana@skola.rs Hello and mail imap 192.168.1.100 ana@skola.rs.',
    troubleshooting_dns: 'The site www.skola.rs does not open although http://192.168.1.100 works. Find the fault (nslookup, dnslog) and correct the record.',
    dhcp_dora: 'In Simulation mode send a DHCP PDU from PC1 and watch Discover, Offer, Request and Ack. Then reserve 192.168.1.200 on SRV for the MAC 02:00:5e:aa:bb:02 (PC2).',
    troubleshooting_dhcp: 'PC1 and PC2 do not get working settings. The router lacks ip helper-address, and the pool has a wrong gateway and too few addresses.',
    http_vhosts: 'Add the virtual host blog.skola.rs with DocumentRoot /var/www/blog. Try curl -i http://www.skola.rs/staro and curl -i http://www.skola.rs/admin, then read accesslog on SRV.',
    reverse_proxy: 'On PROXY (Services) add the proxy rule: / 192.168.1.101 192.168.1.102. Call curl -i http://192.168.1.100/ several times and compare X-Upstream.',
    http_load_test: 'On PC1: ab -n 100 -c 1 http://192.168.1.100/, then with -c 10 and -c 50. Watch requests per second, response time and failures: the bottleneck is 2 workers of 50 ms.',
    file_service_ftp: 'On PC1: ftp 192.168.1.100 ana tajna123 ls, then put domaci.txt Done. Compare passive and active mode in Simulation mode (ports 21 and 20).',
    email_imap: 'On PC1: mail imap 192.168.1.100 ana@skola.rs (a new message is marked N), then mail move 192.168.1.100 ana@skola.rs 1 School.',
    vm_network_modes: 'Virtual machines on HV run in bridged, NAT, host-only and internal mode. Ping from PC1, from every VM and from HV: whom does the LAN see, and who sees the LAN? Command vms on HV.',
    vm_bridged_service: 'PC1 should open the web server of the VM WEB at http://192.168.1.30/. Find why it fails and correct the network mode of the virtual machine.',
    vm_nat_forward: 'The VM WEB is in NAT mode. Publish its web server on port 8080 of the computer HV (VM settings: Forwarded ports 8080:80), then on PC1: curl -i http://192.168.1.20:8080/.',
    vm_internal_lab: 'The server VM SRV-VM hands out addresses but the client VM KLIJENT gets none. Put both into the internal network lab, then on KLIJENT: ipconfig /renew and ping 172.16.0.1.',
    vm_vs_container: 'HV runs one VM and two containers (docker ps, vms). The containers listen on port 80 behind NAT: publish web1 on port 8081 and web2 on port 8082 of HV and check from PC1.',
    firewall_dmz: 'On FW permit from outside only HTTP to the server WEB in the DMZ: firewall permit tcp outside dmz 80. SSH and the inside network stay closed. Check from OUT and with show firewall.',
    port_scan_ids: 'Enable the IDS on SW1 (ids enable). On KALI: nmap -sn 192.168.1.0/24, nmap -sV 192.168.1.20, then with decoys -D 192.168.1.50. Read show ids on SW1. The attack tools work only on the devices of this simulation; on a network of others without permission they are a crime.',
    arp_mitm: 'On KALI: arpspoof -t 192.168.1.10 192.168.1.1, open curl http://192.168.1.1/ on PC1 and read tcpdump on KALI. Then on SW1 add ip arp inspection binding for PC1 and GW (addresses and MACs from ipconfig /all) and try again. The attack tools work only on the devices of this simulation; on a network of others without permission they are a crime.',
    dhcp_snooping: 'PC1 gets its address from a rogue server on KALI (look at the gateway). Enable ip dhcp snooping on SW1 and ip dhcp snooping trust on the port of SRV, then ipconfig /renew. The attack tools work only on the devices of this simulation; on a network of others without permission they are a crime.',
    proxy_filter: 'Set the HTTP proxy 192.168.1.5:8080 on PC1 (Config) and block the domain igre.rs on PROXY (Services). Check curl -i http://www.skola.rs/ and http://www.igre.rs/, then read the proxy log.',
    wifi_hardening: 'The network Skola uses WEP. On KALI: airodump-ng and aircrack-ng Skola. Move AP and LAP to WPA2 with a strong passphrase and try again; also try a hidden SSID and a MAC filter (macchanger shows why they are weak). The attack tools work only on the devices of this simulation; on a network of others without permission they are a crime.',
    ap_modes: 'AP1 is the main access point. AP2 should be a repeater (so LAP gets a closer signal) and AP3 a client that connects the wired PC2. Change the mode in Config and ping SRV.',
    connect_two_lans: 'LAN A is 192.168.10.0/24 and LAN B 192.168.20.0/24. Configure the interfaces of R1 (addresses .1, no shutdown) and the default gateway of the computers, then ping PC-B from PC-A.',
    capstone_cafe: 'Set up an internet cafe: on R1 make a DHCP pool for 192.168.50.0/24 (gateway .1) and PAT towards the provider, let the computers take addresses, and protect the Wi-Fi network Kafe with a WPA2 passphrase (on AP and LAP).',
};

/**
 * Return a localized preset title (Serbian for `sr*` pages, English otherwise).
 *
 * @param {string} key
 * @param {string} [lang]
 * @returns {string}
 */
export function getPresetTitle(key, lang) {
    const activeLang = (lang || (typeof document !== 'undefined' ? document.documentElement?.lang : '') || 'en').toLowerCase();
    const preset = NETLAB_PRESETS[key];
    if (!preset) {
        return key;
    }
    if (activeLang.startsWith('sr')) {
        return preset.title;
    }
    return PRESET_TITLES_EN[key] || preset.title;
}

/**
 * Return a localized preset description (Serbian for `sr*` pages, English otherwise).
 *
 * @param {string} key
 * @param {string} [lang]
 * @returns {string}
 */
export function getPresetDescription(key, lang) {
    const activeLang = (lang || (typeof document !== 'undefined' ? document.documentElement?.lang : '') || 'en').toLowerCase();
    const preset = NETLAB_PRESETS[key];
    if (!preset) {
        return '';
    }
    if (activeLang.startsWith('sr')) {
        return preset.description;
    }
    return PRESET_DESCRIPTIONS_EN[key] || preset.description;
}
