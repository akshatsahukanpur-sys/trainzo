const Database = require('better-sqlite3');
const db = new Database('data/app.db');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tables:', tables.map(t => t.name).join(', '));
tables.forEach(t => {
  const count = db.prepare('SELECT count(*) as c FROM ' + t.name).get();
  console.log('  ' + t.name + ': ' + count.c + ' rows');
});
// Show schema for each table
tables.forEach(t => {
  const info = db.prepare('PRAGMA table_info(' + t.name + ')').all();
  console.log('\n' + t.name + ' schema:');
  info.forEach(col => console.log('  ' + col.name + ' (' + col.type + ')'));
});
db.close();
