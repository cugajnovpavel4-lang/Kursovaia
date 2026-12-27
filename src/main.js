import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_URL, fetchPageHtml } from './loader.js';
import { parseStandingsHtml } from './tableParser.js';
import { exportResults } from './jsonWriter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

/**
 * Конфигурация запуска парсера.
 */
const CONFIG = {
  url: DEFAULT_URL,
  outDir: path.join(PROJECT_ROOT, 'data'),
  useCacheOnly: false,
};

async function main() {
  const cachePath = path.join(CONFIG.outDir, 'cache', 'rfpl_table.html');

  console.log(`Загрузка страницы ${CONFIG.url}...`);
  const fetched = await fetchPageHtml(CONFIG.url, {
    cachePath,
    useCacheOnly: CONFIG.useCacheOnly,
  });
  console.log(
    `Источник: ${fetched.source} (размер HTML: ${(fetched.html.length / 1024).toFixed(1)} КБ)`
  );

  console.log('Парсинг HTML-таблицы с помощью Cheerio и нормализация данных...');
  const parsed = parseStandingsHtml(fetched.html);
  const teams = parsed.teams;
  console.log(
    `Собрано записей: ${teams.length} (пропущено неполных строк: ${parsed.skippedRows})`
  );

  const meta = {
    url: CONFIG.url,
    source: fetched.source,
    fetchedAt: fetched.fetchedAt,
    totalCollected: teams.length,
  };

  console.log('Сохранение собранных данных в JSON...');
  const jsonPath = await exportResults(CONFIG.outDir, { meta, teams });

  console.log('\nПервые 5 собранных записей:');
  teams.slice(0, 5).forEach((t) => {
    console.log(
      `  ${t.position}. ${t.team} — И: ${t.played}, В: ${t.wins}, Н: ${t.draws}, П: ${t.losses}, Мячи: ${t.goalsFor}:${t.goalsAgainst}, Очки: ${t.points}`
    );
  });

  console.log(`\nСохранённый файл: ${jsonPath}`);
}

main().catch((err) => {
  console.error('Ошибка выполнения:', err.message);
  process.exit(1);
});
