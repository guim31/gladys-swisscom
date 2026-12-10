// -----------------------------------------------------------------------------
// What the integration keeps of the answers of the box:
//
//   - DeviceInfo:get (public): model, serial number, firmware, base MAC,
//     uptime in seconds;
//   - NMC:getWANStatus (public): link type (dsl, vdsl, gpon, ethernet…),
//     link state, connection state; Internet is up the way the web interface
//     decides it (pyinternetbox `_has_internet`);
//   - NeMo.Intf.dsl0:getMIBs (VDSL, G.fast) or NeMo.Intf.veip0:get (fibre):
//     the synchronisation rates of the line, in kbit/s;
//   - Devices:get (session): the devices of the home network. The list also
//     holds the interfaces of the box (ETH0, wl0…), its Wi-Fi access points
//     and its phone accounts: only entries keyed by a MAC address and tagged
//     `lan`, without `self`, `interface` or `vap`, are network devices.
//
// Every field is optional: Internet-Box 2, 3, 4, 5 and their firmwares do not
// expose the same ones, and a missing field gives null, never a made-up value.
// -----------------------------------------------------------------------------

const text = (value) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);

const number = (value) => {
  if (typeof value === 'boolean' || value === null || value === undefined || value === '') {
    return null;
  }
  const raw = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isFinite(raw) ? raw : null;
};

const round = (value, digits) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/** kbit/s → Mbit/s, or null. A line never syncs at 0. */
export function kbpsToMbps(value) {
  const kbps = number(value);
  if (kbps === null || kbps <= 0) {
    return null;
  }
  return round(kbps / 1000, 2);
}

/** A MAC address as aa:bb:cc:dd:ee:ff, from "AA:BB:CC:DD:EE:FF", "aa-bb-…"; else null. */
export function normalizeMac(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const parts = value.trim().split(/[-:]/);
  if (parts.length !== 6 || !parts.every((part) => /^[0-9a-f]{2}$/i.test(part))) {
    return null;
  }
  const mac = parts.join(':').toLowerCase();
  return mac === '00:00:00:00:00:00' || mac === 'ff:ff:ff:ff:ff:ff' ? null : mac;
}

/** DeviceInfo:get → { model, serial, firmware, baseMac, uptimeSeconds }. */
export function parseInfo(status) {
  const info = status && typeof status === 'object' ? status : {};
  const uptime = number(info.UpTime);
  return {
    model: text(info.ModelName) ?? text(info.ProductClass),
    serial: text(info.SerialNumber),
    firmware: text(info.SoftwareVersion),
    baseMac: normalizeMac(info.BaseMAC),
    uptimeSeconds: uptime !== null && uptime >= 0 ? Math.floor(uptime) : null,
  };
}

/** The kind of line, from the LinkType of the WAN: 'dsl', 'fiber' or null. */
export function lineKind(linkType) {
  const type = (text(linkType) ?? '').toLowerCase();
  if (/dsl|g\.?fast/.test(type)) {
    return 'dsl';
  }
  if (/gpon|pon|veip/.test(type)) {
    return 'fiber';
  }
  return null;
}

/** NMC:getWANStatus → { internet, linkUp, linkType, line }. */
export function parseWan(data) {
  const wan = data && typeof data === 'object' ? data : {};
  const linkState = (text(wan.LinkState) ?? '').toLowerCase();
  const state = text(wan.ConnectionState);
  const linkUp = linkState ? linkState === 'up' : null;
  let internet = null;
  // Without a connection state, nothing is known (no outage made up).
  if (state !== null && linkUp !== null) {
    const up =
      state === 'Bound' ||
      state === 'Connected' ||
      (state === 'Renewing' && (text(wan.Protocol) ?? '').toLowerCase() === 'dhcp');
    // IPAddress is only given with a session; 0.0.0.0 means no address yet.
    internet = up && linkUp === true && wan.IPAddress !== '0.0.0.0';
  }
  return {
    internet,
    linkUp,
    linkType: text(wan.LinkType),
    line: lineKind(wan.LinkType),
  };
}

/** The first object of a tree holding DownstreamCurrRate (the MIB of the line). */
function findLine(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 4) {
    return null;
  }
  if ('DownstreamCurrRate' in node || 'UpstreamCurrRate' in node) {
    return node;
  }
  for (const value of Object.values(node)) {
    const found = findLine(value, depth + 1);
    if (found) {
      return found;
    }
  }
  return null;
}

/**
 * NeMo dsl0 MIBs ({ dsl: { dsl0: {...} } }) or veip0 → { download, upload }
 * in Mbit/s, null when the line is down or the rates are absent.
 */
export function parseLine(status) {
  const line = findLine(status);
  if (!line) {
    return { download: null, upload: null };
  }
  const linkStatus = (text(line.LinkStatus) ?? '').toLowerCase();
  if (linkStatus && linkStatus !== 'up') {
    return { download: null, upload: null };
  }
  return {
    download: kbpsToMbps(line.DownstreamCurrRate),
    upload: kbpsToMbps(line.UpstreamCurrRate),
  };
}

const EXCLUDED_TAGS = ['self', 'interface', 'vap', 'voice'];

/**
 * Devices:get → [{ mac, name, ip, connected, link }].
 * `link` is 'wifi', 'guest', 'ethernet' or null.
 */
export function parseDevices(list) {
  if (!Array.isArray(list)) {
    return [];
  }
  const devices = new Map();
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const tags = String(entry.Tags ?? '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tags.length && (!tags.includes('lan') || EXCLUDED_TAGS.some((t) => tags.includes(t)))) {
      continue;
    }
    const mac = normalizeMac(entry.PhysAddress) ?? normalizeMac(entry.Key);
    if (!mac) {
      continue;
    }
    const iface = (text(entry.InterfaceName) ?? text(entry.Layer2Interface) ?? '').toLowerCase();
    let link = null;
    if (iface.startsWith('wl') || tags.includes('wifi')) {
      link = iface.includes('guest') ? 'guest' : 'wifi';
    } else if (iface.startsWith('eth') || tags.includes('eth')) {
      link = 'ethernet';
    }
    const name = text(entry.Name);
    const ip = text(entry.IPAddress);
    devices.set(mac, {
      mac,
      // The box names an unknown device after its MAC: no better than ours.
      name: name && normalizeMac(name) !== mac ? name.slice(0, 60) : null,
      ip: ip && /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) ? ip : null,
      connected: entry.Active === true || entry.Active === 1 || entry.Active === 'true',
      link,
    });
  }
  return [...devices.values()];
}
