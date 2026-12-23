import streamDeck, { SingletonAction } from "@elgato/streamdeck";
import { mdiLanDisconnect, mdiPlusCircleOutline, mdiHomeAssistant, mdiKeyAlert, mdiPrinter3d, mdiPrinter3dOff, mdiCameraOff, mdiCamera } from "@mdi/js";
import { HAClient } from "./ha.js";
import { describe, defaultService, STATELESS_DOMAINS } from "./look.js";
import { renderSingle, renderDouble, renderPrinter, renderMessage, renderControl, renderBlank, renderAms, toDataUrl, withOffset } from "./render.js";
import { buildMenu, controlAt, MENU_DOMAINS } from "./menu.js";
import { findPrinters, describePrinter, printerEntities, cameraPageEntities, describeAms } from "./printer.js";
import { fetchPicture, cutTiles, tileSize } from "./camera.js";
import { iconPath, searchIcons } from "./icons.js";
import { T, tr, setLang } from "./i18n.js";

// Language of the Stream Deck app (passed on the command line as -info JSON)
try {
	const i = process.argv.indexOf("-info");
	setLang(JSON.parse(process.argv[i + 1]).application.language);
} catch {
	setLang("en");
}
import { mdiArrowLeft } from "@mdi/js";

const ACTION_UUID = "com.hellstormbeast.hadeck.entity";
const PRINTER_UUID = "com.hellstormbeast.hadeck.printer";
const SLOT_UUID = "com.hellstormbeast.hadeck.slot";
const MENU_IDLE_MS = 30000;
const CAMERA_IDLE_MS = 600000;
const CAMERA_FRAME_MS = 500; // at most two pictures per second
const MENU_PROFILES = { 8: "profiles/menu-xl", 5: "profiles/menu-15" };
const HOLD_MS = 450;

streamDeck.logger.setLevel("info");
const log = streamDeck.logger.createScope("HA Deck");
const ha = new HAClient();

/** ctx -> { action, settings, lastSvg, holdTimer, holdFired } */
const keys = new Map();

/** Global settings cache: { url, token, style } */
let globals = {};

/** Device type key, e.g. "8x4" for the XL */
const devKey = (action) => { const z = action.device?.size; return z ? `${z.columns}x${z.rows}` : "?"; };
const DEV_NAMES = { "8x4": "Stream Deck XL", "5x3": "Stream Deck (15 Tasten)", "3x2": "Stream Deck Mini", "4x2": "Stream Deck + / Neo" };
const calibFor = (action) => globals.calib?.[devKey(action)] || { x: 0, y: 0 };
const finalImage = (action, svg) => { const c = calibFor(action); return toDataUrl(withOffset(svg, c.x, c.y)); };

/** Effective style = global default + per-key overrides; icon names resolved to paths */
function styleFor(s) {
	const st = { ...(globals.style || {}), ...(s?.style || {}) };
	st.icon = iconPath(s?.style?.icon) || null; // icons are per key only
	st.iconOff = iconPath(s?.style?.iconOff) || null;
	return st;
}

const holdCfg = (s, k) => s?.hold ?? (k?.printer ? { mode: "camera" } : s?.entity && MENU_DOMAINS.has(s.entity.split(".")[0]) ? { mode: "submenu" } : { mode: "none" });
const hasHold = (s, k) => holdCfg(s, k).mode !== "none";

/** Bambu Lab printers known to Home Assistant; null while the registry is still loading */
let printers = null;
/** Printer of a key; the first one until something else is chosen */
const printerOf = (s) => (s?.printer ? printers?.find((p) => p.id === s.printer) : printers?.[0]);
/** Entity that press/hold act on by default: the shown entity, or the printer's light */
const mainEntity = (k) => (k.printer ? printerOf(k.settings)?.light : k.settings.entity);

function render(ctx) {
	const k = keys.get(ctx);
	if (!k) return;
	const s = k.settings || {};
	let svg;
	const connected = ha.status === "connected";
	if (!s.entity && !k.printer) {
		svg = renderMessage(mdiPlusCircleOutline, T("Entität wählen"), T("in Einstellungen"), "#42A5F5");
	} else if (!connected && ha.states.size === 0) {
		svg = ha.status === "unconfigured"
			? renderMessage(mdiHomeAssistant, T("Einrichten"), T("Adresse + Token"), "#42A5F5")
			: ha.status === "auth_failed"
				? renderMessage(mdiKeyAlert, T("Token ungültig"), T("Einstellungen prüfen"), "#EF5350")
				: renderMessage(mdiLanDisconnect, T("Keine Verbindung"), T("zu HA"), "#EF5350");
	} else if (k.printer) {
		const p = printerOf(s);
		svg = p
			? renderPrinter(describePrinter(p, ha.states), s.label?.trim() || p.label, { hasHold: hasHold(s, k) && s.style?.holdDot !== false, disconnected: !connected, time: s.time }, styleFor(s))
			: printers
				? renderMessage(mdiPrinter3dOff, T("Kein Drucker"), T("in HA gefunden"), "#90A4AE")
				: renderMessage(mdiPrinter3d, T("Suche Drucker"), T("in HA …"), "#90A4AE");
	} else {
		const label = s.label?.trim() ? s.label.trim() : undefined;
		const d1 = describe(ha.states.get(s.entity), s.decimals);
		const opts = { hasHold: hasHold(s, k) && s.style?.holdDot !== false, disconnected: !connected };
		const st = styleFor(s);
		if (s.entity2) {
			const d2 = describe(ha.states.get(s.entity2), s.decimals);
			svg = renderDouble(d1, d2, label, opts, st);
		} else {
			svg = renderSingle(d1, label, opts, st);
		}
	}
	if (streamDeck.ui.action?.id === ctx && svg !== k.lastPreview) {
		k.lastPreview = svg;
		toPI({ type: "preview", svg });
	}
	const c = calibFor(k.action);
	const key = svg + c.x + "," + c.y;
	if (key === k.lastSvg) return;
	k.lastSvg = key;
	k.action.setImage(finalImage(k.action, svg)).catch(() => {});
}

const renderAll = () => keys.forEach((_, ctx) => render(ctx));

// ---- Actions on press / hold -------------------------------------------------

async function runGesture(k, cfg) {
	if (!cfg || !cfg.mode || cfg.mode === "none") return;
	const s = k.settings;
	const main = mainEntity(k);
	const target = cfg.entity || main;
	if (cfg.mode === "submenu") return openMenu(k.action, target);
	if (cfg.mode === "camera") return openCamera(k);
	try {
		let domain, service, data = {};
		if (cfg.mode === "service" && cfg.service) {
			[domain, service] = cfg.service.split(".");
			if (cfg.data?.trim()) {
				try { data = JSON.parse(cfg.data); } catch { throw new Error(T("Zusatzdaten sind kein gültiges JSON")); }
			}
		} else {
			if (!target) return;
			({ domain, service } = defaultService(ha.states.get(target), target));
		}
		if (!domain || !service) return;
		await ha.callService(domain, service, data, target ? { entity_id: target } : undefined);
		const tDomain = target?.split(".")[0];
		if (STATELESS_DOMAINS.has(domain) || STATELESS_DOMAINS.has(tDomain) || (target && target !== main && target !== s.entity2)) {
			await k.action.showOk();
		}
	} catch (e) {
		log.warn(`Aktion fehlgeschlagen: ${e.message}`);
		await k.action.showAlert();
	}
}

class EntityKey extends SingletonAction {
	manifestId = ACTION_UUID;
	printer = false;

	onWillAppear(ev) {
		keys.set(ev.action.id, { action: ev.action, printer: this.printer, settings: ev.payload.settings || {}, lastSvg: null });
		render(ev.action.id);
	}

	onWillDisappear(ev) {
		const k = keys.get(ev.action.id);
		if (k) clearTimeout(k.holdTimer);
		keys.delete(ev.action.id);
	}

	onDidReceiveSettings(ev) {
		const k = keys.get(ev.action.id);
		if (!k) return;
		k.settings = ev.payload.settings || {};
		k.lastSvg = null;
		render(ev.action.id);
	}

	onKeyDown(ev) {
		const k = keys.get(ev.action.id);
		if (!k) return;
		k.settings = ev.payload.settings || k.settings;
		k.holdFired = false;
		clearTimeout(k.holdTimer);
		if (hasHold(k.settings, k)) {
			k.holdTimer = setTimeout(() => {
				k.holdFired = true;
				runGesture(k, holdCfg(k.settings, k));
			}, HOLD_MS);
		}
	}

	onKeyUp(ev) {
		const k = keys.get(ev.action.id);
		if (!k) return;
		clearTimeout(k.holdTimer);
		if (k.holdFired) return;
		const tap = k.settings.tap ?? { mode: "auto" };
		runGesture(k, tap);
	}
}


/** Bambu Lab printer: same behavior as an entity key, different picture */
class PrinterKey extends EntityKey {
	manifestId = PRINTER_UUID;
	printer = true;
}

// ---- Submenu ---------------------------------------------------------------

/** deviceId -> { entity, timer } */
const menus = new Map();
/** ctx -> { action, device, col, row, lastSvg } */
const slots = new Map();

async function openMenu(action, entity) {
	if (!entity) return;
	const dev = action.device;
	const profile = MENU_PROFILES[dev.size?.columns];
	if (!profile) {
		log.warn(`Kein Untermenü für Geräte mit ${dev.size?.columns} Spalten`);
		return action.showAlert();
	}
	menus.set(dev.id, { entity, timer: null });
	bumpMenu(dev.id);
	await streamDeck.profiles.switchToProfile(dev.id, profile);
}

function bumpMenu(deviceId) {
	const mnu = menus.get(deviceId);
	if (!mnu) return;
	clearTimeout(mnu.timer);
	mnu.timer = setTimeout(() => closeMenu(deviceId), mnu.camera ? CAMERA_IDLE_MS : MENU_IDLE_MS);
}

// ---- Camera page ------------------------------------------------------------
// Left column: back, printer, filaments, temperatures. The rest is the picture;
// pressing it switches to full screen and back.

async function openCamera(k) {
	const dev = k.action.device, columns = dev.size?.columns, profile = MENU_PROFILES[columns];
	const printer = printerOf(k.settings), entity = k.settings.camera || printer?.camera;
	if (!profile || !printer || !entity) return k.action.showAlert();
	clearTimeout(menus.get(dev.id)?.timer);
	const mnu = { camera: entity, printer: printer.id, full: false, tiles: null, error: "", timer: null, columns, rows: dev.size.rows };
	menus.set(dev.id, mnu);
	bumpMenu(dev.id);
	await streamDeck.profiles.switchToProfile(dev.id, profile);
	cameraLoop(dev.id, mnu);
}

async function cameraLoop(deviceId, mnu) {
	const live = () => menus.get(deviceId) === mnu;
	let fails = 0, unseen = 0;
	while (live()) {
		const start = Date.now();
		// Someone switched to another profile by hand: stop loading pictures
		unseen = [...slots.values()].some((sl) => sl.device === deviceId) ? 0 : unseen + 1;
		if (unseen > 10) { clearTimeout(mnu.timer); menus.delete(deviceId); return; }
		if (!unseen) {
			try {
				mnu.picture = await fetchPicture(ha, mnu.camera);
				if (!live()) return;
				fails = 0; mnu.error = "";
				cutPicture(mnu);
			} catch (e) {
				if (!live()) return;
				if (++fails === 1) log.warn(`Kamera: ${e.message}`);
				if (fails >= 3 || !mnu.tiles) { mnu.error = e.message; mnu.tiles = null; }
			}
			renderSlots(deviceId);
		}
		await new Promise((r) => setTimeout(r, Math.max(50, (fails ? 3000 : CAMERA_FRAME_MS) - (Date.now() - start))));
	}
}

function cutPicture(mnu) {
	if (!mnu.picture) return;
	const cols = mnu.full ? mnu.columns : mnu.columns - 1;
	mnu.tiles = { cols, images: cutTiles(mnu.picture, cols, mnu.rows, tileSize(mnu.columns)) };
}

/** Image of a key on the camera page: a finished data URL (picture) or SVG */
function cameraSlot(sl, mnu) {
	const first = mnu.full ? 0 : 1;
	const p = printers?.find((x) => x.id === mnu.printer);
	if (sl.col >= first) {
		if (mnu.tiles) return mnu.tiles.images[sl.row * mnu.tiles.cols + sl.col - first];
		if (sl.col !== Math.floor(mnu.columns / 2) || sl.row !== 1) return renderBlank();
		return mnu.error ? renderMessage(mdiCameraOff, T("Kein Bild"), mnu.error === T("Kein Bild") ? "" : mnu.error, "#EF5350") : renderMessage(mdiCamera, T("Lade Bild …"), "", "#90A4AE");
	}
	if (sl.row === 0) return renderControl(mdiArrowLeft, T("Zurück"));
	if (!p) return renderBlank();
	if (sl.row === 1) return renderPrinter(describePrinter(p, ha.states), p.label, { disconnected: ha.status !== "connected" }, {});
	if (sl.row === 2 && p.ams.length) return renderAms(describeAms(p, ha.states));
	if (p.e.nozzle_temp && p.e.bed_temp) return renderDouble(describe(ha.states.get(p.e.nozzle_temp)), describe(ha.states.get(p.e.bed_temp)), T("Düse / Bett"), {}, {});
	return renderBlank();
}

async function pressCameraSlot(sl, mnu) {
	if (sl.col > 0 || mnu.full) {
		mnu.full = !mnu.full;
		cutPicture(mnu);
		return renderSlots(sl.device);
	}
	if (sl.row === 0) return closeMenu(sl.device);
	const light = printers?.find((x) => x.id === mnu.printer)?.light;
	if (sl.row !== 1 || !light) return;
	try { await ha.callService("light", "toggle", {}, { entity_id: light }); } catch (e) {
		log.warn(`Licht: ${e.message}`);
		await sl.action.showAlert();
	}
}

async function closeMenu(deviceId) {
	const mnu = menus.get(deviceId);
	if (mnu) clearTimeout(mnu.timer);
	menus.delete(deviceId);
	await streamDeck.profiles.switchToProfile(deviceId).catch(() => {});
}

function renderSlot(ctx) {
	const sl = slots.get(ctx);
	if (!sl) return;
	const width = sl.action.device.size?.columns || 5;
	const mnu = menus.get(sl.device);
	let svg;
	if (mnu?.camera) {
		const img = cameraSlot(sl, mnu);
		if (img?.startsWith("data:")) {
			if (img !== sl.lastSvg) { sl.lastSvg = img; sl.action.setImage(img).catch(() => {}); }
			return;
		}
		svg = img;
	} else if (!mnu) {
		svg = sl.col === 0 && sl.row === 0 ? renderControl(mdiArrowLeft, T("Zurück")) : renderBlank();
	} else {
		const st = ha.states.get(mnu.entity);
		const c = controlAt(buildMenu(st, mnu.entity, width), sl.col, sl.row, width);
		if (!c) svg = renderBlank();
		else if (c.special === "header") svg = renderSingle(describe(st), undefined, {});
		else svg = renderControl(c.icon, T(c.label), { ...c, sub: T(c.sub) });
	}
	const c = calibFor(sl.action);
	const key = svg + c.x + "," + c.y;
	if (key === sl.lastSvg) return;
	sl.lastSvg = key;
	sl.action.setImage(finalImage(sl.action, svg)).catch(() => {});
}

const renderSlots = (deviceId) => slots.forEach((sl, ctx) => (!deviceId || sl.device === deviceId) && renderSlot(ctx));

async function pressSlot(sl) {
	const width = sl.action.device.size?.columns || 5;
	const mnu = menus.get(sl.device);
	if (!mnu) {
		if (sl.col === 0 && sl.row === 0) await closeMenu(sl.device);
		return;
	}
	bumpMenu(sl.device);
	if (mnu.camera) return pressCameraSlot(sl, mnu);
	const st = ha.states.get(mnu.entity);
	const c = controlAt(buildMenu(st, mnu.entity, width), sl.col, sl.row, width);
	if (!c) return;
	if (c.special === "back") return closeMenu(sl.device);
	try {
		let call = c.call;
		if (c.special === "header") call = defaultService(st, mnu.entity);
		else if (call?.kelvinStep) {
			const cur = st?.attributes?.color_temp_kelvin || 4000;
			call = { domain: "light", service: "turn_on", data: { color_temp_kelvin: Math.max(call.min, Math.min(call.max, cur + call.kelvinStep)) } };
		} else if (call?.tempStep) {
			const cur = st?.attributes?.temperature ?? st?.attributes?.current_temperature ?? 20;
			const t = Math.max(call.min ?? 5, Math.min(call.max ?? 35, Math.round((cur + call.tempStep) * 10) / 10));
			call = { domain: "climate", service: "set_temperature", data: { temperature: t } };
		}
		if (!call) return;
		await ha.callService(call.domain, call.service, call.data || {}, { entity_id: mnu.entity });
	} catch (e) {
		log.warn(`Menü-Aktion fehlgeschlagen: ${e.message}`);
		await sl.action.showAlert();
	}
}

class MenuSlot extends SingletonAction {
	manifestId = SLOT_UUID;
	onWillAppear(ev) {
		const c = ev.payload.coordinates || { column: 0, row: 0 };
		slots.set(ev.action.id, { action: ev.action, device: ev.action.device.id, col: c.column, row: c.row, lastSvg: null });
		renderSlot(ev.action.id);
	}
	onWillDisappear(ev) {
		slots.delete(ev.action.id);
	}
	onKeyDown(ev) {
		const sl = slots.get(ev.action.id);
		if (sl) pressSlot(sl);
	}
}

// ---- Property inspector communication ----------------------------------------

function entityList() {
	const list = [];
	for (const [id, st] of ha.states) {
		const d = describe(st);
		const val = d.numeric ? `${d.value}${d.unit ? (/^[°%]/.test(d.unit) ? "" : " ") + d.unit : ""}` : d.text;
		list.push([id, st.attributes?.friendly_name || id, val]);
	}
	list.sort((a, b) => a[1].localeCompare(b[1], "de"));
	return list;
}

function serviceList() {
	const out = {};
	for (const [domain, svcs] of Object.entries(ha.services || {})) {
		out[domain] = Object.entries(svcs).map(([name, def]) => [name, def?.name || name]);
	}
	return out;
}

/** Native file dialog (the Stream Deck property inspector can't open one reliably on macOS) */
async function pickFile() {
	const { execFile } = await import("node:child_process");
	const run = (cmd, args) => new Promise((resolve, reject) =>
		execFile(cmd, args, { timeout: 300000 }, (err, stdout, stderr) => {
			if (err) {
				if (/-128|User canceled|abgebrochen/i.test(String(stderr) + err.message)) return resolve("");
				return reject(new Error(T("Dateiauswahl konnte nicht geöffnet werden")));
			}
			resolve(String(stdout).trim());
		}));
	if (process.platform === "darwin") {
		const prompt = T("Bild für die Stream-Deck-Taste wählen").replace(/"/g, "");
		return run("osascript", ["-e", `POSIX path of (choose file with prompt "${prompt}" of type {"public.image", "public.svg-image"})`]);
	}
	if (process.platform === "win32") {
		return run("powershell", ["-NoProfile", "-STA", "-Command",
			"Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.OpenFileDialog; $f.Filter = 'Bilder|*.png;*.jpg;*.jpeg;*.svg;*.webp;*.gif'; if ($f.ShowDialog() -eq 'OK') { $f.FileName }"]);
	}
	throw new Error(T("Dateiauswahl wird auf diesem System nicht unterstützt"));
}

/** Download an image (for custom icons) and return it as data URL */
async function fetchImage(url) {
	url = url.trim().replace(/^["']|["']$/g, "");
	// Local file path (e.g. dragged from Finder or "Als Pfadname kopieren")
	if (/^(file:\/\/|\/|~\/|[a-z]:\\)/i.test(url)) {
		const { readFile, stat } = await import("node:fs/promises");
		const os = await import("node:os");
		let p = url.startsWith("file://") ? decodeURIComponent(new URL(url).pathname) : url;
		if (p.startsWith("~/")) p = os.homedir() + p.slice(1);
		const info = await stat(p).catch(() => null);
		if (!info?.isFile()) throw new Error(T("Datei nicht gefunden"));
		if (info.size > 1_500_000) throw new Error(T("Bild ist zu groß (max. 1,5 MB)"));
		const buf = await readFile(p);
		const ext = p.split(".").pop().toLowerCase();
		const type = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", webp: "image/webp", gif: "image/gif" }[ext];
		if (!type) throw new Error(T("Bitte PNG, JPG, SVG, WEBP oder GIF verwenden"));
		return `data:${type};base64,${buf.toString("base64")}`;
	}
	if (!/^https?:\/\//i.test(url)) throw new Error(T("Bitte eine Bild-URL oder einen Dateipfad angeben"));
	const ctl = new AbortController();
	const t = setTimeout(() => ctl.abort(), 10000);
	try {
		const res = await fetch(url, { signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 HA-Deck" } });
		if (!res.ok) throw new Error(tr(`Server antwortet mit ${res.status}`, `Server responded with ${res.status}`));
		let type = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
		const buf = Buffer.from(await res.arrayBuffer());
		if (buf.length > 1_500_000) throw new Error(T("Bild ist zu groß (max. 1,5 MB)"));
		if (!type.startsWith("image/")) {
			const head = buf.subarray(0, 256).toString("utf8");
			if (/<svg[\s>]/i.test(head)) type = "image/svg+xml";
			else if (buf[0] === 0x89 && buf[1] === 0x50) type = "image/png";
			else if (buf[0] === 0xff && buf[1] === 0xd8) type = "image/jpeg";
			else throw new Error(T("Unter der Adresse liegt kein Bild – bitte den direkten Bild-Link verwenden"));
		}
		if (!/^image\/(png|jpeg|jpg|webp|gif|svg\+xml)$/.test(type)) throw new Error(tr(`Bildformat ${type} wird nicht unterstützt`, `Image format ${type} is not supported`));
		return `data:${type === "image/jpg" ? "image/jpeg" : type};base64,${buf.toString("base64")}`;
	} finally {
		clearTimeout(t);
	}
}

function sendDevice(action) {
	const key = devKey(action);
	toPI({ type: "device", key, name: T(DEV_NAMES[key]) || tr(`Gerät ${key}`, `Device ${key}`), calib: calibFor(action) });
}

const toPI = (payload) => streamDeck.ui.sendToPropertyInspector(payload).catch(() => {});

function sendStatus() {
	toPI({ type: "status", status: ha.status, text: ha.statusText, url: ha.url, hasToken: !!ha.token });
}

function sendEntities() {
	if (ha.status !== "connected") return;
	toPI({ type: "entities", entities: entityList(), services: serviceList() });
}

function sendPrinters() {
	if (printers) toPI({ type: "printers", printers: printers.map(({ id, label, light, camera }) => ({ id, label, light, camera })) });
}

streamDeck.ui.onSendToPlugin(async (ev) => {
	const msg = ev.payload || {};
	if (msg.type === "hello") {
		sendStatus();
		sendEntities();
		sendPrinters();
		toPI({ type: "defaultStyle", style: globals.style || null });
		const k = keys.get(ev.action.id);
		if (k) { k.lastPreview = null; render(ev.action.id); sendDevice(k.action); }
	} else if (msg.type === "setCalib") {
		const calib = { ...(globals.calib || {}) };
		const q = (v) => Math.round(Math.max(-6, Math.min(6, Number(v) || 0)) * 4) / 4;
		const x = q(msg.x), y = q(msg.y);
		if (!x && !y) delete calib[msg.key]; else calib[msg.key] = { x, y };
		globals = { ...globals, calib };
		await streamDeck.settings.setGlobalSettings(globals);
		renderAll();
		renderSlots();
	} else if (msg.type === "pickFile") {
		try {
			const path = await pickFile();
			if (!path) return toPI({ type: "image", target: msg.target, cancelled: true });
			toPI({ type: "image", target: msg.target, dataUrl: await fetchImage(path) });
		} catch (e) {
			toPI({ type: "image", target: msg.target, error: e.message });
		}
	} else if (msg.type === "fetchImage") {
		try {
			const dataUrl = await fetchImage(String(msg.url || ""));
			toPI({ type: "image", target: msg.target, dataUrl });
		} catch (e) {
			toPI({ type: "image", target: msg.target, error: e.message });
		}
	} else if (msg.type === "iconSearch") {
		toPI({ type: "icons", q: msg.q || "", items: searchIcons(msg.q, 72) });
	} else if (msg.type === "iconPaths") {
		const map = {};
		for (const n of msg.names || []) map[n] = iconPath(n);
		toPI({ type: "iconPaths", map });
	} else if (msg.type === "setDefaultStyle") {
		const style = { ...(msg.style || {}) };
		delete style.icon; delete style.iconOff; delete style.iconImg; delete style.iconOffImg; // icons stay per key
		globals = { ...globals, style: msg.clear ? undefined : style };
		await streamDeck.settings.setGlobalSettings(globals);
		toPI({ type: "defaultStyle", style: globals.style || null });
		keys.forEach((k) => (k.lastSvg = null));
		renderAll();
	} else if (msg.type === "connect") {
		const url = String(msg.url || "").trim();
		const token = String(msg.token || "").trim() || ha.token;
		globals = { ...globals, url, token };
		await streamDeck.settings.setGlobalSettings(globals);
		ha.url = ""; // force reconnect
		ha.configure(url, token);
	} else if (msg.type === "refresh") {
		sendEntities();
	}
});

ha.on("status", () => {
	sendStatus();
	renderAll();
	renderSlots();
});
ha.on("ready", () => {
	sendEntities();
	renderAll();
	renderSlots();
});
ha.on("registry", () => {
	printers = findPrinters(ha.registry, ha.devices);
	sendPrinters();
	keys.forEach((k, ctx) => k.printer && render(ctx));
});
ha.on("state", (id) => {
	keys.forEach((k, ctx) => {
		if (k.printer) {
			const p = printerOf(k.settings);
			if (p && printerEntities(p).includes(id)) render(ctx);
			return;
		}
		if (k.settings.entity === id || k.settings.entity2 === id) render(ctx);
	});
	menus.forEach((mnu, dev) => {
		if (mnu.camera) {
			const p = printers?.find((x) => x.id === mnu.printer);
			if (p && cameraPageEntities(p).includes(id)) renderSlots(dev);
		} else if (mnu.entity === id) renderSlots(dev);
	});
});

streamDeck.settings.onDidReceiveGlobalSettings((ev) => {
	globals = ev.settings || {};
	ha.configure(globals.url, globals.token);
	renderAll();
});

streamDeck.actions.registerAction(new EntityKey());
streamDeck.actions.registerAction(new PrinterKey());
streamDeck.actions.registerAction(new MenuSlot());
await streamDeck.connect();
globals = (await streamDeck.settings.getGlobalSettings()) || {};
ha.configure(globals.url, globals.token);
