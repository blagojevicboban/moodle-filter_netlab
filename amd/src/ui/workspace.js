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
import {CABLE_TYPES, DEVICE_MODELS, HARDWARE_MODULES} from '../engine/device.js';
import {NetworkSimulator} from '../engine/simulator.js';
import {IosSession} from '../cli/ios.js';
import {HostPromptSession} from '../cli/host_prompt.js';
import {NETLAB_PRESETS, getPresetTitle} from '../presets.js';
import {TopologyCanvas, shortPortLabel} from './topology_svg.js';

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
        this.protocolFilter = new Set(['ARP', 'ICMP', 'ICMPv6', 'TCP', 'HTTP', 'DHCP', 'DNS', 'SSH', 'GRE', 'SYSLOG', 'TFTP', 'SMTP', 'POP3']);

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
        this.statusBannerEl = el('div', {className: 'netlab-status-bar', text: 'Ready — click any device to configure or use Send PDU to test connectivity.'});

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
        this.root.appendChild(this.mainGridEl);
        this.root.appendChild(this.simPanelEl);

        this.canvas = new TopologyCanvas(svg, {
            onSelectDevice: (id) => this.handleDeviceClick(id),
            onDeviceMoved: () => this.notifyChange(),
            onClickLink: (linkId) => this.handleLinkClick(linkId),
            onCanvasClick: (pt) => this.handleCanvasClick(pt),
            onNoteClick: (noteId) => this.handleNoteClick(noteId),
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
        this.setStatus('Undo applied.');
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
        this.setStatus('Redo applied.');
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
            this.setStatus(`Removed ${dev.hostname}.`);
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
                attrs: {'aria-label': 'Load topology preset'},
                on: {
                    change: (evt) => {
                        const key = evt.target.value;
                        if (NETLAB_PRESETS[key]) {
                            this.loadTopology(NETLAB_PRESETS[key].topology);
                            this.setStatus(NETLAB_PRESETS[key].description);
                            this.notifyChange();
                        }
                    },
                },
            });
            for (const [key] of Object.entries(NETLAB_PRESETS)) {
                const opt = el('option', {text: getPresetTitle(key), attrs: {value: key}});
                if (key === (this.options.preset || 'router_on_a_stick')) {
                    opt.selected = true;
                }
                select.appendChild(opt);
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
                            this.setStatus('Ping PDU (ICMP/IPv6): Click source device, then destination device.');
                        } else if (toolId === 'pdu:http') {
                            this.setStatus('HTTP PDU (TCP/80): Click client PC, then Web Server.');
                        } else if (toolId === 'pdu:dhcp') {
                            this.setStatus('DHCP Request: Click any client PC to request an IP lease.');
                        } else if (toolId.startsWith('cable:')) {
                            this.setStatus('Cable tool: Click first device, then second device to connect.');
                        } else if (toolId.startsWith('add:')) {
                            this.setStatus('Click anywhere on the canvas to place the new device.');
                        } else if (toolId === 'delete') {
                            this.setStatus('Delete tool: Click a device or cable to remove it.');
                        } else {
                            this.setStatus('Select tool: Click a device to inspect or drag to reposition.');
                        }
                    },
                },
            });
            this.toolbarEl.appendChild(btn);
        };

        addToolBtn('select', 'Select', 'Select and inspect devices');
        addToolBtn('pdu:icmp', '✉ Ping PDU', 'Send ICMP / ICMPv6 Ping between two devices');
        addToolBtn('pdu:http', '🌐 HTTP PDU', 'Send TCP/HTTP GET from PC to Web Server');
        addToolBtn('pdu:dhcp', '⚙ DHCP', 'Click a PC to request a DHCP lease');

        if (!this.options.readOnly) {
            addToolBtn('add:pc', '+ PC', 'Add PC to canvas');
            addToolBtn('add:laptop', '+ Laptop', 'Add Wireless Laptop to canvas');
            addToolBtn('add:smartphone', '+ Phone', 'Add Smartphone to canvas');
            addToolBtn('add:switch', '+ Switch', 'Add L2 Switch to canvas');
            addToolBtn('add:l3switch', '+ L3 Sw', 'Add L3 Switch to canvas');
            addToolBtn('add:hub', '+ Hub', 'Add Hub to canvas');
            addToolBtn('add:router', '+ Router', 'Add Router to canvas');
            addToolBtn('add:ap', '+ Wi-Fi AP', 'Add Wireless Access Point to canvas');
            addToolBtn('add:sniffer', '+ Sniffer', 'Add inline Packet Sniffer tap to canvas');
            addToolBtn('add:server', '+ Server', 'Add Server to canvas');
            addToolBtn('add:cloud', '+ Cloud', 'Add WAN Cloud to canvas');
            addToolBtn('add:note', '+ Note', 'Place a text note on the canvas');
            addToolBtn('cable:straight', '— Straight', 'Connect with straight-through cable');
            addToolBtn('cable:crossover', '⋯ Cross', 'Connect with crossover cable');
            addToolBtn('cable:fiber', '═ Fiber', 'Connect with fiber-optic cable');
            addToolBtn('cable:serial', 'Serial', 'Connect with serial cable');
            addToolBtn('delete', '✕ Delete', 'Delete device, cable, or note');

            this.toolbarEl.appendChild(el('button', {
                className: 'netlab-btn',
                text: 'Undo',
                attrs: {type: 'button', title: 'Undo last change (Ctrl+Z)'},
                on: {click: () => this.undo()},
            }));
            this.toolbarEl.appendChild(el('button', {
                className: 'netlab-btn',
                text: 'Redo',
                attrs: {type: 'button', title: 'Redo change (Ctrl+Y)'},
                on: {click: () => this.redo()},
            }));
        }

        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: 'Zoom +',
            attrs: {type: 'button', title: 'Zoom in'},
            on: {click: () => this.canvas.zoom(0.85)},
        }));
        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: 'Zoom -',
            attrs: {type: 'button', title: 'Zoom out'},
            on: {click: () => this.canvas.zoom(1.18)},
        }));
        this.toolbarEl.appendChild(el('button', {
            className: 'netlab-btn',
            text: '100%',
            attrs: {type: 'button', title: 'Reset zoom and pan'},
            on: {click: () => this.canvas.resetView()},
        }));

        // Realtime vs Simulation Mode toggle.
        const modeBtn = el('button', {
            className: `netlab-btn netlab-btn-mode${this.simMode === 'simulation' ? ' is-sim' : ''}`,
            text: this.simMode === 'simulation' ? '⏱ Simulation Mode' : '⚡ Realtime Mode',
            attrs: {type: 'button', title: 'Toggle Realtime vs step-by-step Simulation Mode'},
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
            text: '↻ Converge',
            attrs: {type: 'button', title: 'Re-run Wireless, STP, OSPFv2, and HSRP convergence'},
            on: {
                click: () => {
                    this.sim.converge();
                    this.canvas.render(this.sim);
                    this.setStatus('Wireless, STP, OSPFv2, and HSRP converged.');
                },
            },
        });
        this.toolbarEl.appendChild(convergeBtn);

        const exportBtn = el('button', {
            className: 'netlab-btn',
            text: '⬇ JSON',
            attrs: {type: 'button', title: 'Download topology as netlab/v1 JSON'},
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
                                    this.setStatus(`Imported topology (${parsed.devices.length} devices).`);
                                } else {
                                    this.setStatus('Invalid NetLab JSON file.');
                                }
                            } catch (e) {
                                this.setStatus('Failed to parse JSON file.');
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
                text: 'Import JSON',
                attrs: {type: 'button', title: 'Import a netlab/v1 topology JSON file'},
                on: {click: () => fileInput.click()},
            }));
        }

        const svgBtn = el('button', {
            className: 'netlab-btn',
            text: '🖼 SVG',
            attrs: {type: 'button', title: 'Download topology diagram as SVG'},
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
                text: `Note ${this.sim.notes.length + 1}`,
            });
            this.canvas.render(this.sim);
            this.notifyChange();
            this.setStatus('Added canvas note.');
            this.activeTool = 'select';
            this.renderToolbar();
            return;
        }
        this.pushUndo();
        const prefixMap = {
            pc: 'PC', laptop: 'LAP', smartphone: 'PHN', switch: 'SW', router: 'R',
            server: 'SRV', l3switch: 'L3SW', hub: 'HUB', ap: 'AP', sniffer: 'SNF', cloud: 'CLD',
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
        this.setStatus(`Added ${id} (${type}).`);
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
        this.setStatus('Removed canvas note.');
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
        this.setStatus(`Disconnected cable ${linkId}.`);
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
                this.setStatus(`Device ${dev.hostname} is locked.`);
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
            this.setStatus(`Removed ${dev.hostname}.`);
            return;
        }

        if (this.activeTool.startsWith('cable:')) {
            const cable = this.activeTool.split(':')[1];
            if (!this.pendingSourceId) {
                this.pendingSourceId = deviceId;
                this.canvas.pendingSourceId = deviceId;
                this.canvas.render(this.sim);
                this.setStatus(`Select destination device to connect to ${dev.hostname} (${cable}).`);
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
                ? `✓ DHCP Lease on ${dev.hostname}: ${dhcpRes.lease.ip}/${dhcpRes.lease.prefix} (GW ${dhcpRes.lease.defaultRouter || '-'})`
                : `✕ DHCP failed on ${dev.hostname} (no DHCP server or relay reachable).`);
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
                this.setStatus(`${proto.toUpperCase()} source: ${dev.hostname}. Now click destination device.`);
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
        if (dev.isHost() && this.inspectorTab === 'cli') {
            this.inspectorTab = 'desktop';
        } else if (!dev.isHost() && this.inspectorTab === 'desktop') {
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
                this.setStatus(`Destination ${dst.hostname} has no IPv4 address for HTTP.`);
                return;
            }
            const httpRes = this.sim.httpGet(srcId, dstV4.ip, '/');
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            if (httpRes.success) {
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'HTTP', status: 'Successful', detail: `HTTP ${httpRes.status}`});
                this.setStatus(`✓ HTTP ${httpRes.status} OK: ${src.hostname} → ${dst.hostname} (${dstV4.ip})`);
            } else {
                const lastDrop = [...this.sim.trace].reverse().find((t) => t.action === 'drop');
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'HTTP', status: 'Failed', detail: lastDrop?.reason || String(httpRes.status)});
                this.setStatus(`✕ HTTP Failed: ${src.hostname} → ${dst.hostname} (${lastDrop?.reason || httpRes.error || httpRes.status})`);
            }
        } else if (!dstV4 && dstV6) {
            const res6 = this.sim.ping6(srcId, dstV6.ipv6, {count: 1});
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'ICMPv6', status: res6.success ? 'Successful' : 'Failed', detail: dstV6.ipv6});
            this.setStatus(res6.success
                ? `✓ IPv6 Successful: ${src.hostname} → ${dst.hostname} (${dstV6.ipv6}), RTT=${res6.replies[0].rttMs}ms, HopLimit=${res6.replies[0].ttl}`
                : `✕ IPv6 Failed: ${src.hostname} → ${dst.hostname} (${dstV6.ipv6})`);
        } else if (dstV4) {
            const res = this.sim.ping(srcId, dstV4.ip, {count: 1});
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            if (res.success) {
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'ICMP', status: 'Successful', detail: `RTT ${res.replies[0].rttMs}ms`});
                this.setStatus(`✓ Successful: ${src.hostname} → ${dst.hostname} (${dstV4.ip}), RTT=${res.replies[0].rttMs}ms, TTL=${res.replies[0].ttl}`);
            } else {
                const lastDrop = [...this.sim.trace].reverse().find((t) => t.action === 'drop');
                const reason = lastDrop?.reason ? ` (${lastDrop.reason})` : '';
                this.pduScenarios.push({src: src.hostname, dst: dst.hostname, type: 'ICMP', status: 'Failed', detail: lastDrop?.reason || 'Timeout'});
                this.setStatus(`✕ Failed: ${src.hostname} → ${dst.hostname} (${dstV4.ip})${reason}`);
            }
        } else {
            this.setStatus(`Destination ${dst.hostname} has no IPv4 or IPv6 address configured.`);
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
            .filter((i) => !i.isSvi && !i.parentInterface && !i.isTunnel
                && (cable === CABLE_TYPES.FIBER ? (i.media === 'fiber' || i.media === 'copper') : i.media === mediaNeeded));

        const srcPorts = listPorts(srcDev);
        const dstPorts = listPorts(dstDev);
        const firstFreeSrc = srcPorts.find((i) => !i.linkId);
        const firstFreeDst = dstPorts.find((i) => !i.linkId);

        if (!firstFreeSrc || !firstFreeDst) {
            this.setStatus(`No free ${mediaNeeded} port available on ${srcDev.hostname} or ${dstDev.hostname}.`);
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
            text: 'Connect',
            attrs: {type: 'button'},
            on: {
                click: () => {
                    this.pushUndo();
                    this.sim.connect(srcDev.id, srcSel.value, dstDev.id, dstSel.value, cable);
                    this.sim.converge();
                    this.closePortPicker();
                    this.canvas.render(this.sim);
                    this.notifyChange();
                    this.setStatus(`Connected ${srcDev.hostname}:${shortPortLabel(srcSel.value)} <-> ${dstDev.hostname}:${shortPortLabel(dstSel.value)}.`);
                },
            },
        });
        const cancelBtn = el('button', {
            className: 'netlab-btn',
            text: 'Cancel',
            attrs: {type: 'button'},
            on: {click: () => this.closePortPicker()},
        });

        this.portPickerEl = el('div', {
            className: 'netlab-port-picker',
            attrs: {
                role: 'dialog',
                'aria-label': 'Select ports to connect',
                style: 'position:relative;padding:8px 10px;margin:4px 0;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;',
            },
        }, [
            el('strong', {text: `Cable (${cable}):`}),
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
                text: 'Click a device on the topology to inspect its interfaces, CLI terminal, or Desktop tools.',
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
            text: dev.poweredOn ? '⏻ ON' : '⏻ OFF',
            attrs: {type: 'button', title: 'Toggle device power (test failover)'},
            on: {
                click: () => {
                    dev.poweredOn = !dev.poweredOn;
                    this.sim.converge();
                    this.canvas.render(this.sim);
                    this.renderInspector();
                    this.notifyChange();
                    this.setStatus(`${dev.hostname} powered ${dev.poweredOn ? 'ON' : 'OFF'} (converged STP/OSPF/HSRP/Wi-Fi).`);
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
                    attrs: {type: 'button', 'aria-label': 'Close inspector'},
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
        const tabs = [
            ...(DEVICE_MODELS[dev.type] ? [{id: 'physical', label: 'Physical'}] : []),
            {id: 'config', label: 'Config'},
            ...(dev.isHost() ? [{id: 'desktop', label: 'Desktop'}] : [{id: 'cli', label: 'CLI'}]),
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
            el('label', {text: 'Hardware Model'}),
            el('div', {text: modelDef ? modelDef.label : (dev.model || dev.type)}),
        ]));
        if (dev.poweredOn) {
            container.appendChild(el('div', {
                className: 'netlab-hint',
                text: 'Power OFF the device (top-right button) to install or remove expansion modules.',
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
                            this.setStatus(chosen ? `Installed ${chosen} in Slot ${s}.` : `Removed module from Slot ${s}.`);
                            this.notifyChange();
                        }
                        this.renderInspector();
                    },
                },
            });
            sel.appendChild(el('option', {text: '-- Empty Slot --', attrs: {value: ''}}));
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
                el('label', {text: `Slot ${s}`}),
                sel,
            ]));
        }
    }

    /**
     * Render GUI Config tab (hostname, gateway, DNS, interfaces IP/Mask/AdminUp/VLAN).
     *
     * @param {HTMLElement} container
     * @param {object} dev
     */
    renderConfigTab(container, dev) {
        const addField = (label, value, onCommit, placeholder = '') => {
            const input = el('input', {
                className: 'netlab-input',
                attrs: {type: 'text', value: value || '', placeholder},
                on: {
                    change: (evt) => {
                        try {
                            onCommit(evt.target.value.trim());
                            this.sim.converge();
                            this.canvas.render(this.sim);
                            this.notifyChange();
                        } catch (err) {
                            this.setStatus(`Config error: ${err.message}`);
                        }
                    },
                },
            });
            container.appendChild(el('label', {className: 'netlab-field'}, [
                el('span', {text: label}),
                input,
            ]));
        };

        addField('Hostname', dev.hostname, (v) => {
            if (v) {
                dev.hostname = v;
            }
        });

        if (dev.isHost()) {
            addField('Default Gateway', dev.defaultGateway, (v) => {
                dev.defaultGateway = v || null;
            }, 'e.g. 192.168.1.1');
            addField('DNS Server', dev.dnsServer, (v) => {
                dev.dnsServer = v || null;
            }, 'e.g. 10.0.2.50');
        }

        if (dev.wireless || dev.type === 'ap' || dev.type === 'laptop' || dev.type === 'smartphone') {
            if (!dev.wireless) {
                dev.wireless = {ssid: '', security: 'open', passphrase: '', associatedAp: null};
            }
            addField('Wi-Fi SSID', dev.wireless.ssid, (v) => {
                dev.wireless.ssid = v;
            }, 'e.g. School-WiFi');
            addField('WPA2 Passphrase (blank = Open)', dev.wireless.passphrase, (v) => {
                dev.wireless.passphrase = v;
                dev.wireless.security = v ? 'wpa2' : 'open';
            }, 'WPA2 password');
        }

        // Sniffer captured packets panel.
        if (dev.type === 'sniffer') {
            container.appendChild(el('h4', {className: 'netlab-section-title', text: `Captured Packets (${dev.capturedPackets.length})`}));
            const capPre = el('pre', {
                className: 'netlab-pdu-detail',
                text: dev.capturedPackets.length === 0
                    ? 'No packets captured yet. Send a Ping/HTTP/GRE packet across this link.'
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

        container.appendChild(el('h4', {className: 'netlab-section-title', text: 'Interfaces'}));

        for (const iface of dev.interfaces.values()) {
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
                    attrs: {type: 'text', value: iface.ip || '', placeholder: 'IPv4 Address'},
                });
                const maskInput = el('input', {
                    className: 'netlab-input',
                    attrs: {type: 'text', value: iface.mask || '255.255.255.0', placeholder: 'Subnet Mask'},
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
                    el('option', {text: 'Access', attrs: {value: 'access', ...(iface.mode === 'access' ? {selected: 'selected'} : {})}}),
                    el('option', {text: 'Trunk', attrs: {value: 'trunk', ...(iface.mode === 'trunk' ? {selected: 'selected'} : {})}}),
                ]);
                const vlanIn = el('input', {
                    className: 'netlab-input',
                    attrs: {type: 'number', value: iface.accessVlan, min: 1, max: 4094, title: 'Access VLAN ID'},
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
            this.terminalLogs.set(dev.id, [`NetLab CLI — ${dev.hostname}. Type '?' for help or 'enable' to begin.`]);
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
            attrs: {type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: 'Enter CLI command...'},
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
            this.terminalLogs.set(dev.id, [`${dev.hostname} Command Prompt. Type 'help' for commands.`]);
        }
        const host = this.hostSessions.get(dev.id);
        const log = this.terminalLogs.get(dev.id);

        // Quick DHCP + Web Browser bar.
        const urlInput = el('input', {
            className: 'netlab-input',
            attrs: {type: 'text', placeholder: 'http://www.tsp.edu.rs or IP'},
        });
        const webBox = el('div', {className: 'netlab-web-preview is-hidden'});

        const browseBtn = el('button', {
            className: 'netlab-btn-sm',
            text: 'Go',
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
                        ? `[HTTP ${res.status} from ${res.serverIp}] ${res.body.replace(/<[^>]+>/g, ' ').trim()}`
                        : `Error: ${res.error || res.status}`;
                },
            },
        });

        const dhcpBtn = el('button', {
            className: 'netlab-btn-sm',
            text: 'DHCP Renew',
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
            {num: 7, name: 'Application', detail: f.payload ? `${f.payload.protocol || ev.protocol || 'DATA'}: ${JSON.stringify(f.payload)}` : '-'},
            {num: 6, name: 'Presentation', detail: f.payload ? 'Encoding / MIME / TLS framing' : '-'},
            {num: 5, name: 'Session', detail: f.meta?.flowId ? `Flow #${f.meta.flowId}` : '-'},
            {num: 4, name: 'Transport', detail: f.l4 ? `${f.l4.protocol}: ${f.l4.srcPort} -> ${f.l4.dstPort}${f.l4.flags ? ` [${f.l4.flags.join(',')}]` : ''}` : '-'},
            {num: 3, name: 'Network', detail: f.l3 ? `IPv${f.l3.version}: ${f.l3.srcIp} -> ${f.l3.dstIp} | TTL=${f.l3.ttl} | Proto=${f.l3.nextProto}` : '-'},
            {num: 2, name: 'Data Link', detail: f.l2 ? `Ethernet: ${f.l2.srcMac} -> ${f.l2.dstMac} | Type=${f.l2.etherType}${f.l2.vlanId ? ` | VLAN=${f.l2.vlanId}` : ''}` : '-'},
            {num: 1, name: 'Physical', detail: `Device ${ev.deviceId} Port ${ev.iface || '-'} (${ev.action.toUpperCase()}${ev.toDeviceId ? ` -> ${ev.toDeviceId}` : ''})`},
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
                attrs: {style: `padding:3px 6px;border-bottom:1px solid #e2e8f0;font-size:12px;${active ? 'background:#eff6ff;font-weight:500;' : 'color:#94a3b8;'}`},
            }, [
                el('strong', {text: `Layer ${l.num} (${l.name}): `}),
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
            attrs: {'aria-label': 'Simulation speed'},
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
            attrs: {'aria-label': 'Filter events by device'},
            on: {
                change: (evt) => {
                    this.deviceFilter = evt.target.value;
                    this.renderSimPanel();
                },
            },
        });
        devFilterSel.appendChild(el('option', {text: 'All devices', attrs: {value: ''}}));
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
            el('strong', {text: 'Simulation Event List'}),
            el('button', {className: 'netlab-btn-sm', text: 'Play', attrs: {type: 'button'}, on: {click: () => this.playSimulation()}}),
            el('button', {className: 'netlab-btn-sm', text: 'Pause', attrs: {type: 'button'}, on: {click: () => this.stopPlayback()}}),
            el('button', {className: 'netlab-btn-sm', text: 'Step', attrs: {type: 'button'}, on: {click: () => this.stepSimulation()}}),
            el('button', {className: 'netlab-btn-sm', text: 'Reset', attrs: {type: 'button'}, on: {click: () => {
                this.stopPlayback();
                this.playbackIndex = 0;
                this.renderSimPanel();
            }}}),
            el('span', {text: 'Speed:'}),
            speedSel,
            el('span', {text: 'Device:'}),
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
            text: 'Send Complex PDU',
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
                        detail = `HTTP ${r.status || r.error}`;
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
            el('strong', {text: 'Complex PDU:'}),
            pduSrcSel,
            pduProtoSel,
            pduDstInput,
            el('span', {text: 'TTL:'}),
            pduTtlInput,
            sendPduBtn,
        ]);

        const filterBar = el('div', {className: 'netlab-sim-controls'}, [
            el('span', {text: 'Filter:'}),
            ...['ARP', 'ICMP', 'ICMPv6', 'TCP', 'HTTP', 'DHCP', 'DNS', 'SSH', 'GRE', 'SYSLOG', 'TFTP', 'SMTP', 'POP3'].map((proto) => {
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
            el('div', {text: 'Click any event to inspect OSI Layers 1-7.'}),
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
                text: `${String(ev.time).padStart(3)}ms | ${ev.deviceId} (${ev.iface || '-'}) | ${ev.protocol || 'L2'} | ${ev.action}${ev.toDeviceId ? ` -> ${ev.toDeviceId}` : ''}${ev.reason ? ` — ${ev.reason}` : ''}`,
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
                    el('strong', {text: 'PDU List'}),
                    el('button', {
                        className: 'netlab-btn-sm',
                        text: 'Clear',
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
