'use strict';

const { projects, featured, donation } = window.catalogo;
const current = projects.find(project => project.id === featured);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = selector => document.querySelector(selector);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function action(text, href, className = 'link') {
  const anchor = element('a', text, className);
  anchor.href = href;
  return anchor;
}

function cover(project) {
  const art = element('div', '', 'preview ' + project.cover);
  art.setAttribute('aria-hidden', 'true');
  if (project.image) {
    const image = element('img', '', 'cover-image');
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => art.replaceChildren(element('strong', project.title));
    image.src = project.image;
    art.append(image);
  } else if (project.cover === 'wallet') {
    const screen = element('div', '', 'wallet-screen');
    screen.append(element('small', project.title), element('strong', 'Tu presupuesto'));
    const graph = element('div', '', 'chart');
    for (let i = 0; i < 9; i++) graph.append(element('i'));
    screen.append(graph);
    art.append(screen);
  } else {
    art.append(element('strong', project.title));
  }
  return art;
}

function projectCard(project) {
  const card = element('article', '', 'card');
  const body = element('div', '', 'card-body');
  const links = element('div', '', 'actions');
  body.append(element('small', project.status), element('h3', project.title), element('p', project.description));
  if (project.id === featured) links.append(action('Ver avances ↓', '#en-marcha'));
  if (project.url) links.append(action('Ver sitio ↗', project.url));
  if (project.repo) links.append(action('Código ↗', project.repo));
  if (project.download && !project.repo) links.append(action('Descargar ↓', '#descargas'));
  if (links.childElementCount) body.append(links);
  card.append(cover(project), body);
  return card;
}

const rail = $('.rail');
const projectSection = $('#proyectos');
const projectStage = projectSection.querySelector('.project-stage');
const arrows = $('.arrows');
const [previous, next] = arrows.children;
rail.append(...projects.map(projectCard));
if (!projects.length) rail.append(element('p', 'Aún no hay proyectos en el catálogo.'));

function controls() {
  const last = rail.scrollWidth - rail.clientWidth;
  arrows.hidden = last < 2;
  previous.disabled = rail.scrollLeft <= 1;
  next.disabled = rail.scrollLeft >= last - 2;
}

function slide(direction) {
  if (rail.children.length < 2) return;
  const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
  rail.scrollBy({ left: step * direction, behavior: reduced.matches ? 'auto' : 'smooth' });
}

previous.onclick = () => slide(-1);
next.onclick = () => slide(1);
rail.addEventListener('keydown', event => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  slide(event.key === 'ArrowRight' ? 1 : -1);
});
rail.addEventListener('scroll', controls, { passive: true });
new ResizeObserver(controls).observe(rail);
controls();

function measureProjectScroll() {
  if (reduced.matches || innerWidth <= 720) {
    projectSection.style.removeProperty('--project-travel');
    projectSection.style.removeProperty('--project-shift');
    return;
  }
  const travel = Math.max(0, rail.scrollWidth - rail.clientWidth);
  projectSection.style.setProperty('--project-travel', travel + 'px');
}
function updateProjectScroll() {
  if (reduced.matches || innerWidth <= 720) return;
  const start = projectSection.offsetTop;
  const travel = Math.max(0, rail.scrollWidth - rail.clientWidth);
  const progress = Math.min(1, Math.max(0, (scrollY - start) / Math.max(1, travel)));
  projectSection.style.setProperty('--project-shift', (-travel * progress) + 'px');
}
new ResizeObserver(measureProjectScroll).observe(projectStage);
addEventListener('scroll', updateProjectScroll, { passive: true });
addEventListener('resize', () => { measureProjectScroll(); updateProjectScroll(); });
reduced.addEventListener('change', () => { measureProjectScroll(); updateProjectScroll(); });
measureProjectScroll();
updateProjectScroll();

$('#current-title').textContent = current?.title || 'Sin proyecto destacado';
$('#progress').textContent = current?.progress || current?.description || '';
$('.next').hidden = !current?.next;
$('#next-step').textContent = current?.next || '';
if (current?.download) $('#current-actions').append(action('Ver descarga ↓', '#descargas'));
if (current?.repo) $('#current-actions').append(action('Ver código ↗', current.repo));

const available = projects.filter(project => project.download);
for (const project of available) {
  const row = element('div', '', 'row');
  const description = element('div');
  description.append(element('h3', project.title), element('p', project.format));
  if (project.repo) description.append(action('Consultar repositorio ↗', project.repo));
  const download = action('Descargar ↓', project.download, 'btn btn--secondary');
  download.setAttribute('aria-label', 'Descargar ' + project.title + ' · ' + project.format);
  row.append(description, download);
  $('#downloads').append(row);
}
if (!available.length) $('#downloads').textContent = 'Aún no hay descargas públicas.';

const menu = $('.toggle');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  $('.nav').classList.toggle('open', open);
}
menu.onclick = () => showMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('.nav.open')) {
    showMenu(false);
    menu.focus();
  }
});
const sections = [...document.querySelectorAll('main > section')];
const navigation = document.querySelectorAll('.nav__links a, .support-link');
function positionLayers() {
  const offset = Math.max(-$('#inicio').getBoundingClientRect().top, 0);
  const distance = reduced.matches ? 0 : Math.min(offset, innerHeight);
  $('#inicio').style.setProperty('--drift', distance * 0.08 + 'px');
  $('.mascot').style.setProperty('--lift', -distance * 0.06 + 'px');
  const active = sections.filter(section => section.getBoundingClientRect().top < innerHeight * 0.42).pop();
  for (const anchor of navigation) {
    if (anchor.hash.slice(1) === active?.id) anchor.setAttribute('aria-current', 'location');
    else anchor.removeAttribute('aria-current');
  }
}
let scheduled = false;
function scheduleLayers() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    positionLayers();
  });
}
addEventListener('scroll', scheduleLayers, { passive: true });
addEventListener('resize', scheduleLayers);
reduced.addEventListener('change', scheduleLayers);
positionLayers();

$('#share').onclick = async () => {
  const url = 'https://rsgomez0526.github.io/portafolio/';
  try {
    await navigator.clipboard.writeText(url);
    $('#share-result').textContent = 'Enlace copiado.';
  } catch {
    $('#share-result').textContent = 'Copia este enlace manualmente · ' + url;
  }
};

async function checkout(button, type, payload) {
  const status = button.closest('.row').querySelector('.message');
  button.disabled = true;
  status.textContent = 'Abriendo Stripe…';
  try {
    const response = await fetch('/api/' + type + '/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok || new URL(result.url).origin !== 'https://checkout.stripe.com') throw new Error();
    location.assign(result.url);
  } catch {
    status.textContent = 'No se pudo abrir Stripe. Vuelve a intentarlo más tarde.';
    button.disabled = false;
  }
}

if (donation) {
  $('#donate-link').href = donation;
  $('#donate-link').hidden = false;
  $('#donation-status').textContent = 'El enlace abre la página de donaciones.';
}
async function connectServer() {
  const response = await fetch('/api/config');
  if (!response.ok) return;
  const config = await response.json();
  if (config.paymentsConfigured && !donation) {
    $('#donation-status').textContent = 'Elige el monto de tu aporte único.';
    $('#currency').textContent = config.currency.toUpperCase();
    const { min, max, amountStep } = config.donation;
    Object.assign($('#amount'), { min, max, step: amountStep, value: min });
    $('#donate').hidden = false;
    $('#donate').onsubmit = event => {
      event.preventDefault();
      checkout($('#donate button'), 'donations', { amount: $('#amount').valueAsNumber });
    };
  }
  if (config.installer.purchaseConfigured) {
    $('#instalador').hidden = false;
    $('#installer-name').textContent = config.installer.name;
    $('#purchase').onclick = () => checkout($('#purchase'), 'installer', {});
  }
}
if (document.documentElement.hasAttribute('data-server')) {
  connectServer().catch(() => {
    if (!donation) $('#donation-status').textContent = 'El servicio de donaciones está temporalmente fuera de línea.';
  });
}
if (location.origin === 'http://127.0.0.1:4176') {
  $('#edit').hidden = false;
  const previews = new BroadcastChannel('sarued-preview');
  previews.onmessage = event => {
    if (event.data === 'saved') location.reload();
  };
}
