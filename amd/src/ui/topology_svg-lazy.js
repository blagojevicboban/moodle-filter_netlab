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
 * Interactive SVG Topology Canvas (devices, cables, live link LEDs, drag-and-drop,
 * and animated PDU packet envelopes).
 *
 * @module     filter_netlab/ui/topology_svg-lazy
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {str} from '../strings-lazy';

/* eslint-disable quote-props, max-len, no-nested-ternary, complexity */
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Create an SVG element with attributes.
 *
 * @param {string} tag
 * @param {object} [attrs]
 * @returns {SVGElement}
 */
function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v !== null && v !== undefined) {
            el.setAttribute(k, String(v));
        }
    }
    return el;
}

/**
 * Shorten Cisco interface name for crisp canvas labels (e.g. "GigabitEthernet0/0" -> "Gi0/0").
 *
 * @param {string} name
 * @returns {string}
 */
export function shortPortLabel(name) {
    return name
        .replace('GigabitEthernet', 'Gi')
        .replace('FastEthernet', 'Fa')
        .replace('Serial', 'Se');
}

/**
 * Draw vector icon shapes inside a device `<g>` node centered at (0, 0).
 *
 * @param {string} type
 * @returns {SVGElement}
 */
function buildDeviceIcon(type) {
    const g = svgEl('g', {class: `netlab-icon netlab-icon-${type}`});

    if (type === 'router' || type === 'cloud') {
        g.appendChild(svgEl('circle', {cx: 0, cy: 0, r: 22, fill: '#1d4ed8', stroke: '#1e3a8a', 'stroke-width': 2}));
        // Crossing routing arrows.
        g.appendChild(svgEl('path', {
            d: 'M -11 -6 L 11 6 M 11 -6 L -11 6 M 0 -13 L 0 13 M -13 0 L 13 0',
            stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: '0.9',
        }));
        return g;
    }

    if (type === 'firewall') {
        g.appendChild(svgEl('rect', {x: -26, y: -18, width: 52, height: 36, rx: 3, fill: '#b91c1c', stroke: '#0f172a',
            'stroke-width': 1.8}));
        g.appendChild(svgEl('path', {d: 'M -26 -6 H 26 M -26 6 H 26 M -9 -18 V -6 M 9 -6 V 6 M -9 6 V 18',
            stroke: '#fecaca', 'stroke-width': 1.6, fill: 'none'}));
        return g;
    }

    if (type === 'attacker') {
        g.appendChild(svgEl('rect', {x: -21, y: -18, width: 42, height: 28, rx: 3, fill: '#111827', stroke: '#dc2626',
            'stroke-width': 2}));
        g.appendChild(svgEl('path', {d: 'M -13 -11 L -5 -4 L -13 3 M -1 4 H 11', stroke: '#f87171', 'stroke-width': 2.2,
            fill: 'none'}));
        g.appendChild(svgEl('path', {d: 'M -8 10 L 8 10 L 12 17 L -12 17 Z', fill: '#334155'}));
        return g;
    }

    if (type === 'hypervisor') {
        g.appendChild(svgEl('rect', {x: -26, y: -20, width: 52, height: 40, rx: 5, fill: '#4338ca', stroke: '#0f172a',
            'stroke-width': 1.8}));
        [[-19, -13], [3, -13], [-19, 3], [3, 3]].forEach(([x, y]) => g.appendChild(svgEl('rect', {x, y, width: 16, height: 11,
            rx: 2, fill: '#c7d2fe'})));
        return g;
    }

    if (type === 'switch' || type === 'l3switch' || type === 'hub') {
        const fill = type === 'l3switch' ? '#0f766e' : (type === 'hub' ? '#64748b' : '#0284c7');
        g.appendChild(svgEl('rect', {x: -26, y: -15, width: 52, height: 30, rx: 5, fill, stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('path', {
            d: 'M -16 -5 L 14 -5 M 10 -9 L 15 -5 L 10 -1 M 16 5 L -14 5 M -10 1 L -15 5 L -10 9',
            stroke: '#ffffff', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }));
        return g;
    }

    if (type === 'ap') {
        g.appendChild(svgEl('rect', {x: -22, y: -10, width: 44, height: 22, rx: 5, fill: '#0284c7', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('path', {
            d: 'M -12 -10 L -12 -22 M 12 -10 L 12 -22 M -6 -16 Q 0 -24 6 -16 M -3 -13 Q 0 -18 3 -13',
            stroke: '#0284c7', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round',
        }));
        g.appendChild(svgEl('circle', {cx: 0, cy: 1, r: 3, fill: '#38bdf8'}));
        return g;
    }

    if (type === 'smartphone') {
        g.appendChild(svgEl('rect', {x: -11, y: -20, width: 22, height: 40, rx: 4, fill: '#334155', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('rect', {x: -8, y: -14, width: 16, height: 26, rx: 1, fill: '#38bdf8'}));
        g.appendChild(svgEl('circle', {cx: 0, cy: 16, r: 1.8, fill: '#94a3b8'}));
        return g;
    }

    if (type === 'printer') {
        g.appendChild(svgEl('rect', {x: -22, y: -4, width: 44, height: 20, rx: 4, fill: '#475569', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('rect', {x: -14, y: -16, width: 28, height: 12, fill: '#f8fafc', stroke: '#0f172a', 'stroke-width': 1.5}));
        g.appendChild(svgEl('rect', {x: -12, y: 8, width: 24, height: 10, fill: '#ffffff', stroke: '#0f172a', 'stroke-width': 1.5}));
        return g;
    }

    if (type === 'wlc') {
        g.appendChild(svgEl('rect', {x: -22, y: -10, width: 44, height: 20, rx: 4, fill: '#0e7490', stroke: '#0f172a', 'stroke-width': 1.8}));
        [-12, -4].forEach((x) => g.appendChild(svgEl('rect', {x, y: -4, width: 6, height: 8, rx: 1, fill: '#a5f3fc'})));
        [-4, 0, 4].forEach((r, i) => g.appendChild(svgEl('path', {
            d: `M ${10 - r * 1.5} ${-14 - i * 3} A ${r * 3 + 6} ${r * 3 + 6} 0 0 1 ${10 + r * 1.5} ${-14 - i * 3}`,
            fill: 'none', stroke: '#0e7490', 'stroke-width': 1.8,
        })));
        return g;
    }

    if (type === 'ipphone') {
        g.appendChild(svgEl('rect', {x: -20, y: -8, width: 40, height: 24, rx: 4, fill: '#334155', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('rect', {x: -14, y: -19, width: 28, height: 8, rx: 3, fill: '#475569', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('rect', {x: -14, y: -4, width: 14, height: 7, rx: 1, fill: '#38bdf8'}));
        [-6, 0, 6].forEach((dx) => {
            [6, 11].forEach((dy) => g.appendChild(svgEl('circle', {cx: 6 + dx, cy: dy - 4 + 5, r: 1.6, fill: '#94a3b8'})));
        });
        return g;
    }

    if (type === 'sniffer') {
        g.appendChild(svgEl('rect', {x: -20, y: -16, width: 40, height: 32, rx: 6, fill: '#7c3aed', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('circle', {cx: -2, cy: -2, r: 7, fill: 'none', stroke: '#ffffff', 'stroke-width': 2}));
        g.appendChild(svgEl('line', {x1: 3, y1: 3, x2: 10, y2: 10, stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linecap': 'round'}));
        return g;
    }

    if (type === 'server') {
        g.appendChild(svgEl('rect', {x: -16, y: -22, width: 32, height: 44, rx: 4, fill: '#334155', stroke: '#0f172a', 'stroke-width': 1.8}));
        g.appendChild(svgEl('rect', {x: -11, y: -15, width: 22, height: 6, rx: 1, fill: '#94a3b8'}));
        g.appendChild(svgEl('rect', {x: -11, y: -5, width: 22, height: 6, rx: 1, fill: '#94a3b8'}));
        g.appendChild(svgEl('circle', {cx: 8, cy: 12, r: 2.5, fill: '#22c55e'}));
        return g;
    }

    // PC / Laptop monitor icon.
    g.appendChild(svgEl('rect', {x: -21, y: -18, width: 42, height: 28, rx: 3, fill: '#475569', stroke: '#0f172a', 'stroke-width': 1.8}));
    g.appendChild(svgEl('rect', {x: -17, y: -14, width: 34, height: 20, rx: 1, fill: '#38bdf8'}));
    g.appendChild(svgEl('path', {d: 'M -8 10 L 8 10 L 12 17 L -12 17 Z', fill: '#334155'}));
    return g;
}

/**
 * Interactive SVG Topology Renderer.
 */
export class TopologyCanvas {
    /**
     * @param {SVGSVGElement} svg
     * @param {object} callbacks `{onSelectDevice, onDeviceMoved, onClickLink, onCanvasClick}`
     */
    constructor(svg, callbacks = {}) {
        this.svg = svg;
        this.callbacks = callbacks;
        this.sim = null;
        this.selectedDeviceId = null;
        this.pendingSourceId = null;
        this.dragging = null;
        this.view = {x: 0, y: 0, w: 960, h: 520};
        this.svg.setAttribute('tabindex', '0');
        this.svg.setAttribute('role', 'application');
        this.svg.setAttribute('aria-label', str('ui_netlab_network_topology_canvas'));
        this.applyViewBox();

        this.zonesLayer = svgEl('g', {class: 'netlab-layer-zones'});
        this.linksLayer = svgEl('g', {class: 'netlab-layer-links'});
        this.devicesLayer = svgEl('g', {class: 'netlab-layer-devices'});
        this.animLayer = svgEl('g', {class: 'netlab-layer-anim'});

        this.svg.textContent = '';
        this.svg.appendChild(this.zonesLayer);
        this.svg.appendChild(this.linksLayer);
        this.svg.appendChild(this.devicesLayer);
        this.svg.appendChild(this.animLayer);

        this.tooltipEl = null;
        if (this.svg.parentElement) {
            this.tooltipEl = document.createElement('div');
            this.tooltipEl.className = 'netlab-tooltip is-hidden';
            this.svg.parentElement.appendChild(this.tooltipEl);
        }

        this.bindPointerEvents();
        this.svg.addEventListener('wheel', (evt) => {
            if (!evt.ctrlKey && !evt.altKey) {
                return;
            }
            evt.preventDefault();
            this.zoom(evt.deltaY < 0 ? 0.88 : 1.14);
        }, {passive: false});
    }

    /**
     * Apply current zoom/pan viewBox to the SVG element.
     */
    applyViewBox() {
        this.svg.setAttribute('viewBox', `${this.view.x} ${this.view.y} ${this.view.w} ${this.view.h}`);
    }

    /**
     * Zoom canvas around its center (`factor < 1` zooms in, `factor > 1` zooms out).
     *
     * @param {number} factor
     */
    zoom(factor) {
        const cx = this.view.x + this.view.w / 2;
        const cy = this.view.y + this.view.h / 2;
        const newW = Math.max(320, Math.min(2400, this.view.w * factor));
        const newH = Math.max(180, Math.min(1400, this.view.h * factor));
        this.view.w = newW;
        this.view.h = newH;
        this.view.x = cx - newW / 2;
        this.view.y = cy - newH / 2;
        this.applyViewBox();
    }

    /**
     * Pan canvas by delta in SVG units.
     *
     * @param {number} dx
     * @param {number} dy
     */
    pan(dx, dy) {
        this.view.x += dx;
        this.view.y += dy;
        this.applyViewBox();
    }

    /**
     * Reset zoom and pan to default viewBox.
     */
    resetView() {
        this.view = {x: 0, y: 0, w: 960, h: 520};
        this.applyViewBox();
    }

    /**
     * Show floating hover tooltip with device interfaces, IPs, VLANs, and STP state.
     *
     * @param {object} dev
     * @param {PointerEvent|MouseEvent} evt
     */
    showTooltip(dev, evt) {
        if (!this.tooltipEl || !this.sim || !this.svg.parentElement) {
            return;
        }
        const lines = [`${dev.hostname} (${dev.type.toUpperCase()})`];
        if (dev.defaultGateway) {
            lines.push(`GW: ${dev.defaultGateway}`);
        }
        if (dev.ipv6DefaultGateway) {
            lines.push(`GW6: ${dev.ipv6DefaultGateway}`);
        }
        if (dev.stpStatus?.isRoot) {
            lines.push(str('ui_stp_root_bridge_prio', {stpPriority: dev.stpPriority}));
        }
        for (const iface of dev.interfaces.values()) {
            if (dev.isSwitch() && !iface.linkId && !iface.isSvi) {
                continue;
            }
            const up = this.sim.isLinkUp(dev, iface);
            const st = !iface.adminUp ? 'ADMIN-DOWN' : (up ? (iface.stpState === 'blocking' ? 'BLK' : 'UP') : 'DOWN');
            const addr = iface.ip ? `${iface.ip}/${iface.prefix}` : (iface.ipv6 ? `${iface.ipv6}/${iface.ipv6Prefix}` : '');
            const l2 = dev.isSwitch() && !iface.isSvi
                ? (iface.mode === 'trunk' ? ' [trunk]' : ` [V${iface.accessVlan}]`)
                : '';
            lines.push(`${shortPortLabel(iface.name)}: ${st}${addr ? ` ${addr}` : ''}${l2}`);
        }

        this.tooltipEl.textContent = lines.join('\n');
        this.tooltipEl.classList.remove('is-hidden');
        const wrapRect = this.svg.parentElement.getBoundingClientRect();
        const left = Math.min(wrapRect.width - 230, Math.max(8, evt.clientX - wrapRect.left + 14));
        const top = Math.min(wrapRect.height - 120, Math.max(8, evt.clientY - wrapRect.top + 14));
        this.tooltipEl.style.left = `${left}px`;
        this.tooltipEl.style.top = `${top}px`;
    }

    /**
     * Hide floating hover tooltip.
     */
    hideTooltip() {
        if (this.tooltipEl) {
            this.tooltipEl.classList.add('is-hidden');
        }
    }

    /**
     * Bind drag-and-drop pointer listeners on the SVG root.
     */
    bindPointerEvents() {
        const toSvgCoords = (evt) => {
            const rect = this.svg.getBoundingClientRect();
            const vb = this.svg.viewBox.baseVal;
            const scaleX = (vb && vb.width ? vb.width : rect.width) / (rect.width || 1);
            const scaleY = (vb && vb.height ? vb.height : rect.height) / (rect.height || 1);
            return {
                x: (evt.clientX - rect.left) * scaleX,
                y: (evt.clientY - rect.top) * scaleY,
            };
        };

        this.svg.addEventListener('pointermove', (evt) => {
            if (!this.dragging || !this.sim) {
                return;
            }
            const pt = toSvgCoords(evt);
            const dev = this.sim.getDevice(this.dragging.deviceId);
            if (!dev || dev.locked) {
                return;
            }
            dev.x = Math.max(40, Math.min(720, Math.round(pt.x - this.dragging.dx)));
            dev.y = Math.max(40, Math.min(370, Math.round(pt.y - this.dragging.dy)));
            this.dragging.moved = true;
            this.render(this.sim);
        });

        this.svg.addEventListener('pointerup', () => {
            if (this.dragging) {
                const {deviceId, moved} = this.dragging;
                this.dragging = null;
                if (moved && this.callbacks.onDeviceMoved) {
                    this.callbacks.onDeviceMoved(deviceId);
                }
            }
        });

        this.svg.addEventListener('contextmenu', (evt) => {
            if (evt.target === this.svg) {
                this.fireContext(evt, 'canvas', '', toSvgCoords(evt));
            }
        });

        this.svg.addEventListener('click', (evt) => {
            if (evt.target === this.svg && this.callbacks.onCanvasClick) {
                const pt = toSvgCoords(evt);
                this.callbacks.onCanvasClick(pt);
            }
        });
    }

    /**
     * Report a right click to the workspace, which shows its context menu.
     *
     * @param {MouseEvent} evt
     * @param {string} kind 'device' | 'link' | 'note' | 'canvas'
     * @param {string} id
     * @param {{x: number, y: number}} [pt] canvas coordinates
     */
    fireContext(evt, kind, id, pt) {
        evt.preventDefault();
        evt.stopPropagation();
        this.hideTooltip();
        if (this.callbacks.onContextMenu) {
            this.callbacks.onContextMenu({kind, id, pt, clientX: evt.clientX, clientY: evt.clientY});
        }
    }

    /**
     * Render the full simulator topology (zones, links with LEDs, devices).
     *
     * @param {object} sim NetworkSimulator instance
     */
    render(sim) {
        this.sim = sim;
        this.zonesLayer.textContent = '';
        this.linksLayer.textContent = '';
        this.devicesLayer.textContent = '';

        // 1. Zones.
        for (const z of (sim.zones || [])) {
            const g = svgEl('g', {class: 'netlab-zone'});
            g.appendChild(svgEl('rect', {
                x: z.x, y: z.y, width: z.w, height: z.h, rx: 10,
                fill: z.color || '#f1f5f9', 'fill-opacity': '0.65',
                stroke: '#94a3b8', 'stroke-dasharray': '5,4', 'stroke-width': 1.2,
            }));
            const lbl = svgEl('text', {x: z.x + 10, y: z.y + 18, class: 'netlab-zone-label'});
            lbl.textContent = z.label || '';
            g.appendChild(lbl);
            this.zonesLayer.appendChild(g);
        }

        // 2. Links + live LEDs.
        for (const link of sim.links.values()) {
            const devA = sim.getDevice(link.a.deviceId);
            const devB = sim.getDevice(link.b.deviceId);
            if (!devA || !devB) {
                continue;
            }
            const ifA = devA.getInterface(link.a.iface);
            const ifB = devB.getInterface(link.b.iface);
            const up = ifA && ifB && sim.isLinkUp(devA, ifA);

            const g = svgEl('g', {class: 'netlab-link', 'data-link-id': link.id});
            if (link.cable === 'wireless' || link.cable === 'virtual') {
                const line = svgEl('line', {
                    x1: devA.x, y1: devA.y, x2: devB.x, y2: devB.y,
                    stroke: link.cable === 'virtual' ? '#6366f1' : '#0284c7', 'stroke-width': 2, 'stroke-dasharray': '4,5',
                    class: 'netlab-link-line',
                });
                g.appendChild(line);
                this.linksLayer.appendChild(g);
                continue;
            }
            const strokeColor = link.cable === 'serial' ? '#dc2626' : (up ? '#334155' : '#94a3b8');
            const dash = link.cable === 'crossover' ? '6,4' : (link.cable === 'serial' ? '10,3' : null);

            const line = svgEl('line', {
                x1: devA.x, y1: devA.y, x2: devB.x, y2: devB.y,
                stroke: strokeColor, 'stroke-width': 2.6, 'stroke-dasharray': dash,
                class: `netlab-link-line${up && link.cable !== 'serial' ? ' is-up' : ''}`,
            });
            line.addEventListener('contextmenu', (evt) => this.fireContext(evt, 'link', link.id));
            line.addEventListener('click', (evt) => {
                evt.stopPropagation();
                if (this.callbacks.onClickLink) {
                    this.callbacks.onClickLink(link.id);
                }
            });
            g.appendChild(line);

            // Draw endpoint LEDs and short port labels with offset to avoid overlapping device icons/labels.
            const drawEndpoint = (fromDev, toDev, iface, t) => {
                const lx = fromDev.x + (toDev.x - fromDev.x) * t;
                const ly = fromDev.y + (toDev.y - fromDev.y) * t;
                let ledColor = '#ef4444'; // Red = down.
                if (up) {
                    ledColor = iface.stpState === 'blocking' ? '#f59e0b' : '#22c55e';
                }
                g.appendChild(svgEl('circle', {cx: lx, cy: ly, r: 4.5, fill: ledColor, stroke: '#ffffff', 'stroke-width': 1.2}));
                const txt = svgEl('text', {x: lx + 8, y: ly - 5, class: 'netlab-port-label'});
                txt.textContent = shortPortLabel(iface.name);
                g.appendChild(txt);
            };

            drawEndpoint(devA, devB, ifA, 0.30);
            drawEndpoint(devB, devA, ifB, 0.30);
            this.linksLayer.appendChild(g);
        }

        // 3. Devices.
        for (const dev of sim.devices.values()) {
            const isSelected = dev.id === this.selectedDeviceId;
            const isPending = dev.id === this.pendingSourceId;
            const g = svgEl('g', {
                class: `netlab-device${isSelected ? ' is-selected' : ''}${isPending ? ' is-pending' : ''}${!dev.poweredOn ? ' is-off' : ''}`,
                transform: `translate(${dev.x}, ${dev.y})`,
                'data-device-id': dev.id,
                opacity: dev.poweredOn ? '1' : '0.45',
            });

            if (isSelected || isPending) {
                g.appendChild(svgEl('circle', {
                    cx: 0, cy: 0, r: 30, fill: 'none',
                    stroke: isPending ? '#f59e0b' : '#2563eb',
                    'stroke-width': 2.5, 'stroke-dasharray': isPending ? '4,3' : null,
                }));
            }

            g.appendChild(buildDeviceIcon(dev.type));

            const label = svgEl('text', {x: 0, y: 34, 'text-anchor': 'middle', class: 'netlab-device-label'});
            const guest = dev.vm ? ` [${dev.vm.kind === 'container' ? 'CT' : 'VM'} ${dev.vm.mode}]` : '';
            label.textContent = `${dev.hostname}${guest}`;
            g.appendChild(label);
            if (dev.locked) {
                const lock = svgEl('g', {class: 'netlab-lock', transform: 'translate(14,-24)'});
                lock.appendChild(svgEl('rect', {x: 0, y: 5, width: 10, height: 8, rx: 1.5, fill: '#b45309', stroke: '#0f172a'}));
                lock.appendChild(svgEl('path', {d: 'M2 5 V3 A3 3 0 0 1 8 3 V5', fill: 'none', stroke: '#0f172a', 'stroke-width': 1.6}));
                g.appendChild(lock);
            }

            // Show primary IP underneath host/server devices for quick readability.
            const firstIp = Array.from(dev.interfaces.values()).find((i) => i.ip)?.ip;
            if (firstIp && (dev.isHost() || dev.type === 'hypervisor')) {
                const ipTxt = svgEl('text', {x: 0, y: 47, 'text-anchor': 'middle', class: 'netlab-device-ip'});
                ipTxt.textContent = firstIp;
                g.appendChild(ipTxt);
            }

            g.addEventListener('pointerenter', (evt) => {
                if (!this.dragging) {
                    this.showTooltip(dev, evt);
                }
            });
            g.addEventListener('pointerleave', () => {
                this.hideTooltip();
            });
            g.addEventListener('pointerdown', (evt) => {
                evt.stopPropagation();
                this.hideTooltip();
                if (dev.locked) {
                    return;
                }
                const rect = this.svg.getBoundingClientRect();
                const vb = this.svg.viewBox.baseVal;
                const scaleX = (vb && vb.width ? vb.width : rect.width) / (rect.width || 1);
                const scaleY = (vb && vb.height ? vb.height : rect.height) / (rect.height || 1);
                const px = (evt.clientX - rect.left) * scaleX;
                const py = (evt.clientY - rect.top) * scaleY;
                this.dragging = {deviceId: dev.id, dx: px - dev.x, dy: py - dev.y, moved: false};
            });

            g.addEventListener('contextmenu', (evt) => this.fireContext(evt, 'device', dev.id));
            g.addEventListener('click', (evt) => {
                evt.stopPropagation();
                if (this.callbacks.onSelectDevice) {
                    this.callbacks.onSelectDevice(dev.id);
                }
            });

            this.devicesLayer.appendChild(g);
        }

        // 4. Canvas Notes / Annotations.
        for (const note of (sim.notes || [])) {
            const ng = svgEl('g', {
                class: 'netlab-note',
                transform: `translate(${note.x}, ${note.y})`,
                'data-note-id': note.id,
            });
            const textStr = String(note.text || '');
            const width = Math.max(80, Math.min(260, textStr.length * 7 + 16));
            ng.appendChild(svgEl('rect', {
                x: 0, y: 0, width, height: 26, rx: 4,
                fill: '#fef9c3', stroke: '#ca8a04', 'stroke-width': 1.2,
            }));
            const nt = svgEl('text', {x: 8, y: 17, fill: '#713f12', 'font-size': 12});
            nt.textContent = textStr;
            ng.appendChild(nt);
            ng.addEventListener('contextmenu', (evt) => this.fireContext(evt, 'note', note.id));
            ng.addEventListener('click', (evt) => {
                evt.stopPropagation();
                if (this.callbacks.onNoteClick) {
                    this.callbacks.onNoteClick(note.id);
                }
            });
            this.zonesLayer.appendChild(ng);
        }
    }

    /**
     * Animate a colored PDU envelope travelling from `fromDeviceId` to `toDeviceId`.
     *
     * @param {string} fromDeviceId
     * @param {string} toDeviceId
     * @param {string} protocol
     * @param {number} [durationMs=450]
     */
    animatePacket(fromDeviceId, toDeviceId, protocol = 'ICMP', durationMs = 450) {
        if (!this.sim) {
            return;
        }
        const a = this.sim.getDevice(fromDeviceId);
        const b = this.sim.getDevice(toDeviceId);
        if (!a || !b) {
            return;
        }
        const colors = {
            ARP: '#eab308',
            ICMP: '#22c55e',
            ICMPv6: '#14b8a6',
            TCP: '#3b82f6',
            HTTP: '#8b5cf6',
            DNS: '#ec4899',
            DHCP: '#f97316',
        };
        const fill = colors[protocol] || '#0ea5e9';
        const g = svgEl('g', {class: 'netlab-pdu-envelope'});
        g.appendChild(svgEl('rect', {x: -14, y: -9, width: 28, height: 18, rx: 3, fill, stroke: '#ffffff', 'stroke-width': 1.5}));
        const lbl = svgEl('text', {x: 0, y: 3, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 8, 'font-weight': 'bold'});
        lbl.textContent = String(protocol).slice(0, 4);
        g.appendChild(lbl);
        this.animLayer.appendChild(g);

        const start = performance.now();
        const tick = (now) => {
            const t = Math.min(1, (now - start) / durationMs);
            const x = a.x + (b.x - a.x) * t;
            const y = a.y + (b.y - a.y) * t;
            g.setAttribute('transform', `translate(${x}, ${y})`);
            if (t < 1) {
                requestAnimationFrame(tick);
            } else {
                g.remove();
            }
        };
        requestAnimationFrame(tick);
    }
}
