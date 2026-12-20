# Fábrica de backends: decisiones y contratos

Fecha: 26/10/2026. Este documento es la fuente de verdad para las piezas de la fábrica. Si un contrato cambia, se cambia aquí primero.

## 1. Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Versión base de Java | **Java 25 LTS** en `dynamic-backend-generator` y `RelacionarClases` | Es la LTS actual y está instalada. JDK 28 sale en marzo de 2027 y hoy es early access |
| Valhalla (JEP 401) | Perfil Maven **`valhalla`** solo en RelacionarClases, compilado con JDK 28 EA y `--enable-preview` | Es el único proyecto con un cálculo intensivo (similitud par a par). En el generador no hay hotspot que lo justifique |
| Valhalla en el código generado | Opción `dtoStyle: VALUE_RECORD` en la petición al generador | Así los proyectos generados pueden usar value records en DTOs. Las entidades JPA nunca pueden ser value classes |
| Optimización | Primero se arreglan los algoritmos (el trabajo par a par se repite 4 veces, hay regex sin precompilar y se recompilan plantillas). Después se mide con JMH la versión normal frente a la versión `valhalla` | La revisión mostró que el coste está en el algoritmo, no en el boxing |
| Servidor de la API de relaciones | **Javalin** dentro de RelacionarClases, en el puerto 8095 | Es ligero, usa Gson (ya está en el proyecto) y no mete Spring en un proyecto que no lo usa |
| Orquestación | **BFF** en Express/TypeScript dentro de Backend-Skeleton (`server/`), en el puerto 3100 | El navegador no puede llamar a Project Checker ni a DiscordIA (no tienen CORS), y las API keys tienen que quedarse en el servidor |
| Project Checker | **No se modifica.** El BFF usa su interfaz HTTP actual (`/run`, `/status`, `/log`) y lee los informes que deja en disco | Su repositorio está en un servidor de la empresa (servicio.mapa.gob.es) y gran parte del código no está commiteado. No se mezcla código de empresa con código personal |
| Revisión con IA | Endpoint nuevo `POST /api/review`, síncrono, en DiscordIA, más un arranque `api-only` que no necesita Discord, Postgres ni Redis | Hoy `/api/ask` con el agente reviewer devuelve 202 y la respuesta se manda al chat, no por HTTP |
| Repositorios | Cada pieza conserva su propio repositorio git. No hay monorepo | Backend-Skeleton ya tiene historial y remoto. La integración es por HTTP |

## 2. Puertos

| Servicio | Puerto | Variable |
|---|---|---|
| Backend-Skeleton (Vite) | 3000 | |
| BFF de la fábrica | 3100 | `FACTORY_PORT` |
| generator-api | 8080 | `SERVER_PORT` |
| API de RelacionarClases | 8095 | `RELATIONS_PORT` |
| Project Checker | 8765 (fijo en su código) | |
| API de DiscordIA | 3001 | `WEBHOOK_PORT` |

Todos escuchan en `127.0.0.1` por defecto.

## 3. Contratos

### 3.1 generator-api (`http://127.0.0.1:8080/api/v1/generate`)

`POST /project`: el body es `GenerationRequest` (el formato actual, documentado en el README del generador). Hay cambios respecto al comportamiento actual:
- Si `options.responseFormat` es `"JSON"`, devuelve `GenerationResponse` con `files[]`. Si es `"ZIP"` (valor por defecto), devuelve `application/zip`. Esto ya no depende de que se use `/project/zip`.
- `files[].path` siempre es **relativo a la raíz del proyecto generado**, usa `/` y nunca contiene `..` ni una unidad. Ejemplo: `src/main/java/com/acme/demo/entity/User.java`.
- Los errores de generación devuelven HTTP 500 con `GenerationResponse{success:false}`, y los de validación devuelven 400 con `ErrorResponse`.
- Opción nueva `options.dtoStyle`: `"CLASS" | "RECORD" | "VALUE_RECORD"`, con `"CLASS"` por defecto.
  - `RECORD` genera los DTOs como `record`.
  - `VALUE_RECORD` genera `value record`. El `pom.xml` generado usa `<maven.compiler.release>28</maven.compiler.release>` con `--enable-preview` en el compilador, surefire y spring-boot-maven-plugin, y `projectConfig.javaVersion` pasa a ser 28.
- `projectConfig.javaVersion` se respeta en el `pom.xml` generado, con `"25"` por defecto.
- Los nombres de entidades, campos y relaciones tienen que cumplir `^[A-Za-z_][A-Za-z0-9_]*$` y no pueden ser palabras reservadas de Java. Si no, la respuesta es 400.

### 3.2 API de relaciones (`http://127.0.0.1:8095/api/v1`)

`GET /health` devuelve `{"status":"ok","mlAvailable":true}`.

`POST /relations/suggest`
```json
{
  "entities": [
    {
      "name": "User",
      "fields": [{ "name": "email", "type": "String" }],
      "relations": [{ "type": "OneToMany", "targetEntity": "Post", "fieldName": "posts" }]
    },
    { "name": "Post", "fields": [{ "name": "title", "type": "String" }, { "name": "authorId", "type": "Long" }], "relations": [] }
  ],
  "options": { "minConfidence": 0.5, "maxResults": 100, "useMemory": true, "useMl": true }
}
```
- `relations` son las que ya existen. Se convierten en campos (`List<Post> posts` o `Post post`) para que el análisis estructural las tenga en cuenta, y **no se devuelven como sugerencia**.
- Tipos de relación: `OneToOne | OneToMany | ManyToOne | ManyToMany`. Son los mismos literales que usa Backend-Skeleton.
- Límites: 500 entidades, 200 campos por entidad y un body de 1 MB como máximo. Si se superan, la respuesta es 413 o 400.

Respuesta 200:
```json
{
  "suggestions": [
    { "source": "Post", "target": "User", "type": "ManyToOne", "confidence": 0.82,
      "origin": "SEMANTIC", "fieldName": "author", "mappedBy": null, "bidirectional": true }
  ],
  "mlAvailable": true,
  "durationMs": 12
}
```
`origin` puede ser `STRUCTURAL | SEMANTIC | ML | MEMORY | COMBINED`. Las sugerencias van ordenadas por `confidence` de mayor a menor.

`POST /relations/feedback` recibe `{ "source":"Post", "target":"User", "type":"ManyToOne", "decision":"accepted" }` o una lista de esos objetos, y responde 202. Guarda la decisión en la memoria y programa un reentrenamiento en segundo plano, con debounce.

Los errores siguen el formato RFC 7807: `{ "type", "title", "status", "detail" }`. CORS solo para `http://localhost:3000` y `http://127.0.0.1:3000`; se configura con `RELATIONS_ALLOWED_ORIGINS`.

### 3.3 Revisión de DiscordIA (`http://127.0.0.1:3001/api/review`)

Cabeceras: `Authorization: Bearer <WEBHOOK_API_KEY>` y `Content-Type: application/json`.

```json
{ "files": [{ "path": "src/main/java/.../UserService.java", "content": "..." }],
  "context": { "projectName": "demo", "stack": ["Java 25", "Spring Boot 3.5"] } }
```
- El body puede tener 2 MB como máximo; si se supera, la respuesta es 413.
- El servidor divide los ficheros en lotes que quepan en el contexto del modelo y une los resultados.
- Respuesta 200:
```json
{ "verdict": "APPROVE", "summary": "...",
  "issues": [{ "severity": "high", "category": "security", "file": "...", "line": 42,
               "description": "...", "suggestion": "..." }],
  "reviewedFiles": 12, "skippedFiles": 0, "model": "..." }
```
- `verdict` puede ser `APPROVE | REJECT` y `severity` puede ser `high | medium | low`.
- Si el LLM falla, la respuesta es 502 con `{ "error" }`.

Se arranca solo la API con `npm run start:api`. No necesita Discord, Postgres ni Redis.

### 3.4 BFF de la fábrica (`http://127.0.0.1:3100/factory`)

En desarrollo, Vite redirige `/factory` al BFF con `server.proxy`.

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/factory/health` | Estado de cada servicio: `{generator, relations, checker, reviewer}`, cada uno con `up` o `down` |
| POST | `/factory/relations/suggest` | Recibe `{config: ProjectConfig}`, lo traduce a 3.2 y devuelve sus `suggestions` |
| POST | `/factory/relations/feedback` | Lo reenvía tal cual a 3.2 |
| POST | `/factory/jobs` | Recibe `{config: ProjectConfig, steps?: {checker?: boolean, review?: boolean}}` y devuelve 202 `{jobId}` |
| GET | `/factory/jobs/:id` | Devuelve el estado del job (ver abajo) |
| GET | `/factory/jobs/:id/zip` | Devuelve el ZIP del proyecto generado |

Estado de un job:
```json
{ "jobId": "...", "status": "running",
  "steps": {
    "generate": { "status": "done", "files": 42, "durationMs": 900 },
    "checker":  { "status": "running", "summary": null, "reportDir": null },
    "review":   { "status": "pending", "verdict": null, "issues": [] }
  },
  "workspace": "D:\\DynamicBackend\\.factory-workspace\\<jobId>",
  "error": null }
```
- `status` del job puede ser `queued | running | done | failed`. El de cada paso puede ser `pending | running | done | failed | skipped`.
- El paso `checker` queda en `skipped`, con un motivo, si Project Checker no responde o está ocupado con otro análisis.
- Los proyectos generados se escriben en `.factory-workspace/<jobId>/`, que no se sube a git. Se borran a las 24 h.

## 4. Orden de trabajo

1. generator: arreglos críticos, migración a Java 25 y `dtoStyle`.
2. RelacionarClases: arreglos, Java 25, optimización, API Javalin y perfil `valhalla` con JMH.
3. DiscordIA: `/api/review` y `start:api`.
4. BFF y Backend-Skeleton: jobs, panel de revisión y sugerencias de relaciones en el modelador.
