'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const site = path.join(root, 'docs');
const catalogPath = path.join(site, 'catalogo.js');
const portablePath = path.join(root, 'portafolio.html');
const prefix = 'window.catalogo = ';

function read(name) {
  return fs.readFileSync(path.join(site, name), 'utf8');
}

function catalog() {
  const source = read('catalogo.js').trim();
  if (!source.startsWith(prefix) || !source.endsWith(';')) {
    throw new Error('El archivo de proyectos tiene un formato desconocido.');
  }
  return JSON.parse(source.slice(prefix.length, -1));
}

function dataUri(name) {
  const mime = { '.woff2': 'font/woff2', '.webp': 'image/webp', '.js': 'text/javascript' };
  const bytes = fs.readFileSync(path.join(site, name));
  return 'data:' + mime[path.extname(name)] + ';base64,' + bytes.toString('base64');
}

function portable(source) {
  const scripts = [];
  const html = read('index.html')
    .replace('<script src="entrada.js"></script>', () => '<script>' + read('entrada.js') + '</script>')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, css) => '<style>' + read(css) + '</style>')
    .replace(/url\((?:["'])?((?:arte|tipos)\/[^)'"]+)["']?\)/g, (_, name) => 'url(' + dataUri(name) + ')')
    .replace(/(src|href)="(arte\/[^"]+)"/g, (_, attr, name) => attr + '="' + dataUri(name) + '"')
    .replace(/<script (defer|type="module") src="([^"]+)"><\/script>/g, (_, type, name) => {
      let code = name === 'catalogo.js' ? source : read(name);
      // The file:// edition imports the same animation from embedded modules.
      if (name === 'assets/moments/moments.js') {
        code = read('movimiento.js');
        code = code.replace(/from '\.\/(assets\/[^']+)'/g, (_, file) => "from '" + dataUri(file) + "'");
      }
      const tag = type === 'defer' ? '<script>' : '<script type="module">';
      scripts.push(tag + code.replace(/<\/script/gi, '<\\/script') + '</script>');
      return '';
    });
  return html.replace('</body>', () => scripts.join('\n') + '\n</body>');
}

// Prepare both outputs before changing either. The catalog is the source of truth.
function save(data) {
  const source = prefix + JSON.stringify(data, null, 2).replace(/</g, '\\u003c') + ';\n';
  const standalone = portable(source);
  const temporary = path.join(root, '.sarued-' + randomUUID());
  fs.mkdirSync(temporary);
  const nextPage = path.join(temporary, 'page');
  const nextCatalog = path.join(temporary, 'data');
  try {
    fs.writeFileSync(nextPage, standalone);
    fs.writeFileSync(nextCatalog, source);
    const before = fs.readFileSync(portablePath);
    fs.renameSync(nextPage, portablePath);
    try {
      fs.renameSync(nextCatalog, catalogPath);
    } catch (error) {
      fs.writeFileSync(nextPage, before);
      fs.renameSync(nextPage, portablePath);
      throw error;
    }
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

if (require.main === module) save(catalog());
module.exports = { site, catalog, save };
