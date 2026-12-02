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
import {CABLE_TYPES} from '../engine/device.js';
import {NetworkSimulator} from '../engine/simulator.js';
import {IosSession} from '../cli/ios.js';
import {HostPromptSession} from '../cli/host_prompt.js';
import {NETLAB_PRESETS} from '../presets.js';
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
        });

        this.renderToolbar();
        this.renderInspector();
        this.renderSimPanel();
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
            for (const [key, p] of Object.entries(NETLAB_PRESETS)) {
                const opt = el('option', {text: p.title, attrs: {value: key}});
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
            addToolBtn('add:switch', '+ Switch', 'Add L2 Switch to canvas');
            addToolBtn('add:router', '+ Router', 'Add Router to canvas');
            addToolBtn('add:ap', '+ Wi-Fi AP', 'Add Wireless Access Point to canvas');
            addToolBtn('add:sniffer', '+ Sniffer', 'Add inline Packet Sniffer tap to canvas');
            addToolBtn('add:server', '+ Server', 'Add Server to canvas');
            addToolBtn('cable:straight', '— Straight', 'Connect with straight-through cable');
            addToolBtn('cable:crossover', '⋯ Cross', 'Connect with crossover cable');
            addToolBtn('cable:serial', '⚡ Serial', 'Connect with serial cable');
            addToolBtn('delete', '✕ Delete', 'Delete device or cable');
        }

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
        const prefixMap = {pc: 'PC', switch: 'SW', router: 'R', server: 'SRV', l3switch: 'L3SW'};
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
            const mediaNeeded = cable === CABLE_TYPES.SERIAL ? 'serial' : 'copper';
            const srcPort = Array.from(srcDev.interfaces.values()).find((i) => !i.linkId && !i.isSvi && !i.parentInterface && i.media === mediaNeeded);
            const dstPort = Array.from(dev.interfaces.values()).find((i) => !i.linkId && !i.isSvi && !i.parentInterface && i.media === mediaNeeded);
            this.pendingSourceId = null;
            this.canvas.pendingSourceId = null;

            if (!srcPort || !dstPort) {
                this.setStatus(`No free ${mediaNeeded} port available on ${srcDev.hostname} or ${dev.hostname}.`);
                this.canvas.render(this.sim);
                return;
            }
            this.sim.connect(srcDev.id, srcPort.name, dev.id, dstPort.name, cable);
            this.sim.converge();
            this.canvas.render(this.sim);
            this.notifyChange();
            this.setStatus(`Connected ${srcDev.hostname}:${shortPortLabel(srcPort.name)} ↔ ${dev.hostname}:${shortPortLabel(dstPort.name)}.`);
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
                this.setStatus(`✓ HTTP ${httpRes.status} OK: ${src.hostname} → ${dst.hostname} (${dstV4.ip})`);
            } else {
                const lastDrop = [...this.sim.trace].reverse().find((t) => t.action === 'drop');
                this.setStatus(`✕ HTTP Failed: ${src.hostname} → ${dst.hostname} (${lastDrop?.reason || httpRes.error || httpRes.status})`);
            }
        } else if (!dstV4 && dstV6) {
            const res6 = this.sim.ping6(srcId, dstV6.ipv6, {count: 1});
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            this.setStatus(res6.success
                ? `✓ IPv6 Successful: ${src.hostname} → ${dst.hostname} (${dstV6.ipv6}), RTT=${res6.replies[0].rttMs}ms, HopLimit=${res6.replies[0].ttl}`
                : `✕ IPv6 Failed: ${src.hostname} → ${dst.hostname} (${dstV6.ipv6})`);
        } else if (dstV4) {
            const res = this.sim.ping(srcId, dstV4.ip, {count: 1});
            this.playbackEvents = [...this.sim.trace];
            this.playbackIndex = 0;
            if (res.success) {
                this.setStatus(`✓ Successful: ${src.hostname} → ${dst.hostname} (${dstV4.ip}), RTT=${res.replies[0].rttMs}ms, TTL=${res.replies[0].ttl}`);
            } else {
                const lastDrop = [...this.sim.trace].reverse().find((t) => t.action === 'drop');
                const reason = lastDrop?.reason ? ` (${lastDrop.reason})` : '';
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
     * Render the right-hand Device Inspector panel (Config / CLI / Desktop tabs).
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
        if (this.inspectorTab === 'config') {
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
     * Render Simulation Mode panel (controls, Event List, and OSI/PDU Details).
     */
    renderSimPanel() {
        this.simPanelEl.textContent = '';
        if (this.simMode !== 'simulation') {
            return;
        }

        const controls = el('div', {className: 'netlab-sim-controls'}, [
            el('strong', {text: 'Simulation Event List'}),
            el('button', {className: 'netlab-btn-sm', text: '▶ Play', attrs: {type: 'button'}, on: {click: () => this.playSimulation()}}),
            el('button', {className: 'netlab-btn-sm', text: '⏸ Pause', attrs: {type: 'button'}, on: {click: () => this.stopPlayback()}}),
            el('button', {className: 'netlab-btn-sm', text: '⏭ Step', attrs: {type: 'button'}, on: {click: () => this.stepSimulation()}}),
            el('button', {className: 'netlab-btn-sm', text: '↺ Reset', attrs: {type: 'button'}, on: {click: () => {
                this.stopPlayback();
                this.playbackIndex = 0;
                this.renderSimPanel();
            }}}),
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
        const pduDetailEl = el('pre', {className: 'netlab-pdu-detail', text: 'Click any event to inspect L2–L7 PDU headers.'});

        this.playbackEvents.forEach((ev, idx) => {
            const pName = ev.protocol || 'L2';
            if (this.protocolFilter.size > 0 && pName !== 'L2' && !this.protocolFilter.has(pName)) {
                return;
            }
            const row = el('div', {
                className: `netlab-event-row${idx === this.playbackIndex - 1 ? ' is-current' : ''}${ev.action === 'drop' ? ' is-drop' : ''}`,
                text: `${String(ev.time).padStart(3)}ms | ${ev.deviceId} (${ev.iface || '-'}) | ${ev.protocol || 'L2'} | ${ev.action}${ev.toDeviceId ? ` → ${ev.toDeviceId}` : ''}${ev.reason ? ` — ${ev.reason}` : ''}`,
                on: {
                    click: () => {
                        const f = ev.frame;
                        const lines = [
                            `Event #${idx + 1}: ${ev.action.toUpperCase()} at ${ev.deviceId} (${ev.iface || '-'})`,
                            ev.reason ? `Reason: ${ev.reason}` : null,
                            f?.l2 ? `L2 Ethernet: ${f.l2.srcMac} → ${f.l2.dstMac} | Type=${f.l2.etherType}${f.l2.vlanId ? ` | 802.1Q VLAN=${f.l2.vlanId}` : ''}` : null,
                            f?.l3 ? `L3 IPv${f.l3.version}: ${f.l3.srcIp} → ${f.l3.dstIp} | TTL=${f.l3.ttl} | Proto=${f.l3.nextProto}` : null,
                            f?.l4 ? `L4 ${f.l4.protocol}: ${f.l4.srcPort} → ${f.l4.dstPort}${f.l4.flags ? ` [${f.l4.flags.join(',')}]` : ''}` : null,
                            f?.payload ? `Payload: ${JSON.stringify(f.payload)}` : null,
                        ].filter(Boolean);
                        pduDetailEl.textContent = lines.join('\n');
                    },
                },
            });
            listEl.appendChild(row);
        });

        this.simPanelEl.appendChild(controls);
        this.simPanelEl.appendChild(filterBar);
        this.simPanelEl.appendChild(el('div', {className: 'netlab-sim-grid'}, [listEl, pduDetailEl]));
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
            this.canvas.animatePacket(ev.deviceId, ev.toDeviceId, ev.protocol, 480);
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
        }, 550);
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
