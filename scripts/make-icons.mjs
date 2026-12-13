import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const teal = "#22D3C7";
const mid = "#2FDBA4";
const green = "#3FE07A";

function point(cx, cy, r, deg) {
  const t = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
}

function arrowGeometry() {
  const cx = 256;
  const cy = 256;
  const r = 150;
  const tail = 62;
  const head = 28;
  const [sx, sy] = point(cx, cy, r, tail);
  const [ex, ey] = point(cx, cy, r, head);
  const arc = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 1 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;

  const t = (head * Math.PI) / 180;
  const dx = -Math.sin(t);
  const dy = Math.cos(t);
  const px = -dy;
  const py = dx;
  const tipX = ex + dx * 54;
  const tipY = ey + dy * 54;
  const back = 2;
  const wing = 30;
  const b1x = ex - dx * back + px * wing;
  const b1y = ey - dy * back + py * wing;
  const b2x = ex - dx * back - px * wing;
  const b2y = ey - dy * back - py * wing;
  const headPath = `M ${tipX.toFixed(2)} ${tipY.toFixed(2)} L ${b1x.toFixed(2)} ${b1y.toFixed(2)} L ${b2x.toFixed(2)} ${b2y.toFixed(2)} Z`;
  return { arc, headPath };
}

function glyph() {
  const { arc, headPath } = arrowGeometry();
  return `
  <g fill="none" stroke="#fff" stroke-width="36" stroke-linecap="round">
    <path d="${arc}"/>
  </g>
  <path fill="#fff" d="${headPath}"/>
  <g fill="#fff">
    <circle cx="256" cy="186" r="13"/>
    <rect x="249" y="196" width="14" height="14" rx="4"/>
    <path d="M214 236c0-28 18-46 42-46s42 18 42 46c22 16 36 46 38 72 2 14-8 24-24 24H200c-16 0-26-10-24-24 2-26 16-56 38-72z"/>
    <circle cx="256" cy="332" r="12"/>
  </g>`;
}

function svg({ rounded }) {
  const radius = rounded ? 118 : 0;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${teal}"/>
      <stop offset="46%" stop-color="${mid}"/>
      <stop offset="100%" stop-color="${green}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#g)"/>
  ${glyph()}
</svg>`;
}

async function raster(svgText, width, file) {
  const resvg = new Resvg(svgText, {
    fitTo: { mode: "width", value: width },
    background: "rgba(0,0,0,0)",
  });
  await writeFile(file, resvg.render().asPng());
}

const root = path.resolve(import.meta.dirname, "..");
const icons = path.join(root, "public", "icons");
const app = path.join(root, "app");
await mkdir(icons, { recursive: true });

const rounded = svg({ rounded: true });
const bleed = svg({ rounded: false });
await writeFile(path.join(icons, "icon.svg"), rounded);
await writeFile(path.join(icons, "icon-maskable.svg"), bleed);
await raster(rounded, 512, path.join(icons, "icon-512.png"));
await raster(rounded, 192, path.join(icons, "icon-192.png"));
await raster(rounded, 32, path.join(icons, "favicon-32.png"));
await raster(rounded, 512, path.join(app, "icon.png"));
await raster(bleed, 512, path.join(icons, "icon-maskable-512.png"));
await raster(bleed, 180, path.join(icons, "apple-touch-icon.png"));
await raster(bleed, 180, path.join(app, "apple-icon.png"));
console.log("icons written");
