import { execute, interpret, openInventory } from './inventory.mjs';

const storageKey = 'inventario-chat-sqlite:db:v1';
const form = document.querySelector('form');
const input = document.querySelector('#message');
const send = document.querySelector('#send');
const chat = document.querySelector('#chat');
const inventory = document.querySelector('#inventory');
const status = document.querySelector('#status');
let SQL;
let db;
let saved = null;

function table(rows) {
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Sin productos para mostrar.';
    return empty;
  }
  const result = document.createElement('table');
  const header = result.createTHead().insertRow();
  for (const label of ['Producto', 'Unidades']) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    header.append(th);
  }
  const body = result.createTBody();
  for (const product of rows) {
    const row = body.insertRow();
    for (const value of product) row.insertCell().textContent = value;
  }
  return result;
}

function say(role, text, rows) {
  const message = document.createElement('article');
  message.className = role === 'Tú' ? 'bubble mine' : 'bubble';
  const who = document.createElement('strong');
  who.textContent = role;
  const copy = document.createElement('p');
  copy.textContent = text;
  message.append(who, copy);
  if (rows) message.append(table(rows));
  chat.append(message);
  chat.scrollTop = chat.scrollHeight;
}

function refresh() {
  inventory.replaceChildren(table(execute(db, { action: 'list' }).rows));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!db || !message) return;
  input.value = '';
  say('Tú', message);
  const intent = interpret(message);
  if (!intent) {
    say('Asistente', 'No entendí la solicitud. Prueba «Lista productos» o selecciona uno de los ejemplos.');
    return;
  }
  if (intent.action === 'delete' && !window.confirm(`¿Quieres eliminar «${intent.name}» del inventario?`)) {
    say('Asistente', 'Eliminación cancelada.');
    return;
  }

  const result = execute(db, intent);
  if (result.changed) {
    try {
      const snapshot = db.export();
      localStorage.setItem(storageKey, Array.from(snapshot, (byte) => String.fromCharCode(byte)).join(''));
      saved = snapshot;
    } catch {
      db.close();
      db = openInventory(SQL, saved);
      say('Asistente', 'No se pudo guardar el cambio en este navegador. Se restauró el inventario anterior.');
      return;
    }
    refresh();
  }
  say('Asistente', result.text, result.rows);
});

for (const button of document.querySelectorAll('[data-example]')) {
  button.addEventListener('click', () => {
    input.value = button.dataset.example;
    input.focus();
  });
}

window.addEventListener('storage', (event) => {
  if (!db || event.key !== storageKey || event.storageArea !== localStorage) return;
  const snapshot = event.newValue === null ? null : Uint8Array.from(event.newValue, (char) => char.charCodeAt(0));
  const updated = openInventory(SQL, snapshot);
  db.close();
  db = updated;
  saved = snapshot;
  refresh();
});

try {
  SQL = await initSqlJs({ locateFile: (file) => new URL(`./vendor/${file}`, import.meta.url).href });
  try {
    const stored = localStorage.getItem(storageKey);
    saved = stored === null ? null : Uint8Array.from(stored, (char) => char.charCodeAt(0));
  } catch {
    status.textContent = 'Almacenamiento local no disponible';
  }
  db = openInventory(SQL, saved);
  refresh();
  input.disabled = false;
  send.disabled = false;
  if (status.dataset.loading === status.textContent) status.textContent = 'SQLite listo';
  say('Asistente', 'Hola. Puedes consultar las existencias o registrar un movimiento escribiendo en español.');
} catch (error) {
  console.error(error);
  status.textContent = 'No se pudo iniciar SQLite';
  say('Asistente', 'Recarga la página para volver a intentar la conexión con SQLite.');
}

