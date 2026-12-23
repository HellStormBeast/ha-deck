// Camera picture across the whole Stream Deck: fetches still images from Home Assistant
// and cuts them into one tile per key.
import { crc32, deflateSync } from "node:zlib";
import jpeg from "jpeg-js";
import { HAClient } from "./ha.js";
import { T, tr } from "./i18n.js";

/** Space between two key displays relative to the size of a display. Hidden by the housing, so the picture runs on behind it. */
const GAP = 0.32;
const TILE = { 8: 96, 5: 108 };

/** Current picture of a camera (or image) entity as { width, height, data: RGBA } */
export async function fetchPicture(ha, entity) {
	const base = HAClient.wsUrl(ha.url).replace(/^ws/, "http").replace(/\/api\/websocket$/, "");
	const kind = entity.startsWith("image.") ? "image_proxy" : "camera_proxy";
	let res;
	try {
		res = await fetch(`${base}/api/${kind}/${entity}?width=960&height=540`, { headers: { Authorization: `Bearer ${ha.token}` }, signal: AbortSignal.timeout(12000) });
	} catch {
		throw new Error(T("Kein Bild"));
	}
	if (!res.ok) throw new Error(tr(`Fehler ${res.status}`, `Error ${res.status}`));
	const buf = Buffer.from(await res.arrayBuffer());
	if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error(T("Kein JPEG-Bild"));
	return jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 256 });
}

// Small PNG writer: zlib is native and many times faster than encoding JPEG in JavaScript
function chunk(type, data) {
	const b = Buffer.alloc(data.length + 12);
	b.writeUInt32BE(data.length, 0);
	b.write(type, 4, "latin1");
	data.copy(b, 8);
	b.writeUInt32BE(crc32(b.subarray(4, data.length + 8)), data.length + 8);
	return b;
}
function png(rows, size) {
	const head = Buffer.alloc(13);
	head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4);
	head[8] = 8; head[9] = 2; // 8 bit RGB
	return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(rows, { level: 1 })), chunk("IEND", Buffer.alloc(0))]);
}

/** Cut a picture into cols × rows PNG data URLs (row by row). Fills the area, the overhang is cropped evenly. */
export function cutTiles(img, cols, rows, size = 96) {
	const unitsX = cols + (cols - 1) * GAP, unitsY = rows + (rows - 1) * GAP;
	const unit = Math.min(img.width / unitsX, img.height / unitsY); // source pixels per key display
	const x0 = (img.width - unit * unitsX) / 2, y0 = (img.height - unit * unitsY) / 2, step = unit / size;
	const src = img.data, out = [];
	const edges = (from, max) => Array.from({ length: size }, (_, i) => {
		const a = Math.min(max - 1, Math.max(0, Math.floor(from + i * step)));
		return [a, Math.min(max, Math.max(a + 1, Math.floor(from + (i + 1) * step)))];
	});
	for (let r = 0; r < rows; r++) {
		const ys = edges(y0 + r * (1 + GAP) * unit, img.height);
		for (let c = 0; c < cols; c++) {
			const xs = edges(x0 + c * (1 + GAP) * unit, img.width);
			const data = Buffer.alloc(size * (size * 3 + 1)); // RGB rows, each starting with filter type 0
			let o = 0;
			for (const [ya, yb] of ys) {
				o++;
				for (const [xa, xb] of xs) {
					let R = 0, G = 0, B = 0;
					for (let y = ya; y < yb; y++) for (let i = (y * img.width + xa) * 4, end = i + (xb - xa) * 4; i < end; i += 4) { R += src[i]; G += src[i + 1]; B += src[i + 2]; }
					const n = (yb - ya) * (xb - xa);
					data[o] = R / n; data[o + 1] = G / n; data[o + 2] = B / n; o += 3;
				}
			}
			out.push("data:image/png;base64," + png(data, size).toString("base64"));
		}
	}
	return out;
}
export const tileSize = (columns) => TILE[columns] || 96;
