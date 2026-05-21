import { emptyFields } from '../provider.js';

// Proveedor de prueba. Determinista, sin red, sin coste. Sirve para:
//  - Tests de la capa IA sin llamar a un LLM real
//  - Desarrollo local del flujo (enrichment, cache) sin proveedor configurado
// NO produce datos reales: marca todo con prefijo [mock] para que sea obvio.
export const mockProvider = {
  name: 'mock',

  async enrichItem(item) {
    return {
      summary: item.title
        ? `[mock] ${item.title.slice(0, 120)}`
        : '[mock] sin título',
      fields: emptyFields(),
      tags: ['mock', item.type ?? 'otro'],
    };
  },

  async chat(item, messages) {
    const last = Array.isArray(messages) && messages.length ? messages.at(-1) : null;
    const q = last?.content ?? '';
    return {
      reply: `[mock] No hay proveedor IA real configurado. Pregunta recibida sobre "${
        item?.title?.slice(0, 60) ?? 'item'
      }": ${String(q).slice(0, 80)}`,
    };
  },
};
