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
};
