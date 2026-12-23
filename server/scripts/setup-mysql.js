import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool, createSchema, transaction } from '../src/mysql/store.js';
import { importState } from '../src/mysql/app.js';
import { hashPassword } from '../src/mysql/auth.js';

const pool = createPool();
try {
  await createSchema(pool);
  const username = process.env.ADMIN_USERNAME;
  if (!username || username.length > 100) throw new Error('Set ADMIN_USERNAME (maximum 100 characters).');
  const passwordHash = await hashPassword(process.env.ADMIN_PASSWORD);
  await transaction(pool, async db => {
    // Existing accounts are deliberately never reset by setup/redeployment.
    const [rows] = await db.query('SELECT COUNT(*) AS n FROM admin_users');
    if (!rows[0].n) await db.execute('INSERT INTO admin_users (username,password_hash) VALUES (?,?)', [username, passwordHash]);
  });
  const source = process.argv[2];
  if (source) {
    const [rows] = await pool.query('SELECT COUNT(*) AS n FROM services');
    const [flags] = await pool.execute('SELECT value FROM settings WHERE `key`=?', ['catalogSeeded']);
    if (rows[0].n || flags.length) throw new Error('Catalog already initialized. Setup will not overwrite it, even if all services were deleted. Use Admin Import for an intentional replacement.');
    const snapshot = JSON.parse(await fs.readFile(source, 'utf8'));
    // Package artwork into MySQL as a recovery copy; file URLs continue to work.
    const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
    for (const service of snapshot.services || []) {
      if (service.imageBase64) continue;
      const candidates = [path.join(projectRoot, 'admin-catalog/images', `${service.id}.jpg`)];
      if (/^\/services\/[a-zA-Z0-9._-]+$/.test(service.imageUrl || '')) candidates.push(path.join(projectRoot, 'client/public', service.imageUrl.slice(1)));
      for (const candidate of candidates) {
        try { service.imageBase64 = (await fs.readFile(candidate)).toString('base64'); break; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
      }
    }
    await importState(pool, snapshot);
    console.log(`Imported ${snapshot.services.length} services. No startup seed will run.`);
  }
  console.log('MySQL schema and initial admin are ready. Existing accounts were preserved.');
} finally { await pool.end(); }
