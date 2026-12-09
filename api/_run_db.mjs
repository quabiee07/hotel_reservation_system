import fs from 'node:fs';
import path from 'node:path';
import oracledb from 'oracledb';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve('.env') });

const root = path.resolve('..');
const files = [
  'db/10_trg_audit.sql',
  'db/30_fn_room_available.sql',
  'db/31_fn_reservation_total.sql',
  'db/20_sp_process_checkouts.sql',
  'db/21_sp_book_reservation.sql',
  'db/22_sp_check_in.sql',
  'db/40_pkg_hotel.sql',
  'db/11_trg_overlap.sql',
  'db/04_data.sql',
];

function statementsFromSql(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const blocks = normalized.split(/^\s*\/\s*$/m);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').filter((line) => {
      const t = line.trim();
      if (!t) return false;
      if (t.startsWith('--')) return false;
      if (/^(PROMPT|SET|SHOW)\b/i.test(t)) return false;
      if (/^SELECT\s+USER\s+AS\s+connected_as/i.test(t)) return false;
      return true;
    });
    const chunk = lines.join('\n').trim();
    if (!chunk) continue;
    if (/^(BEGIN|DECLARE|CREATE\s+OR\s+REPLACE\s+(PROCEDURE|FUNCTION|PACKAGE|TRIGGER))\b/i.test(chunk)) {
      out.push(chunk);
      continue;
    }
    let cur = '';
    for (const line of lines) {
      const t = line.trim();
      if (!t || t.startsWith('--') || /^(PROMPT|SET|SHOW)\b/i.test(t) || /^SELECT\s+USER\s+AS\s+connected_as/i.test(t)) continue;
      cur += line + '\n';
      if (/;\s*$/.test(line)) {
        const stmt = cur.trim().replace(/;\s*$/, '').trim();
        if (stmt) out.push(stmt);
        cur = '';
      }
    }
    const tail = cur.trim().replace(/;\s*$/, '').trim();
    if (tail) out.push(tail);
  }
  return out;
}

const conn = await oracledb.getConnection({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectString: process.env.DB_CONNECT,
});

try {
  for (const rel of files) {
    const full = path.join(root, rel);
    const stmts = statementsFromSql(fs.readFileSync(full, 'utf8'));
    for (const stmt of stmts) {
      try {
        await conn.execute(stmt);
      } catch (err) {
        console.error('ERR', rel);
        console.error(err.message);
        console.error(stmt.slice(0, 300));
        process.exitCode = 1;
        throw err;
      }
    }
    console.log('OK', rel, stmts.length);
  }
  await conn.commit();
} finally {
  await conn.close();
}
