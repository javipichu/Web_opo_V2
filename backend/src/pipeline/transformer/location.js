import { normalizeForMatch } from './normalize.js';

// Comunidades autónomas → provincias.
// Solo nombres oficiales y los más usados en lenguaje administrativo (sin distinguir bilingües
// duplicados: Asturias / Principado de Asturias). Detección por mejor match en orden.

const REGIONS = [
  { region: 'Andalucía', match: ['andalucia', 'junta de andalucia'], provinces: ['Almería', 'Cádiz', 'Córdoba', 'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla'] },
  { region: 'Aragón', match: ['aragon', 'gobierno de aragon'], provinces: ['Huesca', 'Teruel', 'Zaragoza'] },
  { region: 'Asturias', match: ['asturias', 'principado de asturias'], provinces: ['Asturias'] },
  { region: 'Illes Balears', match: ['illes balears', 'islas baleares', 'baleares'], provinces: ['Illes Balears'] },
  { region: 'Canarias', match: ['canarias', 'gobierno de canarias'], provinces: ['Las Palmas', 'Santa Cruz de Tenerife'] },
  { region: 'Cantabria', match: ['cantabria', 'gobierno de cantabria'], provinces: ['Cantabria'] },
  { region: 'Castilla-La Mancha', match: ['castilla-la mancha', 'castilla la mancha'], provinces: ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'] },
  { region: 'Castilla y León', match: ['castilla y leon', 'junta de castilla y leon'], provinces: ['Ávila', 'Burgos', 'León', 'Palencia', 'Salamanca', 'Segovia', 'Soria', 'Valladolid', 'Zamora'] },
  { region: 'Catalunya', match: ['cataluna', 'catalunya', 'generalitat de catalunya'], provinces: ['Barcelona', 'Girona', 'Lleida', 'Tarragona'] },
  { region: 'Comunitat Valenciana', match: ['comunitat valenciana', 'comunidad valenciana', 'generalitat valenciana'], provinces: ['Alicante', 'Castellón', 'Valencia'] },
  { region: 'Extremadura', match: ['extremadura', 'junta de extremadura'], provinces: ['Badajoz', 'Cáceres'] },
  { region: 'Galicia', match: ['galicia', 'xunta de galicia'], provinces: ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'] },
  { region: 'Madrid', match: ['comunidad de madrid', 'ayuntamiento de madrid'], provinces: ['Madrid'] },
  { region: 'Murcia', match: ['region de murcia', 'murcia'], provinces: ['Murcia'] },
  { region: 'Navarra', match: ['navarra', 'comunidad foral de navarra'], provinces: ['Navarra'] },
  { region: 'País Vasco', match: ['pais vasco', 'euskadi', 'gobierno vasco'], provinces: ['Álava', 'Gipuzkoa', 'Bizkaia'] },
  { region: 'La Rioja', match: ['la rioja', 'gobierno de la rioja'], provinces: ['La Rioja'] },
  { region: 'Ceuta', match: ['ceuta'], provinces: ['Ceuta'] },
  { region: 'Melilla', match: ['melilla'], provinces: ['Melilla'] },
];

const PROVINCES_FLAT = REGIONS.flatMap((r) =>
  r.provinces.map((p) => ({ name: p, normalized: normalizeForMatch(p), region: r.region })),
);

// Detecta región por nombre de departamento del BOE (más fiable que título)
// y provincia por título.
export function detectLocation({ titulo, departamento_nombre }) {
  const depNorm = normalizeForMatch(departamento_nombre);
  const titNorm = normalizeForMatch(titulo);
  const combined = `${depNorm} ${titNorm}`;

  let region = null;
  for (const r of REGIONS) {
    if (r.match.some((m) => combined.includes(m))) {
      region = r.region;
      break;
    }
  }

  let province = null;
  for (const p of PROVINCES_FLAT) {
    // \b para evitar matches accidentales (ej: "leon" dentro de "telefono")
    const re = new RegExp(`\\b${p.normalized}\\b`);
    if (re.test(combined)) {
      province = p.name;
      if (!region) region = p.region;
      break;
    }
  }

  // Si emisor es estatal y no hay match → ámbito nacional
  if (!region && /\b(ministerio|jefatura del estado|administracion del estado|presidencia del gobierno)\b/.test(depNorm)) {
    region = 'Estatal';
  }

  return { region, province };
}
