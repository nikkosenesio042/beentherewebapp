// Generates portrait SAMPLE placeholder photos (900x1600 SVG) for the fixture cafes.
// Run: node scripts/make-sample-photos.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { sampleSeeds, SAMPLE_PHOTOS_PER_CAFE } from "../lib/fixtures.ts";

const palettes = [
  ["#036147", "#FF6000"], ["#722000", "#FFA794"], ["#1B1B1B", "#00AD7C"],
  ["#A73300", "#FFEEEE"], ["#003E2A", "#FF8767"],
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
mkdirSync("public/sample", { recursive: true });
for (const seed of sampleSeeds) {
  for (let i = 0; i < SAMPLE_PHOTOS_PER_CAFE; i++) {
    const [a, b] = palettes[(i + seed.slug.length) % palettes.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600" viewBox="0 0 900 1600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="900" height="1600" fill="url(#g)"/>
<circle cx="450" cy="640" r="${150 + i * 30}" fill="#ffffff" fill-opacity="0.18"/>
<text x="450" y="820" font-family="sans-serif" font-size="72" font-weight="700" fill="#ffffff" text-anchor="middle">${esc(seed.name)}</text>
<text x="450" y="900" font-family="sans-serif" font-size="40" fill="#ffffff" fill-opacity="0.85" text-anchor="middle">SAMPLE photo ${i + 1} of ${SAMPLE_PHOTOS_PER_CAFE}</text>
</svg>
`;
    writeFileSync(`public/sample/${seed.slug}-${i + 1}.svg`, svg);
  }
}
console.log(`wrote ${sampleSeeds.length * SAMPLE_PHOTOS_PER_CAFE} sample photos`);
