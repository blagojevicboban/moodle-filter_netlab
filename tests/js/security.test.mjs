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
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

import {NetworkSimulator} from '../../amd/src/engine/simulator-lazy.js';
import {arpSpoof, changeMac, crackWireless, listWireless, scan, synFlood, targetsOf} from '../../amd/src/engine/attack-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';
import {IosSession} from '../../amd/src/cli/ios-lazy.js';
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';

const port = (ip, extra = {}) => [{name: 'FastEthernet0', ip, mask: '255.255.255.0', ...extra}];
const cable = (n, id, sw, p) => ({id: `L${n}`, from: `${id}:FastEthernet0`, to: `${sw}:FastEthernet0/${p}`, cable: 'straight'});

const lan = (change = () => {}) => {
    const topology = {
        schema: 'netlab/v1',
        devices: [
            {id: 'SW', type: 'switch', ids: {enabled: true}},
            {id: 'PC', type: 'pc', interfaces: port('192.168.1.10'), defaultGateway: '192.168.1.1'},
            {id: 'GW', type: 'server', interfaces: port('192.168.1.1'), http: {enabled: true}, sshEnabled: true},
            {id: 'KALI', type: 'attacker', interfaces: port('192.168.1.66'), defaultGateway: '192.168.1.1'},
        ],
        links: [cable(1, 'PC', 'SW', 1), cable(2, 'GW', 'SW', 2), cable(3, 'KALI', 'SW', 3)],
    };
    change(topology);
    const sim = NetworkSimulator.fromJSON(topology);
    sim.converge();
    return sim;
};

describe('scanning', () => {
    it('finds hosts and open ports, and the IDS sees the scan', () => {
        const sim = lan();
        const kali = sim.getDevice('KALI');
        assert.deepEqual(targetsOf(sim, kali, '192.168.1.0/24'), ['192.168.1.1', '192.168.1.10']);
        const [gw] = scan(sim, kali, {target: '192.168.1.1', ports: [22, 23, 80, 443]});
        assert.deepEqual(gw.ports.map((p) => p.state), ['open', 'closed', 'open', 'closed']);
        assert.ok(sim.getDevice('SW').idsAlerts.some((a) => a.kind === 'port_scan'));
    });

    it('hides among decoys', () => {
        const sim = lan();
        scan(sim, sim.getDevice('KALI'), {target: '192.168.1.1', ports: [21, 22, 23, 80], decoys: ['192.168.1.50']});
        const alerts = sim.getDevice('SW').idsAlerts.filter((a) => a.kind === 'port_scan');
        assert.equal(alerts.length, 2);
    });
});

describe('ARP spoofing', () => {
    it('puts the attacker in the middle', () => {
        const sim = lan();
        const kali = sim.getDevice('KALI');
        assert.equal(arpSpoof(sim, kali, '192.168.1.10', '192.168.1.1').success, true);
        kali.capturedPackets = [];
        assert.equal(sim.ping('PC', '192.168.1.1', {count: 1}).success, true);
        assert.ok(kali.capturedPackets.length > 0);
        assert.ok(sim.getDevice('SW').idsAlerts.some((a) => a.kind === 'arp_spoof'));
    });

    it('is stopped by ARP inspection', () => {
        const sim = lan((t) => {
            t.devices[0].arpInspection = {enabled: true, bindings: ['PC', 'GW'].map((id) => {
                const dev = NetworkSimulator.fromJSON(t).getDevice(id);
                return {ip: dev.getInterface('FastEthernet0').ip, mac: dev.getInterface('FastEthernet0').mac};
            })};
            t.devices[1].interfaces[0].mac = '02:00:00:00:00:10';
            t.devices[2].interfaces[0].mac = '02:00:00:00:00:01';
            t.devices[0].arpInspection.bindings = [{ip: '192.168.1.10', mac: '02:00:00:00:00:10'},
                {ip: '192.168.1.1', mac: '02:00:00:00:00:01'}];
        });
        assert.equal(arpSpoof(sim, sim.getDevice('KALI'), '192.168.1.10', '192.168.1.1').success, false);
        assert.equal(sim.ping('PC', '192.168.1.1', {count: 1}).success, true);
    });
});

describe('DHCP snooping', () => {
    const rogue = (snooping) => lan((t) => {
        t.devices[1] = {id: 'PC', type: 'pc'};
        t.devices[2].dhcp = {enabled: false};
        t.devices[3].dhcp = {enabled: true, pools: [{network: '192.168.1.0', mask: '255.255.255.0', startIp: '192.168.1.200',
            endIp: '192.168.1.210', defaultRouter: '192.168.1.66'}]};
        if (snooping) {
            t.devices[0].dhcpSnooping = {enabled: true};
        }
    });

    it('stops a rogue server on an untrusted port', () => {
        assert.equal(rogue(false).requestDhcp('PC').success, true);
        assert.equal(rogue(true).requestDhcp('PC').success, false);
    });
});

describe('SYN flood', () => {
    it('fills the queue unless the server uses SYN cookies', () => {
        const sim = lan();
        assert.equal(synFlood(sim, sim.getDevice('KALI'), '192.168.1.1', 80, 100).refusing, true);
        assert.equal(sim.httpGet('PC', '192.168.1.1', '/').success, false);
        const safe = lan((t) => {
            t.devices[2].synCookies = true;
        });
        synFlood(safe, safe.getDevice('KALI'), '192.168.1.1', 80, 100);
        assert.equal(safe.httpGet('PC', '192.168.1.1', '/').success, true);
        assert.ok(safe.getDevice('SW').idsAlerts.some((a) => a.kind === 'syn_flood'));
    });
});

describe('zone firewall', () => {
    const walled = (rules) => {
        const sim = NetworkSimulator.fromJSON({
            schema: 'netlab/v1',
            devices: [
                {id: 'FW', type: 'firewall', firewall: {enabled: true, rules}, interfaces: [
                    {name: 'GigabitEthernet0/0', ip: '203.0.113.1', mask: '255.255.255.0'},
                    {name: 'GigabitEthernet0/1', ip: '192.168.1.1', mask: '255.255.255.0'},
                    {name: 'GigabitEthernet0/2', ip: '172.16.0.1', mask: '255.255.255.0'}]},
                {id: 'OUT', type: 'pc', interfaces: port('203.0.113.9'), defaultGateway: '203.0.113.1'},
                {id: 'IN', type: 'pc', interfaces: port('192.168.1.10'), defaultGateway: '192.168.1.1'},
                {id: 'WEB', type: 'server', interfaces: port('172.16.0.10'), defaultGateway: '172.16.0.1', http: {enabled: true}},
            ],
            links: [
                {id: 'L1', from: 'OUT:FastEthernet0', to: 'FW:GigabitEthernet0/0', cable: 'crossover'},
                {id: 'L2', from: 'IN:FastEthernet0', to: 'FW:GigabitEthernet0/1', cable: 'crossover'},
                {id: 'L3', from: 'WEB:FastEthernet0', to: 'FW:GigabitEthernet0/2', cable: 'crossover'},
            ],
        });
        sim.converge();
        return sim;
    };

    it('lets inside out, keeps outside out and publishes only the permitted port', () => {
        assert.equal(walled([]).ping('IN', '203.0.113.9').success, true);
        assert.equal(walled([]).ping('OUT', '192.168.1.10').success, false);
        assert.equal(walled([]).httpGet('OUT', '172.16.0.10', '/').success, false);
        const web = walled([{from: 'outside', to: 'dmz', protocol: 'tcp', port: 80, action: 'permit'}]);
        assert.equal(web.httpGet('OUT', '172.16.0.10', '/').success, true);
        assert.equal(web.ping('OUT', '172.16.0.10').success, false);
        assert.equal(web.toJSON().devices[0].interfaces[2].zone, 'dmz');
    });
});

describe('forward proxy', () => {
    it('fetches permitted pages and refuses blocked names', () => {
        const sim = lan((t) => {
            t.devices[1].proxy = '192.168.1.1:8080';
            t.devices[2].forwardProxy = {enabled: true, blocked: ['igre.rs']};
            t.devices[2].dnsServer = '192.168.1.1';
            t.devices[2].dns = {enabled: true, records: [{name: 'www.skola.rs', type: 'A', value: '192.168.1.66'}]};
            t.devices[3].http = {enabled: true};
        });
        assert.equal(sim.httpRequest('PC', {host: 'www.skola.rs'}).status, 200);
        assert.equal(sim.httpRequest('PC', {host: 'brze.igre.rs'}).status, 403);
    });
});

describe('wireless', () => {
    const wifi = (point, client) => {
        const sim = NetworkSimulator.fromJSON({schema: 'netlab/v1', devices: [
            {id: 'AP', type: 'ap', wireless: {ssid: 'Skola', ...point}},
            {id: 'LAP', type: 'laptop', wireless: {ssid: 'Skola', ...client},
                interfaces: [{name: 'Wireless0', mac: '02:00:00:00:00:aa'}]},
            {id: 'KALI', type: 'attacker'},
        ], links: []});
        sim.converge();
        return sim;
    };

    it('checks the key and the address list, which a changed address passes', () => {
        const key = {security: 'wep', passphrase: 'abcde'};
        assert.equal(wifi(key, key).getDevice('LAP').wireless.associatedAp, 'AP');
        assert.equal(wifi({...key, macFilter: ['02:00:00:00:00:bb']}, key).getDevice('LAP').wireless.associatedAp, null);
        const sim = wifi({...key, macFilter: ['02:00:00:00:00:bb']}, key);
        changeMac(sim, sim.getDevice('LAP'), 'Wireless0', '02:00:00:00:00:bb');
        assert.equal(sim.getDevice('LAP').wireless.associatedAp, 'AP');
    });

    it('shows hidden names and cracks WEP and weak passphrases only', () => {
        const hidden = wifi({security: 'wpa2', passphrase: 'Duga!Fraza#2026', hidden: true}, {});
        assert.equal(listWireless(hidden)[0].hidden, true);
        assert.equal(crackWireless(hidden, 'Skola').found, false);
        assert.equal(crackWireless(wifi({security: 'wep', passphrase: 'Duga!Fraza#2026'}, {}), 'Skola').found, true);
        assert.equal(crackWireless(wifi({security: 'wpa2', passphrase: 'lozinka123'}, {}), 'Skola').key, 'lozinka123');
    });
});

describe('security presets', () => {
    const run = (key, tests, solve = () => {}) => {
        const sim = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(NETLAB_PRESETS[key].topology)));
        sim.converge();
        solve(sim, (id, ...lines) => {
            const cli = new IosSession(sim, sim.getDevice(id));
            ['enable', 'configure terminal', ...lines, 'end'].forEach((l) => cli.execute(l));
            return cli;
        });
        sim.converge();
        return gradeTopology(sim, tests).results.map((r) => r.passed);
    };

    it('publishes only the web server through the firewall', () => {
        const tests = [{id: 'T1', type: 'http', src: 'OUT', host: '172.16.0.10', expectStatus: 200}];
        assert.deepEqual(run('firewall_dmz', tests), [false]);
        assert.deepEqual(run('firewall_dmz', tests, (s, ios) => ios('FW', 'firewall permit tcp outside dmz 80')), [true]);
    });

    it('detects a scan once the IDS is on', () => {
        const tests = [{id: 'T1', type: 'port_scan', attacker: 'KALI', target: '192.168.1.20', ids: 'SW1'}];
        assert.deepEqual(run('port_scan_ids', tests), [false]);
        assert.deepEqual(run('port_scan_ids', tests, (s, ios) => ios('SW1', 'ids enable')), [true]);
    });

    it('stops ARP spoofing with inspection', () => {
        const tests = [{id: 'T1', type: 'arp_attack', attacker: 'KALI', victim: '192.168.1.10', gateway: '192.168.1.1'},
            {id: 'T2', type: 'ping', src: 'PC1', dst: '192.168.1.1', expectSuccess: true}];
        assert.deepEqual(run('arp_mitm', tests), [false, true]);
        assert.deepEqual(run('arp_mitm', tests, (s, ios) => ios('SW1',
            'ip arp inspection binding 192.168.1.10 0200.0000.0010',
            'ip arp inspection binding 192.168.1.1 02:00:00:00:00:01',
            'ip arp inspection binding 192.168.1.66 ' + s.getDevice('KALI').getInterface('FastEthernet0').mac)), [true, true]);
    });

    it('gets the address from the real server with snooping', () => {
        const tests = [{id: 'T1', type: 'dhcp', client: 'PC1', expectSubnet: '192.168.1.0/24'},
            {id: 'T2', type: 'dhcp_snooping', device: 'SW1', trustedPort: 'FastEthernet0/3'}];
        let before = null;
        run('dhcp_snooping', [], (s) => {
            s.requestDhcp('PC1');
            before = s.getDevice('PC1').defaultGateway;
        });
        assert.equal(before, '192.168.1.66');
        let after = null;
        const res = run('dhcp_snooping', tests, (s, ios) => {
            const cli = ios('SW1', 'ip dhcp snooping', 'interface FastEthernet0/3', 'ip dhcp snooping trust');
            s.requestDhcp('PC1');
            after = s.getDevice('PC1').defaultGateway;
            cli.execute('configure terminal');
        });
        assert.equal(after, '192.168.1.1');
        assert.deepEqual(res, [true, true]);
    });

    it('filters domains at the proxy', () => {
        const tests = [{id: 'T1', type: 'proxy_block', server: 'PROXY', domain: 'www.igre.rs'},
            {id: 'T2', type: 'http', src: 'PC1', host: 'www.skola.rs', expectStatus: 200}];
        assert.deepEqual(run('proxy_filter', tests, (s) => {
            s.getDevice('PC1').proxy = '192.168.1.5:8080';
            s.getDevice('PROXY').forwardProxy.blocked = ['igre.rs'];
        }), [true, true]);
    });

    it('hardens the wireless network', () => {
        const tests = [{id: 'T1', type: 'wifi_security', device: 'AP', security: 'wpa2'},
            {id: 'T2', type: 'ping', src: 'LAP', dst: '192.168.1.20', expectSuccess: true}];
        assert.deepEqual(run('wifi_hardening', tests), [false, true]);
        assert.deepEqual(run('wifi_hardening', tests, (s) => {
            ['AP', 'LAP'].forEach((id) => Object.assign(s.getDevice(id).wireless, {security: 'wpa2', passphrase: 'Duga!Fraza#2026'}));
        }), [true, true]);
    });

    it('runs the tools from the prompt of the attacker only', () => {
        const sim = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(NETLAB_PRESETS.port_scan_ids.topology)));
        sim.converge();
        const kali = new HostPromptSession(sim, sim.getDevice('KALI'));
        assert.match(kali.execute('nmap -sV -p 22,80 192.168.1.20'), /22\/tcp\s+open\s+ssh OpenSSH/);
        assert.match(kali.execute('nmap -sn 192.168.1.0/24'), /2 host\(s\) up/);
        assert.match(kali.execute('hping3 -S -p 80 -c 5 192.168.1.20'), /5 SYN packets/);
        assert.match(new HostPromptSession(sim, sim.getDevice('PC1')).execute('nmap -sn 192.168.1.0/24'), /not recognized/);
    });

    it('shows the security settings in the running configuration', () => {
        const sim = NetworkSimulator.fromJSON(JSON.parse(JSON.stringify(NETLAB_PRESETS.firewall_dmz.topology)));
        const cli = new IosSession(sim, sim.getDevice('FW'));
        ['enable', 'configure terminal', 'firewall permit tcp outside dmz 80', 'end'].forEach((l) => cli.execute(l));
        const config = cli.execute('show running-config');
        assert.match(config, /firewall permit tcp outside dmz 80/);
        assert.match(config, /zone-member dmz/);
        assert.match(cli.execute('show firewall'), /Firewall is enabled/);
    });
});
