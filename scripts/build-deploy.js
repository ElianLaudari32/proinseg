// Arma la carpeta dist/ lista para deploy: copia el HTML elegido + css/ + js/ + images/ +
// backend/ (PHP) + login.html, para no tener que acordarse de subir cada
// cosa por separado. NO copia schema.sql/seed.sql (eso se corre una sola
// vez a mano contra la base de DonWeb, no va al hosting público).
// Uso: node scripts/build-deploy.js [index.html|index-bento.html]
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const htmlFile = process.argv[2] || 'index.html';

if (!fs.existsSync(path.join(ROOT, htmlFile))) {
  console.error(`No existe ${htmlFile}`);
  process.exit(1);
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST);
fs.cpSync(path.join(ROOT, htmlFile), path.join(DIST, 'index.html'));
fs.cpSync(path.join(ROOT, 'images'), path.join(DIST, 'images'), { recursive: true });
fs.cpSync(path.join(ROOT, 'css'), path.join(DIST, 'css'), { recursive: true });
fs.cpSync(path.join(ROOT, 'js'), path.join(DIST, 'js'), { recursive: true });
fs.cpSync(path.join(ROOT, 'login.html'), path.join(DIST, 'login.html'));
fs.cpSync(path.join(ROOT, 'backend'), path.join(DIST, 'backend'), {
  recursive: true,
  filter: (src) => !src.endsWith('.sql'),
});

console.log(`dist/ listo con ${htmlFile} -> index.html + css/ + js/ + images/ + login.html + backend/`);
