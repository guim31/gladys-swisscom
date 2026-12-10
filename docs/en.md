# Swisscom Internet-Box

Follow your **Swisscom Internet-Box** in Gladys Assistant: who is at home, the state of Internet and
of the line, the synchronisation rates, the devices connected, and an alert when a device never seen
before joins your network. Everything stays on your local network: the integration reads the web
services of the box, as its web interface does, without any cloud. It only reads: nothing is ever
changed on the box.

Developed without the hardware: feedback welcome, on
[the issues of the project](https://github.com/guim31/gladys-swisscom/issues). This integration is
not affiliated with Swisscom.

## Overview

- **Presence**: each device you choose (a phone, a laptop, a wired NAS) becomes a presence sensor,
  present while the Internet-Box lists it as connected, on its Wi-Fi or on a cable.
- **Line**: Internet connected, line up, the synchronisation rates of the line (VDSL, G.fast or
  fibre, when the box gives them), how long the box has been running, the firmware.
- **New devices**: a scene trigger when the box lists a device it had not listed before.
- **Scenes**: a followed device arrived or left, a new device, Internet down and restored; an action
  that reads the box at once.
- **Widgets**: the Internet-Box, and the devices at home.

## Requirements

- A **Swisscom Internet-Box** (Internet-Box 2, 3, 4, 5, standard, plus, ultra) with its local web
  interface.
- The **password** of the web interface (user `admin`), printed on the label of the box unless you
  changed it. Without it, only the state of Internet, of the line and the rates are read.
- Gladys Assistant 5.3 or later, on the same local network as the box.

## Configuration

- **Internet-Box address**: `192.168.1.1` (default) or the address of your box, for example
  `internetbox.home`, with `:port` if needed. HTTPS is tried first (recent firmwares serve the web
  interface over HTTPS only, with a certificate that cannot match a local address: it is accepted),
  then HTTP (older firmwares). Type `https://` or `http://` to force one.
- **Password of the box**: the password of the web interface. Needed for the presence, the devices
  connected and the new devices. It is only used to read.
- **Refresh interval**: 30 seconds to 5 minutes (1 minute by default).
- **Departure delay (minutes)**: a device no longer seen counts as away only after this delay (5
  minutes by default, 0 to 60).
- **Language of the names**: language of the device and feature names (French by default), fixed
  when a device is added to Gladys.

## Devices

Open the **Discovery** tab of the integration: the Internet-Box comes first, then the devices it
knows, followed ones first, then the named ones, then the most recently seen (250 at most).

### The Internet-Box

Named after its model ("Internet-Box 4"), with the features the box exposes:

| Feature            | Meaning                                               |
| ------------------ | ----------------------------------------------------- |
| Internet connected | 1 while the box is online                             |
| Line up            | 1 while the line (DSL, fibre, Ethernet) is up         |
| Line download rate | synchronisation rate of the line, download, in Mbit/s |
| Line upload rate   | synchronisation rate of the line, upload, in Mbit/s   |
| Box running for    | hours since the box started                           |
| Connected devices  | devices connected to the box (needs the password)     |
| Firmware version   | the software version of the box                       |

The rates exist on a VDSL or G.fast line and on fibre, when the box gives them; on an Ethernet WAN
they are absent. Nothing is controllable.

### Network devices (presence)

Each device you add gets one feature, **Presence**: 1 while the Internet-Box lists it as
connected, 0 once it has not been seen for the departure delay. A phone in sleep mode drops off the
Wi-Fi for a few minutes: keep a delay of a few minutes. When the box cannot be read, the presences
do not change.

## Widgets

- **Internet-Box**: download and upload rates, devices connected, the state of Internet and of the
  line, the time since the box started and the firmware. Settings: Show the rates of the line, Show
  the devices connected, Show line state, uptime and firmware.
- **Devices at home**: the followed devices with the name you gave them in Gladys, present first,
  and since when an away device left. Setting: all followed devices, or present devices only.

## Scene triggers

- **A followed device arrived**: one of the devices added to Gladys is connected again. Variables:
  device, device name, MAC address, IP address.
- **A followed device left**: one of the devices added to Gladys has not been seen for the
  departure delay. Same variables.
- **A new device joined the network**: the box lists a device it had not listed since the start of
  the integration (a visitor, an unknown device). Variables: device name, MAC address, IP address.
  The box keeps the devices it has seen for a long time: a known device coming back is not new.
- **Internet down**: the Internet-Box goes offline.
- **Internet restored**: the Internet-Box is online again. Variable: outage length (minutes).

No event fires on the first reading after a start, only on a change.

## Scene actions

- **Read the Internet-Box now**: reads the box at once, and gives the next steps of the scene three
  values: Internet connected (yes or no), Connected devices, Followed devices present. A box that
  does not answer shows in red.

## Configuration actions

- **Test the connection**: reads the Internet-Box again (and logs in with the password), then shows
  the model, the firmware, Internet, the line and the number of devices. A failure shows in red
  with its reason.

## Scene examples

- "When **A followed device left** and nobody is present, turn off the lights."
- "When **A new device joined the network**, send me its name and its MAC address."
- "When **Internet down**, turn on a lamp in red; when **Internet restored**, send me how long it
  lasted."

## Network use

The integration speaks to the box on `/ws`, as its web interface does. At each reading it asks for
the information of the box and the state of the Internet connection (public), then, with the
password, the device list in a session that stays open between readings (the box closes it after
ten idle minutes, and the integration logs in again), then the rates of the line. Five small
requests at most. After a refused password it waits one hour before trying again: five wrong
passwords in a row make the box refuse logins for a while. Nothing goes to the Internet.

## Troubleshooting

- **The Internet-Box does not answer at this address**: check the address (`192.168.1.1` by
  default). If you forced `http://`, try without it: recent firmwares only answer over HTTPS.
- **No Internet-Box web interface at this address**: another device answers there.
- **Password refused by the Internet-Box**: check it in the web interface. After a refusal the
  integration waits one hour before trying again; saving the configuration or "Test the connection"
  tries at once.
- **Too many wrong passwords**: the box refuses any login for a while; the integration waits an hour
  (or the delay the box announces, if longer), sends nothing during it, even for "Test the
  connection", then tries again; correct the password first.

`LOG_LEVEL=debug` shows every reading in the logs of the integration; never the password.

## Limits

- Developed and tested without the hardware, against a simulation of the box built from the
  answers published by open projects (credited in the README): to be confirmed on a real box.
- The rates of the line depend on the model and the firmware; some boxes may not give them.
- The presence follows the device list of the box: a phone with a random MAC address per network
  shows under that address.
- The integration only reads: no Wi-Fi switch, no reboot, no telephone.
