import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { ProjectConfig } from '../../types';
import { Network } from 'lucide-react';

interface Props {
  config: ProjectConfig;
}

export function EntityDiagram({ config }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');

  useEffect(() => {
    mermaid.initialize({ 
      startOnLoad: false, 
      theme: 'base',
      themeVariables: {
        fontFamily: 'JetBrains Mono',
        primaryColor: '#f8fafc',
        primaryTextColor: '#0f172a',
        primaryBorderColor: '#e2e8f0',
        lineColor: '#94a3b8',
        secondaryColor: '#f1f5f9',
        tertiaryColor: '#fff'
      }
    });
  }, []);

  useEffect(() => {
    const generateDiagram = async () => {
      if (config.entities.length === 0) {
        setSvgContent('');
        return;
      }

      let diagram = 'erDiagram\n';

      // Define relations
      config.entities.forEach(entity => {
        entity.relations.forEach(rel => {
          let relationship = '||--o|'; // default fallback
          switch (rel.type) {
            case 'OneToMany': relationship = '||--o{'; break;
            case 'ManyToOne': relationship = '}o--||'; break;
            case 'ManyToMany': relationship = '}o--o{'; break;
            case 'OneToOne': relationship = '||--||'; break;
          }
          if (rel.targetEntity) {
            diagram += `  ${entity.name} ${relationship} ${rel.targetEntity} : "${rel.type}"\n`;
          }
        });
      });

      // Define attributes
      config.entities.forEach(entity => {
        diagram += `  ${entity.name} {\n`;
        entity.fields.forEach(field => {
          // mermaid expects: type name
          // Just taking the first 15 chars if too long
          const pType = field.type.length > 15 ? field.type.substring(0, 15) : field.type;
          diagram += `    ${pType} ${field.name}\n`;
        });
        diagram += `  }\n`;
      });

      try {
        const id = 'mermaid-diagram-' + Math.random().toString(36).substring(7);
        const { svg } = await mermaid.render(id, diagram);
        setSvgContent(svg);
      } catch (err) {
        console.error('Mermaid render failed', err);
      }
    };

    generateDiagram();
  }, [config.entities]);

  if (config.entities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center bg-gray-50/50 rounded-2xl border border-gray-100">
         <Network className="w-8 h-8 text-gray-300 mb-3" />
         <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">No Model Defined</p>
      </div>
    );
  }

  return (
    <div className="overflow-auto bg-white rounded-2xl border border-gray-100 p-4 min-h-[200px] flex items-center justify-center">
      {svgContent ? (
        <div 
          className="w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svgContent }} 
        />
      ) : (
        <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest animate-pulse">Rendering Diagram...</p>
      )}
    </div>
  );
}
