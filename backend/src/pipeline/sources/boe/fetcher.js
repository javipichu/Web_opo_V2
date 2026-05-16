// Fetcher del BOE. Respeta la fuente: 1 req/s por defecto, User-Agent identificable.
// BOE_RATE_LIMIT_MS permite bajar el delay en entornos de test/desarrollo.

const USER_AGENT = 'RadarPublico/0.1 (+https://radarpublico.local)';
const RATE_LIMIT_MS = Number(process.env.BOE_RATE_LIMIT_MS ?? 1000);

let lastRequestAt = 0;

async function throttle() {
  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < RATE_LIMIT_MS) {
    await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - elapsed));
  }
  lastRequestAt = Date.now();
}

async function fetchText(url, accept) {
  await throttle();
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: accept },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}\n${body.slice(0, 200)}`);
  }
  return res.text();
}

// dateYYYYMMDD: '20240515'
export async function fetchSumarioJson(dateYYYYMMDD) {
  const url = `https://www.boe.es/datosabiertos/api/boe/sumario/${dateYYYYMMDD}`;
  const text = await fetchText(url, 'application/json');
  return JSON.parse(text);
}

// identificador: 'BOE-A-2024-9726'
export async function fetchDocumentXml(identificador) {
  const url = `https://www.boe.es/diario_boe/xml.php?id=${encodeURIComponent(identificador)}`;
  return fetchText(url, 'application/xml');
}
