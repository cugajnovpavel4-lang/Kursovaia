import * as cheerio from 'cheerio';

/**
 * Преобразует текстовое значение целого числа (включая разницу мячей со знаком + или -)
 * в целое число JavaScript. Возвращает null, если значение пустое или не является числом.
 *
 * @param {string} raw
 * @returns {number | null}
 */
export function parseIntValue(raw) {
  if (raw == null) return null;
  const cleaned = String(raw)
    .replace(/[+\s]/g, '')
    .replace(/[^\d-]/g, '')
    .trim();

  if (!cleaned || cleaned === '-') return null;
  const value = Number.parseInt(cleaned, 10);
  return Number.isFinite(value) ? value : null;
}

/**
 * Парсит HTML-таблицу турнирного положения команд РПЛ с сайта Sports.ru с помощью Cheerio.
 *
 * @param {string} html - Исходный HTML-код страницы.
 * @returns {{ headers: string[], teams: Array<object>, skippedRows: number }}
 */
export function parseStandingsHtml(html) {
  const $ = cheerio.load(html);
  const table = $('table').first();

  if (!table.length) {
    throw new Error('На странице не найдена HTML-таблица турнирного положения команд.');
  }

  const headers = [];
  const headerRows = table.find('thead tr');
  if (headerRows.length) {
    headerRows
      .last()
      .find('th')
      .each((_, el) => {
        headers.push($(el).text().replace(/\s+/g, ' ').trim());
      });
  }

  const teams = [];
  let skippedRows = 0;
  const bodyRows = table.find('tbody tr').toArray();

  for (const row of bodyRows) {
    const $row = $(row);
    const cells = $row.find('td');
    if (cells.length < 11) {
      skippedRows++;
      continue;
    }

    const teamName = cells.eq(1).text().replace(/\s+/g, ' ').trim();
    if (!teamName) {
      skippedRows++;
      continue;
    }

    const position = parseIntValue(cells.eq(0).text());
    const played = parseIntValue(cells.eq(3).text());
    const wins = parseIntValue(cells.eq(4).text());
    const draws = parseIntValue(cells.eq(5).text());
    const losses = parseIntValue(cells.eq(6).text());
    const goalsFor = parseIntValue(cells.eq(7).text());
    const goalsAgainst = parseIntValue(cells.eq(8).text());
    const goalDifference = parseIntValue(cells.eq(9).text());
    const points = parseIntValue(cells.eq(10).text());

    if (played === null || points === null) {
      skippedRows++;
      continue;
    }

    teams.push({
      position: position ?? teams.length + 1,
      team: teamName,
      played,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      goalDifference,
      points,
    });
  }

  return { headers, teams, skippedRows };
}
