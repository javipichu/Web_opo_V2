// Contrato del proveedor IA. NO acopla a ningún proveedor concreto.
// Implementaciones futuras: ollama (local en/junto a la Pi), openai, anthropic.
// Hoy solo existe el mock. La ejecución real (lazy + cache en DB) se implementará
// tras el despliegue; aquí solo congelamos la forma del contrato.
//
// Un proveedor IA es un objeto con esta forma:
//
//   {
//     name: string,
//     enrichItem(item): Promise<EnrichmentResult>,
//     chat(item, messages): Promise<ChatResult>,   // para la fase de chat (futuro)
//   }
//
// Tipos (documentados con JSDoc; el backend es JS, no TS):
//
// @typedef {Object} ItemForAnalysis
// @property {number} id
// @property {string} type
// @property {string} title
// @property {string|null} body          texto completo de la disposición
// @property {string|null} region
// @property {string|null} province
//
// @typedef {Object} EnrichmentResult
// @property {string|null} summary       resumen mejorado, legible, accionable
// @property {EnrichmentFields} fields    datos estructurados extraídos
// @property {string[]} tags             etiquetas libres
//
// @typedef {Object} EnrichmentFields
// @property {number|null} plazas
// @property {string|null} plazo          fecha límite YYYY-MM-DD si se detecta
// @property {string|null} requisitos     texto corto
// @property {string|null} titulacion
// @property {string|null} grupo          grupo/subgrupo funcionarial (A1, A2, C1...)
// @property {string|null} tasa           importe de tasas si aplica
//
// @typedef {Object} ChatResult
// @property {string} reply

const REQUIRED_METHODS = ['enrichItem', 'chat'];

// Valida que un objeto cumple el contrato mínimo de proveedor.
// Lanza si falta algo: así un proveedor mal implementado falla pronto y claro.
export function assertValidProvider(provider) {
  if (!provider || typeof provider !== 'object') {
    throw new Error('Proveedor IA inválido: no es un objeto');
  }
  if (typeof provider.name !== 'string' || !provider.name) {
    throw new Error('Proveedor IA inválido: falta `name`');
  }
  for (const m of REQUIRED_METHODS) {
    if (typeof provider[m] !== 'function') {
      throw new Error(`Proveedor IA "${provider.name}" inválido: falta método ${m}()`);
    }
  }
  return provider;
}

// Forma vacía de EnrichmentFields, para que los proveedores partan de una base
// consistente y la capa de cache siempre tenga las mismas claves.
export function emptyFields() {
  return {
    plazas: null,
    plazo: null,
    requisitos: null,
    titulacion: null,
    grupo: null,
    tasa: null,
  };
}
