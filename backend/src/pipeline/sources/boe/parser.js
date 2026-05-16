import { XMLParser } from 'fast-xml-parser';

// El BOE devuelve arrays o objetos según haya 1 o N elementos.
// `asArray` normaliza a array siempre.
const asArray = (x) => (Array.isArray(x) ? x : x ? [x] : []);

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  preserveOrder: false,
  trimValues: true,
});

// Aplana el sumario BOE en una lista de entradas con contexto:
// { identificador, titulo, seccion_codigo, seccion_nombre, departamento, epigrafe, url_xml, url_pdf }
export function flattenSumario(sumarioJson) {
  const entries = [];
  const diario = asArray(sumarioJson?.data?.sumario?.diario);
  for (const d of diario) {
    for (const sec of asArray(d.seccion)) {
      for (const dep of asArray(sec.departamento)) {
        for (const epi of asArray(dep.epigrafe)) {
          for (const item of asArray(epi.item)) {
            entries.push({
              identificador: item.identificador,
              titulo: item.titulo,
              control: item.control ?? null,
              seccion_codigo: sec.codigo,
              seccion_nombre: sec.nombre,
              departamento_codigo: dep.codigo ?? null,
              departamento_nombre: dep.nombre,
              epigrafe_nombre: epi.nombre ?? null,
              url_xml: typeof item.url_xml === 'string' ? item.url_xml : null,
              url_pdf:
                typeof item.url_pdf === 'string'
                  ? item.url_pdf
                  : (item.url_pdf?.texto ?? null),
              url_html: typeof item.url_html === 'string' ? item.url_html : null,
              fecha_publicacion: sumarioJson?.data?.sumario?.metadatos?.fecha_publicacion ?? null,
            });
          }
        }
      }
    }
  }
  return entries;
}

// Parsea el XML del documento individual y devuelve metadatos + texto plano.
export function parseDocumentXml(xmlString) {
  const parsed = xmlParser.parse(xmlString);
  const doc = parsed?.documento ?? {};
  const meta = doc.metadatos ?? {};

  const texto = doc.texto;
  const plainText = extractPlainText(texto);

  return {
    identificador: stringValue(meta.identificador),
    titulo: stringValue(meta.titulo),
    departamento: stringValue(meta.departamento),
    rango: stringValue(meta.rango),
    fecha_disposicion: stringValue(meta.fecha_disposicion),
    fecha_publicacion: stringValue(meta.fecha_publicacion),
    seccion: stringValue(meta.seccion),
    subseccion: stringValue(meta.subseccion),
    diario_numero: stringValue(meta.diario_numero),
    texto: plainText,
  };
}

function stringValue(v) {
  if (v == null) return null;
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'object' && '#text' in v) return String(v['#text']);
  return null;
}

// `texto` puede ser objeto con <p> array u objeto, o string.
function extractPlainText(texto) {
  if (!texto) return '';
  if (typeof texto === 'string') return texto.trim();
  const paragraphs = asArray(texto.p);
  return paragraphs
    .map((p) => {
      if (typeof p === 'string') return p;
      if (p && typeof p === 'object') return stringValue(p) ?? '';
      return '';
    })
    .filter(Boolean)
    .join('\n\n')
    .trim();
}
