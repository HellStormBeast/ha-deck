// Icons, colors, German state texts and number formatting for entities.
import * as mdi from "@mdi/js";
import { T, tr, locale } from "./i18n.js";

const I = (name, fallback = "mdiHomeAssistant") => mdi[name] || mdi[fallback];

export function mdiPath(iconAttr) {
	if (!iconAttr || !iconAttr.startsWith("mdi:")) return null;
	const key = "mdi" + iconAttr.slice(4).split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
	return mdi[key] || null;
}

const OFF_STATES = new Set(["off", "closed", "locked", "idle", "standby", "docked", "paused", "not_home", "unavailable", "unknown", "below_horizon", "0", "none", "disarmed"]);
export const isActive = (s) => !!s && !OFF_STATES.has(s.state);
export const isUnavailable = (s) => !s || s.state === "unavailable" || s.state === "unknown";

const SENSOR_ICONS = {
	temperature: ["mdiThermometer", "#FF8A65"],
	humidity: ["mdiWaterPercent", "#4FC3F7"],
	moisture: ["mdiWaterPercent", "#4FC3F7"],
	power: ["mdiFlash", "#FFD54F"],
	apparent_power: ["mdiFlash", "#FFD54F"],
	energy: ["mdiLightningBolt", "#FFD54F"],
	voltage: ["mdiSineWave", "#FFD54F"],
	current: ["mdiCurrentAc", "#FFD54F"],
	battery: ["mdiBattery", "#81C784"],
	illuminance: ["mdiBrightness5", "#FFF176"],
	pressure: ["mdiGauge", "#90A4AE"],
	atmospheric_pressure: ["mdiGauge", "#90A4AE"],
	carbon_dioxide: ["mdiMoleculeCo2", "#A1887F"],
	co2: ["mdiMoleculeCo2", "#A1887F"],
	pm25: ["mdiBlur", "#A1887F"],
	pm10: ["mdiBlur", "#A1887F"],
	volatile_organic_compounds: ["mdiAirFilter", "#A1887F"],
	gas: ["mdiMeterGas", "#FFB74D"],
	water: ["mdiWater", "#4FC3F7"],
	monetary: ["mdiCurrencyEur", "#81C784"],
	timestamp: ["mdiClockOutline", "#B0BEC5"],
	duration: ["mdiTimerOutline", "#B0BEC5"],
	signal_strength: ["mdiWifi", "#90CAF9"],
	speed: ["mdiSpeedometer", "#90CAF9"],
	wind_speed: ["mdiWeatherWindy", "#90CAF9"],
	data_rate: ["mdiSwapVertical", "#90CAF9"],
	data_size: ["mdiHarddisk", "#90CAF9"],
	frequency: ["mdiSineWave", "#90CAF9"],
	distance: ["mdiArrowLeftRight", "#90CAF9"],
	precipitation: ["mdiWeatherRainy", "#4FC3F7"],
	power_factor: ["mdiAngleAcute", "#FFD54F"],
};

const BINARY = {
	door: ["mdiDoorOpen", "mdiDoorClosed", "Offen", "Zu"],
	garage_door: ["mdiGarageOpen", "mdiGarage", "Offen", "Zu"],
	window: ["mdiWindowOpen", "mdiWindowClosed", "Offen", "Zu"],
	opening: ["mdiSquareOutline", "mdiSquare", "Offen", "Zu"],
	motion: ["mdiMotionSensor", "mdiMotionSensorOff", "Bewegung", "Ruhe"],
	occupancy: ["mdiHomeAccount", "mdiHomeOutline", "Belegt", "Frei"],
	presence: ["mdiHomeAccount", "mdiHomeOutline", "Anwesend", "Abwesend"],
	moisture: ["mdiWaterAlert", "mdiWaterOff", "Nass", "Trocken"],
	connectivity: ["mdiCheckNetworkOutline", "mdiCloseNetworkOutline", "Online", "Offline"],
	battery: ["mdiBatteryAlert", "mdiBattery", "Schwach", "OK"],
	battery_charging: ["mdiBatteryCharging", "mdiBattery", "Lädt", "Lädt nicht"],
	plug: ["mdiPowerPlug", "mdiPowerPlugOff", "Eingesteckt", "Aus"],
	power: ["mdiFlash", "mdiFlashOff", "An", "Aus"],
	problem: ["mdiAlertCircle", "mdiCheckCircle", "Problem", "OK"],
	lock: ["mdiLockOpenVariant", "mdiLock", "Offen", "Zu"],
	smoke: ["mdiSmokeDetectorAlert", "mdiSmokeDetector", "Rauch!", "OK"],
	running: ["mdiPlay", "mdiStop", "Läuft", "Aus"],
	update: ["mdiPackageUp", "mdiPackage", "Update", "Aktuell"],
	vibration: ["mdiVibrate", "mdiCropPortrait", "Vibration", "Ruhe"],
	sound: ["mdiMusicNote", "mdiMusicNoteOff", "Geräusch", "Ruhe"],
	light: ["mdiBrightness7", "mdiBrightness5", "Hell", "Dunkel"],
	cold: ["mdiSnowflake", "mdiThermometer", "Kalt", "Normal"],
	heat: ["mdiFire", "mdiThermometer", "Heiß", "Normal"],
};

const DOMAIN = {
	light: ["mdiLightbulb", "mdiLightbulbOutline", "#FFC107"],
	switch: ["mdiToggleSwitch", "mdiToggleSwitchOffOutline", "#42A5F5"],
	input_boolean: ["mdiToggleSwitch", "mdiToggleSwitchOffOutline", "#42A5F5"],
	fan: ["mdiFan", "mdiFanOff", "#4DD0E1"],
	cover: ["mdiWindowShutterOpen", "mdiWindowShutter", "#9575CD"],
	lock: ["mdiLockOpenVariant", "mdiLock", "#EF5350"],
	script: ["mdiScriptTextPlay", "mdiScriptText", "#42A5F5"],
	scene: ["mdiPalette", "mdiPalette", "#BA68C8"],
	automation: ["mdiRobot", "mdiRobotOff", "#42A5F5"],
	button: ["mdiGestureTapButton", "mdiGestureTapButton", "#42A5F5"],
	input_button: ["mdiGestureTapButton", "mdiGestureTapButton", "#42A5F5"],
	media_player: ["mdiSpeaker", "mdiSpeakerOff", "#42A5F5"],
	vacuum: ["mdiRobotVacuum", "mdiRobotVacuum", "#4DB6AC"],
	lawn_mower: ["mdiRobotMower", "mdiRobotMower", "#81C784"],
	climate: ["mdiThermostat", "mdiThermostat", "#FF8A65"],
	water_heater: ["mdiWaterBoiler", "mdiWaterBoilerOff", "#FF8A65"],
	humidifier: ["mdiAirHumidifier", "mdiAirHumidifierOff", "#4FC3F7"],
	person: ["mdiAccount", "mdiAccountOutline", "#81C784"],
	device_tracker: ["mdiMapMarker", "mdiMapMarkerOff", "#81C784"],
	sun: ["mdiWhiteBalanceSunny", "mdiWeatherNight", "#FFD54F"],
	camera: ["mdiCctv", "mdiCctv", "#90A4AE"],
	input_number: ["mdiRayVertex", "mdiRayVertex", "#26C6DA"],
	number: ["mdiRayVertex", "mdiRayVertex", "#26C6DA"],
	input_select: ["mdiFormatListBulleted", "mdiFormatListBulleted", "#26C6DA"],
	select: ["mdiFormatListBulleted", "mdiFormatListBulleted", "#26C6DA"],
	input_text: ["mdiFormTextbox", "mdiFormTextbox", "#26C6DA"],
	update: ["mdiPackageUp", "mdiPackage", "#FFB74D"],
	siren: ["mdiBullhorn", "mdiBullhornOutline", "#EF5350"],
	alarm_control_panel: ["mdiShieldHome", "mdiShieldOff", "#EF5350"],
	weather: ["mdiWeatherPartlyCloudy", "mdiWeatherPartlyCloudy", "#90CAF9"],
	timer: ["mdiTimerOutline", "mdiTimerOffOutline", "#42A5F5"],
	counter: ["mdiCounter", "mdiCounter", "#26C6DA"],
	event: ["mdiGestureTap", "mdiGestureTap", "#B0BEC5"],
	valve: ["mdiValveOpen", "mdiValveClosed", "#4FC3F7"],
	image: ["mdiImage", "mdiImage", "#B0BEC5"],
	calendar: ["mdiCalendar", "mdiCalendar", "#B0BEC5"],
	zone: ["mdiMapMarkerRadius", "mdiMapMarkerRadius", "#B0BEC5"],
	sensor: ["mdiEye", "mdiEye", "#26C6DA"],
	binary_sensor: ["mdiCheckboxMarkedCircle", "mdiCheckboxBlankCircleOutline", "#42A5F5"],
};

const WEATHER = {
	"clear-night": ["mdiWeatherNight", "Klar"], cloudy: ["mdiWeatherCloudy", "Bewölkt"], exceptional: ["mdiAlertCircleOutline", "Unwetter"],
	fog: ["mdiWeatherFog", "Nebel"], hail: ["mdiWeatherHail", "Hagel"], lightning: ["mdiWeatherLightning", "Gewitter"],
	"lightning-rainy": ["mdiWeatherLightningRainy", "Gewitter"], partlycloudy: ["mdiWeatherPartlyCloudy", "Teils bewölkt"],
	pouring: ["mdiWeatherPouring", "Starkregen"], rainy: ["mdiWeatherRainy", "Regen"], snowy: ["mdiWeatherSnowy", "Schnee"],
	"snowy-rainy": ["mdiWeatherSnowyRainy", "Schneeregen"], sunny: ["mdiWeatherSunny", "Sonnig"], windy: ["mdiWeatherWindy", "Windig"],
	"windy-variant": ["mdiWeatherWindyVariant", "Windig"],
};

const STATE_DE = {
	on: "An", off: "Aus", open: "Offen", closed: "Zu", opening: "Öffnet …", closing: "Schließt …", locked: "Verriegelt",
	unlocked: "Entriegelt", locking: "Verriegelt …", unlocking: "Entriegelt …", jammed: "Blockiert", unavailable: "Nicht verfügbar",
	unknown: "Unbekannt", home: "Zuhause", not_home: "Unterwegs", playing: "Spielt", paused: "Pausiert", idle: "Bereit",
	standby: "Standby", buffering: "Lädt …", cleaning: "Reinigt", docked: "Angedockt", returning: "Fährt heim", error: "Fehler",
	mowing: "Mäht", heat: "Heizen", cool: "Kühlen", heat_cool: "Auto", auto: "Auto", dry: "Trocknen", fan_only: "Lüften",
	above_horizon: "Tag", below_horizon: "Nacht", active: "Aktiv", armed_home: "Scharf (Zuhause)", armed_away: "Scharf",
	armed_night: "Scharf (Nacht)", disarmed: "Unscharf", triggered: "Alarm!", pending: "Wartet",
};

const NUMERIC_DOMAINS = new Set(["sensor", "input_number", "number", "counter"]);

const BATTERY_ICON = (lvl) => {
	if (lvl >= 95) return "mdiBattery";
	const step = Math.max(10, Math.round(lvl / 10) * 10);
	return `mdiBattery${step}`;
};

function hexFromRgb(rgb) {
	if (!Array.isArray(rgb) || rgb.length < 3) return null;
	const [r, g, b] = rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))));
	// Lighten very dark colors so they stay visible on the black key
	const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	if (lum < 60) return null;
	return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

export function formatNumber(value, decimals) {
	const n = Number(value);
	if (!Number.isFinite(n)) return String(value);
	let d;
	if (decimals === "auto" || decimals === undefined || decimals === "" || decimals === null) {
		if (Number.isInteger(n)) d = 0;
		else if (Math.abs(n) >= 100) d = 0;
		else d = 1;
	} else d = Number(decimals);
	return new Intl.NumberFormat(locale(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

function formatTimestamp(v) {
	const d = new Date(v);
	if (isNaN(d)) return v;
	const now = new Date();
	const sameDay = d.toDateString() === now.toDateString();
	const time = d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
	if (sameDay) return time;
	return d.toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" }) + " " + time;
}

/**
 * Describe how an entity should look on a key.
 * Returns { icon, color, active, unavailable, value, unit, text, numeric, name }
 */
function describeRaw(state, decimals = "auto") {
	if (!state) {
		return { icon: I("mdiHelpCircleOutline"), color: "#78909C", active: false, unavailable: true, numeric: false, text: "Nicht gefunden", name: "" };
	}
	const id = state.entity_id;
	const domain = id.split(".")[0];
	const a = state.attributes || {};
	const dc = a.device_class;
	const active = isActive(state);
	const unavailable = isUnavailable(state);
	const name = a.friendly_name || id;
	const out = { active, unavailable, name, numeric: false, value: "", unit: "", text: "" };

	// Icon + color
	const d = DOMAIN[domain] || ["mdiHomeAssistant", "mdiHomeAssistant", "#42A5F5"];
	let iconName = active ? d[0] : d[1];
	let color = d[2];

	if (domain === "sensor" && dc && SENSOR_ICONS[dc]) {
		[iconName, color] = SENSOR_ICONS[dc];
		if (dc === "battery") {
			const lvl = Number(state.state);
			if (Number.isFinite(lvl)) {
				iconName = BATTERY_ICON(lvl);
				color = lvl <= 15 ? "#EF5350" : lvl <= 35 ? "#FFB74D" : "#81C784";
			}
		}
	}
	if (domain === "binary_sensor" && dc && BINARY[dc]) iconName = active ? BINARY[dc][0] : BINARY[dc][1];
	if (domain === "lock") color = state.state === "locked" ? "#66BB6A" : "#EF5350";
	if (domain === "climate") color = state.state === "cool" ? "#4FC3F7" : state.state === "off" ? "#78909C" : "#FF8A65";
	if (domain === "weather" && WEATHER[state.state]) iconName = WEATHER[state.state][0];
	if (domain === "light" && active) color = hexFromRgb(a.rgb_color) || color;
	if (domain === "media_player" && state.state === "playing") iconName = "mdiPlayCircle";

	out.icon = mdiPath(a.icon) || I(iconName);
	if (domain === "sensor" && dc === "battery") out.icon = I(iconName); // level icon beats static icon
	out.color = unavailable ? "#78909C" : color;
	// "Inactive" togglable entities get a muted look; plain sensors keep their color
	const toggly = !["sensor", "weather", "input_number", "number", "counter", "input_text", "input_select", "select", "event"].includes(domain);
	if (toggly && !active && domain !== "lock") out.color = "#90A4AE";

	// Value / text
	if (unavailable) {
		out.text = STATE_DE[state.state] || state.state;
		return out;
	}
	if (domain === "weather") {
		out.numeric = a.temperature !== undefined;
		out.value = formatNumber(a.temperature, decimals);
		out.unit = a.temperature_unit || "°C";
		out.text = WEATHER[state.state]?.[1] || state.state;
		return out;
	}
	if (domain === "climate") {
		out.climate = {
			cur: a.current_temperature != null ? formatNumber(a.current_temperature, decimals) : null,
			target: a.temperature != null ? formatNumber(a.temperature, decimals === "auto" ? 1 : decimals) : null,
			mode: state.state,
			modeText: STATE_DE[state.state] || state.state,
			heating: a.hvac_action === "heating" || a.hvac_action === "preheating",
			cooling: a.hvac_action === "cooling",
			window: a.window_open === true,
			humidity: a.current_humidity != null ? Math.round(a.current_humidity) : null,
		};
		out.active = state.state !== "off";
		out.color = state.state === "off" ? "#78909C" : out.climate.cooling || state.state === "cool" ? "#4FC3F7" : "#FF8A65";
		const cur = a.current_temperature;
		out.numeric = cur !== undefined && cur !== null;
		out.value = out.numeric ? formatNumber(cur, decimals) : "";
		out.unit = "°";
		out.text = (STATE_DE[state.state] || state.state) + (a.temperature != null ? ` → ${formatNumber(a.temperature, decimals)}°` : "");
		return out;
	}
	if (domain === "sensor" && dc === "timestamp") {
		out.text = formatTimestamp(state.state);
		out.value = out.text;
		out.numeric = true;
		return out;
	}
	if (NUMERIC_DOMAINS.has(domain) && state.state !== "" && Number.isFinite(Number(state.state))) {
		out.numeric = true;
		out.value = formatNumber(state.state, decimals);
		out.unit = a.unit_of_measurement || "";
		return out;
	}
	if (domain === "binary_sensor" && dc && BINARY[dc]) {
		out.text = active ? BINARY[dc][2] : BINARY[dc][3];
		return out;
	}
	if (domain === "light" && active && a.brightness != null) {
		out.text = `An · ${Math.round((a.brightness / 255) * 100)} %`;
		return out;
	}
	if (domain === "cover" && a.current_position != null && state.state === "open") {
		out.text = `Offen · ${a.current_position} %`;
		return out;
	}
	if (domain === "media_player" && state.state === "playing" && a.media_title) {
		out.text = a.media_title;
		return out;
	}
	if (["script", "scene", "button", "input_button"].includes(domain)) {
		out.text = domain === "script" && active ? "Läuft …" : "Ausführen";
		return out;
	}
	out.text = STATE_DE[state.state] || state.state;
	if (out.text === state.state && /^[a-z_]+$/.test(out.text)) out.text = out.text.replace(/_/g, " ");
	if (NUMERIC_DOMAINS.has(domain) && a.unit_of_measurement) out.text += " " + a.unit_of_measurement;
	return out;
}

/** Translate a (German) display text, including "An · 78 %"-style composites */
function trText(t) {
	if (typeof t !== "string" || !t) return t;
	const m = t.match(/^(.*?)( · | → )(.*)$/);
	if (m) return T(m[1]) + m[2] + m[3];
	return T(t);
}

/**
 * Describe how an entity should look on a key.
 */
export function describe(state, decimals = "auto") {
	const d = describeRaw(state, decimals);
	d.text = trText(d.text);
	if (d.climate) d.climate.modeText = T(d.climate.modeText);
	return d;
}

/**
 * Work out the "smart" default service for an entity.
 * Returns { domain, service, data } or null.
 */
export function defaultService(state, entityId) {
	const domain = entityId.split(".")[0];
	const s = state?.state;
	switch (domain) {
		case "light": case "switch": case "input_boolean": case "fan": case "cover": case "siren": case "humidifier": case "climate": case "water_heater": case "valve":
			return { domain, service: "toggle" };
		case "automation":
			return { domain, service: "trigger" };
		case "lock":
			return { domain, service: s === "locked" ? "unlock" : "lock" };
		case "button": case "input_button":
			return { domain, service: "press" };
		case "script": case "scene":
			return { domain, service: "turn_on" };
		case "media_player":
			return { domain, service: "media_play_pause" };
		case "vacuum":
			return { domain, service: s === "cleaning" ? "return_to_base" : "start" };
		case "lawn_mower":
			return { domain, service: s === "mowing" ? "dock" : "start_mowing" };
		case "timer":
			return { domain, service: s === "active" ? "pause" : "start" };
		case "counter":
			return { domain, service: "increment" };
		case "update":
			return { domain, service: "install" };
		default:
			// Sensors & co: ask HA to refresh the value
			return { domain: "homeassistant", service: "update_entity" };
	}
}

export const STATELESS_DOMAINS = new Set(["script", "scene", "button", "input_button", "automation", "homeassistant", "notify", "update", "counter"]);
