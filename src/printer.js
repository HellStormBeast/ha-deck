// Bambu Lab printers (integration "bambu_lab"): finds the printers and reads their state.
// Entities are matched by translation key, so it works with any entity names and languages.
import { T } from "./i18n.js";

const PLATFORM = "bambu_lab";
const LIGHTS = ["chamber_light", "camera_light"];

/** Group registry entries into printers: [{ id, label, e: { print_status: "sensor.…", … } }] */
export function findPrinters(registry, devices) {
	const byDevice = new Map(), trays = new Map();
	for (const e of registry || []) {
		if (e.pl !== PLATFORM || !e.di || !e.tk) continue;
		if (!byDevice.has(e.di)) byDevice.set(e.di, {});
		const dom = e.ei.split(".")[0];
		if (e.tk === "tray") trays.set(e.di, [...(trays.get(e.di) || []), e.ei]);
		else if (dom !== "image" || !byDevice.get(e.di)[e.tk]) byDevice.get(e.di)[e.tk] = e.ei;
	}
	const info = new Map((devices || []).map((d) => [d.id, d]));
	const list = [];
	for (const [id, e] of byDevice) {
		if (!e.print_status) continue; // AMS units, spools …
		const d = info.get(id) || {};
		// The default device name contains the serial number, so prefer the model
		list.push({ id, label: d.name_by_user || d.model || d.name || "Bambu Lab", serial: d.serial_number || "", e, light: LIGHTS.map((k) => e[k]).find(Boolean) || "" });
	}
	// Two identical printers: tell them apart by the end of the serial number
	const count = {};
	list.forEach((p) => (count[p.label] = (count[p.label] || 0) + 1));
	list.forEach((p) => { if (count[p.label] > 1) p.label += ` ${(p.serial || p.id).slice(-3)}`; });
	// AMS units belong to the printer they are connected to
	const units = [...trays].map(([id, ids]) => ({ d: info.get(id) || {}, ids: ids.sort((a, b) => a.localeCompare(b, "en", { numeric: true })) }))
		.sort((a, b) => String(a.d.name_by_user || a.d.name || "").localeCompare(String(b.d.name_by_user || b.d.name || ""), "en", { numeric: true }));
	for (const p of list) {
		p.ams = units.filter((u) => u.d.via_device_id === p.id || list.length === 1).map((u) => u.ids);
		p.camera = [p.e.camera, p.e.p1p_camera].find((x) => /^(camera|image)\./.test(x || "")) || "";
	}
	return list.sort((a, b) => a.label.localeCompare(b.label));
}

/** Entities the key depends on */
export const printerEntities = (p) => ["print_status", "print_progress", "remaining_time", "end_time", "stage", "print_error", ...LIGHTS].map((k) => p.e[k]).filter(Boolean);

/** Everything the camera page depends on */
export const cameraPageEntities = (p) => [...printerEntities(p), ...p.ams.flat(), p.e.nozzle_temp, p.e.bed_temp].filter(Boolean);

/** Filament slots per AMS unit: [[{ color, active, empty }, …], …] */
export const describeAms = (p, states) => p.ams.map((ids) => ids.map((id) => {
	const a = states.get(id)?.attributes || {};
	const hex = /^#[0-9a-f]{6}/i.exec(a.color || "")?.[0];
	return { slot: a.slot ?? 0, color: hex || null, active: !!a.active, empty: !!a.empty || !hex };
}).sort((a, b) => a.slot - b.slot));

/** Stage during a running job -> short text; null = actually printing */
function stageText(stage) {
	if (!stage || ["printing", "idle", "unknown", "offline"].includes(stage)) return null;
	if (/filament|ams|material/.test(stage)) return "Filament";
	if (/cool/.test(stage)) return "Kühlt ab";
	if (/bed_level|scanning_bed|measuring_surface/.test(stage)) return "Nivelliert";
	if (/heat|temperature|thermal|preparing_hotend/.test(stage)) return "Heizt auf";
	if (/clean/.test(stage)) return "Reinigt";
	if (/calib|sweeping|extrusion/.test(stage)) return "Kalibriert";
	if (/^inspecting|^check|^identifying|detection/.test(stage)) return "Prüft";
	return "Vorbereitung";
}

const UNIT_MIN = { s: 1 / 60, min: 1, h: 60, d: 1440 };
export function formatMinutes(min) {
	const m = Math.max(0, Math.round(min));
	if (m < 60) return `${m} min`;
	return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

/** → { kind, text, progress, minutes, end, light, alert } ; kind: print | prepare | pause | done | idle | error | offline */
export function describePrinter(p, states) {
	const get = (k) => {
		const s = p.e[k] && states.get(p.e[k]);
		return s && s.state !== "unavailable" && s.state !== "unknown" ? s : null;
	};
	const num = (s) => (s && s.state !== "" && Number.isFinite(Number(s.state)) ? Number(s.state) : null);
	const status = get("print_status")?.state ?? "offline";
	const stage = get("stage")?.state;
	let kind, text;
	if (status === "running") {
		const st = stageText(stage);
		const paused = /pause/.test(stage || "");
		kind = paused ? "pause" : st ? "prepare" : "print";
		text = paused ? "Pause" : st || "Druckt";
	} else if (status === "prepare" || status === "slicing" || status === "init") [kind, text] = ["prepare", stageText(stage) || "Vorbereitung"];
	else if (status === "pause") [kind, text] = ["pause", "Pause"];
	else if (status === "finish") [kind, text] = ["done", "Fertig"];
	else if (status === "failed") [kind, text] = ["error", "Abgebrochen"];
	else if (status === "idle") [kind, text] = ["idle", "Bereit"];
	else [kind, text] = ["offline", "Offline"];

	const busy = kind === "print" || kind === "prepare" || kind === "pause";
	const prog = num(get("print_progress"));
	const rem = get("remaining_time");
	const remN = num(rem);
	const end = get("end_time") && new Date(get("end_time").state);
	const light = p.light && states.get(p.light)?.state;
	return {
		kind, text: T(text),
		progress: kind === "done" ? 100 : (busy || kind === "error") && prog != null ? Math.max(0, Math.min(100, prog)) : null,
		minutes: busy && remN != null ? remN * (UNIT_MIN[rem.attributes?.unit_of_measurement] ?? 1) : null,
		end: busy && end && !isNaN(end) ? end : null,
		light: light === "on" || light === "off" ? light : null,
		alert: get("print_error")?.state === "on",
	};
}
