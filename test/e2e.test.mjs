// End-to-end test: starts the built plugin against a fake Stream Deck and a fake Home Assistant.
// Run: npm test   (after npm run build)
import { WebSocketServer } from "ws";
import { createServer } from "node:http";
import jpeg from "jpeg-js";
import sharp from "sharp";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "com.hellstormbeast.hadeck.sdPlugin");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LANG = process.env.TEST_LANG || "de";
const DEC = LANG === "de" ? "," : ".";
const HA_PORT = 18123, SD_PORT = 18124;
console.log(`Sprache/language: ${LANG}`);

// ---- fake Home Assistant ----------------------------------------------------
const states = [
	{ entity_id: "sensor.wz_temp", state: "21.4", attributes: { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Wohnzimmer" } },
	{ entity_id: "light.buero", state: "on", attributes: { friendly_name: "Büro Licht", brightness: 128, supported_color_modes: ["color_temp", "xy"], color_mode: "color_temp", color_temp_kelvin: 2700, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 } },
	{ entity_id: "climate.wz", state: "heat", attributes: { friendly_name: "Heizung", hvac_modes: ["heat", "off"], temperature: 21, current_temperature: 20.1, target_temp_step: 0.5, min_temp: 5, max_temp: 30 } },
	{ entity_id: "sensor.p_status", state: "running", attributes: {} },
	{ entity_id: "sensor.p_prozent", state: "57", attributes: { unit_of_measurement: "%" } },
	{ entity_id: "sensor.p_rest", state: "2.6167", attributes: { unit_of_measurement: "h" } },
	{ entity_id: "sensor.p_schritt", state: "printing", attributes: {} },
	{ entity_id: "light.p_licht", state: "on", attributes: {} },
	{ entity_id: "camera.p_kamera", state: "streaming", attributes: {} },
	{ entity_id: "sensor.ams_slot_1", state: "PLA", attributes: { slot: 1, color: "#8E9089FF", active: false } },
	{ entity_id: "sensor.ams_slot_2", state: "PLA", attributes: { slot: 2, color: "#FF0000FF", active: true } },
	{ entity_id: "sensor.ams_slot_3", state: "Empty", attributes: { slot: 3, color: "#00000000", empty: true } },
];
const bambu = (ei, tk, di = "prn") => ({ ei, tk, di, pl: "bambu_lab" });
const registry = [{ ei: "light.buero", pl: "hue", di: "x" }, bambu("sensor.ams_feuchte", "humidity", "ams"), bambu("sensor.p_status", "print_status"), bambu("sensor.p_prozent", "print_progress"),
	bambu("sensor.p_rest", "remaining_time"), bambu("sensor.p_schritt", "stage"), bambu("light.p_licht", "chamber_light"), bambu("camera.p_kamera", "camera"), ...[2, 1, 3].map((n) => bambu(`sensor.ams_slot_${n}`, "tray", "ams"))];
const calls = [];
let haSock;
// Camera: left half red, right half blue
let camOk = true;
const camRequests = [];
const px = Buffer.alloc(320 * 180 * 4, 255);
for (let i = 0; i < px.length; i += 4) { const left = (i / 4) % 320 < 160; px[i] = left ? 255 : 0; px[i + 1] = 0; px[i + 2] = left ? 0 : 255; }
const picture = jpeg.encode({ data: px, width: 320, height: 180 }, 90).data;
const http = createServer((req, res) => {
	camRequests.push([req.url, req.headers.authorization]);
	res.writeHead(camOk ? 200 : 500, { "Content-Type": "image/jpeg" });
	res.end(camOk ? picture : undefined);
}).listen(HA_PORT);
const ha = new WebSocketServer({ server: http });
ha.on("connection", (ws) => {
	haSock = ws;
	ws.send(JSON.stringify({ type: "auth_required" }));
	ws.on("message", (m) => {
		const msg = JSON.parse(m);
		if (msg.type === "auth") return ws.send(JSON.stringify({ type: msg.access_token === "good" ? "auth_ok" : "auth_invalid" }));
		const res = (result) => ws.send(JSON.stringify({ id: msg.id, type: "result", success: true, result }));
		if (msg.type === "get_states") res(states);
		else if (msg.type === "get_services") res({ light: { turn_on: { name: "Einschalten" }, toggle: { name: "Umschalten" } } });
		else if (msg.type === "config/entity_registry/list_for_display") res({ entity_categories: {}, entities: registry });
		else if (msg.type === "config/device_registry/list") res([{ id: "prn", name: "P2S_00M00A000000000", model: "P2S" }, { id: "ams", name: "AMS", model: "AMS", via_device_id: "prn" }]);
		else if (msg.type === "subscribe_events") res(null);
		else if (msg.type === "call_service") { calls.push(msg); res({}); }
	});
});

// ---- fake Stream Deck -------------------------------------------------------
const sdMsgs = [];
let sd;
const sds = new WebSocketServer({ port: SD_PORT });
sds.on("connection", (ws) => {
	sd = ws;
	ws.on("message", (m) => {
		const msg = JSON.parse(m);
		sdMsgs.push(msg);
		if (msg.event === "getGlobalSettings") ws.send(JSON.stringify({ event: "didReceiveGlobalSettings", payload: { settings: { url: `localhost:${HA_PORT}`, token: "good" } } }));
	});
});

const info = { application: { font: "x", language: LANG, platform: "mac", platformVersion: "15.0", version: "7.1.0.1" }, plugin: { uuid: "com.hellstormbeast.hadeck", version: "1.0.0.0" }, devicePixelRatio: 2, colors: {}, devices: [{ id: "dev1", name: "SD", size: { columns: 5, rows: 3 }, type: 0 }] };
const proc = spawn(process.execPath, ["bin/plugin.js", "-port", String(SD_PORT), "-pluginUUID", "com.hellstormbeast.hadeck", "-registerEvent", "registerPlugin", "-info", JSON.stringify(info)], { cwd: ROOT });
let output = "";
proc.stdout.on("data", (d) => (output += d));
proc.stderr.on("data", (d) => (output += d));

const ACTION = "com.hellstormbeast.hadeck.entity", SLOT = "com.hellstormbeast.hadeck.slot";
const send = (o) => sd.send(JSON.stringify(o));
const ev = (event, action, context, settings, column = 0, row = 0) =>
	send({ event, action, context, device: "dev1", payload: { settings, coordinates: { column, row }, controller: "Keypad", isInMultiAction: false, state: 0 } });
const press = async (action, ctx, settings, holdMs = 80, c = 0, r = 0) => { ev("keyDown", action, ctx, settings, c, r); await sleep(holdMs); ev("keyUp", action, ctx, settings, c, r); await sleep(250); };
const images = (ctx) => sdMsgs.filter((m) => m.event === "setImage" && m.context === ctx).map((m) => decodeURIComponent(m.payload.image));
const lastCall = () => calls.at(-1);

let failed = false;
async function check(name, fn) {
	try { await fn(); console.log(`✔ ${name}`); } catch (e) { failed = true; console.log(`✘ ${name}\n  ${e.message}`); }
}

try {
	for (let i = 0; i < 40 && !sd; i++) await sleep(100);
	assert.ok(sd, "Plugin hat sich nicht mit dem Stream Deck verbunden:\n" + output);
	await sleep(500);

	const sensor = { entity: "sensor.wz_temp", tap: { mode: "auto", entity: "light.buero" }, hold: { mode: "service", service: "light.turn_on", entity: "light.buero", data: '{"brightness_pct":40}' } };
	ev("willAppear", ACTION, "k1", sensor);
	await sleep(300);

	await check("Sensorwert wird angezeigt", () => assert.ok(images("k1").at(-1).includes(`21${DEC}4`)));
	await check("Live-Update eines Werts", async () => {
		haSock.send(JSON.stringify({ type: "event", event: { event_type: "state_changed", data: { entity_id: "sensor.wz_temp", new_state: { ...states[0], state: "22.9" } } } }));
		await sleep(250);
		assert.ok(images("k1").at(-1).includes(`22${DEC}9`));
	});
	await check("Mehrzeilige Beschriftung (max. 3 Zeilen)", async () => {
		const texts = () => [...images("k4").at(-1).matchAll(/<text[^>]*>([^<]*)/g)].map((m) => m[1]);
		ev("willAppear", ACTION, "k4", { entity: "light.buero", label: "Büro\nDecke\n\nLinks\nVier" }, 3, 0);
		await sleep(250);
		for (const l of ["Büro", "Decke", "Links"]) assert.ok(texts().includes(l), `Zeile fehlt: ${l}`);
		assert.ok(!texts().includes("Vier"));
	});
	await check("Drücken schaltet andere Entität", async () => {
		await press(ACTION, "k1", sensor);
		assert.deepEqual([lastCall().domain, lastCall().service, lastCall().target], ["light", "toggle", { entity_id: "light.buero" }]);
	});
	await check("Halten ruft Dienst mit Zusatzdaten", async () => {
		await press(ACTION, "k1", sensor, 700);
		assert.deepEqual([lastCall().service, lastCall().service_data], ["turn_on", { brightness_pct: 40 }]);
	});

	const lamp = { entity: "light.buero" };
	ev("willAppear", ACTION, "k2", lamp, 1, 0);
	await sleep(200);
	await check("Halten öffnet Untermenü (15 Tasten)", async () => {
		await press(ACTION, "k2", lamp, 700, 1, 0);
		const sw = sdMsgs.filter((m) => m.event === "switchToProfile").at(-1);
		assert.equal(sw?.payload?.profile, "profiles/menu-15");
	});
	await check("Untermenü-Tasten werden gezeichnet", async () => {
		for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) ev("willAppear", SLOT, `s${c}${r}`, {}, c, r);
		await sleep(400);
		assert.equal(sdMsgs.filter((m) => m.event === "setImage" && m.context.startsWith("s")).length, 15);
	});
	await check("Untermenü: Helligkeit 50 %", async () => {
		await press(SLOT, "s21", {}, 50, 2, 1);
		assert.deepEqual(lastCall().service_data, { brightness_pct: 50 });
	});
	await check("Untermenü: Zurück", async () => {
		await press(SLOT, "s00", {}, 50, 0, 0);
		const sw = sdMsgs.filter((m) => m.event === "switchToProfile").at(-1);
		assert.equal(sw?.payload?.profile, undefined);
	});

	const heat = { entity: "climate.wz" };
	ev("willAppear", ACTION, "k3", heat, 2, 0);
	await sleep(200);
	await check("Heizungstaste zeigt Ist- und Zieltemperatur", () => {
		const svg = images("k3").at(-1);
		assert.ok(svg.includes(`20${DEC}1`));
		assert.ok(svg.includes(`21${DEC}0`));
	});
	await check("Heizungsmenü: +0,5°", async () => {
		await press(ACTION, "k3", heat, 700, 2, 0);
		await press(SLOT, "s30", {}, 50, 3, 0);
		assert.deepEqual([lastCall().service, lastCall().service_data], ["set_temperature", { temperature: 21.5 }]);
	});

	const PRINTER = "com.hellstormbeast.hadeck.printer";
	const setState = async (entity_id, state) => {
		const s = states.find((x) => x.entity_id === entity_id);
		haSock.send(JSON.stringify({ type: "event", event: { event_type: "state_changed", data: { entity_id, new_state: { ...s, state } } } }));
		await sleep(200);
	};
	const pTexts = () => [...images("p1").at(-1).matchAll(/<text[^>]*>([^<]*)/g)].map((m) => m[1]);
	const L = (de, en) => (LANG === "de" ? de : en);
	await check("Drucker: Modell, Status, Fortschritt, Restzeit", async () => {
		ev("willAppear", PRINTER, "p1", {}, 4, 0);
		await sleep(250);
		assert.deepEqual(pTexts(), ["P2S", L("DRUCKT", "PRINTING"), "57%", "2h 37m"]);
	});
	await check("Drucker: Zwischenschritt, Pause, fertig, offline", async () => {
		await setState("sensor.p_schritt", "auto_bed_leveling");
		assert.equal(pTexts()[1], L("NIVELLIERT", "LEVELING"));
		await setState("sensor.p_schritt", "printing");
		await setState("sensor.p_status", "pause");
		assert.equal(pTexts()[1], L("PAUSE", "PAUSE"));
		await setState("sensor.p_status", "finish");
		assert.deepEqual(pTexts(), ["P2S", L("FERTIG", "FINISHED"), "100%"]);
		await setState("sensor.p_status", "unavailable");
		assert.deepEqual(pTexts(), ["P2S", "OFFLINE"]);
	});
	await check("Drucker: Drücken schaltet das Licht", async () => {
		await press(PRINTER, "p1", {}, 80, 4, 0);
		assert.deepEqual([lastCall().domain, lastCall().service, lastCall().target], ["light", "toggle", { entity_id: "light.p_licht" }]);
	});

	const tile = async (ctx) => { const { data, info } = await sharp(Buffer.from(images(ctx).at(-1).split("base64,")[1], "base64")).raw().toBuffer({ resolveWithObject: true }); const i = (54 * 108 + 54) * info.channels; return data[i] > 200 ? "red" : data[i + 2] > 200 ? "blue" : "?"; };
	const isPicture = (ctx) => images(ctx).at(-1)?.startsWith("data:image/png");
	await check("Drucker: Halten öffnet die Kamera", async () => {
		await press(PRINTER, "p1", {}, 700, 4, 0);
		assert.equal(sdMsgs.filter((m) => m.event === "switchToProfile").at(-1).payload.profile, "profiles/menu-15");
		await sleep(1200);
		assert.deepEqual(await Promise.all(["s10", "s22", "s30", "s42"].map(tile)), ["red", "red", "blue", "blue"]);
		assert.match(camRequests[0][0], /^\/api\/camera_proxy\/camera\.p_kamera\?/);
		assert.equal(camRequests[0][1], "Bearer good");
	});
	await check("Kamera: Filamentfarben und Lichtschalter links", async () => {
		const ams = images("s02").at(-1);
		assert.ok(ams.includes("#8E9089") && ams.includes("#FF0000") && ams.includes("stroke-dasharray"));
		const n = calls.length;
		await press(SLOT, "s01", {}, 50, 0, 1);
		assert.deepEqual([calls.length, lastCall().target], [n + 1, { entity_id: "light.p_licht" }]);
	});
	await check("Kamera: Vollbild und zurück", async () => {
		await press(SLOT, "s20", {}, 50, 2, 0);
		assert.ok(isPicture("s00"));
		await press(SLOT, "s00", {}, 50, 0, 0);
		assert.ok(!isPicture("s00") && isPicture("s10"));
	});
	await check("Kamera: Ausfall wird angezeigt", async () => {
		camOk = false;
		await sleep(7500);
		assert.ok(images("s21").at(-1).includes(L("Kein Bild", "No picture")));
		camOk = true;
	});
	await check("Kamera: Zurück beendet das Laden", async () => {
		await press(SLOT, "s00", {}, 50, 0, 0);
		assert.equal(sdMsgs.filter((m) => m.event === "switchToProfile").at(-1).payload.profile, undefined);
		await sleep(500);
		const n = camRequests.length;
		await sleep(3500);
		assert.equal(camRequests.length, n);
	});

	await check("Feinjustierung verschiebt Tasten", async () => {
		send({ event: "propertyInspectorDidAppear", action: ACTION, context: "k1", device: "dev1" });
		await sleep(100);
		send({ event: "sendToPlugin", action: ACTION, context: "k1", payload: { type: "setCalib", key: "5x3", x: 0.75, y: 0 } });
		await sleep(300);
		assert.match(images("k1").at(-1), /translate\(0\.75 0\)/);
	});
	await check("Texte in der richtigen Sprache", () => {
		const svg = images("k2").at(-1) || "";
		const all = sdMsgs.filter((m) => m.event === "setImage").map((m) => decodeURIComponent(m.payload.image)).join(" ");
		assert.ok(LANG === "de" ? all.includes("Helligkeit") : all.includes("Brightness"), "Menütext falsch übersetzt");
	});
	await check("Einstellungsseite bekommt Entitäten", async () => {
		send({ event: "sendToPlugin", action: ACTION, context: "k1", payload: { type: "hello" } });
		await sleep(300);
		const ent = sdMsgs.filter((m) => m.event === "sendToPropertyInspector" && m.payload.type === "entities").at(-1);
		assert.equal(ent?.payload.entities.length, states.length);
	});
} catch (e) {
	failed = true;
	console.error(e.message);
} finally {
	proc.kill();
	ha.close();
	http.close();
	sds.close();
	if (failed && output) console.log("\nPlugin-Ausgabe:\n" + output.slice(0, 3000));
	process.exit(failed ? 1 : 0);
}
