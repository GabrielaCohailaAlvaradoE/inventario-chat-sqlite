export const sample = [
  ['Cuaderno', 12],
  ['Lápiz', 4],
  ['Mochila', 6],
];

export function interpret(message) {
  const input = message.trim().replace(/^[¿¡]|[?!.]$/g, '').trim();
  if (/^(?:muestra|lista)(?: todos)?(?: los)? productos$|^qu[eé] productos hay$/i.test(input)) {
    return { action: 'list' };
  }
  const low = input.match(/^(?:muestra |lista )?(?:los )?productos con menos de (\d+)(?: unidades)?$/i);
  if (low) return { action: 'low', quantity: Number(low[1]) };

  const query = input.match(/^(?:cu[aá]nt[oa]s? (?:unidades )?(?:de )?(?:quedan de |hay de |hay )|(?:consulta|busca|stock de) )(.+)$/i);
  if (query) return { action: 'get', name: query[1] };

  const add = input.match(/^(?:agrega|a[ñn]ade|registra|crea) (\d+) (?:unidades? de )?(.+)$/i);
  if (add) return { action: 'add', quantity: Number(add[1]), name: add[2] };

  const set = input.match(/^(?:actualiza|cambia|fija) (?:el stock de )?(.+?) a (\d+)(?: unidades)?$/i);
  if (set) return { action: 'set', name: set[1], quantity: Number(set[2]) };

  const remove = input.match(/^(?:elimina|borra) (.+)$/i);
  if (remove) return { action: 'delete', name: remove[1] };
  return null;
}

function normalize(name) {
  return name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function openInventory(SQL, saved) {
  const db = saved ? new SQL.Database(saved) : new SQL.Database();
  if (!saved) {
    db.run(`CREATE TABLE products (
      name TEXT NOT NULL,
      product_key TEXT PRIMARY KEY NOT NULL,
      stock INTEGER NOT NULL CHECK (stock BETWEEN 0 AND 99999)
    )`);
    for (const [name, stock] of sample) {
      db.run('INSERT INTO products VALUES (?, ?, ?)', [name, normalize(name), stock]);
    }
  }
  return db;
}

export function execute(db, intent) {
  const { action, quantity } = intent;
  const name = intent.name?.trim().replace(/\s+/g, ' ');
  if (name !== undefined && (!name || name.length > 60)) {
    return { text: 'Usa un nombre de producto de 1 a 60 caracteres.' };
  }
  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0 || quantity > 99999)) {
    return { text: 'La cantidad debe estar entre 0 y 99 999.' };
  }
  const key = name === undefined ? null : normalize(name);
  const rows = (sql, params) => db.exec(sql, params)[0]?.values ?? [];
  const current = () => rows('SELECT name, stock FROM products WHERE product_key = ?', [key])[0];

  switch (action) {
    case 'list':
      return { text: 'Este es tu inventario.', rows: rows('SELECT name, stock FROM products ORDER BY product_key') };
    case 'low':
      return { text: `Productos con menos de ${quantity} unidades.`, rows: rows('SELECT name, stock FROM products WHERE stock < ? ORDER BY stock, product_key', [quantity]) };
    case 'get': {
      const product = current();
      return { text: product ? `${product[0]} tiene ${product[1]} unidades.` : `No encontré «${name}».` };
    }
    case 'add': {
      const product = current();
      if (quantity === 0) return { text: 'Agrega una unidad como mínimo.' };
      if (product && product[1] + quantity > 99999) return { text: 'El stock resultante supera el máximo de 99 999.' };
      db.run(`INSERT INTO products(name, product_key, stock) VALUES (?, ?, ?)
        ON CONFLICT(product_key) DO UPDATE SET stock = stock + excluded.stock`, [name, key, quantity]);
      return { text: `${product?.[0] ?? name} tiene ahora ${(product?.[1] ?? 0) + quantity} unidades.`, changed: true };
    }
    case 'set': {
      const product = current();
      if (!product) return { text: `No encontré «${name}». Usa «Agrega 5 unidades de ${name}» para registrarlo.` };
      db.run('UPDATE products SET stock = ? WHERE product_key = ?', [quantity, key]);
      return { text: `Actualicé ${product[0]} a ${quantity} unidades.`, changed: true };
    }
    case 'delete': {
      const product = current();
      if (!product) return { text: `No encontré «${name}».` };
      db.run('DELETE FROM products WHERE product_key = ?', [key]);
      return { text: `Eliminé ${product[0]} del inventario.`, changed: true };
    }
    default:
      throw new Error('Operación desconocida.');
  }
}

