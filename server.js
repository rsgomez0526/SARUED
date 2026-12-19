'use strict';

require('dotenv').config();

const path = require('node:path');
const fs = require('node:fs/promises');
const express = require('express');
const Stripe = require('stripe');

const rootDir = __dirname;
const publicDir = path.join(rootDir, 'public');
const siteDir = path.join(rootDir, 'docs');

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const port = parsePositiveInteger(process.env.PORT, 3000);
const appUrl = (process.env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, '');
const currency = (process.env.CURRENCY || 'usd').trim().toLowerCase();

if (!/^[a-z]{3}$/.test(currency)) {
  throw new Error('CURRENCY debe ser un código de moneda ISO de tres letras, por ejemplo: usd');
}

const donationMinAmount = parsePositiveNumber(process.env.DONATION_MIN_AMOUNT, 1);
const donationMaxAmount = parsePositiveNumber(process.env.DONATION_MAX_AMOUNT, 1000);

if (donationMaxAmount < donationMinAmount) {
  throw new Error('DONATION_MAX_AMOUNT debe ser mayor o igual que DONATION_MIN_AMOUNT');
}

const stripeSecretKey = process.env.STRIPE_SECRET_KEY || '';
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

// Monedas que Stripe representa sin unidades menores.
const ZERO_DECIMAL_CURRENCIES = new Set([
  'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg',
  'rwf', 'vnd', 'vuv', 'xaf', 'xof', 'xpf',
]);

// Monedas sin fracciones cuya API conserva dos dígitos finales 00 por compatibilidad.
const WHOLE_UNIT_CURRENCIES_WITH_CENTS_API = new Set(['isk', 'ugx']);

function amountToSmallestUnit(amount, currencyCode) {
  const factor = ZERO_DECIMAL_CURRENCIES.has(currencyCode) ? 1 : 100;
  return Math.round(amount * factor);
}

function allowsFractionalAmount(currencyCode) {
  return !ZERO_DECIMAL_CURRENCIES.has(currencyCode) &&
    !WHOLE_UNIT_CURRENCIES_WITH_CENTS_API.has(currencyCode);
}

function isInsideDirectory(parent, child) {
  const relative = path.relative(parent, child);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function checkoutError(res, err, message) {
  console.error(message, err);
  return res.status(502).json({ error: message });
}

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "img-src 'self' data: https:",
      "style-src 'self'",
      "script-src 'self'",
      "connect-src 'self'",
      "form-action 'self' https://checkout.stripe.com",
    ].join('; '),
  );
  next();
});

// Stripe requiere el cuerpo sin procesar para validar la firma del webhook.
// Esta ruta debe registrarse antes de express.json().
app.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  if (!stripe) {
    return res.status(503).send('Stripe no está configurado: falta STRIPE_SECRET_KEY.');
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
  if (!webhookSecret) {
    return res.status(503).send('Falta configurar STRIPE_WEBHOOK_SECRET.');
  }

  const signature = req.headers['stripe-signature'];
  if (typeof signature !== 'string') {
    return res.status(400).send('Falta la cabecera stripe-signature.');
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (err) {
    console.error('No se pudo validar la firma del webhook de Stripe.', err);
    return res.status(400).send('Firma de webhook no válida.');
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object;
      const paymentType = session.metadata ? session.metadata.type : undefined;
      const paid = session.payment_status === 'paid';

      if (paid && paymentType === 'donation') {
        // Esqueleto: registra la donación en tu base de datos o contabilidad.
      }

      if (paid && paymentType === 'installer') {
        // Esqueleto: registra la compra, emite una licencia o crea un acceso.
      }
      break;
    }

    case 'checkout.session.async_payment_failed':
      // Esqueleto: avisa al cliente o revisa el motivo del pago fallido.
      break;

    case 'checkout.session.expired':
      // Esqueleto: caduca reservas o intentos pendientes.
      break;

    default:
      // Evento recibido y verificado, sin acción necesaria.
      break;
  }

  return res.json({ received: true });
});

app.use(express.json({ limit: '1kb' }));
app.get(['/', '/index', '/index.html'], async (req, res, next) => {
  try {
    const page = await fs.readFile(path.join(siteDir, 'index.html'), 'utf8');
    res.type('html').send(page.replace('<html ', '<html data-server '));
  } catch (error) {
    next(error);
  }
});
app.use(express.static(siteDir));
app.use(express.static(publicDir, { extensions: ['html'] }));

async function installerAvailable() {
  if (!stripe || !process.env.INSTALLER_PRICE_ID || !process.env.INSTALLER_PATH) return false;
  const file = path.resolve(rootDir, process.env.INSTALLER_PATH);
  if (isInsideDirectory(publicDir, file) || isInsideDirectory(siteDir, file)) return false;
  return fs.stat(file).then(stat => stat.isFile(), () => false);
}

app.get('/api/config', async (req, res) => {
  return res.json({
    paymentsConfigured: Boolean(stripe),
    currency,
    donation: {
      min: donationMinAmount,
      max: donationMaxAmount,
      amountStep: allowsFractionalAmount(currency) ? 0.01 : 1,
    },
    installer: {
      purchaseConfigured: await installerAvailable(),
      name: process.env.INSTALLER_PRODUCT_NAME || 'Instalador',
    },
  });
});

app.post('/api/newsletter', async (req, res) => {
  const rawEmail = req.body && typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const email = rawEmail.toLowerCase();
  const consent = req.body ? req.body.consent === true : false;

  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Introduce un correo electrónico válido.' });
  }

  if (!consent) {
    return res.status(400).json({ error: 'Se necesita consentimiento para recibir novedades.' });
  }

  const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL || '';
  if (!webhookUrl) {
    return res.status(503).json({ error: 'El boletín no está configurado. Falta NEWSLETTER_WEBHOOK_URL.' });
  }

  try {
    let destination;
    try {
      destination = new URL(webhookUrl);
    } catch {
      return res.status(503).json({ error: 'NEWSLETTER_WEBHOOK_URL no contiene una URL válida.' });
    }

    if (destination.protocol !== 'http:' && destination.protocol !== 'https:') {
      return res.status(503).json({ error: 'NEWSLETTER_WEBHOOK_URL debe usar HTTP o HTTPS.' });
    }

    const response = await fetch(destination, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        consent: true,
        source: 'portfolio',
        timestamp: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      throw new Error(`El proveedor respondió con estado ${response.status}.`);
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error('No se pudo registrar la suscripción al boletín.', err);
    return res.status(502).json({ error: 'No se pudo enviar la solicitud de novedades.' });
  }
});

app.post('/api/donations/checkout', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Los pagos no están configurados. Falta STRIPE_SECRET_KEY.' });
  }

  const rawAmount = req.body ? req.body.amount : undefined;
  const amount = typeof rawAmount === 'number' ? rawAmount : Number(rawAmount);

  if (!Number.isFinite(amount) || amount < donationMinAmount || amount > donationMaxAmount) {
    return res.status(400).json({
      error: `Introduce un monto entre ${donationMinAmount} y ${donationMaxAmount}.`,
    });
  }

  if (!allowsFractionalAmount(currency) && !Number.isInteger(amount)) {
    return res.status(400).json({ error: 'La moneda configurada no permite fracciones; introduce un número entero.' });
  }

  const unitAmount = amountToSmallestUnit(amount, currency);
  if (unitAmount < 1) {
    return res.status(400).json({ error: 'El monto es demasiado pequeño para la moneda configurada.' });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      submit_type: 'donate',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: unitAmount,
            product_data: { name: 'Donación' },
          },
        },
      ],
      success_url: `${appUrl}/gracias.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/?cancelled=donation#donaciones`,
      metadata: { type: 'donation' },
    });

    if (!session.url) {
      throw new Error('Stripe no devolvió una URL de Checkout.');
    }

    return res.json({ url: session.url });
  } catch (err) {
    return checkoutError(res, err, 'No se pudo crear la donación. Revisa la configuración de Stripe.');
  }
});

app.post('/api/installer/checkout', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Los pagos no están configurados. Falta STRIPE_SECRET_KEY.' });
  }

  const priceId = process.env.INSTALLER_PRICE_ID || '';
  if (!priceId) {
    return res.status(503).json({ error: 'Falta configurar INSTALLER_PRICE_ID con un precio de Stripe.' });
  }
  if (!(await installerAvailable())) {
    return res.status(503).json({ error: 'El instalador no está disponible.' });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      submit_type: 'pay',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/download-installer?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/?cancelled=installer#instalador`,
      metadata: { type: 'installer' },
    });

    if (!session.url) {
      throw new Error('Stripe no devolvió una URL de Checkout.');
    }

    return res.json({ url: session.url });
  } catch (err) {
    return checkoutError(res, err, 'No se pudo crear la compra. Revisa la configuración de Stripe.');
  }
});

app.get('/download-installer', async (req, res) => {
  if (!stripe) {
    return res.status(503).send('Los pagos no están configurados. Falta STRIPE_SECRET_KEY.');
  }

  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id : '';
  if (!sessionId || sessionId.length > 255 || !/^[A-Za-z0-9_-]+$/.test(sessionId)) {
    return res.status(400).send('Identificador de sesión no válido.');
  }

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err) {
    console.error('No se pudo recuperar la sesión de Stripe.', err);
    return res.status(404).send('No se encontró la sesión de pago.');
  }

  const paymentType = session.metadata ? session.metadata.type : undefined;
  const paid =
    session.payment_status === 'paid' &&
    session.status === 'complete' &&
    session.mode === 'payment' &&
    paymentType === 'installer';

  if (!paid) {
    return res.status(403).send('El pago no está confirmado o la sesión no corresponde a la compra del instalador.');
  }

  const configuredInstallerPath = process.env.INSTALLER_PATH || '';
  if (!configuredInstallerPath) {
    return res.status(500).send('Falta configurar INSTALLER_PATH.');
  }

  const installerPath = path.resolve(rootDir, configuredInstallerPath);
  if (isInsideDirectory(publicDir, installerPath) || isInsideDirectory(siteDir, installerPath)) {
    console.error('INSTALLER_PATH apunta dentro de la carpeta pública; mueve el instalador a una carpeta privada.');
    return res.status(500).send('La ruta del instalador no es segura.');
  }

  let stat;
  try {
    stat = await fs.stat(installerPath);
  } catch (err) {
    console.error('No se encontró el instalador en INSTALLER_PATH.', err);
    return res.status(404).send('El instalador todavía no está disponible.');
  }

  if (!stat.isFile()) {
    return res.status(404).send('INSTALLER_PATH no apunta a un archivo.');
  }

  const fallbackName = path.basename(installerPath);
  const configuredName = process.env.INSTALLER_FILENAME || fallbackName;
  const downloadName = (path.basename(configuredName).replace(/[\r\n"]/g, '').trim() || 'instalador');

  return res.download(installerPath, downloadName, (err) => {
    if (err) {
      console.error('No se pudo enviar el instalador.', err);
      if (!res.headersSent) {
        res.status(500).send('No se pudo enviar el instalador.');
      }
    }
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) {
    return next(err);
  }
  return res.status(400).json({ error: 'Solicitud no válida.' });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Portafolio escuchando en ${appUrl}`);
    if (!stripe) {
      console.log('Stripe no está configurado. Añade STRIPE_SECRET_KEY en .env para activar pagos.');
    }
  });
}

module.exports = app;
