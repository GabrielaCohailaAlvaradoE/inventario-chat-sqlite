import assert from 'node:assert/strict';
import { test } from 'node:test';
import initSqlJs from 'sql.js';
import { execute, interpret, openInventory } from '../site/inventory.mjs';

const SQL = await initSqlJs();

test('consulta, crea, suma, actualiza, restaura y elimina productos', () => {
  let db = openInventory(SQL);
  const ask = (phrase) => execute(db, interpret(phrase));
  assert.equal(ask('¿Cuántos quedan de lapiz?').text, 'Lápiz tiene 4 unidades.');
  assert.deepEqual(ask('Productos con menos de 5 unidades').rows, [['Lápiz', 4]]);
  assert.equal(ask('Agrega 8 unidades de Borrador').changed, true);
  assert.equal(ask('Añade 4 unidades de borrador').text, 'Borrador tiene ahora 12 unidades.');
  assert.equal(ask('Actualiza Borrador a 3').changed, true);
  const snapshot = db.export();
  db.close();
  db = openInventory(SQL, snapshot);
  assert.equal(ask('Consulta Borrador').text, 'Borrador tiene 3 unidades.');
  assert.equal(ask('Elimina Borrador').changed, true);
  assert.equal(ask('Lista productos').rows.length, 3);
  db.close();
});

test('rechaza cantidades fuera de rango y frases desconocidas', () => {
  const db = openInventory(SQL);
  assert.equal(interpret('Hola, ¿qué tal?'), null);
  assert.equal(execute(db, interpret('Actualiza Cuaderno a 100000')).changed, undefined);
  assert.equal(execute(db, interpret('Consulta Cuaderno')).text, 'Cuaderno tiene 12 unidades.');
  db.close();
});

