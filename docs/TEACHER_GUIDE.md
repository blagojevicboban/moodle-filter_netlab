# NetLab — Teacher Guide

NetLab brings an interactive computer networking laboratory directly into Moodle without external servers.

## 1. Installation & Activation
1. Install **`filter_netlab`** first, then **`tiny_netlab`** and **`qtype_netlab`**.
2. Go to **Site administration → Plugins → Filters → Manage filters** and set **NetLab Network Simulator** to **On**.

## 2. Embedding Interactive Labs in Lessons, Pages & Books (`tiny_netlab`)
1. Open any Moodle Page, Book chapter, or Lesson in the TinyMCE editor.
2. Click the **NetLab Network Topology** toolbar button.
3. Choose one of the **14 built-in presets** (or build a custom topology with drag-and-drop devices and cables).
4. Optional: check **Lock topology editing for students** for guided walkthroughs.
5. Click **Insert topology**.

## 3. Creating Auto-Graded Networking Quiz Questions (`qtype_netlab`)
1. In a Moodle Quiz or Question Bank, click **Create a new question → NetLab Network Simulation**.
2. Select a **Base topology preset** — starter grading assertions (JSON) are filled in automatically.
3. Customize assertion weights for **partial credit** (`ping`, `ping6`, `traceroute`, `http`, `dns`, `dhcp`, `interface`, `vlan`, `ospf_neighbor`, `stp_root`, `nat_active`, `vlsm`).
4. During Quiz review, teachers see the student's final topology and a per-test pass/fail breakdown.

## 4. Built-in Lab Presets (14)
1. Basic LAN (Switch + 3 PCs)
2. VLAN + Router-on-a-Stick (Inter-VLAN)
3. STP (802.1D) Loop Prevention
4. OSPFv2 Dynamic Routing (3 Routers)
5. DHCP Relay + DNS + HTTP + ACL
6. Troubleshooting 1 (Router port & Gateway)
7. Static Routing (2 Routers, 3 Networks)
8. VLSM Subnetting (`192.168.10.0/24` → `/26`, `/27`, `/30`)
9. VLAN + 802.1Q Trunk (2 Switches, Isolation)
10. L3 Switch — Inter-VLAN Routing (SVI)
11. NAT / PAT Overload to ISP
12. Extended ACL (Block HTTP, Allow Ping)
13. IPv6 Dual-Stack + NDP + EUI-64
14. Troubleshooting 2 (Wrong VLAN & Shutdown Trunk)
