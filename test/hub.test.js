// -----------------------------------------------------------------------------
// The behaviour of the integration, end to end against the fake Internet-Box
// and the SDK's fake Gladys: presence with its departure delay, the scene
// events (arrival, departure, new device, Internet down and back), the
// session kept and renewed, the password errors and the lock of the box, the
// connection status, "Test the connection" and the "Read the Internet-Box
// now" scene action, each checked green (success) and red (ActionFailure with
// its French text). Nothing is ever written to the box.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FakeBox,
  PASSWORD,
  baseConfig,
  createAll,
  createWorld,
  ids,
  later,
} from './helpers/world.js';

const PHONE = 'AA:AA:AA:AA:AA:02'; // "phone", connected in the fixture
const WRITES = /:(set|reboot|setName|destroyDevice|setWifi|enable|disable)/i;

async function world(t, options) {
  const w = await createWorld(options);
  t.after(() => w.app.stop());
  return w;
}

const boxDevice = (w) => w.fake.discoveredDevices[0];

test('presence: present at once, away only after the departure delay, with events', async (t) => {
  const w = await world(t, { config: baseConfig({ away_delay: 3 }) });
  await createAll(w);
  const presence = ids(w.gladys).client(PHONE).feature('presence');
  assert.equal(w.fake.lastState(presence), 1);
  w.box.setActive(PHONE, false);
  await later(w, 2);
  assert.equal(w.fake.lastState(presence), 1, 'still present within the delay');
  await later(w, 2);
  assert.equal(w.fake.lastState(presence), 0);
  w.box.setActive(PHONE, true);
  await later(w, 1);
  assert.equal(w.fake.lastState(presence), 1);
  const events = w.fake.sceneEvents.map((event) => [event.key, event.data.mac]);
  assert.deepEqual(events, [
    ['device_left', 'aa:aa:aa:aa:aa:02'],
    ['device_arrived', 'aa:aa:aa:aa:aa:02'],
  ]);
  assert.equal(w.fake.sceneEvents[0].data.name, 'phone');
  assert.equal(w.fake.sceneEvents[0].data.ip, '192.0.2.21');
});

test('a device never listed before fires "new device", once; the first list fires none', async (t) => {
  const w = await world(t);
  assert.deepEqual(w.fake.sceneEvents, []);
  w.box.setActive('AA:AA:AA:AA:AA:99', true, { Name: 'visitor', IPAddress: '192.0.2.99' });
  await later(w, 1);
  await later(w, 1);
  assert.deepEqual(
    w.fake.sceneEvents.map((event) => [event.key, event.data]),
    [['new_device', { name: 'visitor', mac: 'aa:aa:aa:aa:aa:99', ip: '192.0.2.99' }]],
  );
});

test('the box back after an outage: its devices are not new, nobody leaves', async (t) => {
  const w = await world(t, { config: baseConfig({ away_delay: 1 }) });
  await createAll(w);
  const presence = ids(w.gladys).client(PHONE).feature('presence');
  w.box.down = true;
  await later(w, 10);
  assert.equal(w.fake.lastState(presence), 1);
  assert.equal(w.fake.connectionStatus.connected, false);
  assert.equal(w.fake.transports.at(-1).transport, 'unreachable');
  w.box.down = false;
  w.box.expire(); // a restarted box has forgotten the session
  w.box.setActive('AA:AA:AA:AA:AA:98', true);
  await later(w, 1);
  assert.equal(w.fake.lastState(presence), 1);
  assert.equal(w.fake.connectionStatus.connected, true);
  assert.deepEqual(w.fake.sceneEvents, []);
});

test('Internet down and restored: one event each, with the outage length', async (t) => {
  const w = await world(t);
  await createAll(w);
  const internet = ids(w.gladys).box().feature('internet');
  const line = ids(w.gladys).box().feature('line_up');
  w.box.setWan('wan-down');
  await later(w, 1);
  assert.equal(w.fake.lastState(internet), 0);
  assert.equal(w.fake.lastState(line), 0);
  await later(w, 4);
  w.box.setWan('wan-gpon');
  await later(w, 1);
  assert.equal(w.fake.lastState(internet), 1);
  assert.deepEqual(
    w.fake.sceneEvents.map((event) => [event.key, event.data]),
    [
      ['internet_down', {}],
      ['internet_up', { down_minutes: 5 }],
    ],
  );
});

test('fibre and VDSL rates are read in Mbit/s; uptime in hours', async (t) => {
  const w = await world(t);
  await createAll(w);
  const box = ids(w.gladys).box();
  assert.equal(w.fake.lastState(box.feature('line_download')), 2488.32);
  assert.equal(w.fake.lastState(box.feature('line_upload')), 1244.16);
  assert.equal(w.fake.lastState(box.feature('uptime')), 98);
  assert.equal(w.fake.lastState(box.feature('connected_devices')), 3);
  assert.equal(w.fake.lastState(box.feature('firmware_version')), '14.20.40');

  const dsl = await world(t, {
    deviceOptions: { info: 'deviceinfo-ib2', wan: 'wan-vdsl', devices: 'devices-ib2' },
  });
  await createAll(dsl);
  assert.equal(dsl.fake.lastState(box.feature('line_download')), 109.99);
  assert.equal(dsl.fake.lastState(box.feature('line_upload')), 31.99);
});

test('a box without line figures is not asked again for them', async (t) => {
  const w = await world(t, { deviceOptions: { fiber: null } });
  const asked = () => w.box.calls.filter((call) => call.service === 'NeMo.Intf.veip0').length;
  assert.equal(asked(), 1);
  await later(w, 1);
  await later(w, 1);
  assert.equal(asked(), 1);
  assert.equal(w.fake.connectionStatus.connected, true);
  assert.ok(!boxDevice(w).features.some((f) => f.external_id.endsWith(':line_download')));
});

test('one session kept between readings, renewed once the box ends it', async (t) => {
  const w = await world(t);
  await later(w, 1);
  await later(w, 1);
  assert.equal(w.box.logins, 1, 'no login per reading');
  w.box.expire();
  await later(w, 1);
  assert.equal(w.box.logins, 2);
  assert.equal(w.fake.connectionStatus.connected, true);
  await w.app.stop();
  assert.equal(w.box.logouts, 1, 'logged out on stop');
});

test('HTTPS first, then HTTP for an older firmware; a typed scheme is kept', async (t) => {
  const https = await world(t);
  assert.ok(https.box.calls.every((call) => call.scheme === 'https'));
  const http = await world(t, { deviceOptions: { scheme: 'http' } });
  assert.equal(http.fake.connectionStatus.connected, true);
  const later2 = http.box.calls.length;
  await later(http, 1);
  assert.ok(http.box.calls.slice(later2).every((call) => call.scheme === 'http'));
  const forced = await world(t, { config: baseConfig({ host: 'http://192.0.2.1' }) });
  assert.equal(forced.fake.connectionStatus.connected, false, 'this box serves HTTPS only');
});

test('a wrong password: status in red, box states still read, no login storm', async (t) => {
  const box = new FakeBox({ password: PASSWORD, lockAfter: 10 });
  const w = await world(t, { device: box, config: baseConfig({ password: 'wrong' }) });
  assert.equal(w.fake.connectionStatus.connected, false);
  assert.match(w.fake.connectionStatus.message.fr, /mot de passe refusé/i);
  await createAll(w);
  assert.equal(w.fake.lastState(ids(w.gladys).box().feature('internet')), 1);
  for (let i = 0; i < 10; i += 1) {
    await later(w, 1);
  }
  assert.equal(box.failures, 1, 'retried an hour later only');
  const ack = await w.fake.action('test_connection', {});
  assert.equal(ack.success, false);
  assert.match(ack.error.fr, /refusé/);
  assert.equal(box.failures, 2, '"Test the connection" tries at once');
  await w.fake.configUpdated({ ...baseConfig(), password: PASSWORD });
  assert.equal(w.fake.connectionStatus.connected, true);
});

test('the lock of the box is respected: no login until its delay is over', async (t) => {
  const box = new FakeBox({ password: PASSWORD, lockAfter: 0 });
  const w = await world(t, { device: box });
  assert.match(w.fake.connectionStatus.message.en, /too many wrong passwords/i);
  const logins = () => box.calls.filter((c) => c.method === 'createContext').length;
  const before = logins();
  await later(w, 30);
  assert.equal(logins(), before, 'a lock means a wrong password: an hour at least');
  const ack = await w.fake.action('test_connection', {});
  assert.equal(ack.success, false);
  assert.match(ack.error.fr, /trop de mots de passe/i);
  assert.equal(logins(), before, '"Test the connection" sends nothing during the lock');
  box.lockAfter = 5;
  await later(w, 31);
  assert.equal(logins(), before + 1);
  assert.equal(w.fake.connectionStatus.connected, true);
});

test('without password: the box states, no device list, no session', async (t) => {
  const w = await world(t, { config: baseConfig({ password: '' }) });
  assert.equal(w.fake.connectionStatus.connected, true);
  assert.equal(w.fake.discoveredDevices.length, 1);
  assert.equal(w.box.calls.filter((c) => c.method === 'createContext').length, 0);
  assert.ok(!w.box.calls.some((c) => c.service === 'Devices'));
  const ack = await w.fake.action('test_connection', {});
  assert.equal(ack.success, true);
  assert.match(ack.data.message.fr, /saisissez le mot de passe/);
});

test('"Test the connection": green report, red when the box is unreachable', async (t) => {
  const w = await world(t);
  const ack = await w.fake.action('test_connection', {});
  assert.equal(ack.success, true);
  assert.match(ack.data.message.en, /Connected to Internet-Box 4 \(firmware 14\.20\.40\)/);
  assert.match(ack.data.message.en, /Line \(gpon\): 2488\.32 \/ 1244\.16 Mbit\/s/);
  assert.match(ack.data.message.en, /Devices: 3 connected, 6 known/);
  w.box.down = true;
  const down = await w.fake.action('test_connection', {});
  assert.equal(down.success, false);
  assert.match(down.error.fr, /ne répond pas à cette adresse/);
});

test('"Read the Internet-Box now": figures as outputs (green), red when unreachable', async (t) => {
  const w = await world(t);
  await createAll(w);
  const ack = await w.fake.sceneAction('read_box', {});
  assert.equal(ack.success, true, JSON.stringify(ack.error));
  assert.deepEqual(ack.data.outputs, {
    internet: true,
    connected_devices: 3,
    present_devices: 3,
  });
  w.box.down = true;
  const down = await w.fake.sceneAction('read_box', {});
  assert.equal(down.success, false);
  assert.match(down.error.fr, /ne répond pas/);
});

test('nothing is ever written to the box', async (t) => {
  const w = await world(t);
  await createAll(w);
  await w.fake.action('test_connection', {});
  await w.fake.sceneAction('read_box', {});
  await later(w, 1);
  const calls = w.box.calls.map((call) => `${call.service}:${call.method}`);
  assert.deepEqual(
    calls.filter((call) => WRITES.test(call)),
    [],
  );
  assert.deepEqual([...new Set(calls)].sort(), [
    'DeviceInfo:get',
    'Devices:get',
    'NMC:getWANStatus',
    'NeMo.Intf.veip0:get',
    'sah.Device.Information:createContext',
  ]);
});

test('an address not understood is said in the status', async (t) => {
  const w = await world(t, { config: baseConfig({ host: 'ftp://nope' }) });
  assert.equal(w.fake.connectionStatus.connected, false);
  assert.match(w.fake.connectionStatus.message.fr, /Adresse incomprise/);
  assert.equal(w.box.calls.length, 0);
});

test('a device added later gets every state at once', async (t) => {
  const w = await world(t);
  const [box] = w.fake.discoveredDevices;
  w.fake.states.length = 0;
  await w.fake.deviceCreated(box);
  const published = new Set(w.fake.states.map((state) => state.device_feature_external_id));
  for (const f of box.features) {
    assert.ok(published.has(f.external_id), f.name);
  }
});

test('only changes are published, and a heartbeat after 6 hours', async (t) => {
  const w = await world(t);
  await createAll(w);
  const count = () => w.fake.states.length;
  const before = count();
  await later(w, 1);
  await later(w, 1);
  const internet = ids(w.gladys).box().feature('internet');
  const internetStates = () =>
    w.fake.states.filter((s) => s.device_feature_external_id === internet).length;
  const once = internetStates();
  assert.ok(count() - before <= 4, `${count() - before} states for two unchanged readings`);
  await later(w, 6 * 60);
  assert.equal(internetStates(), once + 1);
});

test('another box at the same address: same device, its readings start over', async (t) => {
  const w = await world(t);
  const id = boxDevice(w).external_id;
  assert.equal(id, ids(w.gladys).box().device);
  w.box.info.status.BaseMAC = '02:00:5E:10:00:99';
  await later(w, 1);
  assert.equal(w.fake.discoveredDevices[0].external_id, id);
  assert.equal(w.hub.box.baseMac, '02:00:5e:10:00:99');
});

test('the box keeps its id when a reading lacks the base MAC', async (t) => {
  const w = await world(t);
  const id = boxDevice(w).external_id;
  delete w.box.info.status.BaseMAC;
  await later(w, 1);
  assert.equal(w.fake.discoveredDevices[0].external_id, id);
  assert.equal(w.hub.box.baseMac, '02:00:5e:10:00:01');
});

test('saving another setting or Gladys reconnecting keeps the password backoff', async (t) => {
  const box = new FakeBox({ password: PASSWORD, lockAfter: 50 });
  const w = await world(t, { device: box, config: baseConfig({ password: 'wrong' }) });
  assert.equal(box.failures, 1);
  await w.fake.configUpdated(baseConfig({ password: 'wrong', language: 'fr' }));
  await w.hub.resync(w.hub.config);
  assert.equal(box.failures, 1);
});

test('a box restarted between two readings: nobody leaves, nothing is new', async (t) => {
  const w = await world(t, { config: baseConfig({ away_delay: 1 }) });
  await createAll(w);
  const presence = ids(w.gladys).client(PHONE).feature('presence');
  w.box.info.status.UpTime = 30;
  const list = w.box.deviceList.status;
  w.box.deviceList.status = list.filter((d) => d.Key !== PHONE);
  await later(w, 2);
  w.box.deviceList.status = list;
  await later(w, 1);
  assert.equal(w.fake.lastState(presence), 1);
  assert.deepEqual(w.fake.sceneEvents, []);
});

test('"Read the Internet-Box now" is red when the device list cannot be read', async (t) => {
  const box = new FakeBox({ password: PASSWORD, lockAfter: 50 });
  const w = await world(t, { device: box, config: baseConfig({ password: 'wrong' }) });
  const ack = await w.fake.sceneAction('read_box', {});
  assert.equal(ack.success, false);
  assert.match(ack.error.fr, /mot de passe refusé/i);
});
