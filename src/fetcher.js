import fs from 'node:fs/promises';
import path from 'node:path';

export const DEFAULT_URL = 'https://www.sports.ru/football/tournament/rfpl/table/';

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
};

/**
 * Загружает HTML-страницу с поддержкой таймаута, повторных попыток (retry) и локального кеша.
 *
 * @param {string} url - Целевой URL.
 * @param {object} [options] - Параметры загрузки.
 * @param {number} [options.timeoutMs=15000] - Таймаут одного запроса в мс.
 * @param {number} [options.retries=3] - Количество попыток при сетевой ошибке.
 * @param {string} [options.cachePath] - Путь для сохранения/чтения кешированного HTML.
 * @param {boolean} [options.useCacheOnly=false] - Читать только из локального кеша без сетевого запроса.
 * @returns {Promise<{ html: string, source: 'network'|'cache', status?: number, fetchedAt: string }>}
 */
export async function fetchPageHtml(url = DEFAULT_URL, options = {}) {
  const {
    timeoutMs = 15000,
    retries = 3,
    cachePath = null,
    useCacheOnly = false,
  } = options;

  if (useCacheOnly && cachePath) {
    const html = await fs.readFile(cachePath, 'utf-8');
    return {
      html,
      source: 'cache',
      fetchedAt: new Date().toISOString(),
    };
  }

  let lastError = null;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        headers: DEFAULT_HEADERS,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const html = await response.text();

      if (cachePath) {
        await fs.mkdir(path.dirname(cachePath), { recursive: true });
        await fs.writeFile(cachePath, html, 'utf-8');
      }

      return {
        html,
        source: 'network',
        status: response.status,
        fetchedAt: new Date().toISOString(),
      };
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      if (attempt < retries) {
        const delayMs = 500 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  // Fallback к локальному кешу, если сеть недоступна
  if (cachePath) {
    try {
      const html = await fs.readFile(cachePath, 'utf-8');
      return {
        html,
        source: 'cache',
        fetchedAt: new Date().toISOString(),
      };
    } catch {
      // Кеш отсутствует — пробрасываем исходную ошибку
    }
  }

  throw new Error(
    `Не удалось загрузить страницу ${url} после ${retries} попыток: ${lastError?.message ?? 'неизвестная ошибка'}`
  );
}
