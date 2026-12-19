'use strict';

const express = require('express');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { catalog, save, site } = require('./archivos');

const port = 4176;
const host = '127.0.0.1:' + port;
const origin = 'http://' + host;
const app = express();

function revision(data) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

function field(value, limit, required = false) {
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) {
    throw new Error('Revisa los campos obligatorios y la longitud del texto.');
  }
  return value.trim();
}

function link(value) {
  const raw = field(value, 1500);
  if (!raw) return '';
  let url;
  try { url = new URL(raw); } catch { /* Show the same message for malformed links. */ }
  if (!url || url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Usa enlaces públicos completos que comiencen con https://');
  }
  return url.href;
}

function validate(data) {
  if (!Array.isArray(data?.projects) || data.projects.length > 100) {
    throw new Error('El catálogo admite hasta 100 proyectos.');
  }
  const ids = new Set();
  const projects = data.projects.map(item => {
    const id = field(item?.id, 48, true);
    if (ids.has(id) || !/^[a-z0-9-]+$/.test(id)) throw new Error('Identificador de proyecto no válido.');
    ids.add(id);
    if (!['wallet', 'school', 'studio', 'sky'].includes(item.cover)) throw new Error('Elige una portada.');
    return {
      id, title: field(item.title, 60, true), status: field(item.status, 32, true),
      description: field(item.description, 300, true), cover: item.cover,
      image: link(item.image), repo: link(item.repo), url: link(item.url),
      download: link(item.download), format: field(item.format, 55, Boolean(item.download)),
      progress: field(item.progress, 440), next: field(item.next, 300)
    };
  });
  const featured = field(data.featured, 48);
  if (projects.length ? !ids.has(featured) : featured) throw new Error('Elige el proyecto en marcha.');
  return { donation: link(data.donation), featured, projects };
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== origin)) {
    return res.sendStatus(403);
  }
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data: https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
  next();
});

app.get('/api/catalogo', (req, res) => {
  const data = catalog();
  res.json({ data, revision: revision(data) });
});

app.put('/api/catalogo', express.json({ limit: '1mb' }), (req, res) => {
  if (req.headers.origin !== origin || !req.is('application/json')) return res.sendStatus(403);
  if (req.body?.revision !== revision(catalog())) {
    return res.status(409).json({ error: 'Otra ventana guardó cambios. Copia tus ediciones antes de recargar.' });
  }
  let data;
  try {
    data = validate(req.body.data);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  save(data);
  res.json({ data, revision: revision(data) });
});

app.use('/editor', express.static(path.join(__dirname, 'app')));
app.use(express.static(site));
app.use((error, req, res, next) => {
  console.error(error.message);
  res.status(error.status || 500).json({ error: 'No se pudo acceder al catálogo. Revisa los archivos del portafolio.' });
});

if (require.main === module) {
  function ready() {
    const url = origin + '/editor/';
    console.log('Editor de SARUED en ' + url);
    if (process.argv.includes('--abrir') && process.platform === 'win32') {
      require('node:child_process').execFile('explorer.exe', [url], { windowsHide: true });
    }
  }
  app.listen(port, '127.0.0.1', ready).on('error', async error => {
    if (error.code === 'EADDRINUSE') {
      const response = await fetch(origin + '/api/catalogo').catch(() => null);
      if (response?.ok && (await response.json().catch(() => null))?.revision) return ready();
    }
    console.error('No se pudo iniciar el editor local.', error.message);
    process.exitCode = 1;
  });
}
module.exports = app;
