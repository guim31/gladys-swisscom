// -----------------------------------------------------------------------------
// What the integration keeps of the answers of the box (src/swisscom/model.js),
// on the fixtures of test/fixtures/swisscom/.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  kbpsToMbps,
  lineKind,
  normalizeMac,
  parseDevices,
  parseInfo,
  parseLine,
  parseWan,
} from '../src/swisscom/model.js';
import { fixture } from './helpers/fakeBox.js';

test('DeviceInfo: model, serial, firmware, base MAC, uptime', () => {
  assert.deepEqual(parseInfo(fixture('deviceinfo-ib4').status), {
    model: 'Internet-Box 4',
    serial: 'IB4TEST0000001',
    firmware: '14.20.40',
    baseMac: '02:00:5e:10:00:01',
    uptimeSeconds: 352861,
  });
  assert.deepEqual(parseInfo(null), {
    model: null,
    serial: null,
    firmware: null,
    baseMac: null,
    uptimeSeconds: null,
  });
});

test('WAN: Internet up the way the web interface decides it', () => {
  assert.deepEqual(parseWan(fixture('wan-gpon').data), {
    internet: true,
    linkUp: true,
    linkType: 'gpon',
    line: 'fiber',
  });
  assert.equal(parseWan(fixture('wan-vdsl').data).internet, true, 'PPP: Connected');
  assert.equal(parseWan(fixture('wan-vdsl').data).line, 'dsl');
  assert.deepEqual(parseWan(fixture('wan-down').data), {
    internet: false,
    linkUp: false,
    linkType: 'gpon',
    line: 'fiber',
  });
  assert.equal(parseWan(fixture('wan-ethernet').data).line, null);
  assert.equal(
    parseWan({ LinkState: 'up', ConnectionState: 'Renewing', Protocol: 'dhcp' }).internet,
    true,
  );
  assert.equal(
    parseWan({ LinkState: 'up', ConnectionState: 'Bound', IPAddress: '0.0.0.0' }).internet,
    false,
  );
  assert.deepEqual(parseWan({}), { internet: null, linkUp: null, linkType: null, line: null });
});

test('line kinds and rates', () => {
  assert.equal(lineKind('vdsl'), 'dsl');
  assert.equal(lineKind('G.fast'), 'dsl');
  assert.equal(lineKind('xgspon'), 'fiber');
  assert.equal(lineKind('sfp'), null);
  assert.deepEqual(parseLine(fixture('dsl0-mibs').status), { download: 109.99, upload: 31.99 });
  assert.deepEqual(parseLine(fixture('veip0').status), { download: 2488.32, upload: 1244.16 });
  assert.deepEqual(parseLine({ dsl: { dsl0: { LinkStatus: 'Down', DownstreamCurrRate: 5 } } }), {
    download: null,
    upload: null,
  });
  assert.deepEqual(parseLine(null), { download: null, upload: null });
  assert.equal(kbpsToMbps(0), null);
  assert.equal(kbpsToMbps('1500'), 1.5);
  assert.equal(kbpsToMbps(true), null);
});

test('devices: interfaces, access points and phone accounts left out', () => {
  const devices = parseDevices(fixture('devices-ib4').status);
  assert.deepEqual(
    devices.map((d) => d.mac),
    [
      'aa:aa:aa:aa:aa:01',
      'aa:aa:aa:aa:aa:02',
      'aa:aa:aa:aa:aa:03',
      'aa:aa:aa:aa:aa:04',
      'aa:aa:aa:aa:aa:05',
      'aa:aa:aa:aa:aa:06',
    ],
  );
  const byMac = Object.fromEntries(devices.map((d) => [d.mac, d]));
  assert.deepEqual(byMac['aa:aa:aa:aa:aa:02'], {
    mac: 'aa:aa:aa:aa:aa:02',
    name: 'phone',
    ip: '192.0.2.21',
    connected: true,
    link: 'wifi',
  });
  assert.equal(byMac['aa:aa:aa:aa:aa:01'].link, 'ethernet');
  assert.equal(byMac['aa:aa:aa:aa:aa:05'].link, 'guest');
  assert.equal(byMac['aa:aa:aa:aa:aa:04'].link, null);
  assert.equal(byMac['aa:aa:aa:aa:aa:06'].name, null, 'a name that is the MAC is no name');
  assert.equal(devices.filter((d) => d.connected).length, 3);
  assert.deepEqual(parseDevices(null), []);
  assert.deepEqual(parseDevices([null, { Key: 'nope' }]), []);
});

test('MAC addresses', () => {
  assert.equal(normalizeMac('AA-BB-CC-DD-EE-FF'), 'aa:bb:cc:dd:ee:ff');
  assert.equal(normalizeMac('00:00:00:00:00:00'), null);
  assert.equal(normalizeMac('ETH0'), null);
  assert.equal(normalizeMac(12), null);
});
