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
 * Generates authentic Cisco-like `show running-config` output directly from a Device model.
 *
 * @module     filter_netlab/cli/running_config
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable complexity */
/**
 * Format an ACL address specifier back into Cisco IOS syntax.
 *
 * @param {string|object} spec
 * @returns {string}
 */
function formatAclAddr(spec) {
    if (!spec || spec === 'any') {
        return 'any';
    }
    if (typeof spec === 'string') {
        return `host ${spec}`;
    }
    if (!spec.wildcard || spec.wildcard === '0.0.0.0') {
        return `host ${spec.ip}`;
    }
    return `${spec.ip} ${spec.wildcard}`;
}

/**
 * Generate Cisco-like `show running-config` text for a Device.
 *
 * @param {object} dev Device instance
 * @returns {string}
 */
export function generateRunningConfig(dev) {
    const lines = [
        'Building configuration...',
        '',
        'Current configuration :',
        '!',
        `hostname ${dev.hostname}`,
        '!',
    ];

    if (dev.ipRouting && dev.type === 'l3switch') {
        lines.push('ip routing');
    }
    if (dev.ipv6Routing && (dev.type === 'router' || dev.type === 'l3switch')) {
        lines.push('ipv6 unicast-routing');
    }

    // DHCP excluded addresses & pools.
    if (dev.dhcp?.enabled) {
        for (const ip of (dev.dhcp.excludedAddresses || [])) {
            lines.push(`ip dhcp excluded-address ${ip}`);
        }
        for (const pool of (dev.dhcp.pools || [])) {
            lines.push(`ip dhcp pool ${pool.name}`);
            if (pool.network && pool.mask) {
                lines.push(` network ${pool.network} ${pool.mask}`);
            }
            if (pool.defaultRouter) {
                lines.push(` default-router ${pool.defaultRouter}`);
            }
            if (pool.dnsServer) {
                lines.push(` dns-server ${pool.dnsServer}`);
            }
            lines.push('!');
        }
    }

    // STP priority.
    if (dev.isSwitch() && dev.stpPriority !== 32768) {
        lines.push(`spanning-tree vlan 1 priority ${dev.stpPriority}`);
        lines.push('!');
    }

    // VLAN database (non-default VLANs).
    if (dev.isSwitch() && dev.vlans.size > 1) {
        for (const v of dev.vlans.values()) {
            if (v.id === 1) {
                continue;
            }
            lines.push(`vlan ${v.id}`);
            if (v.name) {
                lines.push(` name ${v.name}`);
            }
        }
        lines.push('!');
    }

    // Interfaces.
    for (const iface of dev.interfaces.values()) {
        const hasConfig = Boolean(
            iface.ip || iface.ipv6 || iface.description || iface.mode === 'trunk'
            || (iface.mode === 'access' && iface.accessVlan !== 1)
            || iface.encapsulationVlan !== null || iface.aclIn || iface.aclOut
            || iface.natDirection || iface.helperAddress || iface.ospfCost !== null
            || iface.isSvi || iface.parentInterface || !iface.adminUp
        );
        if (!hasConfig && dev.isSwitch()) {
            continue;
        }
        lines.push(`interface ${iface.name}`);
        if (iface.description) {
            lines.push(` description ${iface.description}`);
        }
        if (iface.encapsulationVlan !== null) {
            lines.push(` encapsulation dot1Q ${iface.encapsulationVlan}`);
        }
        if (iface.mode === 'trunk') {
            lines.push(' switchport mode trunk');
            if (iface.nativeVlan && iface.nativeVlan !== 1) {
                lines.push(` switchport trunk native vlan ${iface.nativeVlan}`);
            }
            if (Array.isArray(iface.allowedVlans)) {
                lines.push(` switchport trunk allowed vlan ${iface.allowedVlans.join(',')}`);
            }
        } else if (iface.mode === 'access' && iface.accessVlan !== 1) {
            lines.push(' switchport mode access');
            lines.push(` switchport access vlan ${iface.accessVlan}`);
        }
        if (iface.ip && iface.mask) {
            lines.push(` ip address ${iface.ip} ${iface.mask}`);
        }
        if (iface.ipv6 && iface.ipv6Prefix) {
            lines.push(` ipv6 address ${iface.ipv6}/${iface.ipv6Prefix}`);
        }
        if (iface.helperAddress) {
            lines.push(` ip helper-address ${iface.helperAddress}`);
        }
        if (iface.natDirection) {
            lines.push(` ip nat ${iface.natDirection}`);
        }
        if (iface.aclIn) {
            lines.push(` ip access-group ${iface.aclIn} in`);
        }
        if (iface.aclOut) {
            lines.push(` ip access-group ${iface.aclOut} out`);
        }
        if (iface.ospfCost !== null) {
            lines.push(` ip ospf cost ${iface.ospfCost}`);
        }
        if (!iface.adminUp) {
            lines.push(' shutdown');
        }
        lines.push('!');
    }

    // OSPFv2.
    if (dev.ospf && (dev.ospf.networks?.length > 0 || dev.ospf.routerId)) {
        lines.push(`router ospf ${dev.ospf.processId ?? 1}`);
        if (dev.ospf.routerId) {
            lines.push(` router-id ${dev.ospf.routerId}`);
        }
        for (const p of (dev.ospf.passiveInterfaces || [])) {
            lines.push(` passive-interface ${p}`);
        }
        for (const net of (dev.ospf.networks || [])) {
            lines.push(` network ${net.network} ${net.wildcard} area ${net.area}`);
        }
        lines.push('!');
    }

    // Static IPv4 & IPv6 routes.
    for (const r of dev.staticRoutes) {
        const target = r.nextHop ? r.nextHop : r.iface;
        lines.push(`ip route ${r.network} ${r.mask} ${target}`);
    }
    for (const r of dev.ipv6StaticRoutes) {
        const target = r.nextHop ? r.nextHop : r.iface;
        lines.push(`ipv6 route ${r.network}/${r.prefix} ${target}`);
    }

    // NAT rules.
    if (dev.nat) {
        for (const s of (dev.nat.staticRules || [])) {
            lines.push(`ip nat inside source static ${s.insideLocal} ${s.insideGlobal}`);
        }
        for (const o of (dev.nat.overloadRules || [])) {
            lines.push(`ip nat inside source list ${o.aclId} interface ${o.interface}${o.overload !== false ? ' overload' : ''}`);
        }
    }

    // ACLs.
    for (const acl of dev.acls.values()) {
        for (const rule of acl.rules) {
            if (acl.type === 'standard') {
                lines.push(`access-list ${acl.id} ${rule.action} ${formatAclAddr(rule.src)}`);
            } else {
                const portPart = rule.dstPort ? ` ${rule.dstPort.op} ${rule.dstPort.port}` : '';
                lines.push(
                    `access-list ${acl.id} ${rule.action} ${rule.protocol || 'ip'} `
                    + `${formatAclAddr(rule.src)} ${formatAclAddr(rule.dst)}${portPart}`
                );
            }
        }
    }

    lines.push('!');
    lines.push('end');
    return lines.join('\n');
}
