// Draws docs/printer-keys.png: the printer key in its different states.
import sharp from "sharp";
import { renderPrinter } from "../src/render.js";
import { setLang, T } from "../src/i18n.js";
const lang = process.argv[2] || "en", out = process.argv[3] || "docs/printer-keys.png";
setLang(lang);
const K = [
	{ kind: "prepare", text: T("Heizt auf"), progress: 0, minutes: 157, light: "on" },
	{ kind: "print", text: T("Druckt"), progress: 27, minutes: 440, light: "on" },
	{ kind: "print", text: T("Druckt"), progress: 82, minutes: 28, light: "off" },
	{ kind: "pause", text: T("Pause"), progress: 57, minutes: 62, light: "on" },
	{ kind: "done", text: T("Fertig"), progress: 100, light: "on" },
	{ kind: "idle", text: T("Bereit"), progress: null, light: "off" },
	{ kind: "error", text: T("Abgebrochen"), progress: 41, light: "on", alert: true },
	{ kind: "offline", text: "Offline", progress: null, light: null },
];
const S = 200, G = 24, cols = 4;
const mask = Buffer.from(`<svg width="${S}" height="${S}"><rect width="${S}" height="${S}" rx="28"/></svg>`);
const tiles = await Promise.all(K.map(async (d, i) => ({
	input: await sharp(Buffer.from(renderPrinter(d, "P2S")), { density: 144 }).resize(S, S).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer(),
	left: G + (i % cols) * (S + G), top: G + Math.floor(i / cols) * (S + G),
})));
await sharp({ create: { width: G + cols * (S + G), height: G + 2 * (S + G), channels: 4, background: "#1c1f24" } }).composite(tiles).png().toFile(out);
