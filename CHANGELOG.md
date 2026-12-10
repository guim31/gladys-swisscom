# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.0.0] - 2026-12-10

### Added

- First version: the Swisscom Internet-Box (2, 3, 4, 5, standard, plus,
  ultra) on the local network, read only, through the web services of its web
  interface (HTTPS, then HTTP for older firmwares), Gladys 5.3.0 or later.
- Presence of the devices you choose, with a departure delay.
- The Internet-Box as a device: Internet connected, line up, synchronisation
  rates of the line (VDSL, G.fast or fibre, when the box gives them), time
  since the box started, connected devices, firmware version.
- Scene triggers: a followed device arrived or left, a new device joined the
  network, Internet down and restored; scene action: read the Internet-Box now.
- Two widgets: the Internet-Box, and the devices at home.
- "Test the connection" action, and documentation in English, French, German,
  Spanish and Italian.

[Unreleased]: https://github.com/guim31/gladys-swisscom/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/guim31/gladys-swisscom/releases/tag/v1.0.0
