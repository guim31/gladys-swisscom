// -----------------------------------------------------------------------------
// The Internet-Box client (src/swisscom/client.js) against the fake box: the
// public readings, the session (contextID, cookie, headers), its renewal, a
// wrong password, the lock, HTTPS then HTTP, answers that are not an
// Internet-Box, and the socket errors.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InternetBoxClient, cookiesOf, loginWait } from '../src/swisscom/client.js';
import { ERROR_KINDS } from '../src/swisscom/errors.js';
import { FakeBox, createNetwork } from './helpers/fakeBox.js';

const HOST = '192.0.2.1';

function setup({ password = 'box-pw', box = new FakeBox(), scheme = null, request } = {}) {
  const network = createNetwork({ [HOST]: box });
  const sent = [];
  const client = new InternetBoxClient({
    host: HOST,
    password,
    scheme,
    request:
      request ??
      ((url, options) => {
        sent.push({ url, ...options });
        return network.request(url, options);
      }),
  });
  return { client, box, sent };
}

const kindOf = async (promise) => {
  try {
    await promise;
  } catch (err) {
    return err.kind;
  }
  return 'resolved';
};

test('DeviceInfo and the WAN status need no login', async () => {
  const { client, box, sent } = setup({ password: '' });
  assert.equal((await client.deviceInfo()).ModelName, 'Internet-Box 4');
  assert.equal((await client.wanStatus()).LinkType, 'gpon');
  assert.equal(box.logins, 0);
  assert.equal(sent[0].url, 'https://192.0.2.1/ws');
  assert.equal(sent[0].method, 'POST');
  assert.deepEqual(JSON.parse(sent[0].body), {
    service: 'DeviceInfo',
    method: 'get',
    parameters: {},
  });
  assert.equal(sent[0].headers.authorization, 'X-Sah null');
});

test('the device list opens a session: contextID and cookie sent back', async () => {
  const { client, box, sent } = setup();
  const list = await client.devices();
  assert.equal(list.length, 9);
  assert.equal(box.logins, 1);
  const login = JSON.parse(sent[0].body);
  assert.equal(login.method, 'createContext');
  assert.deepEqual(login.parameters, {
    applicationName: 'webui',
    username: 'admin',
    password: 'box-pw',
  });
  assert.equal(sent[0].headers.authorization, 'X-Sah-Login');
  const call = sent[1];
  assert.equal(call.headers.authorization, 'X-Sah ctx-1');
  assert.equal(call.headers['x-context'], 'ctx-1');
  assert.match(call.headers.cookie, /6d7167c4\/sessid=sess-1/);
  assert.match(call.headers.cookie, /6d7167c4\/context=ctx-1/);
  await client.devices();
  assert.equal(box.logins, 1, 'the session is kept');
});

test('an expired session: one new login, the request sent again', async () => {
  const { client, box } = setup();
  await client.devices();
  box.expire();
  assert.equal((await client.devices()).length, 9);
  assert.equal(box.logins, 2);
});

test('a wrong password is AUTH, after the password; the lock is LOCKED with its delay', async () => {
  const box = new FakeBox({ lockAfter: 2 });
  const { client } = setup({ box, password: 'wrong' });
  let error;
  try {
    await client.devices();
  } catch (err) {
    error = err;
  }
  assert.equal(error.kind, ERROR_KINDS.AUTH);
  assert.equal(error.afterPassword, true);
  assert.ok(!error.message.includes('wrong'), 'never the password');
  await kindOf(client.devices());
  try {
    await client.devices();
  } catch (err) {
    error = err;
  }
  assert.equal(error.kind, ERROR_KINDS.LOCKED);
  assert.equal(error.retryAfterSeconds, 60);
});

test('without password, the device list is AUTH and no login is sent', async () => {
  const { client, box } = setup({ password: '' });
  assert.equal(await kindOf(client.devices()), ERROR_KINDS.AUTH);
  assert.equal(box.calls.length, 0);
});

test('a refused figure (no DSL on a fibre box) is PROTOCOL, with the reason', async () => {
  const { client } = setup({ box: new FakeBox({ dsl: null }) });
  await assert.rejects(client.dslLine({ auth: 'never' }), (err) => {
    assert.equal(err.kind, ERROR_KINDS.PROTOCOL);
    assert.match(err.message, /Object not found \(dsl0\)/);
    return true;
  });
});

test('HTTPS first, then HTTP; the scheme that answered is kept', async () => {
  const { client, box } = setup({ box: new FakeBox({ scheme: 'http' }) });
  await client.deviceInfo();
  await client.deviceInfo();
  assert.deepEqual(
    box.calls.map((call) => call.scheme),
    ['http', 'http'],
  );
  assert.equal(client.scheme, 'http');
  const forced = setup({ box: new FakeBox({ scheme: 'http' }), scheme: 'https' });
  assert.equal(await kindOf(forced.client.deviceInfo()), ERROR_KINDS.UNREACHABLE);
});

test('nothing answering, a web page, a non-JSON answer', async () => {
  const down = new FakeBox();
  down.down = true;
  assert.equal(await kindOf(setup({ box: down }).client.deviceInfo()), ERROR_KINDS.UNREACHABLE);
  const page = setup({
    request: async () => ({ status: 200, headers: {}, body: '<html>router</html>' }),
  });
  assert.equal(await kindOf(page.client.deviceInfo()), ERROR_KINDS.NOT_BOX);
  const other = setup({ request: async () => ({ status: 200, headers: {}, body: '{"foo":1}' }) });
  assert.equal(await kindOf(other.client.deviceInfo()), ERROR_KINDS.NOT_BOX);
  const notFound = setup({ request: async () => ({ status: 404, headers: {}, body: 'nope' }) });
  assert.equal(await kindOf(notFound.client.deviceInfo()), ERROR_KINDS.NOT_BOX);
  const tls = setup({
    request: async () => {
      const error = new Error('wrong version number');
      error.code = 'ERR_SSL_WRONG_VERSION_NUMBER';
      throw error;
    },
  });
  assert.equal(await kindOf(tls.client.deviceInfo()), ERROR_KINDS.NOT_BOX);
});

test('logout ends the session and never throws', async () => {
  const { client, box } = setup();
  await client.devices();
  await client.logout();
  assert.equal(box.logouts, 1);
  assert.equal(client.loggedIn, false);
  box.down = true;
  await client.devices().catch(() => {});
  await client.logout();
});

test('helpers: Set-Cookie pairs, lock delay', () => {
  assert.deepEqual(
    [...cookiesOf({ 'set-cookie': ['a/sessid=1; path=/', 'b=2'] })],
    [
      ['a/sessid', '1'],
      ['b', '2'],
    ],
  );
  assert.equal(cookiesOf({}).size, 0);
  assert.equal(loginWait({ errors: [{ waittime: '12' }] }), 12);
  assert.equal(loginWait({ errors: [{ waittime: 1.2 }] }), 2);
  assert.equal(loginWait({ errors: [] }), null);
  assert.equal(loginWait(undefined), null);
});

test('a refusal announcing waittime 0 is a wrong password, not a lock', async () => {
  const { client } = setup({
    request: async () => ({
      status: 401,
      headers: {},
      body: JSON.stringify({ errors: [{ error: 13, waittime: 0 }] }),
    }),
  });
  assert.equal(await kindOf(client.devices()), ERROR_KINDS.AUTH);
});

test('an HTTP redirect or page is not taken for the box; a timeout does not fall back', async () => {
  const box = new FakeBox({ scheme: 'https' });
  const network = createNetwork({ [HOST]: box });
  const seen = [];
  const client = new InternetBoxClient({
    host: HOST,
    request: async (url, options) => {
      seen.push(url.slice(0, 5));
      if (url.startsWith('https') && seen.length === 1) {
        const error = new Error('refused');
        error.code = 'ECONNREFUSED';
        throw error;
      }
      if (url.startsWith('http:')) {
        return { status: 301, headers: { location: 'https://x/' }, body: '' };
      }
      return network.request(url, options);
    },
  });
  assert.equal(await kindOf(client.deviceInfo()), ERROR_KINDS.NOT_BOX);
  assert.equal(client.scheme, null, 'no scheme kept on a redirect');
  assert.equal((await client.deviceInfo()).ModelName, 'Internet-Box 4');
  assert.equal(client.scheme, 'https');
  const slow = setup({
    request: async (url) => {
      seen.push(url);
      const error = new Error('timeout');
      error.code = 'ETIMEDOUT';
      throw error;
    },
  });
  seen.length = 0;
  assert.equal(await kindOf(slow.client.deviceInfo()), ERROR_KINDS.UNREACHABLE);
  assert.equal(seen.length, 1, 'no second try over HTTP');
});

test('a 401 with an empty body over HTTPS is the answer: the password is not resent over HTTP', async () => {
  const urls = [];
  const { client } = setup({
    request: async (url) => {
      urls.push(url);
      return { status: 401, headers: {}, body: '' };
    },
  });
  assert.equal(await kindOf(client.devices()), ERROR_KINDS.AUTH);
  assert.deepEqual(urls, ['https://192.0.2.1/ws']);
});
