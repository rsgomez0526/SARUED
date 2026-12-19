'use strict';

const $ = selector => document.querySelector(selector);
const fields = [...document.querySelectorAll('#sheet [name]:not(#featured)')];
const previews = new BroadcastChannel('sarued-preview');
let draft;
let saved;
let selected;
let dirty = false;

function markDirty(value, message) {
  dirty = value;
  $('#restore').disabled = !value;
  $('#save').disabled = !value;
  $('#status').textContent = message;
}

function renderList() {
  const buttons = draft.projects.map(project => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project';
    button.setAttribute('aria-pressed', String(project.id === selected));
    const title = document.createElement('strong');
    title.textContent = project.title || 'Nuevo proyecto';
    const state = document.createElement('small');
    state.textContent = project.id === draft.featured ? 'En marcha' : project.status;
    button.append(title, state);
    button.onclick = () => select(project.id, true);
    return button;
  });
  $('#list').replaceChildren(...buttons);
  $('#add').disabled = draft.projects.length >= 100;
}

function select(id, focus = false) {
  selected = id;
  const index = draft.projects.findIndex(project => project.id === id);
  const item = draft.projects[index];
  renderList();
  $('#empty').hidden = Boolean(item);
  $('#sheet').disabled = $('#sheet').hidden = !item;
  if (!item) return;
  for (const field of fields) field.value = item[field.name];
  $('#featured').checked = item.id === draft.featured;
  $('#up').disabled = index === 0;
  $('#down').disabled = index === draft.projects.length - 1;
  $('[name="format"]').required = Boolean(item.download);
  if (focus) $('[name="title"]').focus();
}

function loadSaved(message) {
  draft = structuredClone(saved.data);
  $('#donation').value = draft.donation;
  select(draft.projects.some(item => item.id === selected) ? selected : draft.featured);
  markDirty(false, message);
}

$('#editor').addEventListener('input', event => {
  const field = event.target;
  const project = draft.projects.find(item => item.id === selected);
  if (field.id === 'donation') draft.donation = field.value;
  else if (field.id === 'featured') draft.featured = selected;
  else project[field.name] = field.value;
  if (field.name === 'download') $('[name="format"]').required = Boolean(field.value);
  if (['title', 'status', 'featured'].includes(field.name)) renderList();
  markDirty(true, 'Cambios sin guardar');
});

$('#add').onclick = () => {
  const id = crypto.randomUUID();
  const project = { id };
  for (const field of fields) project[field.name] = '';
  project.cover = 'sky';
  project.status = 'En desarrollo';
  draft.projects.push(project);
  if (!draft.featured) draft.featured = id;
  select(id, true);
  markDirty(true, 'Completa la ficha del nuevo proyecto.');
};

function move(step) {
  const items = draft.projects;
  const index = items.findIndex(item => item.id === selected);
  const [item] = items.splice(index, 1);
  items.splice(index + step, 0, item);
  select(selected);
  markDirty(true, 'Orden modificado');
}
$('#up').onclick = () => move(-1);
$('#down').onclick = () => move(1);

$('#remove').onclick = () => {
  const project = draft.projects.find(item => item.id === selected);
  if (!confirm('¿Quitar «' + (project.title || 'Nuevo proyecto') + '» del portafolio al guardar?')) return;
  draft.projects = draft.projects.filter(item => item.id !== selected);
  const first = draft.projects[0]?.id || '';
  if (draft.featured === selected) draft.featured = first;
  select(first);
  markDirty(true, 'Proyecto retirado del borrador.');
};
$('#restore').onclick = () => {
  if (confirm('¿Descartar todas las ediciones sin guardar?')) loadSaved('Cambios descartados.');
};
addEventListener('beforeunload', event => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = true;
});

function validateDraft() {
  for (const item of draft.projects) {
    for (const field of fields) {
      const value = item[field.name].trim();
      const required = field.name === 'format' ? Boolean(item.download) : field.required;
      const invalidLink = field.type === 'url' && value && !/^https:\/\/[^\s/]+/.test(value);
      if ((required && !value) || invalidLink) {
        select(item.id);
        field.focus();
        $('#status').textContent = 'Revisa el campo seleccionado.';
        return false;
      }
    }
  }
  return true;
}

$('#editor').onsubmit = async event => {
  event.preventDefault();
  if (!dirty || !validateDraft()) return;
  $('#workspace').disabled = $('#save').disabled = $('#restore').disabled = true;
  $('#status').textContent = 'Guardando…';
  try {
    const response = await fetch('/api/catalogo', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: draft, revision: saved.revision })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    saved = result;
    loadSaved('Portafolio local y HTML portátil actualizados.');
    previews.postMessage('saved');
  } catch (error) {
    markDirty(true, error.message || 'No se pudo guardar. Comprueba la conexión local.');
  } finally {
    $('#workspace').disabled = false;
  }
};

async function start() {
  const response = await fetch('/api/catalogo');
  if (!response.ok) throw new Error();
  saved = await response.json();
  loadSaved('Catálogo local al día');
  $('#workspace').disabled = false;
}

start().catch(() => {
  $('#status').textContent = 'No se pudo abrir el catálogo. Inicia el editor local y recarga la página.';
});
