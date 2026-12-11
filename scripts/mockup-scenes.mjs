// Builds the product images in docs/ from the official Stream Deck templates.
// Steps: node scripts/mockups.mjs [en]  →  python3 scripts/compose_device.py …  →  this script.
// Run everything with: npm run mockups
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

const TPL = { xl: "mockup-templates/stream-deck-xl.png", 15: "mockup-templates/stream-deck-15.png" };
for (const t of Object.values(TPL)) if (!existsSync(t)) { console.error(`Vorlage fehlt: ${t} (siehe README → Produktbilder)`); process.exit(1); }
mkdirSync("docs/marketplace", { recursive: true });

const TEXT = {
	de: {
		hero: ["HA Deck", "Home Assistant auf deinem Stream Deck", "Home Assistant|auf deinem|Stream Deck"],
		light: ["Halten öffnet|das Untermenü", "Helligkeit, Farbtemperatur und mehr – live aus Home Assistant"],
		heat: ["Heizungen|im Griff", "Ist- und Zieltemperatur, ±\u00a00,5\u00a0°C, Modi und Fensterstatus"],
		designs: ["Komplett|anpassbar", "Icons, Farben, Bilder, Schrift, Rahmen – mit Live-Vorschau"],
		points: ["Live-Werte & Zustände", "Aktionen für Drücken und Halten", "Untermenüs für Licht & Heizung", "Komplett anpassbares Aussehen"],
		
	},
	en: {
		hero: ["HA Deck", "Home Assistant on your Stream Deck", "Home Assistant|on your|Stream Deck"],
		light: ["Hold to open|the submenu", "Brightness, color temperature and more – live from Home Assistant"],
		heat: ["Heating at|your fingertips", "Current and target temperature, ±\u00a00.5\u00a0°C, modes and window state"],
		designs: ["Fully|customizable", "Icons, colors, images, fonts, borders – with live preview"],
		points: ["Live values & states", "Press and hold actions", "Submenus for lights & heating", "Fully customizable look"],
		
	},
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function bgSvg(W, H, c0, c1, glow, gx = 0.5, gy = 0.55) {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
		<radialGradient id="bg" cx="50%" cy="35%" r="85%"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></radialGradient>
		<radialGradient id="gl" cx="${gx * 100}%" cy="${gy * 100}%" r="45%"><stop offset="0" stop-color="${glow}" stop-opacity="0.25"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
	</defs><rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#gl)"/></svg>`;
}

/** device PNG → soft drop shadow, padded so the blur isn't clipped; returns { input, pad } */
async function shadowOf(dev, w, h, blur) {
	const pad = Math.ceil(blur * 3);
	const { data } = await sharp(dev).resize(w, h).extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
	const W2 = w + 2 * pad, H2 = h + 2 * pad;
	const rgba = Buffer.alloc(W2 * H2 * 4);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rgba[((y + pad) * W2 + x + pad) * 4 + 3] = Math.round(data[y * w + x] * 0.65);
	return { input: await sharp(rgba, { raw: { width: W2, height: H2, channels: 4 } }).blur(blur).png().toBuffer(), pad };
}

async function centered({ dev, out, W, H, title, sub, colors, devWidth }) {
	const meta = await sharp(dev).metadata();
	const dw = Math.round(devWidth), dh = Math.round(meta.height * dw / meta.width);
	const dx = Math.round((W - dw) / 2), dy = Math.round(H * 0.25 + (H * 0.72 - dh) / 2);
	const devImg = await sharp(dev).resize(dw, dh).png().toBuffer();
	const shadow = await shadowOf(dev, dw, dh, 28);
	const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
		<text x="${W / 2}" y="${H * 0.115}" text-anchor="middle" font-family="Inter Display, Inter, sans-serif" font-weight="800" font-size="${H * 0.068}" fill="#fff" letter-spacing="-1">${esc(title.replace(/\|/g, " "))}</text>
		<text x="${W / 2}" y="${H * 0.18}" text-anchor="middle" font-family="Inter, sans-serif" font-size="${H * 0.03}" fill="#b4bfcc">${esc(sub)}</text></svg>`;
	await sharp(Buffer.from(bgSvg(W, H, ...colors)))
		.composite([{ input: shadow.input, left: dx - shadow.pad, top: dy + Math.round(dh * 0.04) - shadow.pad }, { input: devImg, left: dx, top: dy }, { input: Buffer.from(text) }])
		.png().toFile(out);
	console.log("→", out);
}

/** Marketplace gallery layout (1920×960): text left, device right */
async function gallery({ dev, out, title, sub, colors }) {
	const W = 1920, H = 960;
	const meta = await sharp(dev).metadata();
	const dw = 1100, dh = Math.round(meta.height * dw / meta.width);
	const fit = dh > 820 ? 820 / dh : 1;
	const w = Math.round(dw * fit), h = Math.round(dh * fit);
	const dx = W - w - 90, dy = Math.round((H - h) / 2);
	const devImg = await sharp(dev).resize(w, h).png().toBuffer();
	const shadow = await shadowOf(dev, w, h, 24);
	const lines = title.split("|");
	const bullets = sub.includes("|");
	const subLines = [];
	if (bullets) subLines.push(...sub.split("|").map((x) => "•  " + x));
	else for (const wd of sub.split(" ")) { const l = subLines.at(-1); if (l && (l + " " + wd).length <= 30) subLines[subLines.length - 1] = l + " " + wd; else subLines.push(wd); }
	let t = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
	const top = H / 2 - (lines.length * 78 + subLines.length * 46) / 2 + 50;
	lines.forEach((l, i) => (t += `<text x="90" y="${top + i * 78}" font-family="Inter Display, Inter, sans-serif" font-weight="800" font-size="70" fill="#fff" letter-spacing="-1">${esc(l)}</text>`));
	subLines.forEach((l, i) => (t += `<text x="92" y="${top + lines.length * 78 + 20 + i * 46}" font-family="Inter, sans-serif" font-size="34" fill="#b4bfcc">${esc(l)}</text>`));
	t += `</svg>`;
	await sharp(Buffer.from(bgSvg(W, H, ...colors, 0.7, 0.5)))
		.composite([{ input: shadow.input, left: dx - shadow.pad, top: dy + 18 - shadow.pad }, { input: devImg, left: dx, top: dy }, { input: Buffer.from(t) }])
		.png().toFile(out);
	console.log("→", out);
}

// English images for GitHub; pass "de" as argument for German versions (suffix -de)
const LANGS = process.argv[2] === "de" ? ["de"] : ["en"];
for (const lang of LANGS) {
	const sfx = lang === "de" ? "-de" : "";
	const keySfx = lang === "de" ? "" : "-en";
	const T = TEXT[lang];
	execFileSync(process.execPath, ["scripts/mockups.mjs", lang], { stdio: "inherit" });
	const dev = (scene, tpl) => {
		const out = `test/out/dev-${scene}${sfx}.png`;
		execFileSync("python3", ["scripts/compose_device.py", TPL[tpl], `test/out/keys/${scene}${keySfx}`, out, "2"], { stdio: "inherit" });
		return out;
	};
	const blue = ["#22304d", "#0a0e18", "#41BDF5"], amber = ["#3a2a14", "#120c06", "#FFC107"], red = ["#3b1d14", "#120806", "#FF7043"], violet = ["#26173f", "#0c0716", "#9c6bff"];
	const xl = dev("xl-dashboard", "xl"), light = dev("15-light", 15), heat = dev("15-heating", 15), des = dev("15-designs", 15);

	await centered({ dev: xl, out: `docs/mockup-xl${sfx}.png`, W: 2400, H: 1500, title: T.hero[0], sub: T.hero[1], colors: blue, devWidth: 1750 });
	await centered({ dev: light, out: `docs/mockup-light${sfx}.png`, W: 2000, H: 1500, title: T.light[0], sub: T.light[1], colors: amber, devWidth: 1250 });
	await centered({ dev: heat, out: `docs/mockup-heating${sfx}.png`, W: 2000, H: 1500, title: T.heat[0], sub: T.heat[1], colors: red, devWidth: 1250 });
	await centered({ dev: des, out: `docs/mockup-designs${sfx}.png`, W: 2000, H: 1500, title: T.designs[0], sub: T.designs[1], colors: violet, devWidth: 1250 });

	await gallery({ dev: xl, out: `docs/marketplace/1-overview${sfx}.png`, title: T.hero[2], sub: T.points.join("|"), colors: blue });
	await gallery({ dev: light, out: `docs/marketplace/2-light${sfx}.png`, title: T.light[0], sub: T.light[1], colors: amber });
	await gallery({ dev: heat, out: `docs/marketplace/3-heating${sfx}.png`, title: T.heat[0], sub: T.heat[1], colors: red });
	await gallery({ dev: des, out: `docs/marketplace/4-designs${sfx}.png`, title: T.designs[0], sub: T.designs[1], colors: violet });
}
