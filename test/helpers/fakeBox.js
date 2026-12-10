// -----------------------------------------------------------------------------
// A faithful in-memory Swisscom Internet-Box, answering POST /ws as the real
// one does (field shapes of test/fixtures/swisscom/, from the projects named
// in the README):
//
//   - DeviceInfo:get, NMC:getWANStatus and the NeMo line figures answer
//     without a session; Devices:get answers 401 without one;
//   - createContext (Authorization: X-Sah-Login, user admin) gives a
//     contextID and a `<id>/sessid` cookie; both are required afterwards;
//   - a wrong password is a 401; after `lockAfter` wrong passwords in a row,
//     any login is refused with errors[0].waittime;
//   - `expire()` ends the session (the box does after 600 idle seconds);
//   - `down` makes the box stop answering (ECONNREFUSED), `scheme` limits it
//     to HTTPS (recent firmwares) or HTTP (older ones).
//
// `createNetwork({ host: box })` gives the `request` seam of
// src/swisscom/http.js, with the socket errors a real network raises.
// -----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';

export const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`../fixtures/swisscom/${name}.json`, import.meta.url), 'utf8'));

const COOKIE_ID = '6d7167c4';

const json = (status, doc, headers = {}) => ({
  status,
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(doc),
});

const refused = () => {
  const error = new Error('connect ECONNREFUSED');
  error.code = 'ECONNREFUSED';
  return error;
};

export class FakeBox {
  /**
   * @param {object} [options]
   * @param {string} [options.info] DeviceInfo fixture
   * @param {string} [options.wan] WAN fixture
   * @param {string|null} [options.dsl] dsl0 MIB fixture, null: refused
   * @param {string|null} [options.fiber] veip0 fixture, null: refused
   * @param {string} [options.devices] device list fixture
   * @param {string} [options.password]
   * @param {number} [options.lockAfter] wrong passwords before the lock
   * @param {'https'|'http'|null} [options.scheme] the only scheme served
   */
  constructor({
    info = 'deviceinfo-ib4',
    wan = 'wan-gpon',
    dsl = 'dsl0-mibs',
    fiber = 'veip0',
    devices = 'devices-ib4',
    password = 'box-pw',
    lockAfter = 5,
    scheme = 'https',
  } = {}) {
    this.info = fixture(info);
    this.wan = fixture(wan);
    this.dsl = dsl ? fixture(dsl) : null;
    this.fiber = fiber ? fixture(fiber) : null;
    this.deviceList = fixture(devices);
    this.password = password;
    this.lockAfter = lockAfter;
    this.scheme = scheme;
    this.down = false;
    this.failures = 0;
    this.session = null;
    this.counter = 0;
    /** Every call received: { scheme, service, method, auth }. */
    this.calls = [];
    this.logins = 0;
    this.logouts = 0;
  }

  setWan(name) {
    this.wan = fixture(name);
  }

  /** The box ends the session (idle timeout, restart). */
  expire() {
    this.session = null;
  }

  /** Change the Active flag (and add the device if unknown). */
  setActive(mac, active, extra = {}) {
    const key = mac.toUpperCase();
    let entry = this.deviceList.status.find((device) => device.Key === key);
    if (!entry) {
      entry = { Key: key, PhysAddress: key, Name: key, Tags: 'lan edev mac physical wifi' };
      this.deviceList.status.push(entry);
    }
    entry.Active = active;
    Object.assign(entry, extra);
  }

  authorized(headers) {
    if (!this.session) {
      return false;
    }
    const cookie = String(headers.cookie ?? '');
    return (
      headers.authorization === `X-Sah ${this.session.id}` &&
      headers['x-context'] === this.session.id &&
      cookie.includes(`${COOKIE_ID}/sessid=${this.session.sessid}`)
    );
  }

  async handle(url, { method, body, headers = {} }) {
    const target = new URL(url);
    if (this.down) {
      throw refused();
    }
    const scheme = target.protocol.slice(0, -1);
    if (this.scheme && scheme !== this.scheme) {
      throw refused();
    }
    if (method !== 'POST' || target.pathname !== '/ws') {
      return { status: 404, headers: { 'content-type': 'text/html' }, body: '<html>404</html>' };
    }
    if (headers['content-type'] && headers['content-type'] !== 'application/x-sah-ws-4-call+json') {
      return json(400, { status: null, errors: [{ error: 1, description: 'Bad content type' }] });
    }
    let call;
    try {
      call = JSON.parse(body);
    } catch {
      return json(400, { status: null, errors: [{ error: 1, description: 'Invalid JSON' }] });
    }
    const auth = this.authorized(headers);
    this.calls.push({ scheme, service: call.service, method: call.method, auth });
    const key = `${call.service}:${call.method}`;

    if (key === 'sah.Device.Information:createContext') {
      return this.login(call, headers);
    }
    if (key === 'sah.Device.Information:releaseContext') {
      if (this.session && headers.authorization === `X-Sah-Logout ${this.session.id}`) {
        this.session = null;
        this.logouts += 1;
      }
      return json(200, { status: 0 });
    }
    // A request sent with a context the box no longer knows: 401.
    const sentContext = headers['x-context'] && headers['x-context'] !== 'null';
    if (sentContext && !auth) {
      return json(401, { status: null, errors: [{ error: 13, description: 'Permission denied' }] });
    }
    switch (key) {
      case 'DeviceInfo:get':
        return json(200, this.info);
      case 'NMC:getWANStatus':
        return json(200, this.wan);
      case 'NeMo.Intf.dsl0:getMIBs':
        return this.dsl
          ? json(200, this.dsl)
          : json(200, {
              status: null,
              errors: [{ error: 196639, description: 'Object not found', info: 'dsl0' }],
            });
      case 'NeMo.Intf.veip0:get':
        return this.fiber
          ? json(200, this.fiber)
          : json(200, {
              status: null,
              errors: [{ error: 196639, description: 'Object not found', info: 'veip0' }],
            });
      case 'Devices:get':
        if (!auth) {
          return json(401, {
            status: null,
            errors: [{ error: 13, description: 'Permission denied' }],
          });
        }
        return json(200, this.deviceList);
      default:
        return json(200, {
          status: null,
          errors: [{ error: 196618, description: 'Function not found' }],
        });
    }
  }

  login(call, headers) {
    if (headers.authorization !== 'X-Sah-Login') {
      return json(401, { status: null, errors: [{ error: 13, description: 'Permission denied' }] });
    }
    if (this.failures >= this.lockAfter) {
      return json(429, fixture('login-locked'));
    }
    const { username, password, applicationName } = call.parameters ?? {};
    if (username !== 'admin' || password !== this.password || applicationName !== 'webui') {
      this.failures += 1;
      return json(401, { status: null, errors: [] });
    }
    this.failures = 0;
    this.logins += 1;
    this.counter += 1;
    this.session = { id: `ctx-${this.counter}`, sessid: `sess-${this.counter}` };
    const doc = fixture('login-ok');
    doc.data.contextID = this.session.id;
    return json(200, doc, {
      'set-cookie': [`${COOKIE_ID}/sessid=${this.session.sessid}; path=/; HttpOnly`],
    });
  }
}

export function createNetwork(boxes) {
  return {
    boxes,
    async request(url, options) {
      const target = new URL(url);
      const box = boxes[target.hostname];
      if (!box) {
        const error = new Error('connect EHOSTUNREACH');
        error.code = 'EHOSTUNREACH';
        throw error;
      }
      return box.handle(url, options);
    },
  };
}
