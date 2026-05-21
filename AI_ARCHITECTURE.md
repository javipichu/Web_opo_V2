# Arquitectura de la capa IA (diseño)

Estado: **diseño congelado, ejecución NO implementada todavía.**
Hoy existe solo el contrato de proveedor y un mock. El enrichment real se
implementará **después de desplegar en la Pi y validar el producto**.

Este documento fija las decisiones para que cuando llegue el momento no haya
que reabrir el debate.

---

## Principios

1. **Las reglas se quedan donde funcionan.** La clasificación (type, region,
   stage, is_actionable) seguirá siendo determinista con reglas. Es gratis,
   instantánea y depurable. La IA NO la sustituye.
2. **La IA entra solo donde las reglas son malas:** resumen de calidad y
   extracción de campos (plazas, plazo, requisitos, titulación, grupo, tasa).
3. **Lazy + cache.** No se procesa el BOE entero por adelantado. Se enriquece
   un item la primera vez que alguien lo abre, y se cachea en DB. Así no se
   paga IA por los ~130k items/año que nadie mira.
4. **Proveedor desacoplado.** Todo pasa por un contrato común
   (`src/ai/provider.js`). Cambiar de Ollama a OpenAI/Claude no toca el resto.
5. **Nunca presentar un dato IA como verdad sin la fuente.** Todo lo generado
   por IA va acompañado del enlace al BOE oficial y un aviso de verificación.
   La IA puede alucinar un plazo; el usuario debe poder comprobarlo.

---

## Componentes (lo que YA existe)

```
backend/src/ai/
  provider.js            Contrato (JSDoc) + assertValidProvider + emptyFields
  providers/mock.js      Proveedor mock determinista (sin red, sin coste)
  index.js               Registry getAIProvider() según env.AI_PROVIDER
```

Variables de entorno (`.env`):

```
AI_ENABLED=false         # la capa IA no se ejecuta hasta ponerlo a true
AI_PROVIDER=mock         # mock | (futuro) ollama | openai | anthropic
```

Contrato de proveedor:

```js
{
  name: string,
  enrichItem(item): Promise<{ summary, fields, tags }>,
  chat(item, messages): Promise<{ reply }>,   // fase de chat (más adelante)
}
```

---

## Componentes (lo que FALTA — implementación post-despliegue)

### 1. Tabla de cache (propuesta, NO creada aún)

No se ha creado la migración a propósito: el schema puede afinarse al
implementar de verdad. Propuesta de partida:

```sql
CREATE TABLE items_ai_analysis (
  id          INTEGER PRIMARY KEY,
  item_id     INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  provider    TEXT    NOT NULL,           -- 'ollama' | 'openai' | ...
  model       TEXT,                       -- 'llama3.2', 'gpt-4o-mini', ...
  summary     TEXT,
  fields_json TEXT,                       -- {plazas, plazo, requisitos, ...}
  tags_json   TEXT,
  status      TEXT NOT NULL DEFAULT 'done', -- pending | done | error
  error       TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (item_id, provider, model)        -- cachea por item+proveedor+modelo
);
```

### 2. Servicio de enrichment lazy

Flujo cuando un usuario abre el detalle de un item:

```
GET /api/items/:id (autenticado)
  → ¿existe items_ai_analysis para (item, provider activo)?
      sí  → devolver item + análisis cacheado
      no  → si AI_ENABLED:
              enriquecer con getAIProvider().enrichItem(item)
              guardar en items_ai_analysis
              devolver item + análisis
            si no:
              devolver item sin análisis (como hoy)
```

Detalle de UX: la primera vista de un item tarda unos segundos (llamada al
LLM). Opciones: spinner en el bloque "Análisis", o generación async con
polling. A decidir al implementar.

### 3. Workers / batch parcial (más adelante)

La arquitectura permite, además del lazy, un worker programado que
pre-enriquezca los items **accionables** recientes (los más consultados),
para que la primera vista no tenga latencia. Mezcla batch + lazy. No es
necesario al principio.

---

## Proveedores previstos

| Proveedor | Uso | Dónde corre | Coste |
|---|---|---|---|
| **mock** | tests / desarrollo | en proceso | 0 |
| **ollama** | enrichment batch/lazy | local (¿la Pi puede con un modelo pequeño? Pi 5 sí con modelos 1-3B; si no, una mini-PC aparte en la LAN) | 0 (hardware propio) |
| **openai / anthropic** | chat premium o fallback de enrichment | API cloud | por uso |

Nota sobre Ollama en la Pi: una Pi 5 (8 GB) mueve modelos de 1-3B (llama3.2:3b,
qwen2.5:3b) lentos pero usables para enrichment lazy. Para algo más grande
conviene una mini-PC en la LAN haciendo de "servidor de IA" al que la Pi
llama por HTTP. La interfaz ya lo soporta (es solo otra URL).

---

## Estimación de coste (referencia)

- ~130k items/año totales, ~44k accionables.
- **Enrichment lazy con Ollama local:** 0 € de API (solo electricidad).
- **Enrichment con API barata** (GPT-4o-mini / Haiku) en batch total:
  ~100 €/año una vez + ~0,30 €/día. Solo si se elige batch sobre Ollama.
- **Chat premium con API:** por pregunta. Controlar con cuota premium.

---

## Segmentación free / premium (decidida)

El free debe ser **bueno** para captar; premium se paga por el chat, los
límites y la vigilancia — no por "tener IA".

| Capacidad | Free | Premium |
|---|---|---|
| Clasificación + resumen IA | ✅ | ✅ |
| Campos extraídos (plazas, plazo, requisitos) | ✅ | ✅ |
| Búsquedas | limitadas | ilimitadas |
| Alertas | 3 | ilimitadas |
| Chat sobre la convocatoria | ❌ / prueba limitada | ✅ ilimitado |
| Vigilancia de convocatorias | ❌ | ✅ |

---

## Orden de implementación (cuando toque)

1. **Enrichment** (lo primero):
   1. summaries útiles
   2. extracción de plazas / plazo / requisitos
   3. tags y metadata enriquecida
2. **Chat** sobre la convocatoria (después), reutilizando el texto del item
   en el contexto del modelo. **Sin vector DB** — cada convocatoria es un
   único documento que cabe en el contexto.

El chat NO se construye hasta tener la capa de enrichment estable.

---

## Lo que NO se hace todavía

- No hay migración de `items_ai_analysis` (el schema puede cambiar).
- No hay servicio de enrichment ni endpoints IA.
- No hay UI de análisis ni de chat.
- No hay proveedor real (solo mock).

Todo eso es trabajo post-despliegue, deliberadamente.
