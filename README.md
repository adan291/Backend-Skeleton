# Backend-Skeleton

Asistente web (React 19 + Vite 6 + Tailwind 4) para modelar un backend Spring Boot (proyecto, arquitectura, entidades y relaciones, opciones) y generarlo. Incluye el BFF de la fábrica (`server/`, Express + TypeScript), que orquesta el generador, la API de relaciones, Project Checker y la revisión con IA. Los contratos están en `../docs/FABRICA.md`.

Hay dos formas de generar:

- **Local** ("Descargar (generación local, sin revisión)"): la genera el navegador con `src/lib/generator.ts`. No pasa ninguna revisión.
- **Vía API** ("Generar vía API"): crea un job en el BFF, que llama a generator-api, escribe el proyecto en `../.factory-workspace/<jobId>/`, lo pasa por Project Checker y por la revisión de DiscordIA, y ofrece el ZIP.

## Arranque

Requisitos: Node 22. Después de `npm install`:

| Comando | Qué arranca |
|---|---|
| `npm run dev:all` | Vite (3000) y BFF (3100) juntos |
| `npm run dev` | Solo Vite en http://127.0.0.1:3000 (redirige `/factory` al BFF) |
| `npm run dev:server` | Solo el BFF, con recarga |
| `npm run start:server` | Solo el BFF |
| `npm test` | Tests (vitest) |
| `npm run lint` | `tsc --noEmit` del frontend y del servidor |
| `npm run build` | Build de producción del frontend |

### Fábrica completa

Cada servicio vive en su propio repositorio y se arranca por separado. Todos escuchan en 127.0.0.1.

| Servicio | Puerto | Cómo se arranca |
|---|---|---|
| Backend-Skeleton (Vite) | 3000 | `npm run dev` (o `dev:all`) |
| BFF de la fábrica | 3100 | `npm run dev:server` (o `dev:all`) |
| generator-api | 8080 | En `dynamic-backend-generator` (ver su README) |
| API de relaciones (RelacionarClases) | 8095 | En `RelacionarClases` (ver su README) |
| Project Checker | 8765 | `ProjectChecker.bat` en su directorio |
| API de DiscordIA | 3001 | `npm run start:api` en DiscordIA |

El indicador "Servicios" del paso 5 muestra cuáles responden (`GET /factory/health`). Si un servicio no está, el job lo refleja:

- Sin generator-api, el job termina en `failed` con el motivo.
- Si Project Checker no responde o está ocupado con otro análisis, su paso queda en `skipped`.
- Sin `REVIEWER_API_KEY` o sin DiscordIA, la revisión queda en `skipped`.

## Variables

Se leen de `.env.local` o `.env` (ver `.env.example`; no subas claves a git).

| Variable | Por defecto | Uso |
|---|---|---|
| `VITE_FACTORY_URL` | `http://127.0.0.1:3100` | Destino del proxy `/factory` de Vite |
| `FACTORY_HOST` / `FACTORY_PORT` | `127.0.0.1` / `3100` | Dirección del BFF |
| `FACTORY_WORKSPACE` | `../.factory-workspace` | Proyectos generados; se borran a las 24 h |
| `GENERATOR_URL` | `http://127.0.0.1:8080` | generator-api |
| `RELATIONS_URL` | `http://127.0.0.1:8095` | API de relaciones |
| `CHECKER_URL` | `http://127.0.0.1:8765` | Project Checker |
| `CHECKER_HOME` | `D:\APPDirectives\uok-util` | Directorio de Project Checker; su `output_dir` (`./reportes`) es relativo a él |
| `CHECKER_OUTPUT_DIR` | (vacío) | Sustituye al `output_dir` que devuelve Project Checker |
| `CHECKER_OWASP` | `false` | Activa OWASP Dependency-Check (por defecto solo UTF-8) |
| `CHECKER_TIMEOUT_MS` / `CHECKER_POLL_MS` | `600000` / `2000` | Espera máxima y sondeo de Project Checker |
| `REVIEWER_URL` | `http://127.0.0.1:3001` | API de DiscordIA |
| `REVIEWER_API_KEY` | (vacío) | `WEBHOOK_API_KEY` de DiscordIA. Solo la usa el servidor |

Hay más límites y timeouts en `.env.example`.

## Estructura

- `src/`: frontend. Las URLs están solo en `src/lib/services.ts`.
- `shared/`: código común a frontend y BFF: reglas de nombres, tipos del contrato 3.4 y el mapeo `ProjectConfig -> GenerationRequest` (`shared/mapping.ts`). Lo que el generador no admite (Enum, `minLength`, `pattern`, `notEmpty`, arquitecturas distintas de MVC y hexagonal) se devuelve como aviso en el job.
- `server/`: BFF. `app.ts` (rutas), `jobs.ts` (cola secuencial), `steps/` (generador, Project Checker, revisión) y `workspace.ts` (escritura segura, ZIP y limpieza).
