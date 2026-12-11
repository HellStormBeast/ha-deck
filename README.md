# HA Deck – Home Assistant für das Stream Deck

> ⚠️ **Hinweis: Dieses Projekt wurde mit KI erstellt.**
> Der gesamte Code, die Grafiken und diese Dokumentation wurden von einer KI (Claude von Anthropic) im Dialog mit dem Repo-Inhaber geschrieben. Der Inhaber hat das Plugin auf seinen eigenen Geräten ausprobiert, es aber nicht Zeile für Zeile geprüft. Die Nutzung erfolgt auf eigene Gefahr. Fehlermeldungen und Verbesserungen sind willkommen.
>
> *🇬🇧 English version below.*

Ein Stream-Deck-Plugin, das Sensoren, Schalter, Lampen, Heizungen und alles andere aus Home Assistant auf schön gestaltete Tasten bringt. Es ist schnell eingerichtet und lässt sich komplett anpassen.

![Beispiel-Tasten](docs/tasten.png)

## Funktionen

- **Jede Entität als Taste**: Sensoren mit Wert und Einheit, Lampen in ihrer echten Farbe, Akku-Stände mit Farbskala, Heizungen mit Ist- und Zieltemperatur, Wetter, Schlösser, Rollläden, Mediaplayer und mehr. Optional zeigt eine Taste **zwei Werte** gleichzeitig, z. B. CPU und GPU.
- **Live**: Werte und Zustände aktualisieren sich sofort über die WebSocket-API von Home Assistant.
- **Drücken und Halten**: Für beide Gesten lässt sich eine eigene Aktion festlegen, auch für eine andere Entität. Beispiel: Die Taste zeigt die Temperatur, Drücken schaltet das Licht, Halten startet eine Szene.
- **Untermenüs**: Halten öffnet eine eigene Seite, je nach Gerätetyp mit
  - **Licht**: Helligkeit, Farbtemperatur, Farben
  - **Heizung**: ± 0,5 °C, feste Temperaturen, Modi, Fensterstatus, Luftfeuchte
  - **Rollladen**: Öffnen, Stopp, Schließen, Positionen
  - **Medien**: Play/Pause, Titel, Lautstärke
  - **Ventilator, Saugroboter, Schloss, Schalter** …

  Unterstützt werden das Stream Deck XL und das Stream Deck mit 15 Tasten.
- **Komplett anpassbares Aussehen** mit Live-Vorschau:
  - 4 Layouts
  - über 7.000 Home-Assistant-Icons, mit deutscher Suche
  - eigene Bilder als Icon (Datei, URL oder Einfügen) und eigenes Icon für den Aus-Zustand
  - Farben, Hintergrundbild, Schrift, Größen, Rahmen (Dicke, Rundung, Farbe) und Beschriftung
  - ein Stil lässt sich als Standard für alle Tasten speichern
- **Feinjustierung pro Gerätetyp**, falls Tasten auf einem Gerät nicht ganz mittig wirken.
- **Schnelle Entitätssuche**, auch bei Tausenden Entitäten: Sie wird beim Tippen sofort gefiltert, ohne Ladezeit.
- **Deutsch und Englisch**: Das Plugin übernimmt automatisch die Sprache der Stream-Deck-App.

| Untermenü Licht (XL) | Untermenü Heizung (15 Tasten) |
|---|---|
| ![](docs/menue-licht-xl.png) | ![](docs/menue-heizung-15.png) |

![Eigene Designs](docs/designs.png)

## Installation

1. Lade die neueste `HA-Deck.streamDeckPlugin` unter **[Releases](../../releases)** herunter.
2. Öffne die Datei mit einem Doppelklick. Die Stream-Deck-App installiert das Plugin.
3. Zieh die Aktion **„Home Assistant Entität“** (Kategorie „HA Deck“) auf eine Taste.
4. Trag oben in den Einstellungen einmalig die **Adresse** deines Home Assistant (z. B. `192.168.178.20`) und einen **langlebigen Zugangstoken** ein und klick auf **Verbinden**. Den Token erstellst du in HA unter *Profil → Sicherheit → Langlebige Zugangstoken*.
5. Wähle eine Entität aus.

Wenn du das erste Mal ein Untermenü öffnest, fragt die Stream-Deck-App, ob sie das mitgelieferte Menü-Profil installieren soll. Bestätige das.

**Voraussetzungen:** Stream Deck 7.1 oder neuer, macOS 12+ oder Windows 10+, Home Assistant im lokalen Netz oder per HTTPS erreichbar.

## Bekannte Einschränkungen

- Untermenüs gibt es bisher nur für das **Stream Deck XL** und das Stream Deck mit **15 Tasten**. Andere Modelle können nur Tasten mit Anzeige und Drücken/Halten nutzen.
- Getestet wurde das Plugin vom Inhaber auf **macOS** mit einem Stream Deck XL und einem Stream Deck mit 15 Tasten. Unter **Windows** ist es noch ungetestet.
- Die Schriften „Abgerundet“, „Schmal“ und „Serif“ hängen von den auf dem Rechner installierten Schriften ab.
- Der Zugangstoken wird in den Einstellungen der Stream-Deck-App gespeichert und nur an deine Home-Assistant-Instanz geschickt.

## Selbst bauen

```bash
npm install
npm run build      # erzeugt Grafiken, Menü-Profile und de.julian.hadeck.sdPlugin/bin/plugin.js
npm test           # End-to-End-Test gegen ein simuliertes Stream Deck und Home Assistant (DE + EN)
npm run pack       # erzeugt dist/de.julian.hadeck.streamDeckPlugin
npm run link       # zum Entwickeln: Plugin-Ordner direkt in Stream Deck einbinden
```

Für `npm run assets` muss der Befehl `zip` installiert sein. Unter Windows geht das am einfachsten mit WSL oder Git Bash.

### Aufbau

| Datei | Inhalt |
|---|---|
| `src/plugin.js` | Stream-Deck-Logik: Tasten, Drücken/Halten, Untermenü, Einstellungsseite |
| `src/ha.js` | Home-Assistant-WebSocket-Client mit automatischem Wiederverbinden |
| `src/look.js` | Icons, Farben, Zustandstexte und Zahlenformat je Entität |
| `src/render.js` | Zeichnet die Tasten als SVG (Layouts, Stile, Rahmen) |
| `src/menu.js` | Aufbau der Untermenüs je Gerätetyp |
| `src/icons.js` | Icon-Suche über Material Design Icons (mit deutschen Suchbegriffen) |
| `src/i18n.js` | Übersetzungen Deutsch/Englisch |
| `de.julian.hadeck.sdPlugin/ui/pi.html` | Einstellungsseite (Property Inspector) |
| `scripts/` | Erzeugt Grafiken, Menü-Profile und die Bilder in `docs/` |

## Lizenz

[MIT](LICENSE). Verwendete Bibliotheken und Icons: siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Dies ist kein offizielles Projekt von Home Assistant, Nabu Casa oder Elgato.

---

# 🇬🇧 HA Deck – Home Assistant for Stream Deck

> ⚠️ **Note: This project was created with AI.**
> All code, graphics and documentation were written by an AI (Claude by Anthropic) in conversation with the repository owner. The owner tried the plugin on his own devices but did not review it line by line. Use at your own risk. Bug reports and improvements are welcome.

A Stream Deck plugin that puts sensors, switches, lights, thermostats and everything else from Home Assistant on nicely designed keys. It is quick to set up and fully customizable.

## Features

- **Any entity as a key**: sensors with value and unit, lights in their actual color, battery levels with a color scale, thermostats with current and target temperature, weather, locks, covers, media players and more. A key can optionally show **two values**, e.g. CPU and GPU.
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
  - colors, background image, font, sizes, border (width, radius, color) and label
  - save a style as the default for all keys
- **Per-device fine-tuning** in case keys don't look perfectly centered on a device.
- **Instant entity search**, even with thousands of entities: the list filters as you type, with no loading time.
- **English and German**: the plugin follows the language of the Stream Deck app.

## Installation

1. Download the latest `HA-Deck.streamDeckPlugin` from **[Releases](../../releases)**.
2. Double-click it. The Stream Deck app installs the plugin.
3. Drag the **“Home Assistant entity”** action (category “HA Deck”) onto a key.
4. At the top of the settings, enter your Home Assistant **address** (e.g. `192.168.1.20`) and a **long-lived access token** once, then click **Connect**. You create the token in HA under *Profile → Security → Long-lived access tokens*.
5. Pick an entity.

The first time you open a submenu, the Stream Deck app asks whether to install the bundled menu profile. Confirm it.

**Requirements:** Stream Deck 7.1 or newer, macOS 12+ or Windows 10+, Home Assistant reachable on your local network or via HTTPS.

## Known limitations

- Submenus are currently only available for the **Stream Deck XL** and **15-key** Stream Decks. Other models can use keys with display and press/hold only.
- The owner tested the plugin on **macOS** with a Stream Deck XL and a 15-key Stream Deck. It is still untested on **Windows**.
- The “Rounded”, “Condensed” and “Serif” fonts depend on the fonts installed on your computer.
- The access token is stored in the Stream Deck app's settings and only sent to your Home Assistant instance.

## Building

See the commands in the German section above (`npm install`, `npm run build`, `npm test`, `npm run pack`). `npm run assets` requires the `zip` command.

## License

[MIT](LICENSE). Third-party libraries and icons: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
This is not an official Home Assistant, Nabu Casa or Elgato project.
