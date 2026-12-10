# Swisscom Internet-Box for Gladys Assistant

An external integration for [Gladys Assistant](https://gladysassistant.com)
that follows a **Swisscom Internet-Box** on the local network: presence of the
devices you choose, state of Internet and of the line, synchronisation rates,
connected devices, an alert when a new device joins the network, scene
triggers and actions, and two dashboard widgets. It only reads: nothing is
ever changed on the box.

**Developed without the hardware: feedback welcome**, on
[the issues](https://github.com/guim31/gladys-swisscom/issues).

> This project is not affiliated with, endorsed by or sponsored by Swisscom.
> "Swisscom", "Internet-Box" and the Swisscom logo are trademarks of their
> owner, used here only to name the hardware the integration talks to.

## Features

- **Presence**: each device you add from the Discovery tab becomes a presence
  sensor, present while the Internet-Box lists it as connected (Wi-Fi or
  cable), away after a departure delay.
- **Line**: Internet connected, line up, synchronisation rates of the line
  (VDSL, G.fast or fibre, when the box gives them), time since the box
  started, connected devices, firmware.
- **Scene triggers**: a followed device arrived or left, a new device joined
  the network, Internet down and restored (with the outage length).
- **Scene action**: read the Internet-Box now, with its figures as outputs.
- **Widgets**: the Internet-Box, and the devices at home.
- English, French, German and Spanish; documentation in Italian too.

## Requirements

- A Swisscom Internet-Box (Internet-Box 2, 3, 4, 5, standard, plus, ultra).
- The password of its web interface (user `admin`). Without it, only the
  state of Internet, of the line and the rates are read.
- Gladys Assistant 5.3 or later.

## Installation

In Gladys: **Integrations → Install from GitHub**, with the address
`https://github.com/guim31/gladys-swisscom`. Then fill in the address of the
box (`192.168.1.1` by default) and its password, and run **Test the
connection**. The full documentation is in [docs/en.md](docs/en.md) (also in
[French](docs/fr.md), [German](docs/de.md), [Spanish](docs/es.md) and
[Italian](docs/it.md)).

## How it works

The Internet-Box runs the SoftAtHome "sysbus" stack: its web interface posts
JSON calls (`{ service, method, parameters }`) to `/ws`. `DeviceInfo:get`,
`NMC:getWANStatus` and the line figures (`NeMo.Intf.dsl0:getMIBs`,
`NeMo.Intf.veip0:get`) answer without login; the device list
(`Devices:get`) needs a session opened by
`sah.Device.Information:createContext`, whose context id and cookie are sent
back with every call. The session stays open between readings, and is opened
again when the box ends it (401). HTTPS is tried first (recent firmwares),
then HTTP. The devices are published with `should_poll: false`: the container
reads the box on its own timer and only publishes the values that change
(plus a heartbeat). After a refused password it waits one hour before trying
again, and it respects the lock the box announces after five wrong passwords.

## Development

```bash
npm ci
npm run format:check
npm run lint
npm test
npx -y github:GladysAssistant/integration-store --skip-image-check .
```

The tests run against the fake Gladys of the SDK and a faithful in-memory
Internet-Box (`test/helpers/fakeBox.js`: anonymous and session calls, context
id and cookie, expiry, wrong password and lock, HTTPS-only and HTTP-only
firmwares), fed with fixtures built from the field names and shapes published
by the projects below (`test/fixtures/swisscom/`, anonymized).

## Limits

- Developed and tested without the hardware: the fixtures are not captures of
  a real box, to be confirmed on one.
- The line rates depend on the model and the firmware.
- Read only: no Wi-Fi switch, no reboot, no telephone.

## Credits

- [python-swisscom-internet-box](https://github.com/anatosun/python-swisscom-internet-box)
  (MIT, anatosun), the library of the Home Assistant integration "Swisscom
  Internet-Box": the login, the cookies and the calls.
- [Home Assistant `swisscom` integration](https://github.com/home-assistant/core/tree/dev/homeassistant/components/swisscom)
  (Apache-2.0): the device list and the identification of the box.
- [pyinternetbox](https://github.com/oregonpillow/pyinternetbox) (MIT,
  oregonpillow): HTTPS on recent firmwares, the anonymous calls, the session
  expiry, the login lock, the shapes of the device list of an Internet-Box 4.
- [internetbox2-exporter](https://github.com/simonkrenger/internetbox2-exporter)
  (simonkrenger) and
  [Swisscom-Internet-Box-2](https://github.com/whotopia/Swisscom-Internet-Box-2)
  (MIT, whotopia): the fields of `DeviceInfo`, of the WAN status and of the
  DSL line of an Internet-Box 2.
- Cover: Swisscom logo from
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Swisscom_Logo_2025.svg)
  (public domain)..

## License

Apache-2.0, see [LICENSE](LICENSE).
