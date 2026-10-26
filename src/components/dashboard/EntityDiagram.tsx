import React, { useEffect, useRef, useState, useCallback } from 'react';
import mermaid from 'mermaid';
import { AnimatePresence, motion } from 'motion/react';
import { ProjectConfig } from '../../types';
import { Network, Maximize2, Minimize2, X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface Props {
  config: ProjectConfig;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

export function EntityDiagram({ config, expanded = false, onToggleExpand }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [zoom, setZoom] = useState(1);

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

  const handleZoomIn = useCallback(() => setZoom(z => Math.min(z + 0.25, 3)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(z - 0.25, 0.5)), []);
  const handleZoomReset = useCallback(() => setZoom(1), []);

  // Reset zoom when closing expanded view
  useEffect(() => {
    if (!expanded) setZoom(1);
  }, [expanded]);

  if (config.entities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center bg-gray-50/50 dark:bg-slate-800/50 rounded-2xl border border-gray-100 dark:border-slate-700">
         <Network className="w-8 h-8 text-gray-300 dark:text-slate-600 mb-3" />
         <p className="text-[10px] font-black uppercase text-gray-400 dark:text-slate-500 tracking-widest">No Model Defined</p>
      </div>
    );
  }

  return (
    <div className="overflow-auto bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 min-h-[200px] flex items-center justify-center">
      {svgContent ? (
        <div 
          className="w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.2s ease' }}
          dangerouslySetInnerHTML={{ __html: svgContent }} 
        />
      ) : (
        <p className="text-[10px] font-black uppercase text-gray-400 dark:text-slate-500 tracking-widest animate-pulse">Rendering Diagram...</p>
      )}
    </div>
  );
}

/** Fullscreen modal for the Entity Diagram */
export function EntityDiagramModal({ config, isOpen, onClose }: { config: ProjectConfig; isOpen: boolean; onClose: () => void }) {
  const [svgContent, setSvgContent] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setZoom(1);
      setPanOffset({ x: 0, y: 0 });
      return;
    }

    mermaid.initialize({ 
      startOnLoad: false, 
      theme: 'base',
      themeVariables: {
        fontFamily: 'JetBrains Mono',
        fontSize: '14px',
        primaryColor: '#f8fafc',
        primaryTextColor: '#0f172a',
        primaryBorderColor: '#cbd5e1',
        lineColor: '#64748b',
        secondaryColor: '#f1f5f9',
        tertiaryColor: '#fff'
      }
    });

    const generateDiagram = async () => {
      if (config.entities.length === 0) {
        setSvgContent('');
        return;
      }

      let diagram = 'erDiagram\n';

      config.entities.forEach(entity => {
        entity.relations.forEach(rel => {
          let relationship = '||--o|';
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

      config.entities.forEach(entity => {
        diagram += `  ${entity.name} {\n`;
        entity.fields.forEach(field => {
          const pType = field.type.length > 15 ? field.type.substring(0, 15) : field.type;
          diagram += `    ${pType} ${field.name}\n`;
        });
        diagram += `  }\n`;
      });

      try {
        const id = 'mermaid-modal-' + Math.random().toString(36).substring(7);
        const { svg } = await mermaid.render(id, diagram);
        setSvgContent(svg);
      } catch (err) {
        console.error('Mermaid render failed', err);
      }
    };

    generateDiagram();
  }, [isOpen, config.entities]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleZoomIn = useCallback(() => setZoom(z => Math.min(z + 0.25, 4)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(z - 0.25, 0.25)), []);
  const handleZoomReset = useCallback(() => { setZoom(1); setPanOffset({ x: 0, y: 0 }); }, []);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom(z => Math.min(Math.max(z + delta, 0.25), 4));
  }, []);

  // Pan handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsPanning(true);
      setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  }, [panOffset]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning) return;
    setPanOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }, [isPanning, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Entity Diagram Preview"
        >
          {/* Backdrop */}
          <motion.div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Modal Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className="relative w-[90vw] h-[85vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/40">
                  <Network className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">Entity Relationship Diagram</h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {config.entities.length} {config.entities.length === 1 ? 'entity' : 'entities'} &middot; {config.entities.reduce((acc, e) => acc + e.relations.length, 0)} relationships
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Zoom controls */}
                <div className="flex items-center gap-1 px-2 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    onClick={handleZoomOut}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    title="Zoom Out"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 min-w-[3rem] text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    onClick={handleZoomIn}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    title="Zoom In"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />
                  <button
                    onClick={handleZoomReset}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    title="Reset View"
                    aria-label="Reset zoom and position"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {/* Close button */}
                <button
                  onClick={onClose}
                  className="p-2.5 hover:bg-red-50 dark:hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-red-200 dark:hover:border-slate-600 text-slate-400 hover:text-red-500"
                  title="Close (Esc)"
                  aria-label="Close diagram preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Diagram Canvas */}
            <div 
              ref={containerRef}
              className="flex-1 overflow-hidden cursor-grab active:cursor-grabbing bg-slate-50/50 dark:bg-slate-950/50 relative"
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              {/* Grid background */}
              <div 
                className="absolute inset-0 opacity-30 dark:opacity-10"
                style={{
                  backgroundImage: 'radial-gradient(circle at 1px 1px, #cbd5e1 0.5px, transparent 0)',
                  backgroundSize: '20px 20px'
                }}
              />

              <div 
                className="w-full h-full flex items-center justify-center p-8"
                style={{ 
                  transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: isPanning ? 'none' : 'transform 0.2s ease'
                }}
              >
                {svgContent ? (
                  <div 
                    className="[&>svg]:max-w-none [&>svg]:h-auto select-none"
                    dangerouslySetInnerHTML={{ __html: svgContent }} 
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Rendering diagram...</p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer hint */}
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shrink-0">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                Scroll to zoom &middot; Drag to pan &middot; Esc to close
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                  {config.entities.length} entities
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
