// 1-bit drawings: the museum floor plan and the escape route.
//
// Chapter 03 encrypts both with the same pad page (the two-time pad) and chapter 04 reuses the floor
// plan for the ECB "penguin". A bitmap is one byte per pixel (0 = paper, 1 = ink); toBytes packs it
// 8 pixels per byte, row by row, most significant bit first, which is what gets encrypted.
import { padPage } from "./plan-line";
import { xor } from "./otp";

export type Bitmap = { width: number; height: number; bits: Uint8Array };

export const blank = (width: number, height: number): Bitmap => ({ width, height, bits: new Uint8Array(width * height) });

export const get = (bm: Bitmap, x: number, y: number) => bm.bits[y * bm.width + x];

// Pixels outside the bitmap are ignored, so shapes can run off the edge
export const set = (bm: Bitmap, x: number, y: number, v = 1) => {
    if (x < 0 || y < 0 || x >= bm.width || y >= bm.height) return;
    bm.bits[y * bm.width + x] = v;
};

export const fillRect = (bm: Bitmap, x: number, y: number, w: number, h: number, v = 1) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(bm, i, j, v);
};

// Outline of a w × h box, walls t pixels thick (drawn inwards)
export const rect = (bm: Bitmap, x: number, y: number, w: number, h: number, t = 1) => {
    fillRect(bm, x, y, w, t);
    fillRect(bm, x, y + h - t, w, t);
    fillRect(bm, x, y, t, h);
    fillRect(bm, x + w - t, y, t, h);
};

// Bresenham line, with a square brush t pixels wide
export const line = (bm: Bitmap, x0: number, y0: number, x1: number, y1: number, t = 1) => {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
        fillRect(bm, x0 - Math.floor((t - 1) / 2), y0 - Math.floor((t - 1) / 2), t, t);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
    }
};

// Ring of radius r around (cx, cy), t pixels thick
export const ring = (bm: Bitmap, cx: number, cy: number, r: number, t = 1) => {
    for (let y = cy - r - t; y <= cy + r + t; y++) {
        for (let x = cx - r - t; x <= cx + r + t; x++) {
            const d = Math.hypot(x - cx, y - cy);
            if (d >= r - t / 2 && d < r + t / 2) set(bm, x, y);
        }
    }
};

export const count = (bm: Bitmap) => bm.bits.reduce((n, b) => n + b, 0);

// Pack 8 pixels per byte, most significant bit first. Width must be a multiple of 8.
export const toBytes = (bm: Bitmap) => {
    if (bm.width % 8) throw new Error("toBytes: width must be a multiple of 8");
    const out = new Uint8Array(bm.bits.length / 8);
    for (let i = 0; i < bm.bits.length; i++) if (bm.bits[i]) out[i >> 3] |= 0x80 >> (i & 7);
    return out;
};

export const fromBytes = (bytes: Uint8Array, width: number, height: number): Bitmap => {
    const bm = blank(width, height);
    for (let i = 0; i < bm.bits.length; i++) bm.bits[i] = (bytes[i >> 3] >> (7 - (i & 7))) & 1;
    return bm;
};

// Encrypt a drawing with a pad page: XOR its packed bytes, unpack the result
export const xorBitmap = (bm: Bitmap, pad: Uint8Array) => fromBytes(xor(toBytes(bm), pad), bm.width, bm.height);
export const xorBitmaps = (a: Bitmap, b: Bitmap) => fromBytes(xor(toBytes(a), toBytes(b)), a.width, a.height);

export const BLUEPRINT_W = 128;
export const BLUEPRINT_H = 80;
export const blueprintBytes = (BLUEPRINT_W * BLUEPRINT_H) / 8;

// The Halvorsen Museum, ground floor: three galleries along the north wall (Gallery 9 holds the
// painting), a corridor, then the lobby, the loading bay and the vault.
export const floorPlan = () => {
    const bm = blank(BLUEPRINT_W, BLUEPRINT_H);
    // Outer walls, with the front entrance and the loading bay doors cut out of the south wall
    rect(bm, 4, 4, 120, 72, 2);
    fillRect(bm, 20, 74, 12, 2, 0);
    fillRect(bm, 60, 74, 20, 2, 0);

    // Corridor between the galleries and the service rooms
    fillRect(bm, 4, 36, 120, 1);
    fillRect(bm, 4, 46, 120, 1);

    // Galleries 7, 8, 9 and their doors onto the corridor
    fillRect(bm, 44, 4, 1, 33);
    fillRect(bm, 84, 4, 1, 33);
    for (const x of [18, 58, 98]) fillRect(bm, x, 36, 10, 1, 0);

    // Gallery 7: benches. Gallery 8: columns. Gallery 9: The Lantern Bearer on the north wall.
    fillRect(bm, 14, 18, 18, 2);
    fillRect(bm, 14, 24, 18, 2);
    for (const x of [54, 64, 74]) for (const y of [14, 26]) fillRect(bm, x, y, 3, 3);
    rect(bm, 96, 7, 16, 10, 1);
    fillRect(bm, 99, 10, 10, 4);

    // Service rooms: lobby (with stairs), loading bay, vault anteroom, and their doors
    fillRect(bm, 46, 46, 1, 30);
    fillRect(bm, 88, 46, 1, 30);
    for (const x of [22, 62, 102]) fillRect(bm, x, 46, 8, 1, 0);
    for (let i = 0; i < 6; i++) fillRect(bm, 8, 52 + i * 3, 12, 1);

    // Loading bay: two dashed parking lines
    for (let y = 52; y < 72; y += 4) { fillRect(bm, 58, y, 1, 2); fillRect(bm, 80, y, 1, 2); }

    // The vault: thick walls inside the anteroom, door on the west side
    rect(bm, 98, 52, 20, 18, 3);
    fillRect(bm, 98, 58, 3, 6, 0);
    line(bm, 103, 57, 112, 64);
    line(bm, 112, 57, 103, 64);
    return bm;
};

// The Driver's route: out of the loading bay, north through the old town, onto the ring road
export const escapeRoute = () => {
    const bm = blank(BLUEPRINT_W, BLUEPRINT_H);
    // Ring road around the town
    ring(bm, 64, 40, 34, 3);

    // A few town streets, dotted
    for (let x = 34; x < 96; x += 3) { set(bm, x, 28); set(bm, x, 54); }
    for (let y = 12; y < 70; y += 3) { set(bm, 44, y); set(bm, 86, y); }

    // The museum, a small block south of centre, and the route north from it
    fillRect(bm, 56, 56, 16, 10);
    fillRect(bm, 59, 58, 10, 6, 0);
    line(bm, 64, 55, 64, 32, 3);
    line(bm, 64, 32, 74, 22, 3);
    line(bm, 74, 22, 74, 9, 3);
    // Arrowhead where the route joins the ring road
    line(bm, 74, 8, 68, 14, 2);
    line(bm, 74, 8, 80, 14, 2);

    // North marker: a letter N
    line(bm, 112, 6, 112, 16, 2);
    line(bm, 112, 6, 119, 16, 2);
    line(bm, 119, 6, 119, 16, 2);
    return bm;
};

// The two-time pad: both drawings encrypted with the same page
export const blueprintPage = () => padPage(blueprintBytes);
