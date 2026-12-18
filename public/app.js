'use strict';

async function postJson(url, data) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'No se pudo completar la solicitud.');
  }
  return payload;
}

function safeUrl(value) {
  if (!value || typeof value !== 'string') return '';

  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function addLink(parent, href, text, className) {
  const safeHref = safeUrl(href);
  if (!safeHref) return null;

  const link = document.createElement('a');
  link.href = safeHref;
  link.textContent = text;
  if (className) link.className = className;

  const destination = new URL(safeHref);
  if (destination.origin !== window.location.origin) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }

  parent.append(link);
  return link;
}

function createProjectCard(project) {
  const card = document.createElement('article');
  card.className = 'project-card';

  const titleText = project.title ? String(project.title) : 'Proyecto sin título';
  const imageUrl = safeUrl(project.image);
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = titleText;
    image.loading = 'lazy';
    card.append(image);
  }

  const body = document.createElement('div');
  body.className = 'project-card-body';

  if (project.status) {
    const status = document.createElement('span');
    status.className = 'status-badge';
    status.textContent = String(project.status);
    body.append(status);
  }

  const title = document.createElement('h3');
  title.textContent = titleText;
  body.append(title);

  const description = document.createElement('p');
  description.textContent = project.summary
    ? String(project.summary)
    : project.description
      ? String(project.description)
      : 'Añade una descripción del proyecto.';
  body.append(description);

  const metaValues = [project.year, project.version]
    .filter((value) => value !== undefined && value !== null && value !== '')
    .map((value) => String(value));
  if (metaValues.length > 0) {
    const meta = document.createElement('p');
    meta.className = 'project-meta';
    meta.textContent = metaValues.join(' · ');
    body.append(meta);
  }

  if (Array.isArray(project.tags) && project.tags.length > 0) {
    const tags = document.createElement('ul');
    tags.className = 'chips project-tags';
    for (const tag of project.tags) {
      const item = document.createElement('li');
      item.textContent = String(tag);
      tags.append(item);
    }
    body.append(tags);
  }

  const links = document.createElement('div');
  links.className = 'project-links';
  if (project.url) addLink(links, project.url, 'Ver proyecto');
  if (project.demo) addLink(links, project.demo, 'Demo');
  if (project.repo) addLink(links, project.repo, 'Código');
  if (links.childNodes.length > 0) body.append(links);

  card.append(body);
  return card;
}

async function renderProjects() {
  const list = document.getElementById('projects-list');
  const empty = document.getElementById('projects-empty');
  if (!list) return;

  try {
    const response = await fetch('/projects.json');
    if (!response.ok) throw new Error('No se pudo cargar projects.json');

    const projects = await response.json();
    if (!Array.isArray(projects) || projects.length === 0) {
      list.replaceChildren();
      if (empty) {
        empty.hidden = false;
        empty.textContent = 'Todavía no hay proyectos publicados.';
      }
      return;
    }

    const cards = projects
      .filter((project) => project && typeof project === 'object')
      .map((project) => createProjectCard(project));

    if (cards.length === 0) {
      list.replaceChildren();
      if (empty) {
        empty.hidden = false;
        empty.textContent = 'Todavía no hay proyectos publicados.';
      }
      return;
    }

    list.replaceChildren(...cards);
    if (empty) empty.hidden = true;
  } catch (err) {
    console.error(err);
    list.replaceChildren();
    if (empty) {
      empty.hidden = false;
      empty.textContent = 'No se pudieron cargar los proyectos.';
    }
  }
}

async function renderSocialLinks() {
  const list = document.getElementById('social-links');
  const empty = document.getElementById('social-empty');
  if (!list) return;

  try {
    const response = await fetch('/social.json');
    if (!response.ok) throw new Error('No se pudo cargar social.json');
    const links = await response.json();

    if (!Array.isArray(links) || links.length === 0) {
      list.replaceChildren();
      if (empty) empty.hidden = false;
      return;
    }

    const renderedLinks = [];
    for (const item of links) {
      if (!item || typeof item !== 'object') continue;
      const name = item.name ? String(item.name) : 'Enlace';
      const wrapper = document.createElement('span');
      if (addLink(wrapper, item.url, name)) renderedLinks.push(...wrapper.childNodes);
    }

    list.replaceChildren(...renderedLinks);
    if (empty) empty.hidden = renderedLinks.length > 0;
  } catch (err) {
    console.error(err);
    list.replaceChildren();
    if (empty) {
      empty.hidden = false;
      empty.textContent = 'No se pudieron cargar los enlaces.';
    }
  }
}

async function loadConfig() {
  try {
    const response = await fetch('/api/config');
    if (!response.ok) throw new Error('No se pudo cargar la configuración.');
    const config = await response.json();

    const currency = document.getElementById('donation-currency');
    if (currency && config.currency) currency.textContent = config.currency.toUpperCase();

    const amount = document.getElementById('donation-amount');
    if (amount && config.donation) {
      amount.min = String(config.donation.min);
      amount.max = String(config.donation.max);
      amount.step = String(config.donation.amountStep || 0.01);
    }

    const installerName = document.getElementById('installer-name');
    if (installerName && config.installer && config.installer.name) {
      installerName.textContent = config.installer.name;
    }
  } catch (err) {
    console.error(err);
  }
}

const donationForm = document.getElementById('donation-form');
if (donationForm) {
  donationForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const status = document.getElementById('donation-status');
    const button = donationForm.querySelector('button[type="submit"]');
    const amountInput = document.getElementById('donation-amount');
    const amount = Number(amountInput ? amountInput.value : NaN);

    if (!Number.isFinite(amount) || amount <= 0) {
      if (status) status.textContent = 'Introduce un monto válido.';
      return;
    }

    if (button) button.disabled = true;
    if (status) status.textContent = 'Creando checkout…';

    try {
      const checkout = await postJson('/api/donations/checkout', { amount });
      const checkoutUrl = safeUrl(checkout.url);
      if (!checkoutUrl) throw new Error('Stripe no devolvió una URL válida.');
      window.location.assign(checkoutUrl);
    } catch (err) {
      if (status) status.textContent = err.message || 'No se pudo iniciar la donación.';
      if (button) button.disabled = false;
    }
  });

  donationForm.querySelectorAll('[data-amount]').forEach((preset) => {
    preset.addEventListener('click', () => {
      const amountInput = document.getElementById('donation-amount');
      if (!amountInput || !(preset instanceof HTMLButtonElement)) return;
      amountInput.value = preset.dataset.amount || '';
      amountInput.focus();
    });
  });
}

const buyInstallerButton = document.getElementById('buy-installer');
if (buyInstallerButton) {
  buyInstallerButton.addEventListener('click', async () => {
    const status = document.getElementById('purchase-status');
    buyInstallerButton.disabled = true;
    if (status) status.textContent = 'Creando checkout…';

    try {
      const checkout = await postJson('/api/installer/checkout', {});
      const checkoutUrl = safeUrl(checkout.url);
      if (!checkoutUrl) throw new Error('Stripe no devolvió una URL válida.');
      window.location.assign(checkoutUrl);
    } catch (err) {
      if (status) status.textContent = err.message || 'No se pudo iniciar la compra.';
      buyInstallerButton.disabled = false;
    }
  });
}

const newsletterForm = document.getElementById('newsletter-form');
if (newsletterForm) {
  newsletterForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const status = document.getElementById('newsletter-status');
    const button = newsletterForm.querySelector('button[type="submit"]');
    const emailInput = document.getElementById('newsletter-email');
    const consent = newsletterForm.querySelector('[name="consent"]');
    const email = emailInput ? emailInput.value.trim() : '';
    const accepted = consent instanceof HTMLInputElement && consent.checked;

    if (!email || !email.includes('@')) {
      if (status) status.textContent = 'Introduce un correo electrónico válido.';
      return;
    }

    if (!accepted) {
      if (status) status.textContent = 'Necesitas aceptar la recepción de novedades.';
      return;
    }

    if (button) button.disabled = true;
    if (status) status.textContent = 'Enviando solicitud…';

    try {
      await postJson('/api/newsletter', { email, consent: accepted });
      newsletterForm.reset();
      if (status) status.textContent = 'Solicitud enviada. Revisa cualquier confirmación que envíe tu proveedor.';
    } catch (err) {
      if (status) status.textContent = err.message || 'No se pudo enviar la solicitud.';
    } finally {
      if (button) button.disabled = false;
    }
  });
}

renderProjects();
renderSocialLinks();
loadConfig();
