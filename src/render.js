// Renders 144x144 SVG key images. All entity renderers accept a `st` (style) object:
// { layout, icon, iconOff, bg, bgImage, bgDim, accentOn, accentOff, text, font, valueScale,
//   iconScale, labelPos, showState, glow, border }
import { T, locale } from "./i18n.js";
import { formatMinutes } from "./printer.js";
import { mdiAlert, mdiFire, mdiLightbulbOffOutline, mdiLightbulbOn, mdiPrinter3d, mdiPower, mdiSnowflake, mdiThermostat, mdiWaterPercent, mdiWindowOpenVariant } from "@mdi/js";

const FONTS = {
	default: ["Helvetica Neue, Helvetica, Arial, sans-serif", 1],
	rounded: ["Arial Rounded MT Bold, SF Pro Rounded, Helvetica Neue, Arial, sans-serif", 1.04],
	condensed: ["Avenir Next Condensed, Arial Narrow, Helvetica Neue, sans-serif", 0.84],
	mono: ["Menlo, SF Mono, Consolas, monospace", 1.12],
	serif: ["Georgia, Times New Roman, serif", 1.02],
};
let FONT = FONTS.default[0];
let FW = 1; // width factor of the current font

const P = { fire: mdiFire, power: mdiPower, snow: mdiSnowflake, thermostat: mdiThermostat, drop: mdiWaterPercent, window: mdiWindowOpenVariant };
const W = 144;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const safeColor = (c, fb) => (typeof c === "string" && /^(#[0-9a-f]{3,8}|rgb\([\d\s,.%]+\))$/i.test(c.trim()) ? c.trim() : fb);
const safeImage = (u) => (typeof u === "string" && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : null);

// Rough text width estimate (Helvetica-ish average)
const textWidth = (s, size, bold) => [...String(s)].reduce((w, ch) => w + (/[ilI.,:;|!'1]/.test(ch) ? 0.3 : /[mwMW%]/.test(ch) ? 0.85 : /[A-ZÄÖÜ0-9]/.test(ch) ? 0.64 : 0.54), 0) * size * (bold ? 1.06 : 1) * FW;

function fit(s, size, maxW, bold = false) {
	s = String(s ?? "");
	if (textWidth(s, size, bold) <= maxW) return s;
	while (s.length > 1 && textWidth(s + "…", size, bold) > maxW) s = s.slice(0, -1);
	return s.trimEnd() + "…";
}

function fitSize(s, start, min, maxW, bold) {
	let size = start;
	while (size > min && textWidth(s, size, bold) > maxW) size -= 1;
	return size;
}

const icon = (path, x, y, size, color, opacity = 1) =>
	`<path transform="translate(${x} ${y}) scale(${size / 24})" d="${path}" fill="${color}" fill-opacity="${opacity}"/>`;

/** Draw the key's main icon: custom image (optionally tinted) or MDI path */
function mainIcon(S, d, x, y, size, color, opacity) {
	let img = null, path = null;
	if (!d.active && (S.iconOffImg || S.iconOff)) { img = S.iconOffImg; path = S.iconOff; }
	else { img = S.iconImg; path = S.icon; }
	if (img) {
		const f = S.tint ? ` filter="url(#tint)"` : "";
		const defs = S.tint ? `<defs><filter id="tint" x="0" y="0" width="1" height="1"><feFlood flood-color="${color}" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter></defs>` : "";
		return `${defs}<image x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet" opacity="${opacity}" href="${img}" xlink:href="${img}"${f}/>`;
	}
	return icon(path || d.icon, x, y, size, color, opacity);
}

/** Normalised style with defaults; also switches the active font */
function useStyle(st = {}) {
	const f = FONTS[st.font] || FONTS.default;
	FONT = f[0];
	FW = f[1];
	const text = safeColor(st.text, "#ffffff");
	return {
		layout: st.layout || "auto",
		icon: st.icon || null,
		iconOff: st.iconOff || null,
		iconImg: safeImage(st.iconImg),
		iconOffImg: safeImage(st.iconOffImg),
		tint: !!st.tint,
		bg: safeColor(st.bg, "#14171c"),
		bgImage: safeImage(st.bgImage),
		bgDim: st.bgDim != null ? Math.max(0, Math.min(0.9, Number(st.bgDim))) : 0.35,
		accentOn: safeColor(st.accentOn, null),
		accentOff: safeColor(st.accentOff, null),
		text,
		textCustom: !!safeColor(st.text, null),
		valueScale: clamp(Number(st.valueScale) || 1, 0.6, 1.5),
		iconScale: clamp(Number(st.iconScale) || 1, 0.6, 1.5),
		labelPos: st.labelPos || "bottom",
		showState: st.showState !== false,
		glow: st.glow !== false,
		border: st.border || "none",
		borderWidth: clamp(Number(st.borderWidth) || 5, 1, 16),
		borderRadius: clamp(st.borderRadius != null ? Number(st.borderRadius) : 14, 0, 40),
		borderColor: safeColor(st.borderColor, null),
	};
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Secondary text: custom color at reduced opacity, otherwise the default grey */
const sub = (S) => (S.textCustom ? `fill="${S.text}" fill-opacity="0.68"` : `fill="#8d97a1"`);
const dimText = (S) => (S.textCustom ? `fill="${S.text}" fill-opacity="0.8"` : `fill="#b0bac4"`);

function frame(accent, active, body, S = useStyle()) {
	const glowOn = S.glow && active;
	const gradient = glowOn
		? `<radialGradient id="g" cx="50%" cy="0%" r="95%"><stop offset="0" stop-color="${accent}" stop-opacity="0.34"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>`
		: `<radialGradient id="g" cx="50%" cy="0%" r="95%"><stop offset="0" stop-color="#ffffff" stop-opacity="${S.glow ? 0.06 : 0}"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`;
	let bg = `<rect x="-16" y="-16" width="${W + 32}" height="${W + 32}" fill="${S.bg}"/>`;
	if (S.bgImage) bg += `<image x="0" y="0" width="${W}" height="${W}" preserveAspectRatio="xMidYMid slice" href="${S.bgImage}" xlink:href="${S.bgImage}"/><rect width="${W}" height="${W}" fill="#000000" fill-opacity="${S.bgDim}"/>`;
	let border = "";
	if (S.border === "always" || (S.border === "active" && active)) {
		const w = S.borderWidth, h = w / 2 + 0.5;
		border = `<rect x="${h}" y="${h}" width="${W - 2 * h}" height="${W - 2 * h}" rx="${Math.max(0, S.borderRadius - h + 3)}" fill="none" stroke="${S.borderColor || accent}" stroke-width="${w}"/>`;
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}"><defs>${gradient}</defs>${bg}<rect width="${W}" height="${W}" fill="url(#g)"/>${body}${border}</svg>`;
}

function valueWithUnit(value, unit, y, startSize, color = "#ffffff", maxW = 130, S) {
	const unitStr = unit ? (/^[°%]/.test(unit) ? unit : " " + unit) : "";
	let size = startSize;
	const total = (s) => textWidth(value, s, true) + textWidth(unitStr, Math.round(s * 0.48), false);
	while (size > 14 && total(size) > maxW) size -= 1;
	const us = Math.round(size * 0.48);
	const unitFill = S?.textCustom ? `fill="${S.text}" fill-opacity="0.7"` : `fill="#aab4be"`;
	return `<text x="${W / 2}" y="${y}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${color}" letter-spacing="-0.5">${esc(value)}<tspan font-weight="500" font-size="${us}" ${unitFill}>${esc(unitStr)}</tspan></text>`;
}

/** Up to three label lines; blank lines are ignored */
const labelLines = (name) => String(name ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3);

/** Label block with the first baseline at y1; font size and line spacing shrink with the number of lines */
const LABEL_SIZE = [17, 16, 15], LABEL_STEP = 17;
const labelText = (S, lines, y1, size, step = LABEL_STEP) => lines.map((l, i) =>
	`<text x="${W / 2}" y="${y1 + i * step}" text-anchor="middle" font-family="${FONT}" font-weight="500" font-size="${size}" ${sub(S)}>${esc(fit(l, size, 134))}</text>`).join("");

/** Shrink content (drawn from the top edge, h high) by `by` px, keeping it horizontally centered */
function squeeze(content, h, by, y = 0) {
	if (by <= 0) return y ? `<g transform="translate(0 ${y})">${content}</g>` : content;
	const k = (h - by) / h;
	return `<g transform="translate(${((W * (1 - k)) / 2).toFixed(2)} ${y}) scale(${k.toFixed(4)})">${content}</g>`;
}

/** Label + content placement. Content is drawn for a "label at bottom" layout and shifted for other positions. */
function place(S, content, name) {
	if (S.labelPos === "none" || !name) return `<g transform="translate(0 ${name && S.labelPos !== "none" ? 0 : 10})">${content}</g>`;
	const lines = labelLines(name), n = lines.length, size = LABEL_SIZE[n - 1];
	const extra = (n - 1) * LABEL_STEP - (n > 1 ? 5 : 0); // several lines may sit closer to the key edge
	if (S.labelPos === "top") return labelText(S, lines, n > 1 ? 21 : 26, size) + squeeze(content, 112, extra, 20 + extra);
	return squeeze(content, 112, extra) + labelText(S, lines, 128 - extra, size);
}

function marks(opts, x = 132) {
	let s = "";
	if (opts.hasHold) s += `<circle cx="${x}" cy="12" r="3.5" fill="#5c6670"/>`;
	if (opts.disconnected) s += badge();
	return s;
}

/** Thermostat key: current temp big, target + status below */
export function renderClimate(d, label, opts = {}, style) {
	const S = useStyle(style);
	const c = d.climate;
	const name = label ?? d.name;
	const off = c.mode === "off";
	const hot = c.heating && !off;
	const accent = (d.active ? S.accentOn : S.accentOff) || (hot ? "#FF7043" : "#ffffff");
	let body = "";
	const stIcon = c.window ? P.window : hot ? P.fire : off ? P.power : c.cooling ? P.snow : P.thermostat;
	const stColor = (d.active ? S.accentOn : S.accentOff) || (c.window ? "#4FC3F7" : hot ? "#FF7043" : off ? "#78909C" : c.cooling ? "#4FC3F7" : "#B0BEC5");
	body += icon(S.icon && !off ? S.icon : S.iconOff && off ? S.iconOff : stIcon, 10, 10, 28, stColor);
	if (c.humidity != null) {
		body += icon(P.drop, 84, 13, 20, "#4FC3F7", 0.9);
		body += `<text x="134" y="29" text-anchor="end" font-family="${FONT}" font-weight="600" font-size="16" ${dimText(S)}>${c.humidity}%</text>`;
	}
	body += valueWithUnit(c.cur ?? "–", "°", 84, Math.round(46 * S.valueScale), off ? "#b0bac4" : S.text, 130, S);
	const line = c.window ? T("Fenster offen") : off ? T("Aus") : c.target != null ? `→ ${c.target}°` : c.modeText;
	const col = c.window ? "#4FC3F7" : off ? "#8d97a1" : hot ? (S.accentOn || "#FF8A65") : "#dfe6ec";
	body += `<text x="${W / 2}" y="110" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="20" fill="${col}">${esc(line)}</text>`;
	const lines = S.labelPos !== "none" ? labelLines(name) : [];
	const extra = Math.max(0, lines.length - 1) * 16;
	body = squeeze(body, 116, extra) + labelText(S, lines, 134 - extra, 15, 16);
	body += marks(opts, 72).replace('cx="72" cy="12"', 'cx="72" cy="6"');
	return frame(accent, hot, body, S);
}

/** Single entity key */
export function renderSingle(d, label, opts = {}, style) {
	const S0 = style || {};
	if (d.climate && !d.unavailable && (!S0.layout || S0.layout === "auto")) return renderClimate(d, label, opts, style);
	const S = useStyle(style);
	const name = label ?? d.name;
	const dim = d.unavailable ? 0.45 : 1;
	const accent = d.unavailable ? "#78909C" : (d.active ? S.accentOn : S.accentOff) || d.color;
	const mainFill = d.unavailable ? `fill="#78909C"` : d.numeric || d.active ? `fill="${S.text}"` : dimText(S);
	const valueColor = d.unavailable ? "#78909C" : S.text;
	const hasLabel = !!name && S.labelPos !== "none";
	let c = "";
	const stateLine = (y, size0) => {
		const txt = d.numeric ? `${d.value}${d.unit ? (/^[°%]/.test(d.unit) ? "" : " ") + d.unit : ""}` : d.text;
		const size = fitSize(txt, size0, 12, 132, true);
		return `<text x="${W / 2}" y="${y}" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${size}" ${mainFill}>${esc(fit(txt, size, 134, true))}</text>`;
	};

	switch (S.layout) {
		case "iconOnly": {
			const size = Math.round(84 * S.iconScale);
			const y = hasLabel ? Math.max(4, (108 - size) / 2) : (W - size) / 2 - 10;
			c += mainIcon(S, d, (W - size) / 2, y, size, accent, dim);
			break;
		}
		case "icon": {
			const size = Math.round(64 * S.iconScale);
			c += mainIcon(S, d, (W - size) / 2, Math.max(2, 12 - (size - 64) / 2), size, accent, dim);
			if (S.showState) c += stateLine(100, 19);
			break;
		}
		case "value": {
			const txt = d.numeric ? d.value : d.text;
			if (d.numeric) c += valueWithUnit(txt, d.unit, 82, Math.round(52 * S.valueScale), valueColor, 132, S);
			else {
				const size = fitSize(txt, Math.round(34 * S.valueScale), 14, 134, true);
				c += `<text x="${W / 2}" y="80" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${d.active || d.unavailable ? (d.unavailable ? "#78909C" : accent) : S.text}">${esc(fit(txt, size, 136, true))}</text>`;
			}
			break;
		}
		default: {
			if (d.numeric) {
				const is = Math.round(36 * S.iconScale);
				c += mainIcon(S, d, (W - is) / 2, 12 - (is - 36) / 3, is, accent, dim);
				c += valueWithUnit(d.value, d.unit, 94, Math.round(44 * S.valueScale), valueColor, 130, S);
			} else {
				const is = Math.round(52 * S.iconScale);
				c += mainIcon(S, d, (W - is) / 2, 10 - (is - 52) / 3, is, accent, dim);
				if (S.showState) {
					const size = fitSize(d.text, Math.round(22 * S.valueScale), 13, 132, true);
					c += `<text x="${W / 2}" y="94" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${size}" ${mainFill}>${esc(fit(d.text, size, 134, true))}</text>`;
				}
			}
		}
	}
	const body = place(S, c, name) + marks(opts);
	return frame(accent, d.active && !d.unavailable && !d.numeric, body, S);
}

/** Two entities stacked */
export function renderDouble(d1, d2, label, opts = {}, style) {
	const S = useStyle(style);
	let body = "";
	const lines = S.labelPos !== "none" ? labelLines(label) : [];
	const n = lines.length;
	const extra = n > 1 ? (n - 1) * 16 - 3 : 0;
	const top = n ? 30 + extra : 18;
	body += labelText(S, lines, n > 1 ? 19 : 22, n > 2 ? 15 : 16, 16);
	const rowH = n ? 56 - extra / 2 : 62;
	[d1, d2].forEach((d, i) => {
		const y = top + i * rowH;
		const dim = d.unavailable ? 0.45 : 1;
		const accent = (d.active ? S.accentOn : S.accentOff) || d.color;
		const is = Math.round(28 * S.iconScale);
		body += icon(d.icon, 8, y + rowH / 2 - is / 2, is, accent, dim);
		const txt = d.numeric ? d.value : d.text;
		const unit = d.numeric ? (/^[°%]/.test(d.unit) ? d.unit : d.unit ? " " + d.unit : "") : "";
		let size = Math.round(30 * S.valueScale);
		const x = 12 + is;
		const maxW = W - x - 4;
		while (size > 12 && textWidth(txt, size, true) + textWidth(unit, Math.round(size * 0.5)) > maxW) size--;
		const unitFill = S.textCustom ? `fill="${S.text}" fill-opacity="0.7"` : `fill="#aab4be"`;
		body += `<text x="${x}" y="${y + rowH / 2 + size * 0.36}" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${d.unavailable ? "#78909C" : S.text}">${esc(fit(txt, size, maxW, true))}<tspan font-weight="500" font-size="${Math.round(size * 0.5)}" ${unitFill}>${esc(unit)}</tspan></text>`;
	});
	body += `<line x1="14" x2="130" y1="${top + rowH}" y2="${top + rowH}" stroke="${S.textCustom ? S.text : "#2a3038"}" stroke-opacity="${S.textCustom ? 0.25 : 1}" stroke-width="1.5"/>`;
	body += marks(opts);
	return frame(S.accentOn || "#ffffff", false, body, S);
}

/** Rounded rectangle starting at the top center, clockwise, cut off at `share` (0–1).
 *  Computed by hand because not every SVG renderer supports pathLength. */
function ringPath(inset, r, share) {
	const a = inset, b = W - inset, m = W / 2, f = (v) => v.toFixed(2);
	const side = b - a - 2 * r, half = side / 2, arc = (Math.PI * r) / 2;
	// [length, point at distance d as SVG command]
	const line = (x, y, dx, dy, len) => [len, (d) => `L${f(x + dx * d)} ${f(y + dy * d)}`];
	const corner = (cx, cy, start) => [arc, (d) => { const t = start + (r ? d / r : 0); return `A${f(r)} ${f(r)} 0 0 1 ${f(cx + r * Math.cos(t))} ${f(cy + r * Math.sin(t))}`; }];
	const q = Math.PI / 2;
	const segs = [
		line(m, a, 1, 0, half), corner(b - r, a + r, -q), line(b, a + r, 0, 1, side), corner(b - r, b - r, 0),
		line(b - r, b, -1, 0, side), corner(a + r, b - r, q), line(a, b - r, 0, -1, side), corner(a + r, a + r, 2 * q), line(a + r, a, 1, 0, half),
	];
	let left = segs.reduce((s, [l]) => s + l, 0) * share;
	let d = `M${f(m)} ${f(a)}`;
	for (const [len, at] of segs) {
		if (left <= 0.01) break;
		if (len > 0) d += at(Math.min(len, left));
		left -= len;
	}
	return share >= 1 ? d + "Z" : d;
}

const PRINTER_COLOR = { print: "#FF8A80", prepare: "#64B5F6", pause: "#FFD54F", done: "#4ADE9B", idle: "#4ADE9B", error: "#FF3B30", offline: "#78909C" };

/** Printer key: name, light, state, progress and time, with the progress running around the edge.
 *  d comes from describePrinter(); opts.time: "remaining" | "end" */
export function renderPrinter(d, label, opts = {}, style) {
	const S = useStyle(style);
	const own = { print: S.accentOn, prepare: S.accentOn, done: S.accentOff, idle: S.accentOff }[d.kind];
	const accent = own || PRINTER_COLOR[d.kind];
	const w = S.borderWidth, inset = w / 2 + 2;
	const ring = S.borderColor || accent;
	const x = Math.max(18, w + 11), right = W - x;
	const t = (y, size, weight, fill, s) => `<text x="${x}" y="${y}" font-family="${FONT}" font-weight="${weight}" font-size="${size}" ${fill}>${esc(s)}</text>`;
	let body = "";
	if (S.glow && !S.bgImage) body += `<defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}" stop-opacity="0.3"/><stop offset="1" stop-color="${accent}" stop-opacity="0.04"/></linearGradient></defs><rect width="${W}" height="${W}" fill="url(#p)"/>`;

	const r = Math.max(0, S.borderRadius + 6 - inset);
	const stroke = (share, o) => `<path d="${ringPath(inset, r, share)}" fill="none" stroke="${ring}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
	body += stroke(1, 0.2);
	if (d.progress > 0) body += stroke(d.progress / 100, 1);

	const name = labelLines(label).join(" ");
	const badgeIcon = d.alert ? [mdiAlert, "#FF3B30"] : d.light === "on" ? [mdiLightbulbOn, "#FFD54F"] : d.light === "off" ? [mdiLightbulbOffOutline, "#8d97a1"] : null;
	body += t(36, 17, 700, `fill="${accent}"`, fit(name, 17, right - x - (badgeIcon ? 26 : 0), true));
	if (badgeIcon) body += icon(badgeIcon[0], right - 21, 18, 23, badgeIcon[1]);

	const status = d.text.toLocaleUpperCase(locale());
	const ss = fitSize(status, 20, 12, right - x, true);
	body += t(60, ss, 700, `fill="${S.text}"`, fit(status, ss, right - x, true));
	if (d.progress != null) {
		const pct = `${Math.round(d.progress)}%`;
		body += t(96, fitSize(pct, Math.round(36 * S.valueScale), 16, right - x, true), 700, `fill="${S.text}"`, pct);
		const time = opts.time === "end" && d.end
			? "→ " + d.end.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" })
			: d.minutes != null ? formatMinutes(d.minutes) : "";
		if (time) body += t(121, fitSize(time, 19, 12, right - x - (opts.hasHold ? 10 : 0), true), 600, `fill="${S.text}" fill-opacity="0.82"`, time);
	} else body += icon(mdiPrinter3d, x - 3, 72, 50, accent, 0.9);
	if (opts.hasHold) body += `<circle cx="${right - 3}" cy="117" r="3.5" fill="#8d97a1"/>`;
	if (opts.disconnected) body += badge();
	return frame(accent, false, body, { ...S, border: "none", glow: false });
}

/** Filament colors, one row per AMS unit (from describeAms) */
export function renderAms(units) {
	const rows = units.slice(0, 4), h = Math.min(40, (W - 20 - (rows.length - 1) * 8) / rows.length);
	const top = (W - rows.length * h - (rows.length - 1) * 8) / 2;
	let body = "";
	rows.forEach((slots, r) => {
		const n = Math.min(4, slots.length), w = 25, x0 = (W - n * w - (n - 1) * 7) / 2, y = top + r * (h + 8);
		slots.slice(0, 4).forEach((s, i) => {
			const x = x0 + i * (w + 7);
			if (s.active) body += `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="9" fill="none" stroke="#4ADE9B" stroke-width="3"/>`;
			body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" ${s.empty ? `fill="none" stroke="#4a545e" stroke-width="2" stroke-dasharray="4 4"` : `fill="${s.color}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5"`}/>`;
		});
	});
	return frame("#ffffff", false, body);
}

/** Message key (not configured / not connected) */
export function renderMessage(iconPath, title, sub_, color = "#90A4AE") {
	const S = useStyle();
	let body = icon(iconPath, 48, 16, 48, color);
	const ts = fitSize(title, 19, 13, 136, true);
	body += `<text x="${W / 2}" y="98" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${ts}" fill="#e0e6ec">${esc(title)}</text>`;
	const ss = fitSize(sub_ || "", 15, 11, 136, false);
	if (sub_) body += `<text x="${W / 2}" y="122" text-anchor="middle" font-family="${FONT}" font-weight="500" font-size="${ss}" fill="#8d97a1">${esc(sub_)}</text>`;
	return frame(color, false, body, S);
}

/** Submenu control key: icon + label, optionally highlighted */
export function renderControl(iconPath, label, opts = {}, style) {
	const S = useStyle(style);
	const color = opts.color || "#cfd8dc";
	const active = !!opts.active;
	let body = "";
	if (opts.big) {
		const size = fitSize(opts.big, 40, 18, 132, true);
		body += `<text x="${W / 2}" y="${opts.sub ? 76 : 84}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${active ? "#ffffff" : "#dfe6ec"}" letter-spacing="-0.5">${esc(opts.big)}</text>`;
		if (opts.sub) body += `<text x="${W / 2}" y="100" text-anchor="middle" font-family="${FONT}" font-weight="500" font-size="15" fill="#8d97a1">${esc(fit(opts.sub, 15, 134))}</text>`;
	} else if (iconPath) {
		body += icon(iconPath, 44, 18, 56, active || opts.tint ? color : "#c3ccd4");
	}
	if (label) {
		const ls = fitSize(label, 19, 13, 136, true);
		body += `<text x="${W / 2}" y="124" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${ls}" fill="${active ? "#ffffff" : "#aeb8c2"}">${esc(label)}</text>`;
	}
	if (active) body += `<rect x="3" y="3" width="138" height="138" rx="14" fill="none" stroke="${color}" stroke-width="5"/>`;
	if (opts.swatch) body += `<rect x="0" y="0" width="${W}" height="${W}" fill="${opts.swatch}" fill-opacity="0.22"/>`;
	return frame(color, active, body, S);
}

export const renderBlank = () => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect x="-16" y="-16" width="${W + 32}" height="${W + 32}" fill="#0b0d10"/></svg>`;

function badge() {
	return `<circle cx="128" cy="16" r="9" fill="#EF5350"/><text x="128" y="21" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="14" fill="#fff">!</text>`;
}

/** Shift the whole key content (calibration for slightly misaligned displays) */
export function withOffset(svg, x = 0, y = 0) {
	if (!x && !y) return svg;
	const open = svg.indexOf(">", svg.indexOf("<svg")) + 1;
	const close = svg.lastIndexOf("</svg>");
	return svg.slice(0, open) + `<g transform="translate(${x} ${y})">` + svg.slice(open, close) + "</g>" + svg.slice(close);
}

export const toDataUrl = (svg) => "data:image/svg+xml;charset=utf8," + encodeURIComponent(svg);
