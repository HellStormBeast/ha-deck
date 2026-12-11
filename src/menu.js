// Submenu layouts per entity domain.
import * as m from "@mdi/js";
import { describe } from "./look.js";
import { tr } from "./i18n.js";

export const MENU_DOMAINS = new Set(["light", "cover", "media_player", "climate", "fan", "vacuum", "switch", "input_boolean", "lock", "lawn_mower", "humidifier", "water_heater", "valve", "siren"]);

const svc = (domain, service, data = {}) => ({ domain, service, data });
const near = (a, b, tol) => a != null && Math.abs(a - b) <= tol;

function presets(width, list5, list8) {
	return width >= 8 ? list8 : list5;
}

/** Each control: { icon?, label, big?, sub?, color?, active?, call?: {domain,service,data}, special?: "back"|"header" } */
export function buildMenu(state, entityId, width) {
	const domain = entityId.split(".")[0];
	const a = state?.attributes || {};
	const pct = a.brightness != null ? Math.round((a.brightness / 255) * 100) : state?.state === "on" ? 100 : 0;
	const rows = [];
	const head = [{ special: "back", icon: m.mdiArrowLeft, label: "Zurück" }, { special: "header" }];

	if (domain === "light") {
		const modes = a.supported_color_modes || [];
		const dimmable = modes.some((x) => x !== "onoff");
		const ct = modes.includes("color_temp");
		const color = modes.some((x) => ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(x));
		head.push({ icon: m.mdiLightbulbOff, label: "Aus", call: svc("light", "turn_off"), active: state?.state === "off", color: "#90A4AE" });
		if (dimmable) {
			head.push(
				{ icon: m.mdiBrightness5, label: "Dunkler", call: svc("light", "turn_on", { brightness_step_pct: -10 }), color: "#FFC107" },
				{ icon: m.mdiBrightness7, label: "Heller", call: svc("light", "turn_on", { brightness_step_pct: 10 }), color: "#FFC107" },
			);
		}
		rows.push(head);
		if (dimmable) {
			rows.push(presets(width, [10, 25, 50, 75, 100], [5, 10, 20, 35, 50, 65, 80, 100]).map((p) => ({
				big: `${p} %`, label: "Helligkeit", call: svc("light", "turn_on", { brightness_pct: p }),
				active: state?.state === "on" && near(pct, p, 2), color: "#FFC107",
			})));
		}
		if (ct) {
			const min = a.min_color_temp_kelvin || 2200, max = a.max_color_temp_kelvin || 6500;
			const cur = a.color_mode === "color_temp" ? a.color_temp_kelvin : null;
			const temps = presets(width, [[2700, "Warm"], [4000, "Neutral"], [6000, "Kalt"]], [[2200, "Kerze"], [2700, "Warm"], [3300, "Gemütlich"], [4000, "Neutral"], [5000, "Tageslicht"], [6000, "Kalt"]])
				.map(([k, n]) => [Math.max(min, Math.min(max, k)), n]);
			const row = temps.map(([k, n]) => ({
				big: `${k} K`, sub: n, label: "", call: svc("light", "turn_on", { color_temp_kelvin: k }),
				active: state?.state === "on" && near(cur, k, 60), color: k < 3500 ? "#FFB74D" : k < 4800 ? "#FFF3E0" : "#90CAF9",
			}));
			row.push(
				{ icon: m.mdiThermometerMinus, label: "Wärmer", call: { kelvinStep: -400, min, max }, color: "#FFB74D" },
				{ icon: m.mdiThermometerPlus, label: "Kälter", call: { kelvinStep: 400, min, max }, color: "#90CAF9" },
			);
			rows.push(row);
		}
		if (color && width >= 8) {
			rows.push([["Rot", [255, 40, 30]], ["Orange", [255, 130, 0]], ["Gelb", [255, 220, 0]], ["Grün", [40, 220, 60]], ["Türkis", [0, 210, 200]], ["Blau", [30, 80, 255]], ["Lila", [160, 50, 255]], ["Pink", [255, 60, 170]]].map(([n, rgb]) => ({
				icon: m.mdiPalette, label: n, call: svc("light", "turn_on", { rgb_color: rgb }), swatch: `rgb(${rgb.join(",")})`, color: `rgb(${rgb.join(",")})`,
			})));
		} else if (color) {
			// 15 keys: colors only if there is no color temp row
			if (!ct) rows.push([["Rot", [255, 40, 30]], ["Gelb", [255, 220, 0]], ["Grün", [40, 220, 60]], ["Blau", [30, 80, 255]], ["Lila", [160, 50, 255]]].map(([n, rgb]) => ({
				icon: m.mdiPalette, label: n, call: svc("light", "turn_on", { rgb_color: rgb }), swatch: `rgb(${rgb.join(",")})`, color: `rgb(${rgb.join(",")})`,
			})));
		}
		return rows;
	}

	if (domain === "cover") {
		const pos = a.current_position;
		head.push(
			{ icon: m.mdiArrowUpBold, label: "Öffnen", call: svc("cover", "open_cover"), color: "#9575CD" },
			{ icon: m.mdiStop, label: "Stopp", call: svc("cover", "stop_cover"), color: "#9575CD" },
			{ icon: m.mdiArrowDownBold, label: "Schließen", call: svc("cover", "close_cover"), color: "#9575CD" },
		);
		rows.push(head);
		if (pos != null) {
			rows.push(presets(width, [0, 25, 50, 75, 100], [0, 10, 25, 40, 50, 60, 75, 100]).map((p) => ({
				big: `${p} %`, label: p === 0 ? "Zu" : p === 100 ? "Offen" : "Position", call: svc("cover", "set_cover_position", { position: p }), active: near(pos, p, 2), color: "#9575CD",
			})));
		}
		if (a.current_tilt_position != null) {
			rows.push([0, 50, 100].map((p) => ({ big: `${p} %`, label: "Lamellen", call: svc("cover", "set_cover_tilt_position", { tilt_position: p }), active: near(a.current_tilt_position, p, 2), color: "#9575CD" })));
		}
		return rows;
	}

	if (domain === "media_player") {
		const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
		head.push(
			{ icon: state?.state === "playing" ? m.mdiPause : m.mdiPlay, label: state?.state === "playing" ? "Pause" : "Play", call: svc("media_player", "media_play_pause"), color: "#42A5F5" },
			{ icon: m.mdiSkipPrevious, label: "Vorheriger", call: svc("media_player", "media_previous_track"), color: "#42A5F5" },
			{ icon: m.mdiSkipNext, label: "Weiter", call: svc("media_player", "media_next_track"), color: "#42A5F5" },
		);
		rows.push(head);
		rows.push([
			{ icon: m.mdiVolumeMinus, label: "Leiser", call: svc("media_player", "volume_down"), color: "#42A5F5" },
			{ icon: m.mdiVolumePlus, label: "Lauter", call: svc("media_player", "volume_up"), color: "#42A5F5" },
			{ icon: a.is_volume_muted ? m.mdiVolumeOff : m.mdiVolumeHigh, label: a.is_volume_muted ? "Stumm aus" : "Stumm", call: svc("media_player", "volume_mute", { is_volume_muted: !a.is_volume_muted }), active: !!a.is_volume_muted, color: "#EF5350" },
			{ icon: m.mdiPower, label: "Ein/Aus", call: svc("media_player", "toggle"), color: "#90A4AE" },
			{ icon: m.mdiStop, label: "Stopp", call: svc("media_player", "media_stop"), color: "#90A4AE" },
		]);
		rows.push(presets(width, [10, 20, 30, 50, 70], [5, 10, 15, 20, 30, 40, 50, 70]).map((p) => ({
			big: `${p} %`, label: "Lautstärke", call: svc("media_player", "volume_set", { volume_level: p / 100 }), active: near(vol, p, 1), color: "#42A5F5",
		})));
		return rows;
	}

	if (domain === "climate") {
		const target = a.temperature;
		const step = a.target_temp_step || 0.5;
		const min = a.min_temp ?? 5, max = a.max_temp ?? 30;
		const off = state?.state === "off";
		const onMode = (a.hvac_modes || []).find((x) => x !== "off") || "heat";
		const fmt = (t) => tr(String(t).replace(".", ","), String(t));
		head.push(
			{ icon: m.mdiMinus, label: `− ${fmt(step)}°`, call: { tempStep: -step, min, max }, color: "#4FC3F7" },
			{ icon: m.mdiPlus, label: `+ ${fmt(step)}°`, call: { tempStep: step, min, max }, color: "#FF8A65" },
			off
				? { icon: m.mdiFire, label: "Einschalten", call: svc("climate", "set_hvac_mode", { hvac_mode: onMode }), color: "#FF8A65" }
				: { icon: m.mdiPower, label: "Ausschalten", call: svc("climate", "set_hvac_mode", { hvac_mode: "off" }), color: "#90A4AE" },
		);
		rows.push(head);
		const temps = presets(width, [17, 19, 20, 21, 22], [16, 17, 18, 19, 20, 21, 22, 23]).map((t) => Math.max(min, Math.min(max, t)));
		rows.push(temps.map((t) => ({
			big: `${t}°`, label: t <= 17 ? "Absenken" : t >= 22 ? "Warm" : "Ziel", call: svc("climate", "set_temperature", { temperature: t }),
			active: !off && near(target, t, 0.1), color: "#FF8A65",
		})));
		// modes, presets and info
		const MODE = { heat: ["Heizen", m.mdiFire], cool: ["Kühlen", m.mdiSnowflake], auto: ["Auto", m.mdiThermostatAuto], heat_cool: ["Auto", m.mdiSunSnowflakeVariant], dry: ["Trocknen", m.mdiWaterPercent], fan_only: ["Lüften", m.mdiFan], off: ["Aus", m.mdiPower] };
		const PRESET = { eco: ["Eco", m.mdiLeaf], comfort: ["Komfort", m.mdiSofa], boost: ["Boost", m.mdiRocketLaunch], away: ["Abwesend", m.mdiHomeExportOutline], home: ["Zuhause", m.mdiHome], sleep: ["Schlafen", m.mdiSleep], activity: ["Aktiv", m.mdiRun] };
		const row3 = [];
		(a.hvac_modes || []).filter((x) => MODE[x]).forEach((x) => row3.push({ icon: MODE[x][1], label: MODE[x][0], call: svc("climate", "set_hvac_mode", { hvac_mode: x }), active: state?.state === x, color: x === "off" ? "#90A4AE" : "#FF8A65" }));
		(a.preset_modes || []).filter((x) => x !== "none").forEach((x) => row3.push({ icon: PRESET[x]?.[1] || m.mdiTune, label: PRESET[x]?.[0] || x, call: svc("climate", "set_preset_mode", { preset_mode: x }), active: a.preset_mode === x, color: "#BA68C8" }));
		const info = [];
		if (a.hvac_action) info.push({ icon: a.hvac_action === "heating" ? m.mdiFire : m.mdiFireOff, label: a.hvac_action === "heating" ? "Heizt gerade" : a.hvac_action === "cooling" ? "Kühlt gerade" : "Ruht", tint: a.hvac_action === "heating", color: "#FF7043" });
		if (a.window_open !== undefined) info.push({ icon: a.window_open ? m.mdiWindowOpenVariant : m.mdiWindowClosedVariant, label: a.window_open ? "Fenster offen" : "Fenster zu", tint: !!a.window_open, color: "#4FC3F7" });
		if (a.current_humidity != null) info.push({ big: `${Math.round(a.current_humidity)} %`, label: "Luftfeuchte", color: "#4FC3F7" });
		// fill: modes/presets first, info at the end of the row
		const room = width - info.length;
		rows.push([...row3.slice(0, Math.max(0, room)), ...(row3.length < room ? Array(room - row3.length).fill(null) : []), ...info].slice(0, width));
		return rows;
	}

	if (domain === "fan") {
		head.push({ icon: m.mdiFanOff, label: "Aus", call: svc("fan", "turn_off"), active: state?.state === "off", color: "#90A4AE" });
		rows.push(head);
		if (a.percentage != null || a.percentage_step) {
			rows.push(presets(width, [20, 40, 60, 80, 100], [10, 20, 33, 50, 66, 80, 90, 100]).map((p) => ({
				big: `${p} %`, label: "Stufe", call: svc("fan", "set_percentage", { percentage: p }), active: near(a.percentage, p, 3), color: "#4DD0E1",
			})));
		}
		if (a.preset_modes?.length) rows.push(a.preset_modes.slice(0, width).map((p) => ({ big: p, label: "Modus", call: svc("fan", "set_preset_mode", { preset_mode: p }), active: a.preset_mode === p, color: "#4DD0E1" })));
		return rows;
	}

	if (domain === "vacuum") {
		head.push(
			{ icon: m.mdiPlay, label: "Start", call: svc("vacuum", "start"), active: state?.state === "cleaning", color: "#4DB6AC" },
			{ icon: m.mdiPause, label: "Pause", call: svc("vacuum", "pause"), color: "#4DB6AC" },
			{ icon: m.mdiHomeImportOutline, label: "Zur Station", call: svc("vacuum", "return_to_base"), active: state?.state === "returning", color: "#4DB6AC" },
		);
		rows.push(head);
		const extra = [{ icon: m.mdiMapMarkerQuestion, label: "Orten", call: svc("vacuum", "locate"), color: "#4DB6AC" }, { icon: m.mdiTarget, label: "Spot", call: svc("vacuum", "clean_spot"), color: "#4DB6AC" }];
		if (a.fan_speed_list?.length) extra.push(...a.fan_speed_list.slice(0, width - 2).map((f) => ({ big: f, label: "Saugkraft", call: svc("vacuum", "set_fan_speed", { fan_speed: f }), active: a.fan_speed === f, color: "#4DB6AC" })));
		rows.push(extra);
		return rows;
	}

	if (domain === "lock") {
		head.push(
			{ icon: m.mdiLock, label: "Zusperren", call: svc("lock", "lock"), active: state?.state === "locked", color: "#66BB6A" },
			{ icon: m.mdiLockOpenVariant, label: "Aufsperren", call: svc("lock", "unlock"), active: state?.state === "unlocked", color: "#EF5350" },
			{ icon: m.mdiDoorOpen, label: "Öffnen", call: svc("lock", "open"), color: "#EF5350" },
		);
		rows.push(head);
		return rows;
	}

	// Generic: on / off / toggle
	head.push(
		{ icon: m.mdiPower, label: "Ein", call: svc("homeassistant", "turn_on"), active: state?.state === "on", color: "#42A5F5" },
		{ icon: m.mdiPowerOff, label: "Aus", call: svc("homeassistant", "turn_off"), active: state?.state === "off", color: "#90A4AE" },
		{ icon: m.mdiSwapHorizontal, label: "Umschalten", call: svc("homeassistant", "toggle"), color: "#42A5F5" },
	);
	rows.push(head);
	return rows;
}

/** Find the control for a grid position */
export function controlAt(rows, col, row, width) {
	const r = rows[row];
	if (!r) return null;
	return r.slice(0, width)[col] || null;
}

export { describe };
