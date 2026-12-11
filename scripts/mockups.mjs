// Product-style mockups: the real key renders placed on a generic macro-pad device.
// Run: npm run mockups   → docs/mockup-*.png
import sharp from "sharp";
import { mkdirSync, rmSync } from "node:fs";
import { describe } from "../src/look.js";
import { renderSingle, renderDouble, renderControl, renderBlank } from "../src/render.js";
import { buildMenu, controlAt } from "../src/menu.js";
import { iconPath } from "../src/icons.js";
import { setLang, T } from "../src/i18n.js";

mkdirSync("docs", { recursive: true });
mkdirSync("test/out", { recursive: true });
const LANG = process.argv[2] === "en" ? "en" : "de";
setLang(LANG);
const L = (de, en) => (LANG === "de" ? de : en);
const sfx = LANG === "de" ? "" : "-en";

const st = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const one = (s, label, style, opts = {}) => renderSingle(describe(s), label, opts, style);

// ---------------------------------------------------------------------------
// Output: one PNG per key, test/out/keys/<scene><sfx>/NN.png
// ---------------------------------------------------------------------------
const KEY_PX = 288;
async function scene({ file, keys }) {
	const dir = `test/out/keys/${file}${sfx}`;
	rmSync(dir, { recursive: true, force: true });
	mkdirSync(dir, { recursive: true });
	await Promise.all(keys.map((svg, i) => sharp(Buffer.from(svg), { density: 72 * (KEY_PX / 144) }).resize(KEY_PX, KEY_PX).png().toFile(`${dir}/${String(i).padStart(2, "0")}.png`)));
	console.log("→", dir, keys.length);
}

// ---------------------------------------------------------------------------
// Example entities
// ---------------------------------------------------------------------------
const E = {
	temp: st("sensor.wohnzimmer_temperatur", "21.46", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: L("Wohnzimmer", "Living room") }),
	hum: st("sensor.wohnzimmer_feuchte", "48", { device_class: "humidity", unit_of_measurement: "%", friendly_name: L("Luftfeuchte", "Humidity") }),
	weather: st("weather.home", "partlycloudy", { temperature: 4.3, temperature_unit: "°C", friendly_name: L("Draußen", "Outside") }),
	power: st("sensor.verbrauch", "412", { device_class: "power", unit_of_measurement: "W", friendly_name: L("Verbrauch", "Usage") }),
	solar: st("sensor.solar", "1284", { device_class: "power", unit_of_measurement: "W", friendly_name: "Solar", icon: "mdi:solar-power-variant" }),
	bat: st("sensor.speicher", "86", { device_class: "battery", unit_of_measurement: "%", friendly_name: L("Speicher", "Battery") }),
	cpu: st("sensor.cpu", "54.2", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "CPU" }),
	gpu: st("sensor.gpu", "61", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "GPU" }),
	lWz: st("light.wohnzimmer", "on", { brightness: 190, rgb_color: [255, 176, 92], friendly_name: L("Wohnzimmer", "Living room") }),
	lBuero: st("light.buero", "off", { friendly_name: L("Büro", "Office") }),
	lSteh: st("light.stehlampe", "on", { brightness: 120, rgb_color: [255, 200, 140], friendly_name: L("Stehlampe", "Floor lamp") }),
	strip: st("light.led_strip", "on", { brightness: 255, rgb_color: [150, 90, 255], friendly_name: "LED-Strip" }),
	cover: st("cover.rollladen", "open", { current_position: 60, friendly_name: L("Rollladen", "Shutter") }),
	coffee: st("switch.kaffee", "on", { friendly_name: L("Kaffee", "Coffee"), icon: "mdi:coffee" }),
	tv: st("media_player.tv", "playing", { friendly_name: "TV", media_title: L("Tagesschau", "Evening news") }),
	kino: st("scene.kino", "2026-12-11T19:00:00", { friendly_name: L("Kino", "Movie night") }),
	hWz: st("climate.wz", "heat", { hvac_modes: ["heat", "off"], target_temp_step: 0.5, min_temp: 5, max_temp: 30, current_temperature: 20.1, temperature: 22, current_humidity: 48, hvac_action: "heating", window_open: false, friendly_name: L("Heizung WZ", "Heating LR") }),
	hBad: st("climate.bad", "heat", { hvac_modes: ["heat", "off"], current_temperature: 19.4, temperature: 23, hvac_action: "idle", window_open: true, current_humidity: 61, friendly_name: L("Heizung Bad", "Heating bath") }),
	hSz: st("climate.sz", "off", { hvac_modes: ["heat", "off"], current_temperature: 17.8, temperature: 18, hvac_action: "off", friendly_name: L("Schlafzimmer", "Bedroom") }),
	lock: st("lock.haustuer", "locked", { friendly_name: L("Haustür", "Front door") }),
	window: st("binary_sensor.fenster", "off", { device_class: "window", friendly_name: L("Fenster Küche", "Kitchen window") }),
	motion: st("binary_sensor.flur", "on", { device_class: "motion", friendly_name: L("Flur", "Hallway") }),
	vac: st("vacuum.robo", "cleaning", { friendly_name: L("Saugroboter", "Vacuum") }),
	mower: st("cover.garage", "closed", { friendly_name: L("Garage", "Garage"), icon: "mdi:garage" }),
	tracker: st("sensor.katze_akku", "23", { device_class: "battery", unit_of_measurement: "%", friendly_name: L("Katzen-Tracker", "Cat tracker") }),
	night: st("script.gute_nacht", "off", { friendly_name: L("Gute Nacht", "Good night"), icon: "mdi:weather-night" }),
	pc: st("switch.gaming_pc", "on", { friendly_name: "Gaming-PC" }),
	alarm: st("alarm_control_panel.haus", "armed_home", { friendly_name: L("Alarmanlage", "Alarm") }),
	music: st("media_player.kueche", "paused", { friendly_name: L("Musik Küche", "Kitchen music") }),
};

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------
const dashboard = [
	one(E.temp), one(E.hum), one(E.weather), one(E.power, undefined, undefined, { hasHold: true }), one(E.solar), one(E.bat), renderDouble(describe(E.cpu), describe(E.gpu), "Gaming-PC"), one(E.alarm),
	one(E.lWz, undefined, undefined, { hasHold: true }), one(E.lBuero), one(E.lSteh), one(E.strip, undefined, { layout: "icon", icon: iconPath("led-strip-variant") }), one(E.cover), one(E.coffee, undefined, { layout: "icon" }), one(E.tv), one(E.kino),
	one(E.hWz, undefined, undefined, { hasHold: true }), one(E.hBad), one(E.hSz), one(E.lock), one(E.window), one(E.motion), one(E.vac), one(E.mower),
	one(E.tracker), one(E.night, undefined, { layout: "iconOnly", accentOn: "#9fa8ff", accentOff: "#9fa8ff" }), one(E.pc, undefined, { layout: "icon", icon: iconPath("desktop-tower"), bg: "#1b1b2f", accentOn: "#7f5af0", border: "always", borderWidth: 3 }), one(E.music),
	one(E.lWz, L("Decke", "Ceiling"), { layout: "iconOnly", icon: iconPath("ceiling-light"), accentOn: "#ffb347" }), one(E.temp, L("Bad", "Bath"), { layout: "value", bg: "#0d3b66", text: "#f4d35e" }),
	one(E.hWz, undefined, { bg: "#1f1311", accentOn: "#ff5d3a", font: "rounded" }), one(E.lBuero, L("Büro", "Office"), { layout: "iconOnly", icon: iconPath("desk-lamp"), labelPos: "bottom" }),
];

await scene({
	file: "xl-dashboard", keys: dashboard, cols: 8, rows: 4, K: 150,
	title: "HA Deck", subtitle: L("Home Assistant auf deinem Stream Deck", "Home Assistant on your Stream Deck"),
});

// Submenu (light) on a 15-key device
const lamp = st("light.wohnzimmer", "on", { friendly_name: L("Wohnzimmer", "Living room"), brightness: 128, supported_color_modes: ["color_temp", "xy"], color_mode: "color_temp", color_temp_kelvin: 2700, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 });
const menuKeys = (state, cols, rows) => {
	const m = buildMenu(state, state.entity_id, cols);
	const out = [];
	for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
		const k = controlAt(m, c, r, cols);
		out.push(!k ? renderBlank() : k.special === "header" ? renderSingle(describe(state)) : renderControl(k.icon, T(k.label), { ...k, sub: T(k.sub) }));
	}
	return out;
};

await scene({
	file: "15-light", keys: menuKeys(lamp, 5, 3), cols: 5, rows: 3, K: 180, width: 2000, height: 1500,
	title: L("Halten öffnet das Untermenü", "Hold to open the submenu"), subtitle: L("Helligkeit, Farbtemperatur und mehr – live aus Home Assistant", "Brightness, color temperature and more – live from Home Assistant"),
	bg: ["#3a2a14", "#120c06"], accent: "#FFC107",
});

await scene({
	file: "15-heating", keys: menuKeys(E.hWz, 5, 3), cols: 5, rows: 3, K: 180, width: 2000, height: 1500,
	title: L("Heizungen im Griff", "Heating at your fingertips"), subtitle: L("Ist- und Zieltemperatur, ± 0,5 °C, Modi und Fensterstatus", "Current and target temperature, ± 0.5 °C, modes and window state"),
	bg: ["#3b1d14", "#120806"], accent: "#FF7043",
});

// Custom designs on a 15-key device
const designs = [
	one(E.lWz, undefined, { layout: "iconOnly", icon: iconPath("ceiling-light"), accentOn: "#ff9f1c", labelPos: "none" }),
	one(E.lBuero, undefined, { layout: "iconOnly", icon: iconPath("ceiling-light"), iconOff: iconPath("ceiling-light-outline"), labelPos: "none" }),
	one(E.lSteh, undefined, { layout: "icon", bg: "#2b1d0e", accentOn: "#ffb703", font: "rounded", border: "active" }),
	one(E.temp, undefined, { layout: "value", bg: "#0d3b66", text: "#f4d35e", valueScale: 1.2, labelPos: "top" }),
	one(E.pc, undefined, { layout: "icon", icon: iconPath("desktop-tower"), bg: "#1b1b2f", accentOn: "#7f5af0", border: "always", borderWidth: 3, font: "mono" }),
	one(E.hWz, undefined, { bg: "#1f1311", accentOn: "#ff5d3a", font: "rounded" }),
	one(E.temp, undefined, { glow: false, bg: "#f1f1f1", text: "#202020" }),
	one(E.strip, undefined, { layout: "iconOnly", icon: iconPath("led-strip-variant"), accentOn: "#b388ff", bg: "#1a1030", labelPos: "none" }),
	one(E.coffee, undefined, { layout: "icon", icon: iconPath("coffee-maker"), bg: "#2a1a12", accentOn: "#d4a373", border: "always", borderWidth: 2, borderRadius: 30 }),
	one(E.lock, undefined, { layout: "icon", bg: "#0f2417", accentOn: "#66BB6A", font: "condensed" }),
	one(E.tv, undefined, { layout: "icon", icon: iconPath("television-classic"), bg: "#101820", accentOn: "#4fc3f7" }),
	one(E.music, undefined, { layout: "iconOnly", icon: iconPath("music"), iconOff: iconPath("music-off"), labelPos: "none" }),
	one(E.night, undefined, { layout: "iconOnly", icon: iconPath("weather-night"), accentOn: "#9fa8ff", accentOff: "#9fa8ff", bg: "#0b1026" }),
	one(E.bat, undefined, { layout: "value", text: "#a5d6a7", bg: "#0e1a10", valueScale: 1.1 }),
	one(E.lWz, undefined, { border: "always", borderWidth: 10, borderRadius: 0, borderColor: "#e63946" }),
];
await scene({
	file: "15-designs", keys: designs, cols: 5, rows: 3, K: 180, width: 2000, height: 1500,
	title: L("Komplett anpassbar", "Fully customizable"), subtitle: L("Icons, Farben, Bilder, Schrift, Rahmen – mit Live-Vorschau", "Icons, colors, images, fonts, borders – with live preview"),
	bg: ["#24163d", "#0c0716"], accent: "#9c6bff",
});
