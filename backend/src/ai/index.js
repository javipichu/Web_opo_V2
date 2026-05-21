// Registry de proveedores IA. Selecciona el proveedor según env.AI_PROVIDER.
// Hoy solo hay 'mock'. Cuando implementemos enrichment real (tras el despliegue)
// se añadirán aquí 'ollama', 'openai', 'anthropic' sin tocar el resto del código.

import { env } from '../config/env.js';
import { assertValidProvider } from './provider.js';
import { mockProvider } from './providers/mock.js';

const PROVIDERS = {
  mock: mockProvider,
  // ollama:   (pendiente — local, para enrichment batch barato)
  // openai:   (pendiente — para chat premium o fallback)
  // anthropic:(pendiente — para chat premium o fallback)
};

export function getAIProvider(name = env.AI_PROVIDER) {
  const provider = PROVIDERS[name];
  if (!provider) {
    const known = Object.keys(PROVIDERS).join(', ');
    throw new Error(`Proveedor IA desconocido: "${name}". Disponibles: ${known}`);
  }
  return assertValidProvider(provider);
}

export const availableProviders = () => Object.keys(PROVIDERS);
