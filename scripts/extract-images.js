// One-off: extract base64 data URIs in index.html to real files under images/,
// replacing each with a relative path. Run once, then delete if unneeded.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HTML_PATH = path.join(ROOT, 'index.html');

// Order these appear in the raw file (verified by inspection):
// 1 intro logo, 2 header logo, 3 banner, 4 servicio-cableado,
// 5-9 proyectos slides, 10 footer logo, 11-19 productos (in object order).
const names = [
  'images/logo.png',
  'images/logo.png',
  'images/banner-hero.jpg',
  'images/servicio-cableado.jpg',
  'images/proyectos/1.jpg',
  'images/proyectos/2.jpg',
  'images/proyectos/3.jpg',
  'images/proyectos/4.jpg',
  'images/proyectos/5.jpg',
  'images/logo.png',
  'images/productos/kitconsorcio.jpg',
  'images/productos/alarma-comodato.jpg',
  'images/productos/imou.jpg',
  'images/productos/newvision.jpg',
  'images/productos/hilook.jpg',
  'images/productos/alarma-comodato.jpg', // dsc: identical photo, reuse
  'images/productos/accesocomodato.jpg',
  'images/productos/portero.jpg',
  'images/productos/dahuaxvr.jpg',
];

let html = fs.readFileSync(HTML_PATH, 'utf8');
const re = /data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=]+)/g;

let i = 0;
const written = new Set();
html = html.replace(re, (match) => {
  const name = names[i];
  if (!name) throw new Error(`No name mapped for image #${i + 1}`);
  i++;
  const dest = path.join(ROOT, name);
  if (!written.has(name)) {
    const b64 = match.slice(match.indexOf(',') + 1);
    fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
    written.add(name);
  }
  return name;
});

if (i !== names.length) {
  throw new Error(`Expected ${names.length} images, found ${i}`);
}

fs.writeFileSync(HTML_PATH, html);
console.log(`Replaced ${i} embedded images, wrote ${written.size} files.`);
