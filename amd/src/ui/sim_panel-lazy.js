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
 * Simulation Mode panel renderer (controls, Speed, Device Filter, Complex PDU, Event List and PDU Scenarios).
 *
 * @module     filter_netlab/ui/sim_panel-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable max-len */
import {str} from '../strings-lazy';

/**
 * Render the Simulation Mode panel into `ws.simPanelEl`.
 *
 * @param {object} ws NetLabWorkspace instance
 * @param {object} helpers DOM and formatting helpers
 * @param {Function} helpers.el DOM element factory
 * @param {string[]} helpers.protocols Supported protocol filter list
 * @param {Function} helpers.eventDetail Event detail formatter
 */
export function renderSimulationPanel(ws, {el, protocols, eventDetail}) {
    ws.simPanelEl.textContent = '';
    if (ws.simMode !== 'simulation') {
        return;
    }

    const speedSel = el('select', {
        className: 'netlab-select',
        attrs: {'aria-label': str('ui_simulation_speed')},
        on: {
            change: (evt) => {
                ws.simSpeed = Number(evt.target.value) || 1;
            },
        },
    });
    [0.5, 1, 2, 4].forEach((spd) => {
        const opt = el('option', {text: `${spd}x`, attrs: {value: String(spd)}});
        if (spd === ws.simSpeed) {
            opt.selected = true;
        }
        speedSel.appendChild(opt);
    });

    const devFilterSel = el('select', {
        className: 'netlab-select',
        attrs: {'aria-label': str('ui_filter_events_by_device')},
        on: {
            change: (evt) => {
                ws.deviceFilter = evt.target.value;
                ws.renderSimPanel();
            },
        },
    });
    devFilterSel.appendChild(el('option', {text: str('ui_all_devices'), attrs: {value: ''}}));
    if (ws.sim) {
        for (const d of ws.sim.devices.values()) {
            const opt = el('option', {text: d.hostname, attrs: {value: d.id}});
            if (d.id === ws.deviceFilter) {
                opt.selected = true;
            }
            devFilterSel.appendChild(opt);
        }
    }

    const controls = el('div', {className: 'netlab-sim-controls'}, [
        el('strong', {text: str('ui_simulation_event_list')}),
        el('button', {className: 'netlab-btn-sm', text: str('ui_play'), attrs: {type: 'button'}, on: {click: () => ws.playSimulation()}}),
        el('button', {className: 'netlab-btn-sm', text: str('ui_pause'), attrs: {type: 'button'}, on: {click: () => ws.stopPlayback()}}),
        el('button', {className: 'netlab-btn-sm', text: str('ui_step'), attrs: {type: 'button'}, on: {click: () => ws.stepSimulation()}}),
        el('button', {className: 'netlab-btn-sm', text: str('ui_reset'), attrs: {type: 'button'}, on: {click: () => {
            ws.stopPlayback();
            ws.playbackIndex = 0;
            ws.renderSimPanel();
        }}}),
        el('span', {text: str('ui_speed')}),
        speedSel,
        el('span', {text: str('ui_device')}),
        devFilterSel,
    ]);

    const devList = ws.sim ? Array.from(ws.sim.devices.values()) : [];
    const pduSrcSel = el('select', {className: 'netlab-select', attrs: {'aria-label': str('ui_pdu_source')}});
    devList.forEach((d) => pduSrcSel.appendChild(el('option', {text: d.hostname, attrs: {value: d.id}})));
    const pduProtoSel = el('select', {className: 'netlab-select', attrs: {'aria-label': str('ui_pdu_protocol')}});
    ['ICMP', 'HTTP', 'DNS', 'DHCP'].forEach((p) => pduProtoSel.appendChild(el('option', {text: p, attrs: {value: p}})));
    const pduDstInput = el('input', {className: 'netlab-input', attrs: {type: 'text', placeholder: str('ui_pdu_destination'), style: 'width:140px;'}});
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
                ws.sim.clearTrace();
                let ok = false;
                let detail = '';
                if (proto === 'DHCP') {
                    const r = ws.sim.requestDhcp(srcId);
                    ok = r.success;
                    detail = r.lease?.ip || str('ui_no_lease');
                } else if (proto === 'DNS' && dst) {
                    const r = ws.sim.dnsLookup(srcId, dst);
                    ok = r.found;
                    detail = r.value || 'NXDOMAIN';
                } else if (proto === 'HTTP' && dst) {
                    const r = ws.sim.httpGet(srcId, dst, '/');
                    ok = r.success;
                    detail = str('ui_http_2', {error: r.status || r.error});
                } else if (dst) {
                    const r = ws.sim.ping(srcId, dst, {count: 1, ttl});
                    ok = r.success;
                    detail = r.success ? `TTL=${r.replies[0].ttl}` : str('ui_pdu_failed');
                }
                ws.playbackEvents = [...ws.sim.trace];
                ws.playbackIndex = 0;
                ws.pduScenarios.push({src: srcId, dst: dst || str('ui_broadcast'), type: proto, status: ok ? 'Successful' : 'Failed', detail});
                ws.renderSimPanel();
                ws.playSimulation();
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
        ...protocols.map((proto) => {
            const chk = el('input', {
                attrs: {type: 'checkbox', ...(ws.protocolFilter.has(proto) ? {checked: 'checked'} : {})},
                on: {
                    change: (evt) => {
                        if (evt.target.checked) {
                            ws.protocolFilter.add(proto);
                        } else {
                            ws.protocolFilter.delete(proto);
                        }
                        ws.renderSimPanel();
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

    ws.playbackEvents.forEach((ev, idx) => {
        const pName = ev.protocol || 'L2';
        if (ws.protocolFilter.size > 0 && pName !== 'L2' && !ws.protocolFilter.has(pName)) {
            return;
        }
        if (ws.deviceFilter && ev.deviceId !== ws.deviceFilter && ev.toDeviceId !== ws.deviceFilter) {
            return;
        }
        const row = el('div', {
            className: `netlab-event-row${idx === ws.playbackIndex - 1 ? ' is-current' : ''}${ev.action === 'drop' ? ' is-drop' : ''}`,
            text: `${String(ev.time).padStart(3)}ms | ${ev.deviceId} (${ev.iface || '-'}) | ${ev.protocol || 'L2'} | ${ev.action}${ev.toDeviceId ? ` -> ${ev.toDeviceId}` : ''}${eventDetail(ev.frame)}${ev.reason ? ` — ${ev.reason}` : ''}`,
            on: {
                click: () => {
                    pduDetailEl.textContent = '';
                    pduDetailEl.appendChild(ws.buildOsiInspector(ev, idx));
                },
            },
        });
        listEl.appendChild(row);
    });

    ws.simPanelEl.appendChild(controls);
    ws.simPanelEl.appendChild(complexBar);
    ws.simPanelEl.appendChild(filterBar);
    ws.simPanelEl.appendChild(el('div', {className: 'netlab-sim-grid'}, [listEl, pduDetailEl]));

    if (ws.pduScenarios.length > 0) {
        const pduTable = el('div', {className: 'netlab-pdu-scenarios'}, [
            el('div', {className: 'netlab-sim-controls'}, [
                el('strong', {text: str('ui_pdu_list')}),
                el('button', {
                    className: 'netlab-btn-sm',
                    text: str('ui_clear'),
                    attrs: {type: 'button'},
                    on: {
                        click: () => {
                            ws.pduScenarios = [];
                            ws.renderSimPanel();
                        },
                    },
                }),
            ]),
            ...ws.pduScenarios.map((s, i) => el('div', {
                className: 'netlab-event-row',
                text: `#${i + 1} | ${s.status === 'Successful' ? str('ui_pdu_successful') : str('ui_pdu_failed')} | ${s.type} | ${s.src} -> ${s.dst} (${s.detail})`,
            })),
        ]);
        ws.simPanelEl.appendChild(pduTable);
    }
}
