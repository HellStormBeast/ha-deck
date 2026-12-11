// Renders the example images in docs/ from fake entity states.
// Run: npm run screenshots
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { describe } from "../src/look.js";
import { renderSingle, renderDouble, renderControl, renderBlank } from "../src/render.js";
import { buildMenu, controlAt } from "../src/menu.js";
import { iconPath } from "../src/icons.js";

mkdirSync("docs", { recursive: true });
const st = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });

async function sheet(svgs, cols, file, tile = 144, gap = 14) {
	const rows = Math.ceil(svgs.length / cols);
	const parts = await Promise.all(svgs.map(async (s, i) => ({
		input: await sharp(Buffer.from(s)).resize(tile, tile).png().toBuffer(),
		left: gap + (i % cols) * (tile + gap), top: gap + Math.floor(i / cols) * (tile + gap),
	})));
	await sharp({ create: { width: cols * (tile + gap) + gap, height: rows * (tile + gap) + gap, channels: 3, background: "#000000" } })
		.composite(parts).png().toFile(file);
	console.log("→", file);
}

// Keys overview
const S = {
	temp: st("sensor.wz", "21.46", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Wohnzimmer" }),
	power: st("sensor.verbrauch", "1234.5", { device_class: "power", unit_of_measurement: "W", friendly_name: "Verbrauch" }),
	light: st("light.buero", "on", { brightness: 200, rgb_color: [255, 180, 90], friendly_name: "Büro Licht" }),
	lightOff: st("light.kueche", "off", { friendly_name: "Küche" }),
	door: st("binary_sensor.tuer", "on", { device_class: "door", friendly_name: "Haustür" }),
	lock: st("lock.tuer", "locked", { friendly_name: "Haustür Schloss" }),
	bat: st("sensor.tracker_battery", "23", { device_class: "battery", unit_of_measurement: "%", friendly_name: "Katzen-Tracker" }),
	weather: st("weather.home", "partlycloudy", { temperature: 4.3, temperature_unit: "°C", friendly_name: "Wetter" }),
	cpu: st("sensor.cpu", "54.2", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "CPU" }),
	gpu: st("sensor.gpu", "61", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "GPU" }),
	heat: st("climate.wz", "heat", { hvac_modes: ["heat", "off"], min_temp: 5, max_temp: 30, target_temp_step: 0.5, current_temperature: 20.1, temperature: 22, current_humidity: 54, hvac_action: "heating", window_open: false, friendly_name: "Heizung Wohnzimmer" }),
	vac: st("vacuum.robo", "docked", { friendly_name: "Saugroboter" }),
};
await sheet([
	renderSingle(describe(S.temp)), renderSingle(describe(S.power), undefined, { hasHold: true }), renderSingle(describe(S.light)), renderSingle(describe(S.lightOff)),
	renderSingle(describe(S.door)), renderSingle(describe(S.lock)), renderSingle(describe(S.bat)), renderSingle(describe(S.weather)),
	renderSingle(describe(S.heat)), renderDouble(describe(S.cpu), describe(S.gpu), "Gaming-PC"), renderSingle(describe(S.vac)), renderDouble(describe(S.temp), describe(S.door)),
], 4, "docs/tasten.png");

// Custom styles
const L = S.light, Loff = S.lightOff;
const pc = st("switch.pc", "on", { friendly_name: "Gaming-PC" });
await sheet([
	renderSingle(describe(L), undefined, {}, { layout: "iconOnly", icon: iconPath("ceiling-light"), accentOn: "#ff9f1c", labelPos: "none" }),
	renderSingle(describe(Loff), undefined, {}, { layout: "iconOnly", icon: iconPath("ceiling-light"), iconOff: iconPath("ceiling-light-outline"), labelPos: "none" }),
	renderSingle(describe(L), undefined, {}, { layout: "icon", bg: "#2b1d0e", accentOn: "#ffb703", font: "rounded", border: "active" }),
	renderSingle(describe(S.temp), undefined, {}, { layout: "value", bg: "#0d3b66", text: "#f4d35e", valueScale: 1.2, labelPos: "top" }),
	renderSingle(describe(pc), undefined, {}, { layout: "icon", icon: iconPath("desktop-tower"), bg: "#1b1b2f", accentOn: "#7f5af0", border: "always", borderWidth: 3, font: "mono" }),
	renderSingle(describe(S.heat), undefined, {}, { bg: "#1f1311", accentOn: "#ff5d3a", font: "rounded" }),
	renderSingle(describe(S.temp), undefined, {}, { glow: false, bg: "#f1f1f1", text: "#202020" }),
	renderSingle(describe(L), undefined, {}, { border: "always", borderWidth: 12, borderRadius: 0, borderColor: "#e63946" }),
], 4, "docs/designs.png");

// Submenus
async function menu(state, cols, rows, file) {
	const m = buildMenu(state, state.entity_id, cols);
	const svgs = [];
	for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
		const k = controlAt(m, c, r, cols);
		svgs.push(!k ? renderBlank() : k.special === "header" ? renderSingle(describe(state)) : renderControl(k.icon, k.label, k));
	}
	await sheet(svgs, cols, file, 110, 12);
}
const lamp = st("light.buero", "on", { friendly_name: "Büro Licht", brightness: 128, supported_color_modes: ["color_temp", "xy"], color_mode: "color_temp", color_temp_kelvin: 2700, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 });
await menu(lamp, 8, 4, "docs/menue-licht-xl.png");
await menu(S.heat, 5, 3, "docs/menue-heizung-15.png");
