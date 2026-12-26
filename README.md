# E6B Flight Computer

E6B Flight Computer is a React Native app that replaces the classic mechanical
flight computer. It handles preflight, weather, and in-flight calculations,
unit conversions, and weight and balance on Android phones, iPhones, and
iPads.

This app is a planning and training aid. It is not approved for navigation.
Check every result against your flight manual and official sources.

![Home, crosswind, heading and groundspeed, and weight and balance screens](docs/screenshots.png)

## Install on Android

1. On your phone, download
   [e6b-flight-computer.apk](https://github.com/rorpage/e6b-flight-computer/releases/download/latest-apk/e6b-flight-computer.apk).
   This link always points to the newest build from `main`.
2. Open the file. If Android asks, allow your browser to install unknown apps.

New builds install over the old one and keep your saved data. Older builds are
on the [releases page](https://github.com/rorpage/e6b-flight-computer/releases).

## Features

- **27 flight functions** in three groups (weather, preflight, and in flight).
  Each one has a live graphic, a short guide, the formula, and a worked
  example. Results update as you type.
- **15 conversions**, including fuel weights, time formats, and climb
  gradients.
- **Weight and balance**: saved aircraft profiles with loading stations and CG
  limits. Checks takeoff, landing, and zero-fuel conditions. Loads can use
  station arms or moments.
- **Aviation keypad** that does arithmetic inside any number field.
- **Home screen** with Zulu, local, and home clocks, the latest METAR for one
  airport, favorites, and a timer that counts up or down.
- **Units set once** in Settings and applied everywhere.
- **Material 3** design in light and dark, with a two-column tablet layout.

Weather comes from aviationweather.gov and needs a connection. Everything else
works offline.

The timer alerts you only while the app is open on the screen.

## Getting started

See [docs/development-setup.md](docs/development-setup.md) to run the app
locally, and for how the Android builds work.

For contributor guidelines, code style, and testing conventions, see
[AGENTS.md](AGENTS.md).

## Credits

The feature list was inspired by an
[iPad Pilot News article](https://ipadpilotnews.com/2026/12/sportys-e6b-app-is-all-new-with-version-4-0-update/)
about Sporty's E6B. This is an independent project. It is not affiliated with
Sporty's and does not use its code or artwork.
