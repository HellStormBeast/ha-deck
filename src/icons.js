// Icon lookup and search over Material Design Icons (same set as Home Assistant).
import * as mdi from "@mdi/js";

const toKebab = (k) => k.slice(3).replace(/([a-z])([A-Z0-9])/g, "$1-$2").replace(/([0-9])([A-Z])/g, "$1-$2").toLowerCase();

let index = null; // [[kebab, key]]
function getIndex() {
	if (!index) index = Object.keys(mdi).filter((k) => k.startsWith("mdi") && typeof mdi[k] === "string").map((k) => [toKebab(k), k]);
	return index;
}
let byName = null;

/** "mdi:lightbulb-outline" | "lightbulb-outline" -> SVG path or null */
export function iconPath(name) {
	if (!name) return null;
	const n = String(name).replace(/^mdi:/, "").trim().toLowerCase();
	if (!byName) byName = new Map(getIndex());
	const key = byName.get(n);
	return key ? mdi[key] : null;
}

// German search words -> English icon name parts
const DE = {
	lampe: "lamp lightbulb", licht: "lightbulb light", birne: "lightbulb", leuchte: "lamp ceiling-light", decke: "ceiling",
	heizung: "radiator heat thermostat", thermostat: "thermostat", temperatur: "thermometer", warm: "fire heat", kalt: "snowflake",
	fenster: "window", tür: "door", tuer: "door", tor: "garage gate", rollladen: "window-shutter roller-shade", jalousie: "blinds",
	steckdose: "power-socket", stecker: "power-plug", strom: "flash lightning-bolt power", schalter: "toggle-switch light-switch",
	solar: "solar-power solar-panel", batterie: "battery", akku: "battery", sonne: "weather-sunny sun", mond: "moon weather-night",
	regen: "weather-rainy", wetter: "weather", wind: "weather-windy", wasser: "water", feuchte: "water-percent",
	fernseher: "television", tv: "television", musik: "music", lautsprecher: "speaker", film: "movie", kino: "movie theater",
	spiel: "gamepad controller", pc: "desktop-tower monitor", computer: "desktop-tower laptop", drucker: "printer", "3d": "printer-3d",
	kaffee: "coffee", küche: "stove kitchen countertop", kueche: "stove", herd: "stove", ofen: "stove", kühlschrank: "fridge", waschmaschine: "washing-machine",
	trockner: "tumble-dryer", spülmaschine: "dishwasher", staubsauger: "robot-vacuum vacuum", mäher: "robot-mower", rasen: "grass mower",
	garten: "flower tree sprinkler", pflanze: "flower sprout", bett: "bed", schlafen: "sleep bed", sofa: "sofa", bad: "shower bathtub",
	dusche: "shower", toilette: "toilet", haus: "home", zuhause: "home", auto: "car", fahrrad: "bicycle", schloss: "lock", sicherheit: "shield",
	alarm: "alarm bell", klingel: "doorbell bell", kamera: "cctv camera", katze: "cat", hund: "dog", tier: "paw", person: "account",
	kind: "human-child", baby: "baby", uhr: "clock", wecker: "alarm", kalender: "calendar", szene: "palette", ventilator: "fan",
	klima: "air-conditioner snowflake", luft: "air-filter", co2: "molecule-co2", router: "router-wireless wifi", netzwerk: "lan network",
	server: "server", nas: "nas", play: "play", pause: "pause", stopp: "stop", aus: "power-off", an: "power",
	weihnachten: "pine-tree gift", geschenk: "gift", stern: "star", herz: "heart", feuer: "fire", eis: "snowflake",
};

/** Search icons; returns [[kebabName, path], …] */
export function searchIcons(q, limit = 60) {
	const idx = getIndex();
	let terms = String(q || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
	if (!terms.length) {
		const popular = ["lightbulb", "lightbulb-outline", "ceiling-light", "lamp", "floor-lamp", "led-strip-variant", "power-socket-de", "toggle-switch",
			"radiator", "thermometer", "thermostat", "fire", "snowflake", "water-percent", "window-open", "door", "garage", "window-shutter",
			"television", "speaker", "music", "play", "movie-open", "gamepad-variant", "desktop-tower", "printer-3d", "coffee", "robot-vacuum",
			"robot-mower", "solar-power", "battery-charging", "flash", "home", "sofa", "bed", "shower", "cat", "dog", "car", "lock", "shield-home",
			"bell", "cctv", "fan", "air-conditioner", "weather-sunny", "weather-night", "star", "heart", "palette", "script-text-play"];
		return popular.map((n) => [n, iconPath(n)]).filter((x) => x[1]);
	}
	// expand German words
	const groups = terms.map((t) => [t, ...(DE[t] ? DE[t].split(" ") : [])]);
	const scored = [];
	for (const [name, key] of idx) {
		let score = 0;
		let ok = true;
		for (const g of groups) {
			let best = 0;
			for (const t of g) {
				if (name === t) best = Math.max(best, 100);
				else if (name.startsWith(t + "-") || name.startsWith(t)) best = Math.max(best, 60);
				else if (name.includes("-" + t)) best = Math.max(best, 40);
				else if (name.includes(t)) best = Math.max(best, 20);
			}
			if (!best) { ok = false; break; }
			score += best;
		}
		if (ok) scored.push([score - name.length * 0.3, name, key]);
	}
	scored.sort((a, b) => b[0] - a[0]);
	return scored.slice(0, limit).map(([, name, key]) => [name, mdi[key]]);
}
