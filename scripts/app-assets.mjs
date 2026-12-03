// Génère les images sources de l'app (icônes, écran de démarrage) à partir de assets/logo.svg.
// Usage : node scripts/app-assets.mjs && npx capacitor-assets generate --android
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync('assets/logo.svg', 'utf8');
const start = svg.indexOf('<rect width="1024"');
const glowAt = svg.indexOf('<circle cx="512" cy="512" r="330"');
const defs = svg.slice(0, start);
const background = svg.slice(start, glowAt); // ciel + étoiles
const foreground = svg.slice(glowAt, svg.lastIndexOf('</svg>')); // planète, anneau, satellite

const wrap = (body, scale = 1) =>
	Buffer.from(`${defs}<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${body}</g></svg>`);

await sharp(Buffer.from(svg)).resize(1024, 1024).png().toFile('assets/icon-only.png');
await sharp(wrap(background)).resize(1024, 1024).png().toFile('assets/icon-background.png');
// Icône adaptative : le dessin doit tenir dans le cercle central (66 %).
await sharp(wrap(foreground, 0.7)).resize(1024, 1024).png().toFile('assets/icon-foreground.png');
// Écran de démarrage : fond bleu nuit, logo au centre.
const logo = await sharp(wrap(foreground, 0.9)).resize(900, 900).png().toBuffer();
for (const name of ['splash.png', 'splash-dark.png']) {
	await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#0a1230' } })
		.composite([{ input: logo, gravity: 'center' }]).png().toFile(`assets/${name}`);
}
// Icône du site (PWA) assortie à l'app.
writeFileSync('static/icon.svg', svg);
console.log('Images générées dans assets/');
