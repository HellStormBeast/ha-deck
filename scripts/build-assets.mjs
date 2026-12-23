// Generates the plugin's static images and the bundled submenu profiles.
// Run: npm run assets   (requires the `zip` command)
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, readFileSync, mkdtempSync, utimesSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { mdiHomeAssistant, mdiGestureTapButton, mdiPlusCircleOutline, mdiPrinter3dNozzle } from "@mdi/js";
import { renderMessage, renderBlank, renderPrinter } from "../src/render.js";

const ROOT = "com.hellstormbeast.hadeck.sdPlugin";
const IMG = `${ROOT}/imgs`;
const manifest = JSON.parse(readFileSync(`${ROOT}/manifest.json`, "utf8"));

// ---- images ------------------------------------------------------------------
for (const d of ["plugin", "actions/entity", "actions/printer", "actions/slot"]) mkdirSync(`${IMG}/${d}`, { recursive: true });
const mono = (p) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${p}" fill="#ffffff"/></svg>`;
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 144"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3340"/><stop offset="1" stop-color="#14171c"/></linearGradient></defs><rect width="144" height="144" rx="30" fill="url(#b)"/><path transform="translate(28 24) scale(3.66)" d="${mdiHomeAssistant}" fill="#41BDF5"/></svg>`;
const png = (svg, file, size) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toFile(file);
const key = renderMessage(mdiPlusCircleOutline, "Entität wählen", "in Einstellungen", "#42A5F5");
const printer = renderPrinter({ kind: "print", text: "Printing", progress: 65, minutes: 84, light: "on" }, "Bambu");
await Promise.all([
	png(logo, `${IMG}/plugin/marketplace.png`, 288),
	png(logo, `${IMG}/plugin/marketplace@2x.png`, 512),
	png(mono(mdiHomeAssistant), `${IMG}/plugin/category-icon.png`, 28),
	png(mono(mdiHomeAssistant), `${IMG}/plugin/category-icon@2x.png`, 56),
	png(mono(mdiGestureTapButton), `${IMG}/actions/entity/icon.png`, 20),
	png(mono(mdiGestureTapButton), `${IMG}/actions/entity/icon@2x.png`, 40),
	png(key, `${IMG}/actions/entity/key.png`, 72),
	png(key, `${IMG}/actions/entity/key@2x.png`, 144),
	png(mono(mdiPrinter3dNozzle), `${IMG}/actions/printer/icon.png`, 20),
	png(mono(mdiPrinter3dNozzle), `${IMG}/actions/printer/icon@2x.png`, 40),
	png(printer, `${IMG}/actions/printer/key.png`, 72),
	png(printer, `${IMG}/actions/printer/key@2x.png`, 144),
	png(renderBlank(), `${IMG}/actions/slot/key.png`, 72),
	png(renderBlank(), `${IMG}/actions/slot/key@2x.png`, 144),
]);

// ---- submenu profiles ----------------------------------------------------------
// Deterministic UUIDs so rebuilding doesn't change the files.
const uuid = (seed) => {
	const h = createHash("sha1").update(seed).digest("hex");
	return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

function buildProfile(file, name, model, cols, rows) {
	const tmp = mkdtempSync(path.join(tmpdir(), "hadeck-"));
	const profileId = uuid(`profile:${file}`).toUpperCase();
	const pageId = uuid(`page:${file}`);
	const pageDir = `${tmp}/${profileId}.sdProfile/Profiles/${pageId.toUpperCase()}`;
	mkdirSync(pageDir, { recursive: true });
	const actions = {};
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			actions[`${c},${r}`] = {
				ActionID: uuid(`action:${file}:${c},${r}`), LinkedTitle: true, Name: "Untermenü-Feld",
				Plugin: { Name: manifest.Name, UUID: manifest.UUID, Version: manifest.Version },
				Resources: null, Settings: {}, State: 0,
				States: [{ Image: "", Title: "", ShowTitle: false }],
				UUID: "com.hellstormbeast.hadeck.slot",
			};
		}
	}
	writeFileSync(`${pageDir}/manifest.json`, JSON.stringify({ Controllers: [{ Actions: actions, Type: "Keypad" }], Icon: "", Name: "" }));
	writeFileSync(`${tmp}/${profileId}.sdProfile/manifest.json`, JSON.stringify({
		Device: { Model: model, UUID: "" }, Name: name,
		Pages: { Current: pageId, Default: pageId, Pages: [pageId] }, Version: "3.0",
	}));
	mkdirSync(`${ROOT}/profiles`, { recursive: true });
	const out = path.resolve(`${ROOT}/${file}.streamDeckProfile`);
	rmSync(out, { force: true });
	// fixed timestamps + sorted entries => identical zip on every build
	const fixed = new Date("2026-01-01T00:00:00Z");
	const files = [];
	const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); files.push(f); } };
	walk(tmp);
	for (const f of files) utimesSync(f, fixed, fixed);
	const rel = files.map((f) => path.relative(tmp, f)).sort();
	execFileSync("zip", ["-qX", out, ...rel], { cwd: tmp, env: { ...process.env, TZ: "UTC" } });
	rmSync(tmp, { recursive: true, force: true });
}

buildProfile("profiles/menu-xl", "HA Deck Menü (XL)", "20GAT9901", 8, 4);
buildProfile("profiles/menu-15", "HA Deck Menü (15 Tasten)", "20GBA9901", 5, 3);
console.log("Assets erstellt.");
