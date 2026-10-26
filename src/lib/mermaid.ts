import type { ProjectConfig } from '../types';

type Mermaid = typeof import('mermaid').default;

let loader: Promise<Mermaid> | null = null;

/** Carga mermaid bajo demanda (chunk aparte). */
function loadMermaid(): Promise<Mermaid> {
  if (!loader) {
    loader = import('mermaid').then(m => m.default).catch(err => {
      loader = null;
      throw err;
    });
  }
  return loader;
}

const SAFE_TOKEN = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Construye el diagrama ER. Omite nombres que no sean identificadores válidos. */
export function buildErDiagram(config: ProjectConfig): string {
  const names = new Set(config.entities.map(e => e.name).filter(n => SAFE_TOKEN.test(n)));
  let diagram = 'erDiagram\n';
  config.entities.forEach(entity => {
    if (!names.has(entity.name)) return;
    entity.relations.forEach(rel => {
      if (!rel.targetEntity || !names.has(rel.targetEntity)) return;
      let relationship = '||--o|';
      switch (rel.type) {
        case 'OneToMany': relationship = '||--o{'; break;
        case 'ManyToOne': relationship = '}o--||'; break;
        case 'ManyToMany': relationship = '}o--o{'; break;
        case 'OneToOne': relationship = '||--||'; break;
      }
      diagram += `  ${entity.name} ${relationship} ${rel.targetEntity} : "${rel.type}"\n`;
    });
  });
  config.entities.forEach(entity => {
    if (!names.has(entity.name)) return;
    diagram += `  ${entity.name} {\n`;
    entity.fields.forEach(field => {
      if (!SAFE_TOKEN.test(field.name) || !SAFE_TOKEN.test(field.type)) return;
      const pType = field.type.length > 15 ? field.type.substring(0, 15) : field.type;
      diagram += `    ${pType} ${field.name}\n`;
    });
    diagram += `  }\n`;
  });
  return diagram;
}

/** Renderiza con securityLevel 'strict' (mermaid sanea el SVG y desactiva HTML en etiquetas). */
export async function renderMermaid(
  idPrefix: string,
  diagram: string,
  themeVariables: Record<string, string>,
): Promise<string> {
  const mermaid = await loadMermaid();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables,
  });
  const id = `${idPrefix}-${Math.random().toString(36).substring(2, 9)}`;
  const { svg } = await mermaid.render(id, diagram);
  return svg;
}
