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

/* eslint-disable camelcase, max-len */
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
                        {name: 'GigabitEthernet0/1', ip: '10.0.100.1', mask: '255.255.255.0', adminUp: true},
                    ],
                },
                {
                    id: 'R2', hostname: 'R2-Standby', type: 'router', x: 420, y: 305,
                    interfaces: [
                        {name: 'GigabitEthernet0/0', ip: '192.168.1.2', mask: '255.255.255.0', adminUp: true, hsrp: {group: 1, virtualIp: '192.168.1.254', priority: 100}},
                        {name: 'GigabitEthernet0/1', ip: '10.0.100.2', mask: '255.255.255.0', adminUp: true},
                    ],
                },
                {id: 'SW2', hostname: 'SW2', type: 'switch', x: 560, y: 205},
                {id: 'SRV', hostname: 'CoreSrv', type: 'server', x: 675, y: 205, defaultGateway: '10.0.100.1', interfaces: [{name: 'FastEthernet0', ip: '10.0.100.50', mask: '255.255.255.0'}]},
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
    syslog_tftp_mail_sniffer: 'An inline Sniffer captures every packet on the link! On R1 try copy run tftp 10.50.0.50 r1.cfg, and on PC1 mail send/inbox.',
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
