// -----------------------------------------------------------------------------
// A read-only client of the local web services of a Swisscom Internet-Box
// (SoftAtHome "sysbus" stack, the one of its web interface), as the
// python-swisscom-internet-box library of Home Assistant and pyinternetbox
// speak to it:
//
//   - every request is a POST on /ws, body { service, method, parameters },
//     content type application/x-sah-ws-4-call+json;
//   - DeviceInfo:get, NMC:getWANStatus and the line figures (NeMo) answer
//     without login; the device list (Devices:get) needs a session;
//   - a session starts with sah.Device.Information:createContext
//     (`Authorization: X-Sah-Login`, user `admin`): the box answers a
//     contextID and sets a `<id>/sessid` cookie, both sent back with every
//     request (`Authorization: X-Sah <contextID>`, `X-Context`, cookies);
//   - the box ends an idle session (600 s on an Internet-Box 4) and then
//     answers 401: the client logs in once more and sends the request again;
//   - a wrong password is a 401 on createContext; after five in a row the box
//     refuses any login for a while (`errors[0].waittime`, in seconds).
//
// Nothing here writes to the box: no Wi-Fi switch, no reboot, no setting.
// The network goes through the `request` seam (src/swisscom/http.js in
// production, an in-memory box in the tests).
// -----------------------------------------------------------------------------

import { BoxError, ERROR_KINDS, networkError } from './errors.js';
import { httpRequest } from './http.js';

export const USERNAME = 'admin';
const APPLICATION = 'webui';

// The requests of the integration, read only.
export const CALLS = Object.freeze({
  INFO: ['DeviceInfo', 'get', {}],
  WAN: ['NMC', 'getWANStatus', {}],
  DSL: ['NeMo.Intf.dsl0', 'getMIBs', { mibs: 'dsl' }],
  FIBER: ['NeMo.Intf.veip0', 'get', {}],
  DEVICES: ['Devices', 'get', { expression: 'lan and not self' }],
});

// Socket errors after which the other scheme is tried.
// Not ECONNRESET: a reset may come after the box received a login.
const FALLBACK_CODES = /^(ECONNREFUSED|EPROTO|ERR_SSL.*|HPE_.*)$/;

// Error codes of the box that mean "log in first" (13: Permission denied).
const PERMISSION_CODES = new Set([13, 196618]);

/** A request refused for want of a (valid) session. */
class NeedsSession extends Error {}

const parseJson = (body) => {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
};

/** The cookies a response sets, as name=value pairs (attributes dropped). */
export function cookiesOf(headers) {
  const raw = headers?.['set-cookie'];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const cookies = new Map();
  for (const line of list) {
    const pair = String(line).split(';')[0];
    const at = pair.indexOf('=');
    if (at > 0) {
      cookies.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
    }
  }
  return cookies;
}

/** The lock delay a login answer announces, in seconds, or null. */
export function loginWait(doc) {
  const raw = doc?.errors?.[0]?.waittime;
  const wait = typeof raw === 'string' && /^\s*\d+\s*$/.test(raw) ? Number(raw) : raw;
  // 0 is no lock: a plain refusal, handled as a wrong password.
  return typeof wait === 'number' && Number.isFinite(wait) && wait > 0 ? Math.ceil(wait) : null;
}

/** "Permission denied (Devices)", from the errors array of an answer. */
const describe = (errors) =>
  errors
    .slice(0, 3)
    .map((error) =>
      [error?.description, error?.info ? `(${error.info})` : null]
        .filter(Boolean)
        .join(' ')
        .slice(0, 100),
    )
    .join('; ') || 'error';

export class InternetBoxClient {
  /**
   * @param {object} options
   * @param {string} options.host
   * @param {number|null} [options.port]
   * @param {'http'|'https'|null} [options.scheme] null: HTTPS, else HTTP
   * @param {string} [options.password]
   * @param {Function} [options.request] network seam (src/swisscom/http.js)
   * @param {number} [options.timeoutMs]
   */
  constructor({ host, port = null, scheme = null, password = '', request, timeoutMs = 15_000 }) {
    this.hostPart = `${host.includes(':') ? `[${host}]` : host}${port ? `:${port}` : ''}`;
    this.fixedScheme = scheme;
    // The scheme that answered last, kept until it fails.
    this.scheme = scheme;
    this.password = password;
    this.request = request ?? httpRequest;
    this.timeoutMs = timeoutMs;
    this.session = null;
  }

  get hasPassword() {
    return this.password !== '';
  }

  get loggedIn() {
    return this.session !== null;
  }

  url(scheme) {
    return `${scheme}://${this.hostPart}/ws`;
  }

  /**
   * One POST on /ws. Without a typed scheme, HTTPS first, then HTTP when
   * HTTPS does not answer at all; the scheme that answered is kept.
   */
  async post(body, headers, where) {
    const schemes = this.scheme ? [this.scheme] : ['https', 'http'];
    let lastError;
    let lastResponse;
    for (const [index, scheme] of schemes.entries()) {
      const last = index === schemes.length - 1;
      try {
        const response = await this.request(this.url(scheme), {
          method: 'POST',
          body: JSON.stringify(body),
          headers,
          timeoutMs: this.timeoutMs,
        });
        // A redirect, or a 2xx page that is not JSON: not the web services
        // here. Any 4xx/5xx is the answer (a 401 must never resend a login).
        const ok = response.status >= 200 && response.status < 300;
        if (
          !last &&
          ((response.status >= 300 && response.status < 400) ||
            (ok && parseJson(response.body) === undefined))
        ) {
          lastResponse = response;
          continue;
        }
        if (!this.fixedScheme && ok && parseJson(response.body) !== undefined) {
          this.scheme = scheme;
        }
        return response;
      } catch (err) {
        lastError = networkError(err, where);
        // Only a refusal or a TLS mismatch means "not this scheme". A timeout
        // may be a slow box: falling back would send a login a second time.
        if (!FALLBACK_CODES.test(lastError.code ?? '')) {
          break;
        }
      }
    }
    if (lastResponse) {
      return lastResponse;
    }
    // Nothing answered: try both again next time.
    if (!this.fixedScheme) {
      this.scheme = null;
    }
    throw lastError;
  }

  headers(anonymous = false) {
    if (anonymous || !this.session) {
      // What the web interface sends before its login.
      return { authorization: 'X-Sah null', 'x-context': 'null' };
    }
    const { id, cookies } = this.session;
    const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    return {
      authorization: `X-Sah ${id}`,
      'x-context': id,
      'x-requested-with': 'XMLHttpRequest',
      ...(cookie ? { cookie } : {}),
    };
  }

  /** One call, with the current session if any. Throws NeedsSession on 401. */
  async callOnce(service, method, parameters, anonymous = false) {
    const where = `${service}:${method}`;
    const response = await this.post(
      { service, method, parameters },
      this.headers(anonymous),
      where,
    );
    if (response.status === 401 || response.status === 403) {
      throw new NeedsSession(where);
    }
    const doc = parseJson(response.body);
    if (response.status < 200 || response.status >= 300) {
      throw new BoxError(
        doc === undefined ? ERROR_KINDS.NOT_BOX : ERROR_KINDS.PROTOCOL,
        `${where}: HTTP ${response.status}`,
      );
    }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
      throw new BoxError(ERROR_KINDS.NOT_BOX, `${where}: not an Internet-Box answer`);
    }
    if (Array.isArray(doc.errors) && doc.errors.length > 0) {
      if (doc.errors.some((error) => PERMISSION_CODES.has(Number(error?.error)))) {
        throw new NeedsSession(where);
      }
      throw new BoxError(ERROR_KINDS.PROTOCOL, `${where}: ${describe(doc.errors)}`);
    }
    if (!('status' in doc) && !('data' in doc)) {
      throw new BoxError(ERROR_KINDS.NOT_BOX, `${where}: not an Internet-Box answer`);
    }
    return doc;
  }

  /**
   * A call. `auth: 'never'` keeps it anonymous; `'if-any'` uses the session
   * when one is open; `'required'` opens one (password needed). A 401 on an
   * open session (it expired) logs in once more and sends the call again.
   */
  async call([service, method, parameters], { auth = 'if-any' } = {}) {
    if (auth === 'required' && !this.session) {
      await this.login();
    }
    const anonymous = auth === 'never';
    try {
      return await this.callOnce(service, method, parameters, anonymous);
    } catch (err) {
      if (!(err instanceof NeedsSession)) {
        throw err;
      }
      if (!this.hasPassword || anonymous) {
        throw new BoxError(ERROR_KINDS.AUTH, `${err.message}: refused without a session`);
      }
      // The session expired (or there was none): one new login, one retry.
      await this.login();
      try {
        return await this.callOnce(service, method, parameters);
      } catch (again) {
        if (again instanceof NeedsSession) {
          throw new BoxError(ERROR_KINDS.PROTOCOL, `${again.message}: refused even after login`, {
            afterPassword: true,
          });
        }
        throw again;
      }
    }
  }

  /** Open a session (createContext). */
  async login() {
    if (!this.hasPassword) {
      throw new BoxError(ERROR_KINDS.AUTH, 'No password set');
    }
    this.session = null;
    const where = 'createContext';
    const response = await this.post(
      {
        service: 'sah.Device.Information',
        method: 'createContext',
        parameters: { applicationName: APPLICATION, username: USERNAME, password: this.password },
      },
      { authorization: 'X-Sah-Login' },
      where,
    );
    const doc = parseJson(response.body);
    const wait = loginWait(doc);
    if (wait !== null) {
      throw new BoxError(ERROR_KINDS.LOCKED, `Login locked by the box for ${wait} s`, {
        retryAfterSeconds: wait,
        afterPassword: true,
      });
    }
    if (response.status === 401 || response.status === 403) {
      throw new BoxError(ERROR_KINDS.AUTH, 'Password refused by the box', { afterPassword: true });
    }
    if (response.status < 200 || response.status >= 300 || !doc || typeof doc !== 'object') {
      throw new BoxError(
        doc === undefined ? ERROR_KINDS.NOT_BOX : ERROR_KINDS.PROTOCOL,
        `${where}: HTTP ${response.status}`,
        { afterPassword: true },
      );
    }
    const id = doc.data?.contextID;
    if (typeof id !== 'string' || id === '') {
      // Some firmwares answer 200 with an error status to a wrong password.
      throw new BoxError(ERROR_KINDS.AUTH, 'Password refused by the box (no context)', {
        afterPassword: true,
      });
    }
    const cookies = cookiesOf(response.headers);
    // The anti-CSRF cookie the web interface sends back with the context.
    for (const name of [...cookies.keys()]) {
      const match = /^(.+)\/sessid$/.exec(name);
      if (match) {
        cookies.set(`${match[1]}/context`, id);
      }
    }
    this.session = { id, cookies };
  }

  /** End the session, if any (on stop). Never throws. */
  async logout() {
    const session = this.session;
    this.session = null;
    if (!session) {
      return;
    }
    try {
      const cookie = [...session.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
      await this.post(
        {
          service: 'sah.Device.Information',
          method: 'releaseContext',
          parameters: { applicationName: APPLICATION },
        },
        { authorization: `X-Sah-Logout ${session.id}`, ...(cookie ? { cookie } : {}) },
        'releaseContext',
      );
    } catch {
      // The session ends on its own after a few minutes.
    }
  }

  // --- The readings ------------------------------------------------------------

  /** Model, serial number, firmware, base MAC, uptime (public). */
  async deviceInfo() {
    return (await this.call(CALLS.INFO, { auth: 'never' })).status ?? null;
  }

  /** Link type and state, connection state (public). */
  async wanStatus() {
    return (await this.call(CALLS.WAN, { auth: 'never' })).data ?? null;
  }

  /** The DSL line (VDSL, G.fast): rates and state. */
  async dslLine({ auth = 'if-any' } = {}) {
    return (await this.call(CALLS.DSL, { auth })).status ?? null;
  }

  /** The fibre (GPON, veip0): rates and state. */
  async fiberLine({ auth = 'if-any' } = {}) {
    return (await this.call(CALLS.FIBER, { auth })).status ?? null;
  }

  /** The devices of the home network (session required). */
  async devices() {
    return (await this.call(CALLS.DEVICES, { auth: 'required' })).status ?? null;
  }
}
