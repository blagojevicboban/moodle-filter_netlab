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
 * @module     filter_netlab/presets-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {STR, str} from './strings-lazy';

/* eslint-disable camelcase, max-len, quote-props */
export const NETLAB_PRESETS = {
    basic_lan: {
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
                    vlans: [{id: 10, name: 'STUDENTS'}, {id: 20, name: 'TEACHERS'}],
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: 'Clients (DHCP 10.0.1.0/24)', x: 40, y: 110, w: 230, h: 210, color: '#e0f2fe'},
                {id: 'z2', label: 'Servers (10.0.2.0/24)', x: 470, y: 110, w: 230, h: 210, color: '#fce7f3'},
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
                    http: {enabled: true, pages: {'/': '<h2>Welcome to TSP NetLab!</h2><p>DNS, the TCP 3-way handshake and HTTP work correctly.</p>'}},
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    troubleshooting_lab: {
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zA', label: 'Network A: 192.168.10.0/26 (62 hosts)', x: 30, y: 185, w: 245, h: 175, color: '#dbeafe'},
                {id: 'zW', label: 'WAN: 192.168.10.96/30', x: 280, y: 40, w: 200, h: 120, color: '#fef3c7'},
                {id: 'zB', label: 'Network B: 192.168.10.64/27 (30 hosts)', x: 485, y: 185, w: 245, h: 175, color: '#dcfce7'},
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'z1', label: 'Building A (SW1)', x: 40, y: 50, w: 280, h: 300, color: '#e0f2fe'},
                {id: 'z2', label: 'Building B (SW2)', x: 440, y: 50, w: 280, h: 300, color: '#f3e8ff'},
            ],
            devices: [
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 220, y: 130,
                    vlans: [{id: 10, name: 'ACCOUNTING'}, {id: 20, name: 'DEVELOPMENT'}],
                    interfaces: [
                        {name: 'FastEthernet0/1', mode: 'access', accessVlan: 10},
                        {name: 'GigabitEthernet0/1', mode: 'trunk', nativeVlan: 1, allowedVlans: 'all'},
                    ],
                },
                {
                    id: 'SW2', hostname: 'SW2', type: 'switch', x: 540, y: 130,
                    vlans: [{id: 10, name: 'ACCOUNTING'}, {id: 20, name: 'DEVELOPMENT'}],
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zIn', label: 'NAT Inside (private network)', x: 40, y: 110, w: 250, h: 200, color: '#dcfce7'},
                {id: 'zOut', label: 'NAT Outside (public Internet / ISP)', x: 470, y: 110, w: 250, h: 200, color: '#fee2e2'},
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
                    http: {enabled: true, pages: {'/': '<h2>Secret intranet portal</h2>'}},
                },
            ],
            links: [
                {id: 'L1', from: 'PC1:FastEthernet0', to: 'R1:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'R1:GigabitEthernet0/1', to: 'SRV:FastEthernet0', cable: 'crossover'},
            ],
        },
    },

    ipv6_dual_stack: {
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zAS1', label: 'AS 65001 (Company)', x: 35, y: 110, w: 300, h: 205, color: '#dbeafe'},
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [{id: 'zISP', label: 'Public ISP (no private routes)', x: 300, y: 120, w: 160, h: 170, color: '#fee2e2'}],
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zLan', label: 'School (192.168.1.0/24)', x: 30, y: 110, w: 270, h: 220, color: '#e0f2fe'},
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
                    http: {enabled: true, pages: {'/': '<h2>Server for administrators</h2>'}},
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
                    http: {enabled: true, pages: {'/': '<h2>School web server (behind static NAT)</h2>'}},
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
                    vlans: [{id: 10, name: 'STUDENTS'}, {id: 20, name: 'TEACHERS'}],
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
        topology: {
            schema: 'netlab/v1',
            settings: {strictCabling: false},
            zones: [
                {id: 'zS', label: 'School', x: 20, y: 90, w: 470, h: 290, color: '#e0f2fe'},
                {id: 'zI', label: 'Internet (203.0.113.0/30)', x: 560, y: 90, w: 180, h: 290, color: '#fee2e2'},
            ],
            devices: [
                {id: 'STU1', hostname: 'Student1', type: 'pc', x: 70, y: 160, interfaces: [{name: 'FastEthernet0'}]},
                {id: 'TEA1', hostname: 'Nastavnik1', type: 'pc', x: 70, y: 255, interfaces: [{name: 'FastEthernet0'}]},
                {
                    id: 'SRV', hostname: 'SkolskiServer', type: 'server', x: 70, y: 340, defaultGateway: '10.0.30.1',
                    interfaces: [{name: 'FastEthernet0', ip: '10.0.30.50', mask: '255.255.255.0'}],
                    http: {enabled: true, pages: {'/': '<h2>School intranet</h2>'}},
                },
                {
                    id: 'SW1', hostname: 'SW1', type: 'switch', x: 230, y: 245,
                    vlans: [{id: 10, name: 'STUDENTS'}, {id: 20, name: 'TEACHERS'}, {id: 30, name: 'SERVERS'}],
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
                            {name: 'STUDENTS', network: '10.0.10.0', mask: '255.255.255.0', defaultRouter: '10.0.10.1'},
                            {name: 'TEACHERS', network: '10.0.20.0', mask: '255.255.255.0', defaultRouter: '10.0.20.1'},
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

/**
 * Zone labels and web pages of the presets. They are written in English above and shown in the language of the page.
 */
const PRESET_DATA_KEYS = [
    'preset_zone_clients',
    'preset_zone_servers',
    'preset_zone_net_a',
    'preset_zone_net_b',
    'preset_zone_building_a',
    'preset_zone_building_b',
    'preset_zone_nat_private',
    'preset_zone_nat_internet',
    'preset_zone_as_company',
    'preset_zone_public_isp',
    'preset_zone_school_lan',
    'preset_zone_school',
    'preset_page_welcome',
    'preset_page_secret',
    'preset_page_admins',
    'preset_page_school_nat',
    'preset_page_intranet',
];

/**
 * Return a copy of a preset topology with the zone labels and web pages in the language of the page.
 *
 * @param {object} topology preset topology
 * @returns {object}
 */
function localizedTopology(topology) {
    const copy = JSON.parse(JSON.stringify(topology));
    const translated = new Map(PRESET_DATA_KEYS.map((key) => [STR[key], str(key)]));
    const text = (value) => translated.get(value) ?? value;
    (copy.zones || []).forEach((zone) => {
        zone.label = text(zone.label);
    });
    (copy.devices || []).forEach((device) => {
        Object.keys(device.http?.pages || {}).forEach((path) => {
            device.http.pages[path] = text(device.http.pages[path]);
        });
    });
    return copy;
}

// The texts are loaded after this module, so every read of a topology translates it again.
Object.values(NETLAB_PRESETS).forEach((preset) => {
    const topology = preset.topology;
    Object.defineProperty(preset, 'topology', {enumerable: true, get: () => localizedTopology(topology)});
});

/**
 * Return the title of a built-in preset in the language of the page (texts from the language files).
 *
 * @param {string} key preset key
 * @returns {string}
 */
export function getPresetTitle(key) {
    return NETLAB_PRESETS[key] ? str(`preset_${key}_title`) : key;
}

/**
 * Return the description of a built-in preset in the language of the page (texts from the language files).
 *
 * @param {string} key preset key
 * @returns {string}
 */
export function getPresetDescription(key) {
    return NETLAB_PRESETS[key] ? str(`preset_${key}_desc`) : '';
}
