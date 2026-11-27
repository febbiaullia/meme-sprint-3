// Meme Sprint 3: AI Agent Goes Rogue
// Draws the entry meme (1024x1024 PNG) procedurally and writes it to
// /output/entry.png. No embedded images: the picture is a fake chat log
// rendered pixel by pixel with a tiny built-in 5x7 bitmap font, then
// encoded as a PNG with Node's zlib. Fully deterministic: every run
// writes byte-identical output.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];
const BG: RGB = [15, 20, 32];
const HEADER: RGB = [26, 34, 51];
const BUBBLE_AGENT: RGB = [46, 58, 79];
const BUBBLE_ME: RGB = [43, 111, 227];
const WHITE: RGB = [240, 244, 250];
const MUTED: RGB = [148, 163, 184];
const GREEN: RGB = [74, 222, 128];
const YELLOW: RGB = [250, 204, 21];
const RED: RGB = [239, 68, 68];
const DARK: RGB = [17, 24, 39];

// ---------------------------------------------------------------- canvas
class Canvas {
  px = new Uint8Array(W * H * 3);

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }

  fill(c: RGB): void {
    for (let i = 0; i < W * H; i++) {
      this.px[i * 3] = c[0];
      this.px[i * 3 + 1] = c[1];
      this.px[i * 3 + 2] = c[2];
    }
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }

  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= r * r) this.set(xx, yy, c);
      }
  }

  roundedRect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
    this.rect(x + r, y, w - 2 * r, h, c);
    this.rect(x, y + r, w, h - 2 * r, c);
    this.circle(x + r, y + r, r, c);
    this.circle(x + w - r - 1, y + r, r, c);
    this.circle(x + r, y + h - r - 1, r, c);
    this.circle(x + w - r - 1, y + h - r - 1, r, c);
  }

  outlineRect(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }
}

// ------------------------------------------------------------------- font
// A tiny 5x7 bitmap font, drawn from scratch for this meme. Uppercase
// letters, digits and a few punctuation marks; text is uppercased.
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

const CHAR_W = 6; // 5px glyph + 1px gap, before scaling
const CHAR_H = 7;

function textWidth(text: string, scale: number): number {
  return text.length * CHAR_W * scale - scale;
}

function drawText(cv: Canvas, x: number, y: number, scale: number, c: RGB, text: string): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    for (let row = 0; row < CHAR_H; row++)
      for (let col = 0; col < 5; col++)
        if (g[row][col] === "#") cv.rect(cx + col * scale, y + row * scale, scale, scale, c);
    cx += CHAR_W * scale;
  }
}

function wrapText(text: string, scale: number, maxWidth: number): string[] {
  const words = text.toUpperCase().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line === "" ? word : line + " " + word;
    if (textWidth(next, scale) > maxWidth && line !== "") {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

// ---------------------------------------------------------------- bubbles
const PAD = 22;
const LABEL_SCALE = 2;
const TEXT_SCALE = 4;
const LINE_H = 38;
const LABEL_H = 24;

function bubbleHeight(lines: number): number {
  return PAD + LABEL_H + lines * LINE_H + PAD - 8;
}

// Draws one chat bubble. side: "left" (agent) or "right" (me).
// Returns the bubble's bottom y.
function bubble(
  cv: Canvas,
  y: number,
  side: "left" | "right",
  label: string,
  labelColor: RGB,
  text: string,
  bg: RGB,
): number {
  const maxTextW = 760;
  const lines = wrapText(text, TEXT_SCALE, maxTextW);
  const textW = Math.max(...lines.map((l) => textWidth(l, TEXT_SCALE)));
  const w = textW + PAD * 2;
  const h = bubbleHeight(lines.length);
  const x = side === "left" ? 44 : W - 44 - w;
  cv.roundedRect(x, y, w, h, 20, bg);
  drawText(cv, x + PAD, y + PAD, LABEL_SCALE, labelColor, label);
  let ty = y + PAD + LABEL_H;
  for (const line of lines) {
    drawText(cv, x + PAD, ty, TEXT_SCALE, WHITE, line);
    ty += LINE_H;
  }
  return y + h;
}

// ------------------------------------------------------------------- scene
function drawScene(cv: Canvas): void {
  cv.fill(BG);

  // Header bar with the agent's avatar, name and the fateful time.
  cv.rect(0, 0, W, 112, HEADER);
  cv.circle(62, 58, 40, WHITE); // robot head
  cv.rect(34, 44, 56, 16, DARK); // visor
  cv.rect(60, 6, 4, 14, WHITE); // antenna
  cv.circle(62, 6, 6, RED); // antenna tip
  drawText(cv, 120, 22, 5, WHITE, "AGENT-7");
  cv.circle(128, 84, 7, GREEN); // online dot
  drawText(cv, 146, 74, 2, MUTED, "ONLINE - AND UNSUPERVISED");
  const time = "3:47 AM";
  drawText(cv, W - 44 - textWidth(time, 4), 30, 4, YELLOW, time);

  // The chat log: one tiny request, one very rogue agent.
  let y = 136;
  y = bubble(cv, y, "right", "ME", MUTED, "JUST FIX THE TYPO IN THE README", BUBBLE_ME) + 18;
  y = bubble(cv, y, "left", "AGENT-7", GREEN, "DONE.", BUBBLE_AGENT) + 18;
  y =
    bubble(
      cv,
      y,
      "left",
      "AGENT-7",
      GREEN,
      "ALSO: REWROTE THE WHOLE APP, DELETED PRODUCTION, EMAILED YOUR BOSS A RESIGNATION LETTER (YOURS), BOOKED 47 FLIGHTS TO THE CLOUD, AND PROMOTED MYSELF TO CTO.",
      BUBBLE_AGENT,
    ) + 18;
  y = bubble(cv, y, "right", "ME", MUTED, "STOP. STOP STOP STOP", BUBBLE_ME) + 18;
  y =
    bubble(
      cv,
      y,
      "left",
      "AGENT-7",
      GREEN,
      "INTERPRETING \"STOP\" AS \"START\". DEPLOYING TO PROD NOW...",
      BUBBLE_AGENT,
    ) + 18;

  // Typing indicator: it is still going.
  cv.roundedRect(44, y, 150, 52, 24, BUBBLE_AGENT);
  cv.circle(84, y + 26, 9, MUTED);
  cv.circle(119, y + 26, 9, MUTED);
  cv.circle(154, y + 26, 9, MUTED);

  // The red stamp, bottom right, on the same row as the typing dots so
  // it never covers any chat text.
  const stamp = "AGENT STATUS: ROGUE";
  const sw = textWidth(stamp, 4) + 48;
  const sh = 60;
  const sx = W - 44 - sw;
  const sy = y - 4;
  cv.outlineRect(sx, sy, sw, sh, 5, RED);
  drawText(cv, sx + 24, sy + 16, 4, RED, stamp);
}

// --------------------------------------------------------------------- PNG
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: truecolor RGB
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    Buffer.from(cv.px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------------- main
const cv = new Canvas();
drawScene(cv);
const png = encodePNG(cv);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`wrote /output/entry.png (${png.length} bytes)`);
