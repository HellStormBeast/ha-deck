# HA Deck – Home Assistant for Stream Deck

> ⚠️ **Note: This project was created with AI.**
> All code, graphics and documentation were written by an AI (Claude by Anthropic) in conversation with the repository owner. The owner tested the plugin on their own devices but did not review it line by line. Use at your own risk. Bug reports and improvements are welcome.

A Stream Deck plugin that puts sensors, switches, lights, thermostats and everything else from Home Assistant on nicely designed keys. It is quick to set up and fully customizable.

![HA Deck on a Stream Deck XL](docs/mockup-xl.png)

## Features

- **Any entity as a key**: sensors with value and unit, lights in their actual color, battery levels with a color scale, thermostats with current and target temperature, weather, locks, covers, media players and more. A key can optionally show **two values**, e.g. CPU and GPU.
- **Bambu Lab printers**: a dedicated key with state, progress running around the edge, remaining time (or time of completion) and chamber light. A press toggles the light, holding shows the **printer camera across the whole Stream Deck** (XL and 15-key) with filament colors and temperatures. Requires the [Bambu Lab integration](https://github.com/greghesp/ha-bambulab) in Home Assistant.

  ![Printer key states](docs/printer-keys.png)
- **Live**: values and states update instantly via the Home Assistant WebSocket API.
- **Press and hold**: set a separate action for each gesture, even on a different entity. Example: the key shows the temperature, a press toggles the light, holding starts a scene.
- **Submenus**: holding opens a separate page, depending on the device type with
  - **Lights**: brightness, color temperature, colors
  - **Thermostats**: ± 0.5 °C, preset temperatures, modes, window state, humidity
  - **Covers**: open, stop, close, positions
  - **Media**: play/pause, tracks, volume
  - **Fans, vacuums, locks, switches** …

  Supported on Stream Deck XL and 15-key Stream Decks.
- **Fully customizable look** with live preview:
  - 4 layouts
  - 7,000+ Home Assistant icons
  - your own images as icons (file, URL or paste) and a separate icon for the off state
  - colors, background image, font, sizes, border (width, radius, color) and label (up to 3 lines)
  - save a style as the default for all keys
- **Per-device fine-tuning** in case keys don't look perfectly centered on a device.
- **Instant entity search**, even with thousands of entities: the list filters as you type, with no loading time.
- **English and German**: the plugin follows the language of the Stream Deck app.

| Light submenu | Heating submenu | Custom designs |
|---|---|---|
| ![](docs/mockup-light.png) | ![](docs/mockup-heating.png) | ![](docs/mockup-designs.png) |

## Installation

1. Download the latest `HA-Deck.streamDeckPlugin` from **[Releases](../../releases)**.
2. Double-click it. The Stream Deck app installs the plugin.
3. Drag the **“Home Assistant entity”** action (category “HA Deck”) onto a key.
4. At the top of the settings, enter your Home Assistant **address** (e.g. `192.168.1.20`) and a **long-lived access token** once, then click **Connect**. You create the token in HA under *Profile → Security → Long-lived access tokens*.
5. Pick an entity.

For a Bambu Lab printer, use the **“Bambu Lab printer”** action instead. It finds your printer by itself.

The first time you open a submenu, the Stream Deck app asks whether to install the bundled menu profile. Confirm it.

**Requirements:** Stream Deck 7.1 or newer, macOS 12+ or Windows 10+, Home Assistant reachable on your local network or via HTTPS.

## Known limitations

- Submenus are currently only available for the **Stream Deck XL** and **15-key** Stream Decks. Other models can use keys with display and press/hold only.
- The owner tested the plugin on **macOS** with a Stream Deck XL and a 15-key Stream Deck. It is still untested on **Windows**.
- The “Rounded”, “Condensed” and “Serif” fonts depend on the fonts installed on your computer.
- The access token is stored in the Stream Deck app's settings and only sent to your Home Assistant instance.

## Building

```bash
npm install
npm run build      # generates graphics, menu profiles and com.hellstormbeast.hadeck.sdPlugin/bin/plugin.js
npm test           # end-to-end test against a simulated Stream Deck and Home Assistant (English + German)
npm run pack       # creates dist/com.hellstormbeast.hadeck.streamDeckPlugin
npm run link       # for development: link the plugin folder directly into Stream Deck
```

`npm run assets` requires the `zip` command. On Windows, WSL or Git Bash is the easiest option.

### Project structure

| File | Contents |
|---|---|
| `src/plugin.js` | Stream Deck logic: keys, press/hold, submenus, settings page |
| `src/ha.js` | Home Assistant WebSocket client with automatic reconnect |
| `src/look.js` | Icons, colors, state texts and number format per entity |
| `src/printer.js` | Finds Bambu Lab printers and reads their state |
| `src/camera.js` | Loads camera pictures and cuts them into one tile per key |
| `src/render.js` | Draws the keys as SVG (layouts, styles, borders) |
| `src/menu.js` | Submenu layouts per device type |
| `src/icons.js` | Icon search across Material Design Icons |
| `src/i18n.js` | English/German translations |
| `com.hellstormbeast.hadeck.sdPlugin/ui/pi.html` | Settings page (Property Inspector) |
| `scripts/` | Generates graphics, menu profiles and the product images in `docs/` |

### Product images

The images in `docs/` (and the Marketplace gallery in `docs/marketplace/`, 1920 × 960) show the plugin's real key graphics on a Stream Deck. The device artwork comes from Elgato's official [Stream Deck Templates on Figma](https://www.figma.com/community/file/1315040482142393672/stream-deck-templates). These templates are **not** part of this repository. To regenerate the images, save top views with empty keys as `mockup-templates/stream-deck-xl.png` and `mockup-templates/stream-deck-15.png` and run `npm run mockups` (requires Python with `opencv-python` and `numpy`).

## License

[MIT](LICENSE). Third-party libraries and icons: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

This is not an official Home Assistant, Nabu Casa or Elgato project. The device shown in the product images is based on Elgato's official Stream Deck templates; “Stream Deck” and the Elgato logo are trademarks of Corsair Memory, Inc.
