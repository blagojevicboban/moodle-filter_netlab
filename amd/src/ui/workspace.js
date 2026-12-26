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
 * Interactive Cisco-Packet-Tracer-style Workspace controller for NetLab.
 *
 * Manages topology editing, cabling, Device Inspector (Config / IOS CLI / Desktop),
 * Realtime vs Simulation Mode, animated PDU playback, and OSI/PDU Details.
 *
 * @module     filter_netlab/ui/workspace
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable max-len, quote-props, complexity */
import {CABLE_TYPES, DEVICE_MODELS, HARDWARE_MODULES} from '../engine/device-lazy';
import {NetworkSimulator} from '../engine/simulator-lazy';
import {IosSession} from '../cli/ios-lazy';
import {HostPromptSession} from '../cli/host_prompt-lazy';
import {addHomeGateway} from '../engine/homegw-lazy';
import {NETLAB_PRESETS, getPresetTitle, getPresetDescription} from '../presets';
import {TopologyCanvas, shortPortLabel} from './topology_svg-lazy';
import {str} from '../strings-lazy';
import {fullscreenButton} from '../fullscreen-lazy';
import {themeButton} from '../theme-lazy';
import {buildSubnetPanel} from './subnet_panel-lazy';
import {buildCablePanel} from './cable_panel-lazy';
import {renderServices} from './services_panel-lazy';
import {renderVm} from './vm_panel-lazy';
import {renderSecurity} from './security_panel-lazy';
import {renderInspect, pcapButton} from './inspect_panel-lazy';
import {groupedPresets} from '../preset_groups-lazy';

const PROTOCOLS = ['ARP', 'ICMP', 'ICMPv6', 'TCP', 'HTTP', 'DHCP', 'DNS', 'SSH', 'GRE', 'SYSLOG', 'TFTP', 'SMTP', 'POP3',
    'FTP', 'IMAP'];

/**
 * The fields of a DNS, DHCP, HTTP or FTP message that the event list shows.
 *
 * @param {object} payload
 * @returns {string}
 */
function messageSummary(payload) {
    const summaries = {DHCP: dhcpSummary, DNS: dnsSummary, HTTP: httpSummary, FTP: ftpSummary};
    const summary = summaries[payload?.protocol];
    return summary ? summary(payload, String(payload.op || '').toUpperCase()) : '';
}

/**
 * Fields of a DHCP message.
 *
 * @param {object} payload
 * @param {string} op
 * @returns {string}
 */
function dhcpSummary(payload, op) {
    const options = Object.entries(payload.options || {}).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join(' ');
    return [`DHCP${op}`, payload.xid ? `xid=${payload.xid}` : '', payload.yiaddr ? `yiaddr=${payload.yiaddr}` : '',
        options ? `options ${options}` : ''].filter(Boolean).join(' ');
}

/**
 * Question or answer of a DNS message.
 *
 * @param {object} payload
 * @param {string} op
 * @returns {string}
 */
function dnsSummary(payload, op) {
    const name = `${payload.hostname} ${payload.recordType || payload.type || ''}`.trim();
    if (op === 'QUERY') {
        return `QUERY ${name} (${payload.recursion === false ? 'iterative' : 'recursive'})`;
    }
    const referral = payload.referral ? `referral ${payload.referral.zone} -> ${payload.referral.ip}` : 'NXDOMAIN';
    return `RESPONSE ${name}: ${payload.found ? payload.value : referral}`;
}

/**
 * Method and path, or the status of an HTTP message.
 *
 * @param {object} payload
 * @param {string} op
 * @returns {string}
 */
function httpSummary(payload, op) {
    return op === 'REQUEST' ? `${payload.method} ${payload.path}` : `${payload.status || ''}`;
}

/**
 * Command or reply of an FTP message.
 *
 * @param {object} payload
 * @param {string} op
 * @returns {string}
 */
function ftpSummary(payload, op) {
    return op === 'REQUEST' ? `${payload.command || ''} ${payload.name || ''}`.trim() : payload.text || `${payload.code || ''}`;
}

/**
 * Transport and application fields of a frame in the event list.
 *
 * @param {object} frame
 * @returns {string}
 */
function eventDetail(frame) {
    const parts = [frame?.l4 ? transportSummary(frame.l4) : '', messageSummary(frame?.payload)].filter(Boolean);
    return parts.map((part) => ` | ${part}`).join('');
}

/**
 * Ports of a UDP datagram, or ports, flags and numbers of a TCP segment.
 *
 * @param {object} l4
 * @returns {string}
 */
function transportSummary(l4) {
    const ports = `${l4.srcPort} -> ${l4.dstPort}`;
    if (l4.protocol !== 'TCP') {
        return ports;
    }
    return `${ports} [${(l4.flags || []).join(',')}] seq=${l4.seq} ack=${l4.ack}`;
}

/**
 * Create a DOM element safely without innerHTML.
 *
 * @param {string} tag
 * @param {object} [opts]
 * @param {Array<Node|string>} [children]
 * @returns {HTMLElement}
 */
function el(tag, opts = {}, children = []) {
    const node = document.createElement(tag);
    if (opts.className) {
        node.className = opts.className;
    }
    if (opts.text !== undefined) {
        node.textContent = String(opts.text);
    }
    if (opts.attrs) {
        for (const [k, v] of Object.entries(opts.attrs)) {
            if (v !== null && v !== undefined) {
                node.setAttribute(k, String(v));
            }
        }
    }
    if (opts.on) {
        for (const [ev, fn] of Object.entries(opts.on)) {
            node.addEventListener(ev, fn);
        }
    }
    for (const child of children) {
        if (typeof child === 'string') {
            node.appendChild(document.createTextNode(child));
        } else if (child) {
            node.appendChild(child);
        }
    }
    return node;
}

/**
 * Interactive NetLab Workspace bound to a root container element.
 */
export class NetLabWorkspace {
    /**
     * @param {HTMLElement} root
     * @param {object} [options] `{topology, preset, readOnly, showPresets, onChange}`
     */
    constructor(root, options = {}) {
        this.root = root;
        this.options = {
            readOnly: Boolean(options.readOnly),
            showPresets: options.showPresets !== false,
            onChange: options.onChange || null,
            ...options,
        };

        this.sim = null;
        this.canvas = null;
        this.activeTool = 'select'; // 'select' | 'cable:straight' | 'cable:crossover' | 'cable:serial' | 'pdu' | 'delete' | 'add:*'
        this.simMode = 'realtime'; // 'realtime' | 'simulation'
        this.selectedDeviceId = null;
        this.inspectorTab = 'config'; // 'config' | 'cli' | 'desktop'
        this.pendingSourceId = null;

        /** @type {Map<string, IosSession>} */
        this.iosSessions = new Map();
        /** @type {Map<string, HostPromptSession>} */
        this.hostSessions = new Map();
        /** @type {Map<string, string[]>} */
        this.terminalLogs = new Map();

        this.playbackEvents = [];
        this.playbackIndex = 0;
        this.playbackTimer = null;
        this.protocolFilter = new Set(PROTOCOLS);

        this.buildShell();

        const initialTopology = options.topology
            || NETLAB_PRESETS[options.preset || 'router_on_a_stick']?.topology
            || NETLAB_PRESETS.basic_lan.topology;
        this.loadTopology(initialTopology);
    }

    /**
     * Build static workspace layout inside `this.root` (or hook into Mustache-rendered slots).
     */
    buildShell() {
        this.root.classList.add('netlab-workspace');
        this.root.textContent = '';

        // Top Toolbar.
        this.toolbarEl = el('div', {className: 'netlab-toolbar'});
        this.statusBannerEl = el('div', {className: 'netlab-status-bar', text: str('ui_ready_status')});

        // Main Split: SVG Canvas + Right Inspector Drawer.
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'netlab-svg');
        svg.setAttribute('viewBox', '0 0 760 400');

        this.canvasWrapEl = el('div', {className: 'netlab-canvas-wrap'}, [svg]);
        this.inspectorEl = el('aside', {className: 'netlab-inspector'});
        this.mainGridEl = el('div', {className: 'netlab-main-grid'}, [this.canvasWrapEl, this.inspectorEl]);

        // Bottom Simulation Panel.
        this.simPanelEl = el('div', {className: 'netlab-sim-panel is-hidden'});

        this.root.appendChild(this.toolbarEl);
        this.root.appendChild(this.statusBannerEl);
        this.calcPanelEl = el('div', {className: 'netlab-calc-wrap is-hidden'});
        this.cablePanelEl = el('div', {className: 'netlab-calc-wrap is-hidden'});

        this.root.appendChild(this.mainGridEl);
        this.root.appendChild(this.calcPanelEl);
        this.root.appendChild(this.cablePanelEl);
        this.root.appendChild(this.simPanelEl);

        this.canvas = new TopologyCanvas(svg, {
            onSelectDevice: (id) => this.handleDeviceClick(id),
            onDeviceMoved: () => this.notifyChange(),
            onClickLink: (linkId) => this.handleLinkClick(linkId),
            onCanvasClick: (pt) => this.handleCanvasClick(pt),
            onNoteClick: (noteId) => this.handleNoteClick(noteId),
            onContextMenu: (ctx) => this.showContextMenu(ctx),
        });

        this.undoStack = [];
        this.redoStack = [];
        this.portPickerEl = null;
        this.simSpeed = 1;
        this.deviceFilter = '';
        this.pduScenarios = [];

        this.canvas.svg.addEventListener('keydown', (evt) => this.handleCanvasKeydown(evt));

        this.renderToolbar();
        this.renderInspector();
        this.renderSimPanel();
        this.cablePanelEl.firstChild?.refresh();
    }

    /**
     * Save a topology snapshot to the Undo stack before mutating state.
     */
    pushUndo() {
        if (!this.sim) {
            return;
        }
        this.undoStack.push(JSON.stringify(this.sim.toJSON()));
        if (this.undoStack.length > 30) {
            this.undoStack.shift();
        }
        this.redoStack = [];
    }

    /**
     * Undo the last topology change.
     */
    undo() {
        if (!this.undoStack.length || !this.sim) {
            return;
        }
        this.redoStack.push(JSON.stringify(this.sim.toJSON()));
        const prev = JSON.parse(this.undoStack.pop());
        this.loadTopology(prev);
        this.notifyChange();
        this.setStatus(str('ui_undo_applied'));
    }

    /**
     * Redo a previously undone topology change.
     */
    redo() {
        if (!this.redoStack.length || !this.sim) {
            return;
        }
        this.undoStack.push(JSON.stringify(this.sim.toJSON()));
        const next = JSON.parse(this.redoStack.pop());
        this.loadTopology(next);
        this.notifyChange();
        this.setStatus(str('ui_redo_applied'));
    }

    /**
     * Keyboard shortcuts and accessibility navigation on the topology canvas.
     *
     * @param {KeyboardEvent} evt
     */
    handleCanvasKeydown(evt) {
        if ((evt.ctrlKey || evt.metaKey) && evt.key.toLowerCase() === 'z') {
            evt.preventDefault();
            this.undo();
            return;
        }
        if ((evt.ctrlKey || evt.metaKey) && evt.key.toLowerCase() === 'y') {
            evt.preventDefault();
            this.redo();
            return;
        }
        if (evt.key === 'Escape') {
            this.activeTool = 'select';
            this.pendingSourceId = null;
            this.canvas.pendingSourceId = null;
            this.closePortPicker();
            this.renderToolbar();
            return;
        }
        if (!this.selectedDeviceId || this.options.readOnly || !this.sim) {
            return;
        }
        const dev = this.sim.getDevice(this.selectedDeviceId);
        if (!dev || dev.locked) {
            return;
        }
        const step = evt.shiftKey ? 20 : 8;
        if (evt.key === 'ArrowLeft') {
            evt.preventDefault();
            dev.x -= step;
            this.canvas.render(this.sim);
            this.notifyChange();
        } else if (evt.key === 'ArrowRight') {
            evt.preventDefault();
            dev.x += step;
            this.canvas.render(this.sim);
            this.notifyChange();
        } else if (evt.key === 'ArrowUp') {
            evt.preventDefault();
            dev.y -= step;
            this.canvas.render(this.sim);
            this.notifyChange();
        } else if (evt.key === 'ArrowDown') {
            evt.preventDefault();
            dev.y += step;
            this.canvas.render(this.sim);
            this.notifyChange();
        } else if (evt.key === 'Delete' || evt.key === 'Backspace') {
            evt.preventDefault();
            this.pushUndo();
            this.sim.removeDevice(dev.id);
            this.sim.converge();
            this.selectedDeviceId = null;
            this.canvas.selectedDeviceId = null;
            this.canvas.render(this.sim);
            this.renderInspector();
            this.notifyChange();
            this.setStatus(str('ui_removed', {hostname: dev.hostname}));
        }
    }

    /**
     * Load a `netlab/v1` topology JSON into the simulator and converge STP/OSPF.
     *
     * @param {object} topologyJson
     */
    loadTopology(topologyJson) {
        this.stopPlayback();
        this.sim = NetworkSimulator.fromJSON(topologyJson);
        this.sim.enforceLocks = !this.options.authoring;
        this.sim.converge();
        this.iosSessions.clear();
        this.hostSessions.clear();
        this.terminalLogs.clear();
        this.selectedDeviceId = null;
        this.pendingSourceId = null;
        this.playbackEvents = [];
        this.playbackIndex = 0;

        this.canvas.selectedDeviceId = null;
        this.canvas.pendingSourceId = null;
        this.canvas.render(this.sim);
        if (this.sim.settings.hideCalculator) {
            this.calcPanelEl.classList.add('is-hidden');
        }
        this.renderToolbar();
        this.renderInspector();
        this.renderSimPanel();
    }

    /**
     * Export the current topology as `netlab/v1` JSON.
     *
     * @returns {object}
     */
    getTopologyJSON() {
        return this.sim ? this.sim.toJSON() : null;
    }

    /**
     * Update status bar text.
     *
     * @param {string} msg
     */
    setStatus(msg) {
        this.statusBannerEl.textContent = msg;
    }

    /**
     * Notify external listener (e.g. TinyMCE editor or qtype_netlab hidden input) on state change.
     */
    notifyChange() {
        if (this.options.onChange && this.sim) {
            this.options.onChange(this.sim.toJSON());
        }
    }

    /**
     * Render the top toolbar controls.
     */
    renderToolbar() {
        this.toolbarEl.textContent = '';

        // Preset selector.
        if (this.options.showPresets) {
            const select = el('select', {
                className: 'netlab-select',
                attrs: {'aria-label': str('ui_load_topology_preset')},
                on: {
                    change: (evt) => {
                        const key = evt.target.value;
                        if (NETLAB_PRESETS[key]) {
                            this.options.preset = key;
                            this.loadTopology(NETLAB_PRESETS[key].topology);
                            this.setStatus(getPresetDescription(key));
                            this.notifyChange();
                        }
                    },
                },
            });
            for (const group of groupedPresets(Object.keys(NETLAB_PRESETS))) {
                const box = el('optgroup', {attrs: {label: str(group.key)}});
                for (const key of group.presets) {
                    const opt = el('option', {text: getPresetTitle(key), attrs: {value: key}});
                    if (key === (this.options.preset || 'router_on_a_stick')) {
                        opt.selected = true;
                    }
                    box.appendChild(opt);
                }
                select.appendChild(box);
            }
            this.toolbarEl.appendChild(select);
        }

        const addToolBtn = (toolId, label, title) => {
            const btn = el('button', {
                className: `netlab-btn${this.activeTool === toolId ? ' is-active' : ''}`,
                text: label,
                attrs: {type: 'button', title: title || label},
                on: {
                    click: () => {
                        this.activeTool = toolId;
                        this.pendingSourceId = null;
                        this.canvas.pendingSourceId = null;
                        if (this.sim) {
                            this.canvas.render(this.sim);
                        }
                        this.renderToolbar();
                        if (toolId === 'pdu:icmp') {
                            this.setStatus(str('ui_ping_pdu_icmp_ipv6_click'));
                        } else if (toolId === 'pdu:http') {
                            this.setStatus(str('ui_http_pdu_tcp_80_click'));
                        } else if (toolId === 'pdu:dhcp') {
                            this.setStatus(str('ui_dhcp_request_click_any_client'));
                        } else if (toolId.startsWith('cable:')) {
                            this.setStatus(str('ui_cable_tool_click_first_device'));
                        } else if (toolId.startsWith('add:')) {
                            this.setStatus(str('ui_click_anywhere_on_the_canvas'));
                        } else if (toolId === 'delete') {
                            this.setStatus(str('ui_delete_tool_click_a_device'));
                        } else {
                            this.setStatus(str('ui_select_tool_click_a_device'));
                        }
                    },
                },
            });
            this.toolbarEl.appendChild(btn);
        };

        addToolBtn('select', str('ui_select'), str('ui_select_and_inspect_devices'));
        addToolBtn('pdu:icmp', str('ui_ping_pdu'), str('ui_send_icmp_icmpv6_ping_between'));
        addToolBtn('pdu:http', str('ui_http_pdu'), str('ui_send_tcp_http_get_from'));
        addToolBtn('pdu:dhcp', str('ui_dhcp'), str('ui_click_a_pc_to_request'));

        if (!this.options.readOnly) {
            addToolBtn('add:pc', '+ PC', str('ui_add_pc_to_canvas'));
            addToolBtn('add:laptop', str('ui_laptop'), str('ui_add_wireless_laptop_to_canvas'));
            addToolBtn('add:smartphone', str('ui_phone'), str('ui_add_smartphone_to_canvas'));
            addToolBtn('add:ipphone', str('ui_ip_phone'), str('ui_add_ip_phone_to_canvas'));
            addToolBtn('add:homegw', str('ui_homegw'), str('ui_add_homegw_to_canvas'));
            addToolBtn('add:printer', str('ui_printer'), str('ui_add_printer_to_canvas'));
            addToolBtn('add:wlc', str('ui_wlc'), str('ui_add_wlc_to_canvas'));
            addToolBtn('add:switch', str('ui_switch'), str('ui_add_l2_switch_to_canvas'));
            addToolBtn('add:l3switch', '+ L3 Sw', str('ui_add_l3_switch_to_canvas'));
            addToolBtn('add:hub', str('ui_hub'), str('ui_add_hub_to_canvas'));
            addToolBtn('add:router', str('ui_router'), str('ui_add_router_to_canvas'));
            addToolBtn('add:ap', '+ Wi-Fi AP', str('ui_add_wireless_access_point_to'));
            addToolBtn('add:sniffer', str('ui_sniffer'), str('ui_add_inline_packet_sniffer_tap'));
            addToolBtn('add:server', str('ui_server'), str('ui_add_server_to_canvas'));
            addToolBtn('add:cloud', str('ui_cloud'), str('ui_add_wan_cloud_to_canvas'));
            addToolBtn('add:hypervisor', '+ Hypervisor', str('ui_add_hypervisor_to_canvas'));
            addToolBtn('add:firewall', '+ Firewall', str('ui_add_firewall_to_canvas'));
            addToolBtn('add:attacker', str('ui_attacker'), str('ui_add_attacker_to_canvas'));
            addToolBtn('add:note', str('ui_note'), str('ui_place_a_text_note_on'));
            addToolBtn('cable:straight', str('ui_straight'), str('ui_connect_with_straight_through_cable'));
            addToolBtn('cable:crossover', str('ui_cross'), str('ui_connect_with_crossover_cable'));
            addToolBtn('cable:fiber', str('ui_fiber'), str('ui_connect_with_fiber_optic_cable'));
            addToolBtn('cable:serial', 'Serial', str('ui_connect_with_serial_cable'));
            addToolBtn('delete', str('ui_delete'), str('ui_delete_device_cable_or_note'));

            this.toolbarEl.appendChild(el('button', {
                className: 'netlab-btn',
                text: str('ui_undo'),
                attrs: {type: 'button', title: str('ui_undo_last_change_ctrl_z')},
                on: {click: () => this.undo()},
            }));
            this.toolbarEl.appendChild(el('button', {
                className: 'netlab-btn',
                text: str('ui_redo'),
                attrs: {type: 'button', title: str('ui_redo_change_ctrl_y')},
                on: {click: () => this.redo()},
            }));
        }

        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: str('ui_zoom'),
            attrs: {type: 'button', title: str('ui_zoom_in')},
            on: {click: () => this.canvas.zoom(0.85)},
        }));
        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: str('ui_zoom_2'),
            attrs: {type: 'button', title: str('ui_zoom_out')},
            on: {click: () => this.canvas.zoom(1.18)},
        }));
        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: '100%',
            attrs: {type: 'button', title: str('ui_reset_zoom_and_pan')},
            on: {click: () => this.canvas.resetView()},
        }));

        if (!this.sim?.settings.hideCalculator) {
            this.toolbarEl.appendChild(el('button', {
                className: 'netlab-btn',
                text: str('ui_calc'),
                attrs: {type: 'button', title: str('ui_calc_open')},
                on: {click: () => this.toggleCalculator()},
            }));
        }

        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: str('ui_cables'),
            attrs: {type: 'button', title: str('ui_cable_title')},
            on: {click: () => this.toggleCables()},
        }));

        // Realtime vs Simulation Mode toggle.
        const modeBtn = el('button', {
            className: `netlab-btn netlab-btn-mode${this.simMode === 'simulation' ? ' is-sim' : ''}`,
            text: this.simMode === 'simulation' ? str('ui_simulation_mode') : str('ui_realtime_mode'),
            attrs: {type: 'button', title: str('ui_toggle_realtime_vs_step_by')},
            on: {
                click: () => {
                    this.simMode = this.simMode === 'realtime' ? 'simulation' : 'realtime';
                    this.simPanelEl.classList.toggle('is-hidden', this.simMode !== 'simulation');
                    this.renderToolbar();
                    this.renderSimPanel();
                },
            },
        });
        this.toolbarEl.appendChild(modeBtn);

        const convergeBtn = el('button', {
            className: 'netlab-btn',
            text: str('ui_converge'),
            attrs: {type: 'button', title: str('ui_re_run_wireless_stp_ospfv2')},
            on: {
                click: () => {
                    this.sim.converge();
                    this.canvas.render(this.sim);
                    this.setStatus(str('ui_wireless_stp_ospfv2_and_hsrp'));
                },
            },
        });
        this.toolbarEl.appendChild(convergeBtn);

        const exportBtn = el('button', {
            className: 'netlab-btn',
            text: str('ui_json'),
            attrs: {type: 'button', title: str('ui_download_topology_as_netlab_v1')},
            on: {
                click: () => {
                    const blob = new Blob([JSON.stringify(this.getTopologyJSON(), null, 2)], {type: 'application/json'});
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'netlab-topology.json';
                    a.click();
                    URL.revokeObjectURL(url);
                },
            },
        });
        this.toolbarEl.appendChild(exportBtn);

        if (!this.options.readOnly) {
            const fileInput = el('input', {
                attrs: {type: 'file', accept: '.json,application/json', style: 'display:none'},
                on: {
                    change: (evt) => {
                        const file = evt.target.files?.[0];
                        if (!file) {
                            return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                            try {
                                const parsed = JSON.parse(String(reader.result || ''));
                                if (parsed && Array.isArray(parsed.devices)) {
                                    this.pushUndo();
                                    this.loadTopology(parsed);
                                    this.notifyChange();
                                    this.setStatus(str('ui_imported_topology_devices', {devices: parsed.devices.length}));
                                } else {
                                    this.setStatus(str('ui_invalid_netlab_json_file'));
                                }
                            } catch (e) {
                                this.setStatus(str('ui_failed_to_parse_json_file'));
                            }
                        };
                        reader.readAsText(file);
                        fileInput.value = '';
                    },
                },
            });
            this.toolbarEl.appendChild(fileInput);
            this.toolbarEl.appendChild(el('button', {
                className: 'netlab-btn',
                text: str('ui_import_json'),
                attrs: {type: 'button', title: str('ui_import_a_netlab_v1_topology')},
                on: {click: () => fileInput.click()},
            }));
        }

        const svgBtn = el('button', {
            className: 'netlab-btn',
            text: str('ui_svg'),
            attrs: {type: 'button', title: str('ui_download_topology_diagram_as_svg')},
            on: {
                click: () => {
                    const svgNode = this.canvasWrapEl.querySelector('svg');
                    if (!svgNode) {
                        return;
                    }
                    const blob = new Blob([svgNode.outerHTML], {type: 'image/svg+xml'});
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'netlab-topology.svg';
                    a.click();
                    URL.revokeObjectURL(url);
                },
            },
        });
        this.toolbarEl.appendChild(svgBtn);
        // Full screen: made once, so a redraw of the toolbar keeps its state.
        if (!this.fullscreenBtn) {
            this.fullscreenBtn = fullscreenButton({root: this.root, label: str('ui_fullscreen'),
                exitLabel: str('ui_exitfullscreen'), className: 'netlab-btn'});
        }
        if (!this.themeBtn) {
            this.themeBtn = themeButton({root: this.root, label: str('ui_toggletheme'),
                names: {'vs': str('ui_theme_light'), 'vs-dark': str('ui_theme_dark'), 'hc-black': str('ui_theme_contrast')},
                className: 'netlab-btn'});
        }
        this.toolbarEl.appendChild(this.themeBtn);
        this.toolbarEl.appendChild(this.fullscreenBtn);
    }

    /**
     * Show or hide the subnet calculator.
     */
    toggleCalculator() {
        if (!this.calcPanelEl.firstChild) {
            this.calcPanelEl.appendChild(buildSubnetPanel(() => this.toggleCalculator()));
            this.calcPanelEl.classList.remove('is-hidden');
            return;
        }
        this.calcPanelEl.classList.toggle('is-hidden');
    }

    /**
     * Show or hide the cable panel.
     */
    toggleCables() {
        if (this.cablePanelEl.firstChild) {
            this.cablePanelEl.textContent = '';
            this.cablePanelEl.classList.add('is-hidden');
            return;
        }
        this.cablePanelEl.appendChild(buildCablePanel({
            sim: () => this.sim,
            readOnly: this.options.readOnly,
            beforeChange: () => this.pushUndo(),
            afterChange: () => {
                this.sim.converge();
                this.canvas.render(this.sim);
                this.notifyChange();
            },
            close: () => this.toggleCables(),
        }));
        this.cablePanelEl.classList.remove('is-hidden');
    }

    /**
     * Handle clicking empty canvas (places new device if an `add:*` tool is active).
     *
     * @param {{x: number, y: number}} pt
     */
    handleCanvasClick(pt) {
        if (!this.activeTool.startsWith('add:')) {
            return;
        }
        const type = this.activeTool.split(':')[1];
        if (type === 'note') {
            this.pushUndo();
            this.sim.notes.push({
                id: `N${Date.now()}`,
                x: Math.round(pt.x),
                y: Math.round(pt.y),
                text: str('ui_note_2', {notes: this.sim.notes.length + 1}),
            });
            this.canvas.render(this.sim);
            this.notifyChange();
            this.setStatus(str('ui_added_canvas_note'));
            this.activeTool = 'select';
            this.renderToolbar();
            return;
        }
        this.pushUndo();
        if (type === 'homegw') {
            const parts = addHomeGateway(this.sim, Math.round(pt.x), Math.round(pt.y));
            this.activeTool = 'select';
            this.selectedDeviceId = parts.router.id;
            this.canvas.selectedDeviceId = parts.router.id;
            this.sim.converge();
            this.canvas.render(this.sim);
            this.renderToolbar();
            this.renderInspector();
            this.notifyChange();
            this.setStatus(str('ui_added', {id: parts.router.id, type}));
            return;
        }
        const prefixMap = {
            pc: 'PC', laptop: 'LAP', smartphone: 'PHN', ipphone: 'IPP', wlc: 'WLC', printer: 'PRN', switch: 'SW', router: 'R',
            server: 'SRV', l3switch: 'L3SW', hub: 'HUB', ap: 'AP', sniffer: 'SNF', cloud: 'CLD',
            hypervisor: 'HV', firewall: 'FW', attacker: 'ATT',
        };
        const pref = prefixMap[type] || 'DEV';
        let num = 1;
        while (this.sim.getDevice(`${pref}${num}`)) {
            num++;
        }
        const id = `${pref}${num}`;
        this.sim.addDevice({id, hostname: id, type, x: Math.round(pt.x), y: Math.round(pt.y)});
        this.activeTool = 'select';
        this.selectedDeviceId = id;
        this.canvas.selectedDeviceId = id;
        this.canvas.render(this.sim);
        this.renderToolbar();
        this.renderInspector();
        this.notifyChange();
        this.setStatus(str('ui_added', {id, type}));
    }

    /**
     * Close the right-click menu.
     */
    hideContextMenu() {
        if (this.contextMenuEl) {
            this.contextMenuEl.remove();
            this.contextMenuEl = null;
        }
    }

    /**
     * Build the entries of the right-click menu of a device.
     *
     * @param {object} dev
     * @param {Function} done re-render after a change
     * @returns {Array<{label: string, run: Function, danger: ?boolean}>}
     */
    deviceContextItems(dev, done) {
        const open = (tab) => {
            this.selectedDeviceId = dev.id;
            this.canvas.selectedDeviceId = dev.id;
            this.inspectorTab = tab;
            this.canvas.render(this.sim);
            this.renderInspector();
        };
        const items = [{label: str('ui_ctx_config'), run: () => open('config')}];
        items.push(dev.isHost() || dev.type === 'hypervisor'
            ? {label: str('ui_ctx_desktop'), run: () => open('desktop')}
            : {label: str('ui_ctx_cli'), run: () => open('cli')});
        if (DEVICE_MODELS[dev.type]) {
            items.push({label: str('ui_ctx_physical'), run: () => open('physical')});
        }
        if (this.options.readOnly) {
            return items;
        }
        items.push({
            label: dev.poweredOn ? str('ui_ctx_power_off') : str('ui_ctx_power_on'),
            run: () => {
                dev.poweredOn = !dev.poweredOn;
                this.sim.converge();
                done();
                this.setStatus(str('ui_powered_converged_stp_ospf_hsrp', {hostname: dev.hostname, state: dev.poweredOn ? 'ON' : 'OFF'}));
            },
        });
        if (this.options.authoring) {
            items.push({
                label: dev.locked ? str('ui_ctx_unlock_device') : str('ui_ctx_lock_device'),
                run: () => {
                    this.pushUndo();
                    dev.locked = !dev.locked;
                    done();
                    this.notifyChange();
                },
            });
        }
        if (!dev.locked) {
            items.push({
                label: str('ui_ctx_delete_device'),
                danger: true,
                run: () => {
                    this.pushUndo();
                    this.sim.removeDevice(dev.id);
                    this.sim.converge();
                    if (this.selectedDeviceId === dev.id) {
                        this.selectedDeviceId = null;
                        this.canvas.selectedDeviceId = null;
                    }
                    done();
                    this.setStatus(str('ui_removed', {hostname: dev.hostname}));
                },
            });
        }
        return items;
    }

    /**
     * Build the entries of the right-click menu for a cable, a note or the empty canvas.
     *
     * @param {{kind: string, id: string, pt: ?{x: number, y: number}}} ctx
     * @param {Function} done re-render after a change
     * @returns {Array<{label: string, run: Function, danger: ?boolean}>}
     */
    otherContextItems(ctx, done) {
        if (this.options.readOnly) {
            return [];
        }
        if (ctx.kind === 'link') {
            const link = this.sim.links.get(ctx.id);
            if (!link) {
                return [];
            }
            const lock = this.options.authoring ? [{
                label: link.locked ? str('ui_ctx_unlock_cable') : str('ui_ctx_lock_cable'),
                run: () => {
                    this.pushUndo();
                    link.locked = !link.locked;
                    done();
                    this.notifyChange();
                },
            }] : [];
            if (link.locked) {
                return lock;
            }
            return [...lock, {
                label: str('ui_ctx_delete_cable'),
                danger: true,
                run: () => {
                    this.pushUndo();
                    this.sim.disconnect(ctx.id);
                    this.sim.converge();
                    done();
                    this.setStatus(str('ui_disconnected_cable', {linkId: ctx.id}));
                },
            }];
        }
        if (ctx.kind === 'note') {
            return [{
                label: str('ui_ctx_delete_note'),
                danger: true,
                run: () => {
                    this.pushUndo();
                    this.sim.notes = this.sim.notes.filter((n) => n.id !== ctx.id);
                    done();
                    this.setStatus(str('ui_removed_canvas_note'));
                },
            }];
        }
        if (ctx.kind === 'canvas' && ctx.pt) {
            return [{
                label: str('ui_ctx_add_note'),
                run: () => {
                    this.activeTool = 'add:note';
                    this.handleCanvasClick(ctx.pt);
                },
            }];
        }
        return [];
    }

    /**
     * Show the right-click menu of a device, cable, note or the empty canvas.
     *
     * @param {{kind: string, id: string, pt: ?{x: number, y: number}, clientX: number, clientY: number}} ctx
     */
    showContextMenu(ctx) {
        this.hideContextMenu();
        const done = () => {
            this.canvas.render(this.sim);
            this.renderInspector();
            this.notifyChange();
        };
        let items = [];
        if (ctx.kind === 'device') {
            const dev = this.sim.getDevice(ctx.id);
            items = dev ? this.deviceContextItems(dev, done) : [];
        } else {
            items = this.otherContextItems(ctx, done);
        }
        if (items.length === 0) {
            return;
        }
        const menu = el('div', {className: 'netlab-context-menu', attrs: {role: 'menu'}},
            items.map((it) => el('button', {
                className: `netlab-context-item${it.danger ? ' is-danger' : ''}`,
                text: it.label,
                attrs: {type: 'button', role: 'menuitem'},
                on: {
                    click: () => {
                        this.hideContextMenu();
                        it.run();
                    },
                },
            })));
        const rect = this.root.getBoundingClientRect();
        menu.style.left = `${Math.max(0, ctx.clientX - rect.left)}px`;
        menu.style.top = `${Math.max(0, ctx.clientY - rect.top)}px`;
        this.root.appendChild(menu);
        this.contextMenuEl = menu;
        menu.querySelector('button')?.focus();
        const close = (evt) => {
            if (evt.type === 'keydown' && evt.key !== 'Escape') {
                return;
            }
            if (evt.type === 'pointerdown' && menu.contains(evt.target)) {
                return;
            }
            this.hideContextMenu();
            document.removeEventListener('pointerdown', close, true);
            document.removeEventListener('keydown', close, true);
        };
        document.addEventListener('pointerdown', close, true);
        document.addEventListener('keydown', close, true);
    }

    /**
     * Handle clicking a canvas note (deletes when delete tool is active).
     *
     * @param {string} noteId
     */
    handleNoteClick(noteId) {
        if (this.activeTool !== 'delete' || this.options.readOnly) {
            return;
        }
        this.pushUndo();
        this.sim.notes = this.sim.notes.filter((n) => n.id !== noteId);
        this.canvas.render(this.sim);
        this.notifyChange();
        this.setStatus(str('ui_removed_canvas_note'));
    }

    /**
     * Handle clicking a link (deletes link if delete tool is active).
     *
     * @param {string} linkId
     */
    handleLinkClick(linkId) {
        if (this.activeTool !== 'delete') {
            return;
        }
        const link = this.sim.links.get(linkId);
        if (!link || link.locked) {
            return;
        }
        this.sim.disconnect(linkId);
        this.sim.converge();
        this.canvas.render(this.sim);
        this.notifyChange();
        this.setStatus(str('ui_disconnected_cable', {linkId}));
    }

    /**
     * Handle clicking a device on the SVG canvas according to the active tool.
     *
     * @param {string} deviceId
     */
    handleDeviceClick(deviceId) {
        const dev = this.sim.getDevice(deviceId);
        if (!dev) {
            return;
        }

        if (this.activeTool === 'delete') {
            if (dev.locked) {
                this.setStatus(str('ui_device_is_locked', {hostname: dev.hostname}));
                return;
            }
            this.sim.removeDevice(deviceId);
            this.sim.converge();
            if (this.selectedDeviceId === deviceId) {
                this.selectedDeviceId = null;
                this.canvas.selectedDeviceId = null;
            }
            this.canvas.render(this.sim);
            this.renderInspector();
            this.notifyChange();
            this.setStatus(str('ui_removed', {hostname: dev.hostname}));
            return;
        }

        if (this.activeTool.startsWith('cable:')) {
            const cable = this.activeTool.split(':')[1];
            if (!this.pendingSourceId) {
                this.pendingSourceId = deviceId;
                this.canvas.pendingSourceId = deviceId;
                this.canvas.render(this.sim);
                this.setStatus(str('ui_select_destination_device_to_connect', {hostname: dev.hostname, cable}));
                return;
            }
            if (this.pendingSourceId === deviceId) {
                this.pendingSourceId = null;
                this.canvas.pendingSourceId = null;
                this.canvas.render(this.sim);
                return;
            }
            const srcDev = this.sim.getDevice(this.pendingSourceId);
            this.pendingSourceId = null;
            this.canvas.pendingSourceId = null;
            this.openPortPicker(srcDev, dev, cable);
            return;
        }

        if (this.activeTool === 'pdu:dhcp') {
            this.sim.clearTrace();
            const dhcpRes = this.sim.requestDhcp(deviceId);
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            this.canvas.render(this.sim);
            this.notifyChange();
            this.setStatus(dhcpRes.success
                ? str('ui_dhcp_lease_on_gw', {hostname: dev.hostname, ip: dhcpRes.lease.ip, prefix: dhcpRes.lease.prefix, defaultRouter: dhcpRes.lease.defaultRouter || '-'})
                : str('ui_dhcp_failed_on_no_dhcp', {hostname: dev.hostname}));
            if (this.simMode === 'simulation') {
                this.renderSimPanel();
                this.playSimulation();
            }
            return;
        }

        if (this.activeTool === 'pdu:icmp' || this.activeTool === 'pdu:http') {
            const proto = this.activeTool.split(':')[1];
            if (!this.pendingSourceId) {
                this.pendingSourceId = deviceId;
                this.canvas.pendingSourceId = deviceId;
                this.canvas.render(this.sim);
                this.setStatus(str('ui_source_now_click_destination_device', {proto: proto.toUpperCase(), hostname: dev.hostname}));
                return;
            }
            const srcId = this.pendingSourceId;
            this.pendingSourceId = null;
            this.canvas.pendingSourceId = null;
            this.canvas.render(this.sim);
            this.sendSimplePdu(srcId, deviceId, proto);
            return;
        }

        // Default: Select device and open inspector.
        this.selectedDeviceId = deviceId;
        this.canvas.selectedDeviceId = deviceId;
        const hasDesktop = dev.isHost() || dev.type === 'hypervisor';
        if (hasDesktop && this.inspectorTab === 'cli') {
            this.inspectorTab = 'desktop';
        } else if (!hasDesktop && this.inspectorTab === 'desktop') {
            this.inspectorTab = 'cli';
        }
        this.canvas.render(this.sim);
        this.renderInspector();
    }

    /**
     * Send a PDU (ICMP, IPv6 ICMPv6, or HTTP over TCP) from `srcId` to `dstId`.
     *
     * @param {string} srcId
     * @param {string} dstId
     * @param {string} [proto='icmp']
     */
    sendSimplePdu(srcId, dstId, proto = 'icmp') {
        const src = this.sim.getDevice(srcId);
        const dst = this.sim.getDevice(dstId);
        if (!src || !dst) {
            return;
        }
        const dstIfaces = Array.from(dst.interfaces.values());
        const dstV4 = dstIfaces.find((i) => i.ip);
        const dstV6 = dstIfaces.find((i) => i.ipv6);

        this.sim.clearTrace();

        if (proto === 'http') {
            if (!dstV4) {
                this.setStatus(str('ui_destination_has_no_ipv4_address', {hostname: dst.hostname}));
                return;
            }
            const httpRes = this.sim.httpGet(srcId, dstV4.ip, '/');
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            if (httpRes.success) {
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'HTTP', status: 'Successful', detail: str('ui_http', {status: httpRes.status})});
                this.setStatus(str('ui_http_ok', {status: httpRes.status, hostname: src.hostname, hostname2: dst.hostname, ip: dstV4.ip}));
            } else {
                const lastDrop = [...this.sim.trace].reverse().find((t) => t.action === 'drop');
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'HTTP', status: 'Failed', detail: lastDrop?.reason || String(httpRes.status)});
                this.setStatus(str('ui_http_failed', {hostname: src.hostname, hostname2: dst.hostname, status: lastDrop?.reason || httpRes.error || httpRes.status}));
            }
        } else if (!dstV4 && dstV6) {
            const res6 = this.sim.ping6(srcId, dstV6.ipv6, {count: 1});
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'ICMPv6', status: res6.success ? 'Successful' : 'Failed', detail: dstV6.ipv6});
            this.setStatus(res6.success
                ? str('ui_ipv6_successful_rtt_ms_hoplimit', {hostname: src.hostname, hostname2: dst.hostname, ipv6: dstV6.ipv6, rttMs: res6.replies[0].rttMs, ttl: res6.replies[0].ttl})
                : str('ui_ipv6_failed', {hostname: src.hostname, hostname2: dst.hostname, ipv6: dstV6.ipv6}));
        } else if (dstV4) {
            const res = this.sim.ping(srcId, dstV4.ip, {count: 1});
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            if (res.success) {
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'ICMP', status: 'Successful', detail: str('ui_rtt_ms', {rttMs: res.replies[0].rttMs})});
                this.setStatus(str('ui_successful_rtt_ms_ttl', {hostname: src.hostname, hostname2: dst.hostname, ip: dstV4.ip, rttMs: res.replies[0].rttMs, ttl: res.replies[0].ttl}));
            } else {
                const lastDrop = [...this.sim.trace].reverse().find((t) => t.action === 'drop');
                const reason = lastDrop?.reason ? ` (${lastDrop.reason})` : '';
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'ICMP', status: 'Failed', detail: lastDrop?.reason || 'Timeout'});
                this.setStatus(str('ui_failed', {hostname: src.hostname, hostname2: dst.hostname, ip: dstV4.ip, reason}));
            }
        } else {
            this.setStatus(str('ui_destination_has_no_ipv4_or', {hostname: dst.hostname}));
            return;
        }

        if (this.simMode === 'simulation') {
            this.renderSimPanel();
            this.playSimulation();
        } else {
            const firstTx = this.playbackEvents.find((e) => e.action === 'transmit');
            if (firstTx) {
                this.canvas.animatePacket(firstTx.deviceId, firstTx.toDeviceId, firstTx.protocol, 350);
            }
        }
    }

    /**
     * Close the inline port-picker overlay if open.
     */
    closePortPicker() {
        if (this.portPickerEl && this.portPickerEl.parentNode) {
            this.portPickerEl.parentNode.removeChild(this.portPickerEl);
        }
        this.portPickerEl = null;
    }

    /**
     * Open a Cisco Packet Tracer-style port-picker overlay to choose exact ports on both devices.
     *
     * @param {object} srcDev
     * @param {object} dstDev
     * @param {string} cable
     */
    openPortPicker(srcDev, dstDev, cable) {
        this.closePortPicker();
        let mediaNeeded = 'copper';
        if (cable === CABLE_TYPES.SERIAL) {
            mediaNeeded = 'serial';
        } else if (cable === CABLE_TYPES.FIBER) {
            mediaNeeded = 'fiber';
        }
        const listPorts = (d) => Array.from(d.interfaces.values())
            .filter((i) => !i.isSvi && !i.parentInterface && !i.isTunnel && !i.name.startsWith('Virtual')
                && (cable === CABLE_TYPES.FIBER ? (i.media === 'fiber' || i.media === 'copper') : i.media === mediaNeeded));

        const srcPorts = listPorts(srcDev);
        const dstPorts = listPorts(dstDev);
        const firstFreeSrc = srcPorts.find((i) => !i.linkId);
        const firstFreeDst = dstPorts.find((i) => !i.linkId);

        if (!firstFreeSrc || !firstFreeDst) {
            this.setStatus(str('ui_no_free_port_available_on', {mediaNeeded, hostname: srcDev.hostname, hostname2: dstDev.hostname}));
            this.canvas.render(this.sim);
            return;
        }

        const buildSelect = (ports, preselect) => {
            const sel = el('select', {className: 'netlab-select'});
            for (const p of ports) {
                const opt = el('option', {
                    text: `${p.name}${p.linkId ? ' (in use)' : ''}`,
                    attrs: {value: p.name, ...(p.linkId ? {disabled: 'disabled'} : {})},
                });
                if (p.name === preselect.name) {
                    opt.selected = true;
                }
                sel.appendChild(opt);
            }
            return sel;
        };

        const srcSel = buildSelect(srcPorts, firstFreeSrc);
        const dstSel = buildSelect(dstPorts, firstFreeDst);

        const connectBtn = el('button', {
            className: 'netlab-btn is-active',
            text: str('ui_connect'),
            attrs: {type: 'button'},
            on: {
                click: () => {
                    this.pushUndo();
                    this.sim.connect(srcDev.id, srcSel.value, dstDev.id, dstSel.value, cable);
                    this.sim.converge();
                    this.closePortPicker();
                    this.canvas.render(this.sim);
                    this.notifyChange();
                    this.setStatus(str('ui_connected', {hostname: srcDev.hostname, value: shortPortLabel(srcSel.value), hostname2: dstDev.hostname, value2: shortPortLabel(dstSel.value)}));
                },
            },
        });
        const cancelBtn = el('button', {
            className: 'netlab-btn',
            text: str('ui_cancel'),
            attrs: {type: 'button'},
            on: {click: () => this.closePortPicker()},
        });

        this.portPickerEl = el('div', {
            className: 'netlab-port-picker',
            attrs: {
                role: 'dialog',
                'aria-label': str('ui_select_ports_to_connect'),
                style: 'position:relative;padding:8px 10px;margin:4px 0;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;',
            },
        }, [
            el('strong', {text: str('ui_cable', {cable})}),
            el('span', {text: `${srcDev.hostname}:`}),
            srcSel,
            el('span', {text: `${dstDev.hostname}:`}),
            dstSel,
            connectBtn,
            cancelBtn,
        ]);
        this.statusBannerEl.parentNode.insertBefore(this.portPickerEl, this.statusBannerEl.nextSibling);
    }

    /**
     * Render the right-hand Device Inspector panel (Physical / Config / CLI / Desktop tabs).
     */
    renderInspector() {
        this.inspectorEl.textContent = '';
        if (!this.selectedDeviceId || !this.sim) {
            this.inspectorEl.appendChild(el('div', {
                className: 'netlab-empty-inspector',
                text: str('ui_click_a_device_on_the'),
            }));
            return;
        }
        const dev = this.sim.getDevice(this.selectedDeviceId);
        if (!dev) {
            return;
        }

        // Header with Power ON/OFF toggle (great for STP / OSPF / HSRP failover demos!).
        const powerBtn = el('button', {
            className: `netlab-btn-sm ${dev.poweredOn ? 'netlab-badge is-up' : 'netlab-badge is-down'}`,
            text: dev.poweredOn ? 'ON' : 'OFF',
            attrs: {type: 'button', title: str('ui_toggle_device_power_test_failover')},
            on: {
                click: () => {
                    dev.poweredOn = !dev.poweredOn;
                    this.sim.converge();
                    this.canvas.render(this.sim);
                    this.renderInspector();
                    this.notifyChange();
                    this.setStatus(str('ui_powered_converged_stp_ospf_hsrp', {hostname: dev.hostname, state: dev.poweredOn ? 'ON' : 'OFF'}));
                },
            },
        });
        const header = el('div', {className: 'netlab-inspector-header'}, [
            el('strong', {text: `${dev.hostname} (${dev.type.toUpperCase()})`}),
            el('div', {className: 'netlab-row-flex'}, [
                powerBtn,
                el('button', {
                    className: 'netlab-btn-sm',
                    text: '✕',
                    attrs: {type: 'button', 'aria-label': str('ui_close_inspector')},
                    on: {
                        click: () => {
                            this.selectedDeviceId = null;
                            this.canvas.selectedDeviceId = null;
                            this.canvas.render(this.sim);
                            this.renderInspector();
                        },
                    },
                }),
            ]),
        ]);

        // Tabs.
        const hasServices = dev.type === 'server' || dev.type === 'router';
        if (this.inspectorTab === 'services' && !hasServices) {
            this.inspectorTab = 'config';
        }
        const tabs = [
            ...(DEVICE_MODELS[dev.type] ? [{id: 'physical', label: str('ui_physical')}] : []),
            {id: 'config', label: str('ui_config')},
            ...(dev.isHost() || dev.type === 'hypervisor'
                ? [{id: 'desktop', label: str('ui_desktop')}] : [{id: 'cli', label: 'CLI'}]),
            ...(hasServices ? [{id: 'services', label: str('ui_services')}] : []),
        ];
        const tabBar = el('div', {className: 'netlab-tabs'}, tabs.map((t) => el('button', {
            className: `netlab-tab${this.inspectorTab === t.id ? ' is-active' : ''}`,
            text: t.label,
            attrs: {type: 'button'},
            on: {
                click: () => {
                    this.inspectorTab = t.id;
                    this.renderInspector();
                },
            },
        })));

        const body = el('div', {className: 'netlab-inspector-body'});
        if (this.inspectorTab === 'physical' && DEVICE_MODELS[dev.type]) {
            this.renderPhysicalTab(body, dev);
        } else if (this.inspectorTab === 'config') {
            this.renderConfigTab(body, dev);
            if (this.configLocked(dev)) {
                body.querySelectorAll('input, select, textarea, button').forEach((control) => {
                    control.disabled = true;
                });
                body.prepend(el('p', {className: 'netlab-field-error', text: str('ui_device_locked')}));
            }
        } else if (this.inspectorTab === 'services') {
            renderServices(body, dev, {
                readOnly: this.options.readOnly || this.configLocked(dev),
                change: (apply) => {
                    this.pushUndo();
                    apply();
                    this.sim.converge();
                    this.canvas.render(this.sim);
                    this.notifyChange();
                },
                redraw: () => this.renderInspector(),
            });
        } else if (this.inspectorTab === 'cli') {
            this.renderCliTab(body, dev);
        } else {
            this.renderDesktopTab(body, dev);
        }

        this.inspectorEl.appendChild(header);
        this.inspectorEl.appendChild(tabBar);
        this.inspectorEl.appendChild(body);
    }

    /**
     * Render the Physical tab (hardware model + expansion module slots, requires power OFF like Packet Tracer).
     *
     * @param {HTMLElement} container
     * @param {object} dev
     */
    renderPhysicalTab(container, dev) {
        const models = DEVICE_MODELS[dev.type] || {};
        const modelDef = models[dev.model] || Object.values(models)[0];
        container.appendChild(el('div', {className: 'netlab-field'}, [
            el('label', {text: str('ui_hardware_model')}),
            el('div', {text: modelDef ? modelDef.label : (dev.model || dev.type)}),
        ]));
        if (dev.poweredOn) {
            container.appendChild(el('div', {
                className: 'netlab-hint',
                text: str('ui_power_off_the_device_top'),
            }));
        }
        const slotCount = dev.slotCount || (modelDef ? modelDef.slots : 0);
        const allowed = modelDef ? modelDef.allowedModules : Object.keys(HARDWARE_MODULES);
        for (let s = 1; s <= slotCount; s++) {
            const currentMod = dev.modules?.[s] || '';
            const sel = el('select', {
                className: 'netlab-select',
                attrs: dev.poweredOn || this.options.readOnly ? {disabled: 'disabled'} : {},
                on: {
                    change: (evt) => {
                        this.pushUndo();
                        const chosen = evt.target.value;
                        const res = chosen ? dev.installModule(s, chosen) : dev.removeModule(s);
                        if (!res.ok) {
                            this.setStatus(res.error);
                        } else {
                            this.setStatus(chosen ? str('ui_installed_in_slot', {chosen, s}) : str('ui_removed_module_from_slot', {s}));
                            this.notifyChange();
                        }
                        this.renderInspector();
                    },
                },
            });
            sel.appendChild(el('option', {text: str('ui_empty_slot'), attrs: {value: ''}}));
            for (const modKey of allowed) {
                const mod = HARDWARE_MODULES[modKey];
                if (!mod) {
                    continue;
                }
                const opt = el('option', {text: mod.label, attrs: {value: modKey}});
                if (modKey === currentMod) {
                    opt.selected = true;
                }
                sel.appendChild(opt);
            }
            container.appendChild(el('div', {className: 'netlab-field'}, [
                el('label', {text: str('ui_slot', {s})}),
                sel,
            ]));
        }
    }

    /**
     * Whether students may not change the configuration of a device: a locked device outside the authoring mode.
     *
     * @param {object} dev
     * @returns {boolean}
     */
    configLocked(dev) {
        return Boolean(dev.locked) && !this.options.authoring;
    }

    /**
     * Render GUI Config tab (hostname, gateway, DNS, interfaces IP/Mask/AdminUp/VLAN).
     *
     * @param {HTMLElement} container
     * @param {object} dev
     */
    renderConfigTab(container, dev) {
        const addField = (label, value, onCommit, placeholder = '') => {
            const frozen = this.configLocked(dev);
            const input = el('input', {
                className: 'netlab-input',
                attrs: {type: 'text', value: value || '', placeholder},
                on: {
                    change: (evt) => {
                        if (frozen) {
                            this.setStatus(str('ui_device_locked'));
                            this.renderInspector();
                            return;
                        }
                        try {
                            onCommit(evt.target.value.trim());
                            this.sim.converge();
                            this.canvas.render(this.sim);
                            this.notifyChange();
                        } catch (err) {
                            this.setStatus(str('ui_config_error', {message: err.message}));
                        }
                    },
                },
            });
            container.appendChild(el('label', {className: 'netlab-field'}, [
                el('span', {text: label}),
                input,
            ]));
        };

        addField(str('ui_hostname'), dev.hostname, (v) => {
            if (v) {
                dev.hostname = v;
            }
        });

        if (dev.isHost() || dev.type === 'hypervisor') {
            addField(str('ui_default_gateway'), dev.defaultGateway, (v) => {
                dev.defaultGateway = v || null;
            }, 'e.g. 192.168.1.1');
            addField(str('ui_dns_server'), dev.dnsServer, (v) => {
                dev.dnsServer = v || null;
            }, 'e.g. 10.0.2.50');
        }

        if (!dev.wireless && ['ap', 'laptop', 'smartphone'].includes(dev.type)) {
            dev.wireless = {ssid: '', security: 'open', passphrase: '', associatedAp: null};
        }
        if (dev.wireless) {
            addField(str('ui_wi_fi_ssid'), dev.wireless.ssid, (v) => {
                dev.wireless.ssid = v;
            }, str('ui_e_g_school_wifi'));
        }
        renderSecurity(container, dev, {
            readOnly: this.options.readOnly || this.configLocked(dev),
            change: (apply) => {
                this.pushUndo();
                apply();
                this.sim.converge();
                this.canvas.render(this.sim);
                this.notifyChange();
            },
            redraw: () => this.renderInspector(),
        });

        renderVm(container, dev, {
            sim: this.sim,
            readOnly: this.options.readOnly || this.configLocked(dev),
            change: (apply) => {
                this.pushUndo();
                apply();
                this.sim.converge();
                this.canvas.render(this.sim);
                this.notifyChange();
            },
            redraw: () => this.renderInspector(),
        });

        renderInspect(container, this.sim, dev);

        // Sniffer captured packets panel.
        if (dev.type === 'sniffer') {
            container.appendChild(pcapButton(dev));
            container.appendChild(el('h4', {className: 'netlab-section-title', text: `Captured Packets (${dev.capturedPackets.length})`}));
            const capPre = el('pre', {
                className: 'netlab-pdu-detail',
                text: dev.capturedPackets.length === 0
                    ? str('ui_no_packets_captured_yet_send')
                    : dev.capturedPackets.map((c, i) => `#${i + 1} ${c.time}ms [${c.inPort}] ${c.protocol} ${c.frame.l3?.srcIp || c.frame.l2?.srcMac} -> ${c.frame.l3?.dstIp || c.frame.l2?.dstMac}`).join('\n'),
            });
            container.appendChild(capPre);
            return;
        }

        // Server Services summary (Syslog logs, TFTP files, Mailboxes).
        if (dev.type === 'server' && (dev.syslogLogs.length > 0 || (dev.tftp && Object.keys(dev.tftp.files).length > 0) || dev.mail)) {
            if (dev.syslogLogs.length > 0) {
                container.appendChild(el('h4', {className: 'netlab-section-title', text: `Syslog (${dev.syslogLogs.length})`}));
                container.appendChild(el('pre', {
                    className: 'netlab-pdu-detail',
                    text: dev.syslogLogs.map((l) => `[${l.time}ms] ${l.host} %${l.severity}: ${l.message}`).join('\n'),
                }));
            }
            if (dev.tftp && Object.keys(dev.tftp.files).length > 0) {
                container.appendChild(el('h4', {className: 'netlab-section-title', text: 'TFTP Files'}));
                container.appendChild(el('pre', {
                    className: 'netlab-pdu-detail',
                    text: Object.keys(dev.tftp.files).join('\n'),
                }));
            }
        }

        container.appendChild(el('h4', {className: 'netlab-section-title', text: str('ui_interfaces')}));

        for (const iface of dev.interfaces.values()) {
            if (iface.name.startsWith('Virtual')) {
                continue;
            }
            // For switches with 26 ports, only show connected or non-default ports to keep GUI clean.
            if (dev.isSwitch() && !iface.linkId && !iface.isSvi && iface.mode === 'access' && iface.accessVlan === 1) {
                continue;
            }
            const up = this.sim.isLinkUp(dev, iface);
            const card = el('div', {className: 'netlab-iface-card'});

            const topRow = el('div', {className: 'netlab-iface-top'}, [
                el('strong', {text: iface.name}),
                el('span', {className: `netlab-badge ${up ? 'is-up' : 'is-down'}`, text: up ? 'UP' : 'DOWN'}),
            ]);
            card.appendChild(topRow);

            // Admin Up/Down checkbox (`no shutdown` / `shutdown`).
            const upChk = el('input', {
                attrs: {type: 'checkbox', ...(iface.adminUp ? {checked: 'checked'} : {})},
                on: {
                    change: (evt) => {
                        iface.adminUp = evt.target.checked;
                        this.sim.converge();
                        this.canvas.render(this.sim);
                        this.renderInspector();
                        this.notifyChange();
                    },
                },
            });
            card.appendChild(el('label', {className: 'netlab-check-row'}, [upChk, ' Port Status (no shutdown)']));

            if (!dev.isSwitch() || iface.isSvi) {
                const ipInput = el('input', {
                    className: 'netlab-input',
                    attrs: {type: 'text', value: iface.ip || '', placeholder: str('ui_ipv4_address')},
                });
                const maskInput = el('input', {
                    className: 'netlab-input',
                    attrs: {type: 'text', value: iface.mask || '255.255.255.0', placeholder: str('ui_subnet_mask')},
                });
                const applyIp = () => {
                    try {
                        const ipVal = ipInput.value.trim();
                        iface.setIPv4(ipVal || null, maskInput.value.trim() || '255.255.255.0');
                        this.sim.converge();
                        this.canvas.render(this.sim);
                        this.notifyChange();
                    } catch (err) {
                        this.setStatus(err.message);
                    }
                };
                ipInput.addEventListener('change', applyIp);
                maskInput.addEventListener('change', applyIp);
                card.appendChild(el('div', {className: 'netlab-row-2'}, [ipInput, maskInput]));
            } else {
                const modeSel = el('select', {
                    className: 'netlab-select-sm',
                    on: {
                        change: (evt) => {
                            iface.mode = evt.target.value;
                            this.notifyChange();
                        },
                    },
                }, [
                    el('option', {text: str('ui_access'), attrs: {value: 'access', ...(iface.mode === 'access' ? {selected: 'selected'} : {})}}),
                    el('option', {text: str('ui_trunk'), attrs: {value: 'trunk', ...(iface.mode === 'trunk' ? {selected: 'selected'} : {})}}),
                ]);
                const vlanIn = el('input', {
                    className: 'netlab-input',
                    attrs: {type: 'number', value: iface.accessVlan, min: 1, max: 4094, title: str('ui_access_vlan_id')},
                    on: {
                        change: (evt) => {
                            iface.accessVlan = Number(evt.target.value) || 1;
                            this.notifyChange();
                        },
                    },
                });
                card.appendChild(el('div', {className: 'netlab-row-2'}, [modeSel, vlanIn]));
            }

            container.appendChild(card);
        }
    }

    /**
     * Render Cisco IOS CLI terminal tab.
     *
     * @param {HTMLElement} container
     * @param {object} dev
     */
    renderCliTab(container, dev) {
        if (!this.iosSessions.has(dev.id)) {
            this.iosSessions.set(dev.id, new IosSession(this.sim, dev));
            this.terminalLogs.set(dev.id, [str('ui_netlab_cli_type_for_help', {hostname: dev.hostname})]);
        }
        const session = this.iosSessions.get(dev.id);
        const log = this.terminalLogs.get(dev.id);

        const quickBar = el('div', {className: 'netlab-quick-cmds'}, [
            ['sh ip int br', 'sh ip int br'],
            ['sh ip route', 'sh ip route'],
            ['sh vlan br', 'sh vlan br'],
            ['sh run', 'sh run'],
        ].map(([label, cmd]) => el('button', {
            className: 'netlab-btn-sm',
            text: label,
            attrs: {type: 'button'},
            on: {
                click: () => {
                    runCmd(cmd);
                },
            },
        })));

        const outputPre = el('pre', {className: 'netlab-terminal-out', text: log.join('\n')});
        const promptSpan = el('span', {className: 'netlab-terminal-prompt', text: session.getPrompt()});
        const cmdInput = el('input', {
            className: 'netlab-terminal-input',
            attrs: {type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: str('ui_enter_cli_command')},
        });

        let histIdx = session.history.length;
        const runCmd = (raw) => {
            const promptBefore = session.getPrompt();
            const out = session.execute(raw);
            log.push(`${promptBefore} ${raw}`);
            if (out) {
                log.push(out);
            }
            outputPre.textContent = log.join('\n');
            outputPre.scrollTop = outputPre.scrollHeight;
            promptSpan.textContent = session.getPrompt();
            cmdInput.value = '';
            histIdx = session.history.length;
            this.canvas.render(this.sim);
            this.notifyChange();
        };

        cmdInput.addEventListener('keydown', (evt) => {
            if (evt.key === 'Enter') {
                evt.preventDefault();
                runCmd(cmdInput.value);
            } else if (evt.key === 'Tab') {
                evt.preventDefault();
                cmdInput.value = session.complete(cmdInput.value);
            } else if (evt.key === 'ArrowUp') {
                evt.preventDefault();
                if (histIdx > 0) {
                    histIdx--;
                    cmdInput.value = session.history[histIdx] || '';
                }
            } else if (evt.key === 'ArrowDown') {
                evt.preventDefault();
                if (histIdx < session.history.length - 1) {
                    histIdx++;
                    cmdInput.value = session.history[histIdx] || '';
                } else {
                    histIdx = session.history.length;
                    cmdInput.value = '';
                }
            }
        });

        container.appendChild(quickBar);
        container.appendChild(el('div', {className: 'netlab-terminal'}, [
            outputPre,
            el('div', {className: 'netlab-terminal-row'}, [promptSpan, cmdInput]),
        ]));
    }

    /**
     * Render Desktop tab for PC / Laptop / Server (DHCP Renew, Command Prompt, Web Browser).
     *
     * @param {HTMLElement} container
     * @param {object} dev
     */
    renderDesktopTab(container, dev) {
        if (!this.hostSessions.has(dev.id)) {
            this.hostSessions.set(dev.id, new HostPromptSession(this.sim, dev));
            this.terminalLogs.set(dev.id, [str('ui_command_prompt_type_help_for', {hostname: dev.hostname})]);
        }
        const host = this.hostSessions.get(dev.id);
        const log = this.terminalLogs.get(dev.id);

        // Quick DHCP + Web Browser bar.
        const urlInput = el('input', {
            className: 'netlab-input',
            attrs: {type: 'text', placeholder: str('ui_http_www_tsp_edu_rs')},
        });
        const webBox = el('div', {className: 'netlab-web-preview is-hidden'});

        const browseBtn = el('button', {
            className: 'netlab-btn-sm',
            text: str('ui_go'),
            attrs: {type: 'button'},
            on: {
                click: () => {
                    const raw = urlInput.value.trim().replace(/^https?:\/\//i, '');
                    if (!raw) {
                        return;
                    }
                    const [hostPart, ...rest] = raw.split('/');
                    const path = '/' + rest.join('/');
                    const res = this.sim.httpGet(dev.id, hostPart, path);
                    webBox.classList.remove('is-hidden');
                    webBox.textContent = res.success
                        ? str('ui_http_from', {status: res.status, serverIp: res.serverIp, body: res.body.replace(/<[^>]+>/g, ' ').trim()})
                        : str('ui_error', {status: res.error || res.status});
                },
            },
        });

        const dhcpBtn = el('button', {
            className: 'netlab-btn-sm',
            text: str('ui_dhcp_renew'),
            attrs: {type: 'button'},
            on: {
                click: () => {
                    const out = host.execute('ipconfig /renew');
                    log.push(`${host.getPrompt()}ipconfig /renew`, out);
                    outputPre.textContent = log.join('\n');
                    this.canvas.render(this.sim);
                    this.notifyChange();
                },
            },
        });

        container.appendChild(el('div', {className: 'netlab-row-flex'}, [urlInput, browseBtn, dhcpBtn]));
        container.appendChild(webBox);

        const outputPre = el('pre', {className: 'netlab-terminal-out', text: log.join('\n')});
        const cmdInput = el('input', {
            className: 'netlab-terminal-input',
            attrs: {type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: 'ping, tracert, ipconfig, nslookup, curl...'},
            on: {
                keydown: (evt) => {
                    if (evt.key !== 'Enter') {
                        return;
                    }
                    evt.preventDefault();
                    const raw = cmdInput.value;
                    const out = host.execute(raw);
                    log.push(`${host.getPrompt()}${raw}`);
                    if (out) {
                        log.push(out);
                    }
                    outputPre.textContent = log.join('\n');
                    outputPre.scrollTop = outputPre.scrollHeight;
                    cmdInput.value = '';
                    this.canvas.render(this.sim);
                },
            },
        });

        container.appendChild(el('div', {className: 'netlab-terminal'}, [
            outputPre,
            el('div', {className: 'netlab-terminal-row'}, [
                el('span', {className: 'netlab-terminal-prompt', text: host.getPrompt()}),
                cmdInput,
            ]),
        ]));
    }

    /**
     * Build a structured 7-layer OSI model inspection panel for a simulation trace event.
     *
     * @param {object} ev
     * @param {number} idx
     * @returns {HTMLElement}
     */
    buildOsiInspector(ev, idx) {
        const f = ev.frame || {};
        const layers = [
            {num: 7, name: str('ui_application'), detail: f.payload ? `${f.payload.protocol || ev.protocol || 'DATA'}: ${JSON.stringify(f.payload)}` : '-'},
            {num: 6, name: str('ui_presentation'), detail: f.payload ? str('ui_encoding_mime_tls_framing') : '-'},
            {num: 5, name: str('ui_session'), detail: f.meta?.flowId ? str('ui_flow', {flowId: f.meta.flowId}) : '-'},
            {num: 4, name: str('ui_transport'), detail: f.l4 ? `${f.l4.protocol}: ${transportSummary(f.l4)}` : '-'},
            {num: 3, name: str('ui_network'), detail: f.l3 ? `IPv${f.l3.version}: ${f.l3.srcIp} -> ${f.l3.dstIp} | TTL=${f.l3.ttl} | Proto=${f.l3.nextProto}` : '-'},
            {num: 2, name: str('ui_data_link'), detail: f.l2 ? `Ethernet: ${f.l2.srcMac} -> ${f.l2.dstMac} | Type=${f.l2.etherType}${f.l2.vlanId ? ` | VLAN=${f.l2.vlanId}` : ''}` : '-'},
            {num: 1, name: str('ui_physical'), detail: `Device ${ev.deviceId} Port ${ev.iface || '-'} (${ev.action.toUpperCase()}${ev.toDeviceId ? ` -> ${ev.toDeviceId}` : ''})`},
        ];
        const wrap = el('div', {className: 'netlab-osi-inspector'});
        wrap.appendChild(el('div', {
            className: 'netlab-osi-header',
            text: `Event #${idx + 1}: ${ev.action.toUpperCase()} @ ${ev.deviceId} (${ev.iface || '-'})${ev.reason ? ` — ${ev.reason}` : ''}`,
        }));
        for (const l of layers) {
            const active = l.detail !== '-';
            wrap.appendChild(el('div', {
                className: `netlab-osi-layer${active ? ' is-active' : ''}`,
                attrs: {style: `padding:3px 6px;border-bottom:1px solid #e2e8f0;font-size:12px;${active ? 'background:#eff6ff;color:#0f172a;font-weight:500;' : 'color:#94a3b8;'}`},
            }, [
                el('strong', {text: str('ui_layer', {num: l.num, name: l.name})}),
                el('span', {text: l.detail}),
            ]));
        }
        return wrap;
    }

    /**
     * Render Simulation Mode panel (controls, Speed, Device Filter, Complex PDU, PDU List, Event List, and OSI L1-L7 Inspector).
     */
    renderSimPanel() {
        this.simPanelEl.textContent = '';
        if (this.simMode !== 'simulation') {
            return;
        }

        const speedSel = el('select', {
            className: 'netlab-select',
            attrs: {'aria-label': str('ui_simulation_speed')},
            on: {
                change: (evt) => {
                    this.simSpeed = Number(evt.target.value) || 1;
                },
            },
        });
        [0.5, 1, 2, 4].forEach((spd) => {
            const opt = el('option', {text: `${spd}x`, attrs: {value: String(spd)}});
            if (spd === this.simSpeed) {
                opt.selected = true;
            }
            speedSel.appendChild(opt);
        });

        const devFilterSel = el('select', {
            className: 'netlab-select',
            attrs: {'aria-label': str('ui_filter_events_by_device')},
            on: {
                change: (evt) => {
                    this.deviceFilter = evt.target.value;
                    this.renderSimPanel();
                },
            },
        });
        devFilterSel.appendChild(el('option', {text: str('ui_all_devices'), attrs: {value: ''}}));
        if (this.sim) {
            for (const d of this.sim.devices.values()) {
                const opt = el('option', {text: d.hostname, attrs: {value: d.id}});
                if (d.id === this.deviceFilter) {
                    opt.selected = true;
                }
                devFilterSel.appendChild(opt);
            }
        }

        const controls = el('div', {className: 'netlab-sim-controls'}, [
            el('strong', {text: str('ui_simulation_event_list')}),
            el('button', {className: 'netlab-btn-sm', text: str('ui_play'), attrs: {type: 'button'}, on: {click: () => this.playSimulation()}}),
            el('button', {className: 'netlab-btn-sm', text: str('ui_pause'), attrs: {type: 'button'}, on: {click: () => this.stopPlayback()}}),
            el('button', {className: 'netlab-btn-sm', text: str('ui_step'), attrs: {type: 'button'}, on: {click: () => this.stepSimulation()}}),
            el('button', {className: 'netlab-btn-sm', text: str('ui_reset'), attrs: {type: 'button'}, on: {click: () => {
                this.stopPlayback();
                this.playbackIndex = 0;
                this.renderSimPanel();
            }}}),
            el('span', {text: str('ui_speed')}),
            speedSel,
            el('span', {text: str('ui_device')}),
            devFilterSel,
        ]);

        // Complex PDU bar (Source, Destination IP, Protocol, TTL).
        const devList = this.sim ? Array.from(this.sim.devices.values()) : [];
        const pduSrcSel = el('select', {className: 'netlab-select', attrs: {'aria-label': 'Complex PDU source'}});
        devList.forEach((d) => pduSrcSel.appendChild(el('option', {text: d.hostname, attrs: {value: d.id}})));
        const pduProtoSel = el('select', {className: 'netlab-select', attrs: {'aria-label': 'Complex PDU protocol'}});
        ['ICMP', 'HTTP', 'DNS', 'DHCP'].forEach((p) => pduProtoSel.appendChild(el('option', {text: p, attrs: {value: p}})));
        const pduDstInput = el('input', {className: 'netlab-input', attrs: {type: 'text', placeholder: 'Dest IP or hostname', style: 'width:140px;'}});
        const pduTtlInput = el('input', {className: 'netlab-input', attrs: {type: 'number', value: '64', min: '1', max: '255', title: 'TTL', style: 'width:58px;'}});
        const sendPduBtn = el('button', {
            className: 'netlab-btn-sm is-active',
            text: str('ui_send_complex_pdu'),
            attrs: {type: 'button'},
            on: {
                click: () => {
                    const srcId = pduSrcSel.value;
                    const proto = pduProtoSel.value;
                    const dst = pduDstInput.value.trim();
                    const ttl = Number(pduTtlInput.value) || 64;
                    if (!srcId) {
                        return;
                    }
                    this.sim.clearTrace();
                    let ok = false;
                    let detail = '';
                    if (proto === 'DHCP') {
                        const r = this.sim.requestDhcp(srcId);
                        ok = r.success;
                        detail = r.lease?.ip || 'No lease';
                    } else if (proto === 'DNS' && dst) {
                        const r = this.sim.dnsLookup(srcId, dst);
                        ok = r.found;
                        detail = r.value || 'NXDOMAIN';
                    } else if (proto === 'HTTP' && dst) {
                        const r = this.sim.httpGet(srcId, dst, '/');
                        ok = r.success;
                        detail = str('ui_http_2', {error: r.status || r.error});
                    } else if (dst) {
                        const r = this.sim.ping(srcId, dst, {count: 1, ttl});
                        ok = r.success;
                        detail = r.success ? `TTL=${r.replies[0].ttl}` : 'Failed';
                    }
                    this.playbackEvents = [...this.sim.trace];
                    this.playbackIndex = 0;
                    this.pduScenarios.push({src: srcId, dst: dst || 'Broadcast', type: proto, status: ok ? 'Successful' : 'Failed', detail});
                    this.renderSimPanel();
                    this.playSimulation();
                },
            },
        });
        const complexBar = el('div', {className: 'netlab-sim-controls'}, [
            el('strong', {text: str('ui_complex_pdu')}),
            pduSrcSel,
            pduProtoSel,
            pduDstInput,
            el('span', {text: 'TTL:'}),
            pduTtlInput,
            sendPduBtn,
        ]);

        const filterBar = el('div', {className: 'netlab-sim-controls'}, [
            el('span', {text: str('ui_filter')}),
            ...PROTOCOLS.map((proto) => {
                const chk = el('input', {
                    attrs: {type: 'checkbox', ...(this.protocolFilter.has(proto) ? {checked: 'checked'} : {})},
                    on: {
                        change: (evt) => {
                            if (evt.target.checked) {
                                this.protocolFilter.add(proto);
                            } else {
                                this.protocolFilter.delete(proto);
                            }
                            this.renderSimPanel();
                        },
                    },
                });
                return el('label', {className: 'netlab-check-row'}, [chk, proto]);
            }),
        ]);

        const listEl = el('div', {className: 'netlab-event-list'});
        const pduDetailEl = el('div', {className: 'netlab-pdu-detail'}, [
            el('div', {text: str('ui_click_any_event_to_inspect')}),
        ]);

        this.playbackEvents.forEach((ev, idx) => {
            const pName = ev.protocol || 'L2';
            if (this.protocolFilter.size > 0 && pName !== 'L2' && !this.protocolFilter.has(pName)) {
                return;
            }
            if (this.deviceFilter && ev.deviceId !== this.deviceFilter && ev.toDeviceId !== this.deviceFilter) {
                return;
            }
            const row = el('div', {
                className: `netlab-event-row${idx === this.playbackIndex - 1 ? ' is-current' : ''}${ev.action === 'drop' ? ' is-drop' : ''}`,
                text: `${String(ev.time).padStart(3)}ms | ${ev.deviceId} (${ev.iface || '-'}) | ${ev.protocol || 'L2'} | ${ev.action}${ev.toDeviceId ? ` -> ${ev.toDeviceId}` : ''}${eventDetail(ev.frame)}${ev.reason ? ` — ${ev.reason}` : ''}`,
                on: {
                    click: () => {
                        pduDetailEl.textContent = '';
                        pduDetailEl.appendChild(this.buildOsiInspector(ev, idx));
                    },
                },
            });
            listEl.appendChild(row);
        });

        this.simPanelEl.appendChild(controls);
        this.simPanelEl.appendChild(complexBar);
        this.simPanelEl.appendChild(filterBar);
        this.simPanelEl.appendChild(el('div', {className: 'netlab-sim-grid'}, [listEl, pduDetailEl]));

        // PDU Scenario List (Pass/Fail table).
        if (this.pduScenarios.length > 0) {
            const pduTable = el('div', {className: 'netlab-pdu-scenarios', attrs: {style: 'margin-top:6px;border-top:1px solid #cbd5e1;padding-top:4px;'}}, [
                el('div', {className: 'netlab-sim-controls'}, [
                    el('strong', {text: str('ui_pdu_list')}),
                    el('button', {
                        className: 'netlab-btn-sm',
                        text: str('ui_clear'),
                        attrs: {type: 'button'},
                        on: {
                            click: () => {
                                this.pduScenarios = [];
                                this.renderSimPanel();
                            },
                        },
                    }),
                ]),
                ...this.pduScenarios.map((s, i) => el('div', {
                    className: 'netlab-event-row',
                    text: `#${i + 1} | ${s.status} | ${s.type} | ${s.src} -> ${s.dst} (${s.detail})`,
                })),
            ]);
            this.simPanelEl.appendChild(pduTable);
        }
    }

    /**
     * Advance Simulation Mode playback by 1 event and animate wire hops.
     */
    stepSimulation() {
        if (this.playbackIndex >= this.playbackEvents.length) {
            this.stopPlayback();
            return;
        }
        const ev = this.playbackEvents[this.playbackIndex++];
        if (ev.action === 'transmit' && ev.toDeviceId) {
            this.canvas.animatePacket(ev.deviceId, ev.toDeviceId, ev.protocol, Math.round(480 / this.simSpeed));
        }
        this.renderSimPanel();
    }

    /**
     * Play recorded simulation events automatically.
     */
    playSimulation() {
        this.stopPlayback();
        if (this.playbackIndex >= this.playbackEvents.length) {
            this.playbackIndex = 0;
        }
        this.playbackTimer = setInterval(() => {
            if (this.playbackIndex >= this.playbackEvents.length) {
                this.stopPlayback();
                return;
            }
            this.stepSimulation();
        }, Math.round(550 / this.simSpeed));
    }

    /**
     * Stop simulation playback timer.
     */
    stopPlayback() {
        if (this.playbackTimer) {
            clearInterval(this.playbackTimer);
            this.playbackTimer = null;
        }
    }
}
