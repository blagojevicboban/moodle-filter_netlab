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
import {HostPromptSession} from '../../amd/src/cli/host_prompt-lazy.js';
import * as configText from '../../amd/src/engine/config_text-lazy.js';
import {queueLoad} from '../../amd/src/engine/loadtest-lazy.js';
import {gradeTopology} from '../../amd/src/grader.js';
import {NETLAB_PRESETS} from '../../amd/src/presets.js';

const copy = (key) => JSON.parse(JSON.stringify(NETLAB_PRESETS[key].topology));
const load = (topology) => {
    const sim = NetworkSimulator.fromJSON(typeof topology === 'string' ? copy(topology) : topology);
    sim.converge();
    return sim;
};
const shell = (sim, id) => new HostPromptSession(sim, sim.getDevice(id));

describe('DNS', () => {
    it('follows referrals from the root and caches the answer', () => {
        const sim = load('dns_hierarchy');
        assert.equal(sim.dnsLookup('PC1', 'www.skola.rs').value, '192.168.1.80');
        assert.deepEqual(['ROOT', 'TLD-RS', 'NS-SKOLA'].map((id) => sim.getDevice(id).dnsLog.length), [1, 1, 1]);
        assert.match(sim.getDevice('ROOT').dnsLog[0].result, /referral rs/);
        assert.equal(sim.dnsLookup('PC1', 'www.skola.rs').cached, true);
        assert.equal(sim.getDevice('ROOT').dnsLog.length, 1);
        assert.equal(sim.dnsLookup('PC1', 'nema.skola.rs').found, false);
    });

    it('answers every record type and nslookup', () => {
        const pc = shell(load('dns_hierarchy'), 'PC1');
        assert.match(pc.execute('nslookup -type=mx skola.rs'), /preference 10, mail\.skola\.rs/);
        assert.match(pc.execute('nslookup -type=txt skola.rs'), /v=spf1/);
        assert.match(pc.execute('nslookup 192.168.1.80'), /www\.skola\.rs/);
        assert.match(pc.execute('nslookup portal.skola.rs'), /192\.168\.1\.80/);
        assert.match(pc.execute('nslookup -type=aaaa www.skola.rs'), /2001:db8::80/);
        assert.match(pc.execute('nslookup www.skola.rs 192.168.1.3'), /Referral: rs/);
    });

    it('grades the MX exercise', () => {
        const topology = copy('dns_mail_mx');
        const tests = [
            {type: 'dns_record', server: 'SRV', name: 'skola.rs', recordType: 'MX', value: 'mail.skola.rs'},
            {type: 'dns', src: 'PC1', hostname: 'skola.rs', recordType: 'MX', expectValue: 'mail.skola.rs'},
        ];
        assert.equal(gradeTopology(topology, tests).fraction, 0);
        const server = topology.devices.find((d) => d.id === 'SRV');
        server.dns.records.push({name: 'skola.rs', type: 'MX', priority: 10, value: 'mail.skola.rs'});
        assert.equal(gradeTopology(topology, tests).fraction, 1);
        assert.match(shell(load(topology), 'PC1').execute('mail send mx ana@skola.rs Zdravo'), /Mail sent/);
    });
});

describe('DHCP', () => {
    it('runs discover, offer, request and acknowledge with the lease options', () => {
        const sim = load('dhcp_dora');
        sim.clearTrace();
        assert.equal(sim.requestDhcp('PC1').lease.ip, '192.168.1.50');
        const ops = sim.trace.filter((e) => e.action === 'transmit' && e.frame?.payload?.protocol === 'DHCP'
            && (e.deviceId === 'PC1' || e.deviceId === 'SRV')).map((e) => e.frame.payload.op);
        assert.deepEqual(ops, ['discover', 'offer', 'request', 'ack']);
        const offer = sim.trace.find((e) => e.frame?.payload?.op === 'offer').frame.payload;
        assert.equal(offer.yiaddr, '192.168.1.50');
        assert.deepEqual([offer.options[1], offer.options[3], offer.options[51]], ['255.255.255.0', '192.168.1.1', 86400]);
        assert.match(shell(sim, 'SRV').execute('dhcplog'), /DHCPREQUEST/);
    });

    it('honours a reservation and reports an empty pool', () => {
        const topology = copy('dhcp_dora');
        topology.devices.find((d) => d.id === 'SRV').dhcp.reservations = [{mac: '02:00:5e:aa:bb:02', ip: '192.168.1.200'}];
        assert.equal(load(topology).requestDhcp('PC2').lease.ip, '192.168.1.200');
        const broken = load('troubleshooting_dhcp');
        assert.equal(broken.requestDhcp('PC1').success, false);
        broken.getDevice('R1').getInterface('g0/0').helperAddress = '10.0.0.2';
        assert.equal(broken.requestDhcp('PC1').success, true);
        assert.equal(broken.requestDhcp('PC2').success, false);
        assert.match(shell(broken, 'SRV').execute('dhcplog'), /no free addresses/);
    });
});

describe('Web server', () => {
    it('serves virtual hosts, redirects, protected paths and logs them', () => {
        const topology = copy('http_vhosts');
        topology.devices.find((d) => d.id === 'SRV').http.vhosts.push({host: 'blog.skola.rs', documentRoot: '/var/www/blog'});
        const sim = load(topology);
        const pc = shell(sim, 'PC1');
        assert.match(pc.execute('curl http://blog.skola.rs/'), /Blog/);
        assert.match(pc.execute('curl http://www.skola.rs/'), /Skola/);
        assert.match(pc.execute('curl -i http://www.skola.rs/staro'), /301 Moved Permanently[\s\S]*Location: \/docs\/plan\.txt/);
        assert.match(pc.execute('curl -I http://www.skola.rs/docs/plan.txt'), /Content-Type: text\/plain/);
        assert.match(pc.execute('curl -i http://www.skola.rs/admin'), /401 Unauthorized/);
        assert.match(pc.execute('curl -i -u admin:netlab2026 http://www.skola.rs/admin'), /404 Not Found/);
        assert.match(pc.execute('curl -i -X POST -d x http://www.skola.rs/docs'), /403 Forbidden/);
        assert.match(shell(sim, 'SRV').execute('accesslog'), /"GET \/staro HTTP\/1\.1" 301/);
        const etag = sim.httpGet('PC1', 'www.skola.rs').headers.ETag;
        assert.equal(sim.httpRequest('PC1', {host: 'www.skola.rs', headers: {'If-None-Match': etag}}).status, 304);
    });

    it('creates, replaces and deletes content', () => {
        const topology = copy('http_vhosts');
        topology.devices.find((d) => d.id === 'SRV').http.writable = true;
        const sim = load(topology);
        const send = (method, path, body) => sim.httpRequest('PC1', {host: 'www.skola.rs', method, path, body}).status;
        assert.deepEqual([send('POST', '/docs', 'a'), send('PUT', '/x.txt', 'a'), send('PUT', '/x.txt', 'b'),
            send('DELETE', '/x.txt'), send('DELETE', '/x.txt'), send('POST', '/docs', ''), send('PATCH', '/', 'a')],
        [201, 201, 200, 200, 404, 400, 400]);
    });

    it('balances requests behind a reverse proxy', () => {
        const topology = copy('reverse_proxy');
        topology.devices.find((d) => d.id === 'PROXY').http.proxy = [{path: '/', upstreams: ['192.168.1.101', '192.168.1.102']}];
        const sim = load(topology);
        const bodies = [1, 2, 3].map(() => sim.httpGet('PC1', '192.168.1.100').body);
        assert.deepEqual(bodies, ['<h1>APP1</h1>', '<h1>APP2</h1>', '<h1>APP1</h1>']);
        sim.getDevice('APP2').http.enabled = false;
        assert.equal(sim.httpGet('PC1', '192.168.1.100').status, 502);
        const check = {type: 'proxy_pass', server: 'PROXY', upstream: '192.168.1.101,192.168.1.102'};
        assert.equal(gradeTopology(topology, [check]).fraction, 1);
    });

    it('shows the bottleneck in a load test', () => {
        const sim = load('http_load_test');
        const one = sim.loadTest('PC1', 'http://192.168.1.100/', 100, 1);
        const ten = sim.loadTest('PC1', 'http://192.168.1.100/', 100, 10);
        const many = sim.loadTest('PC1', 'http://192.168.1.100/', 100, 50);
        assert.ok(ten.rps > one.rps && ten.meanMs > one.meanMs, JSON.stringify({one, ten}));
        assert.equal(ten.failed, 0);
        assert.ok(many.failed > 0, JSON.stringify(many));
        assert.equal(sim.loadTest('PC1', 'http://192.168.1.100/', 100, 10).rps, ten.rps);
        assert.equal(queueLoad({workers: 1, serviceMs: 10, backlog: 10}, 10, 1, 0).rps, 100);
        assert.match(shell(sim, 'PC1').execute('ab -n 20 -c 4 http://192.168.1.100/'), /Requests per second/);
    });
});

describe('File and mail services', () => {
    it('transfers files in passive and active mode', () => {
        const sim = load('file_service_ftp');
        const pc = shell(sim, 'PC1');
        assert.match(pc.execute('ftp 192.168.1.100 ana tajna123 ls'), /raspored\.txt/);
        assert.match(pc.execute('ftp 192.168.1.100 ana tajna123 put domaci.txt Gotovo'), /226/);
        sim.clearTrace();
        assert.match(pc.execute('ftp 192.168.1.100 ana tajna123 get domaci.txt active'), /Gotovo/);
        assert.ok(sim.trace.some((e) => e.frame?.l4?.srcPort === 20));
        assert.match(pc.execute('ftp 192.168.1.100 ana pogresna ls'), /530/);
        const res = gradeTopology(sim.toJSON(), [{type: 'ftp_file', server: 'SRV', filename: 'domaci.txt'},
            {type: 'ftp', src: 'PC1', dst: '192.168.1.100', username: 'ana', password: 'tajna123'}]);
        assert.equal(res.fraction, 1, JSON.stringify(res.results));
    });

    it('keeps folders and the seen flag over IMAP', () => {
        const pc = shell(load('email_imap'), 'PC1');
        assert.match(pc.execute('mail imap 192.168.1.100 ana@skola.rs'), /#1 N /);
        assert.doesNotMatch(pc.execute('mail imap 192.168.1.100 ana@skola.rs'), /#1 N /);
        assert.match(pc.execute('mail move 192.168.1.100 ana@skola.rs 1 Skola'), /moved/);
        assert.match(pc.execute('mail imap 192.168.1.100 ana@skola.rs Skola'), /Vezba/);
    });

    it('reads and writes the service settings as text', () => {
        const records = configText.dnsRecords.parse('skola.rs MX 5 mail.skola.rs\nwww.skola.rs A 10.0.0.1');
        assert.equal(records[0].priority, 5);
        assert.equal(configText.dnsRecords.format(records), 'skola.rs MX 5 mail.skola.rs\nwww.skola.rs A 10.0.0.1');
        assert.throws(() => configText.dnsRecords.parse('www A nonsense'));
        const pools = configText.dhcpPools.parse('192.168.1.0/24 192.168.1.1 - 192.168.1.10 192.168.1.20');
        assert.deepEqual([pools[0].mask, pools[0].dnsServer], ['255.255.255.0', null]);
        assert.deepEqual(configText.files.parse('/a = x = y'), {'/a': 'x = y'});
    });
});
