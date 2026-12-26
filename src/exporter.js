import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Сохраняет собранные данные в формате JSON.
 *
 * @param {string} outDir
 * @param {{ meta: object, teams: Array<object> }} payload
 * @returns {Promise<string>}
 */
export async function exportResults(outDir, { meta, teams }) {
  await fs.mkdir(outDir, { recursive: true });
  const standingsJson = path.join(outDir, 'rfpl_standings.json');
  await fs.writeFile(standingsJson, JSON.stringify({ meta, teams }, null, 2), 'utf-8');
  return standingsJson;
}
