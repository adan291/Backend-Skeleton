import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ProjectConfig, Entity, Field, Relation } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';
import { Card, CardContent } from '../ui/Card';
import { Plus, Trash2, ChevronDown, Database, Box, Link2, Settings2, Sparkles, Layers, Search, Code2 } from 'lucide-react';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

const ENTITY_TEMPLATES: Record<string, Partial<Entity>> = {
  User: {
    name: 'User',
    description: 'System user entity',
    fields: [
      { id: 'u1', name: 'username', type: 'String', nullable: false, unique: true, length: 50, notEmpty: true, description: '', minLength: null, maxLength: null },
      { id: 'u2', name: 'email', type: 'String', nullable: false, unique: true, length: 100, notEmpty: true, description: '', minLength: null, maxLength: null },
      { id: 'u3', name: 'password', type: 'String', nullable: false, unique: false, length: 255, notEmpty: true, description: '', minLength: null, maxLength: null },
      { id: 'u4', name: 'role', type: 'Enum', nullable: false, unique: false, customEnumValues: 'USER,ADMIN,VIEWER', description: '', length: null, notEmpty: false, minLength: null, maxLength: null }
    ]
  },
  Product: {
    name: 'Product',
    description: 'Catalog product entity',
    fields: [
      { id: 'p1', name: 'name', type: 'String', nullable: false, unique: true, length: 100, notEmpty: true, description: '', minLength: null, maxLength: null },
      { id: 'p2', name: 'description', type: 'String', nullable: true, unique: false, length: 1000, notEmpty: false, description: '', minLength: null, maxLength: null },
      { id: 'p3', name: 'sku', type: 'String', nullable: false, unique: true, length: 20, notEmpty: true, description: '', minLength: null, maxLength: null },
      { id: 'p4', name: 'price', type: 'BigDecimal', nullable: false, unique: false, description: '', length: null, notEmpty: false, minLength: null, maxLength: null }
    ]
  },
  Order: {
    name: 'Order',
    description: 'Customer order entity',
    fields: [
      { id: 'o1', name: 'orderNumber', type: 'String', nullable: false, unique: true, length: 32, notEmpty: true, description: '', minLength: null, maxLength: null },
      { id: 'o2', name: 'totalAmount', type: 'BigDecimal', nullable: false, unique: false, description: '', length: null, notEmpty: false, minLength: null, maxLength: null },
      { id: 'o3', name: 'status', type: 'Enum', nullable: false, unique: false, customEnumValues: 'PENDING,PAID,SHIPPED,CANCELLED', description: '', length: null, notEmpty: false, minLength: null, maxLength: null }
    ]
  }
};

export function Step3Entities({ config, updateConfig }: Props) {
  const [expandedEntityId, setExpandedEntityId] = useState<string | null>(null);

  const addEntity = useCallback(() => {
    const newEntity: Entity = {
      id: Date.now().toString(),
      name: `Entity${config.entities.length + 1}`,
      description: '',
      fields: [{ id: Date.now().toString() + 'f', name: 'id', type: 'Long', nullable: false, unique: true, description: '', length: null, minLength: null, maxLength: null, notEmpty: false }],
      relations: [],
      auditFields: true,
      softDelete: false
    };
    updateConfig(prev => ({ ...prev, entities: [...prev.entities, newEntity] }));
    setExpandedEntityId(newEntity.id);
  }, [config.entities.length, updateConfig]);

  const addTemplate = useCallback((templateName: string) => {
    const template = ENTITY_TEMPLATES[templateName];
    const newEntity: Entity = {
      id: Date.now().toString(),
      name: template.name!,
      description: template.description || '',
      fields: [
        { id: Date.now().toString() + 'id', name: 'id', type: 'Long', nullable: false, unique: true, description: 'Primary key', length: null, minLength: null, maxLength: null, notEmpty: false },
        ...(template.fields?.map(f => ({ ...f, id: Math.random().toString(36).substr(2, 9) })) || [])
      ] as Field[],
      relations: [],
      auditFields: true,
      softDelete: false
    };
    updateConfig(prev => ({ ...prev, entities: [...prev.entities, newEntity] }));
    setExpandedEntityId(newEntity.id);
  }, [updateConfig]);

  const removeEntity = useCallback((id: string) => {
    updateConfig(prev => {
      const entityToRemove = prev.entities.find(e => e.id === id);
      const entityName = entityToRemove?.name || '';
      
      // Filter out the entity itself, and also clean up any relations that point to it
      const nextEntities = prev.entities
        .filter(e => e.id !== id)
        .map(e => ({
          ...e,
          relations: e.relations.filter(r => r.targetEntity !== entityName)
        }));

      return { ...prev, entities: nextEntities };
    });
    if (expandedEntityId === id) setExpandedEntityId(null);
  }, [expandedEntityId, updateConfig]);

  const updateEntity = useCallback((id: string, updates: Partial<Entity>) => {
    updateConfig(prev => {
      let refinedUpdates = { ...updates };
      
      // Auto-pascal case entity names
      if (refinedUpdates.name !== undefined) {
         let newName = refinedUpdates.name.replace(/[^a-zA-Z0-9]/g, '');
         if (newName.length > 0) {
           newName = newName.charAt(0).toUpperCase() + newName.slice(1);
         }
         refinedUpdates.name = newName;
      }

      return {
        ...prev,
        entities: prev.entities.map(e => e.id === id ? { ...e, ...refinedUpdates } : e)
      };
    });
  }, [updateConfig]);

  const addField = useCallback((entityId: string) => {
    updateConfig(prev => ({
      ...prev,
      entities: prev.entities.map(e => e.id === entityId ? {
        ...e,
        fields: [...e.fields, { 
          id: Date.now().toString(), 
          name: 'newField', 
          type: 'String', 
          length: 255, 
          nullable: true, 
          unique: false,
          description: '',
          minLength: null,
          maxLength: null,
          notEmpty: false
        }]
      } : e)
    }));
  }, [updateConfig]);

  const addRelation = useCallback((entityId: string) => {
    updateConfig(prev => ({
      ...prev,
      entities: prev.entities.map(e => e.id === entityId ? {
        ...e,
        relations: [...e.relations, { id: Date.now().toString(), type: 'ManyToOne', targetEntity: '' }]
      } : e)
    }));
  }, [updateConfig]);

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-gray-50 pb-8">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-gray-900">Domain Modeler</h3>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-widest mt-1">Design your JPA entities and relationship graph</p>
        </div>
        <div className="flex gap-2">
           <div className="relative group/tpl">
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 bg-gray-900 text-white text-[10px] rounded opacity-0 group-hover/tpl:opacity-100 transition-opacity pointer-events-none font-bold uppercase tracking-widest whitespace-nowrap">
                Quick Start Templates
              </div>
              <div className="flex gap-1 p-1 bg-gray-100 rounded-xl border border-gray-200">
                {Object.keys(ENTITY_TEMPLATES).map(name => (
                  <button
                    key={name}
                    onClick={() => addTemplate(name)}
                    className="px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-tight hover:bg-white hover:shadow-sm transition-all text-gray-600 hover:text-blue-600"
                  >
                    + {name}
                  </button>
                ))}
              </div>
           </div>
           <Button onClick={addEntity} className="bg-blue-600 hover:bg-blue-700 h-10 px-5 rounded-xl shadow-lg shadow-blue-100">
             <Plus className="w-4 h-4 mr-2" /> <span className="font-bold">New Entity</span>
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <AnimatePresence mode="popLayout">
          {config.entities.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-24 border border-dashed border-gray-200 rounded-3xl bg-gray-50/50"
            >
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center text-gray-300 mb-4 border border-gray-100">
                 <Database className="w-8 h-8" />
              </div>
              <p className="text-gray-400 font-bold text-sm tracking-tight">System Registry Empty</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase mt-1 tracking-widest">Awaiting Domain Initialization</p>
            </motion.div>
          ) : (
            config.entities.map((entity, index) => (
              <EntityCard 
                key={entity.id}
                entity={entity}
                index={index}
                isExpanded={expandedEntityId === entity.id}
                onToggle={() => setExpandedEntityId(expandedEntityId === entity.id ? null : entity.id)}
                onRemove={() => removeEntity(entity.id)}
                onUpdate={updates => updateEntity(entity.id, updates)}
                allEntities={config.entities}
                onAddField={() => addField(entity.id)}
                onAddRelation={() => addRelation(entity.id)}
              />
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function EntityCard({ entity, index, isExpanded, onToggle, onRemove, onUpdate, allEntities, onAddField, onAddRelation }: any) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className={`rounded-[2rem] border transition-all duration-500 overflow-hidden ${
        isExpanded ? 'bg-white border-blue-200 ring-8 ring-blue-50/30 shadow-industrial' : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm'
      }`}
    >
      <div 
        className={`px-8 py-6 flex items-center justify-between cursor-pointer group ${isExpanded ? 'border-b border-gray-50 bg-gray-50/10' : ''}`}
        onClick={onToggle}
      >
        <div className="flex items-center gap-6">
           <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-sm border border-white/10 ${
             isExpanded ? 'bg-brand text-white rotate-6' : 'bg-gray-50 text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-500'
           }`}>
             <Box className="w-6 h-6" />
           </div>
           <div>
             <div className="flex items-center gap-3">
                <span className="text-[10px] font-black text-gray-300 font-mono tracking-widest">REG_0{index + 1}</span>
                <h4 className="text-base font-black tracking-tight text-gray-900 group-hover:text-blue-600 transition-colors uppercase leading-none">{entity.name}</h4>
             </div>
             <div className="flex gap-5 mt-1.5 opacity-60">
                <span className="text-[9px] text-gray-500 font-black uppercase tracking-[0.1em] flex items-center gap-1.5">
                  <Layers className="w-3 h-3" /> {entity.fields.length} ATTR
                </span>
                <span className="text-[9px] text-gray-500 font-black uppercase tracking-[0.1em] flex items-center gap-1.5">
                  <Link2 className="w-3 h-3" /> {entity.relations.length} LINKS
                </span>
             </div>
           </div>
        </div>
        <div className="flex items-center gap-4">
           {isExpanded ? (
              <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg text-red-400 border-red-50 hover:bg-red-50 hover:text-red-600" onClick={(e) => { e.stopPropagation(); onRemove(); }}>
                <Trash2 className="w-4 h-4" />
              </Button>
           ) : (
              <ChevronDown className="w-5 h-5 text-gray-300 group-hover:text-gray-400 transition-colors" />
           )}
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-8 space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                  {/* Identity settings */}
                  <section className="space-y-6">
                    <div className="flex items-center gap-2.5 border-b border-gray-50 pb-4">
                        <Settings2 className="w-4 h-4 text-gray-400" />
                        <h5 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Class Registry</h5>
                    </div>
                    <div className="space-y-6">
                        <Input 
                            label="Entity Class Name" 
                            value={entity.name} 
                            onChange={e => onUpdate({ name: e.target.value })} 
                            className="font-bold tracking-tight"
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <Checkbox 
                                label="Auditing (Envers)" 
                                checked={entity.auditFields}
                                onChange={() => onUpdate({ auditFields: !entity.auditFields })}
                            />
                            <Checkbox 
                                label="Soft Delete" 
                                checked={entity.softDelete}
                                onChange={() => onUpdate({ softDelete: !entity.softDelete })}
                            />
                        </div>
                    </div>
                  </section>
                  
                  {/* Visual Preview / Info */}
                  <div className="bg-gray-50 rounded-2xl border border-gray-100 p-6 space-y-4">
                      <div className="flex items-center gap-2">
                          <Code2 className="w-4 h-4 text-blue-500" />
                          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">JPA Mapping Preview</span>
                      </div>
                      <div className="font-mono text-[10px] space-y-1 text-gray-600 bg-white p-4 rounded-xl border border-gray-100 shadow-inner">
                          <p className="text-purple-600">@Entity</p>
                          <p className="text-purple-600">@Table(name = "{entity.name?.toLowerCase() || '...'}")</p>
                          <p><span className="text-blue-600">public class</span> {entity.name || '...'} &#123;</p>
                          <div className="pl-4 opacity-40">
                              <p>@Id @GeneratedValue</p>
                              <p>private Long id;</p>
                              <p>// {entity.fields.length - 1} more attributes...</p>
                          </div>
                          <p>&#125;</p>
                      </div>
                  </div>
              </div>

              <section className="space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-4">
                   <div className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4 text-gray-400" />
                      <h5 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Schema Attributes</h5>
                   </div>
                   <Button size="sm" variant="outline" onClick={onAddField} className="h-7 px-3 text-[10px] border-gray-100 rounded-lg bg-white shadow-sm hover:blue-50 hover:text-blue-600 transition-all">
                     <Plus className="w-3 h-3 mr-1" /> Add Attribute
                   </Button>
                </div>
                
                <div className="space-y-3">
                  <div className="grid grid-cols-12 gap-4 px-4 py-2 border-b border-gray-50">
                    <div className="col-span-4 text-[9px] font-bold text-gray-400 uppercase tracking-widest italic font-serif opacity-70">Field Component</div>
                    <div className="col-span-3 text-[9px] font-bold text-gray-400 uppercase tracking-widest italic font-serif opacity-70">Data Type</div>
                    <div className="col-span-2 text-[9px] font-bold text-gray-400 uppercase tracking-widest italic font-serif text-center opacity-70">Flags</div>
                    <div className="col-span-2 text-[9px] font-bold text-gray-400 uppercase tracking-widest italic font-serif text-center opacity-70">Precision</div>
                  </div>
                  {entity.fields.map((field: Field, fIndex: number) => (
                    <FieldRow 
                      key={field.id} 
                      field={field} 
                      onUpdate={(updates: any) => {
                        const nextFields = [...entity.fields];
                        
                        // Enforce camelCase and alphanumeric for field names (except 'id')
                        if (updates.name !== undefined && field.name !== 'id') {
                           let newName = updates.name.replace(/[^a-zA-Z0-9]/g, '');
                           if (newName.length > 0) {
                             newName = newName.charAt(0).toLowerCase() + newName.slice(1);
                           }
                           updates.name = newName;
                        }

                        nextFields[fIndex] = { ...field, ...updates };
                        onUpdate({ fields: nextFields });
                      }}
                      onRemove={() => {
                        onUpdate({ fields: entity.fields.filter((_: any, i: number) => i !== fIndex) });
                      }}
                    />
                  ))}
                </div>
              </section>

              <section className="space-y-6">
                <div className="flex items-center justify-between border-b border-gray-50 pb-4">
                   <div className="flex items-center gap-2.5">
                      <Link2 className="w-4 h-4 text-gray-400" />
                      <h5 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Structural Links</h5>
                   </div>
                   <Button size="sm" variant="outline" onClick={onAddRelation} className="h-7 px-3 text-[10px] border-gray-100 rounded-lg bg-white shadow-sm transition-all">
                     <Plus className="w-3 h-3 mr-1" /> Establish Link
                   </Button>
                </div>

                {entity.relations.length === 0 ? (
                  <div className="bg-gray-50/50 p-8 rounded-3xl border-2 border-dashed border-gray-100 text-center">
                    <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider italic">Network Graph Isolated</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {entity.relations.map((rel: Relation, rIndex: number) => (
                      <RelationRow 
                        key={rel.id}
                        relation={rel}
                        allEntities={allEntities}
                        onUpdate={(updates: any) => {
                          const nextRels = [...entity.relations];
                          nextRels[rIndex] = { ...rel, ...updates };
                          onUpdate({ relations: nextRels });
                        }}
                        onRemove={() => {
                          onUpdate({ relations: entity.relations.filter((_: any, i: number) => i !== rIndex) });
                        }}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const FieldRow = React.memo(({ field, onUpdate, onRemove }: any) => {
  return (
    <div className="grid grid-cols-12 gap-4 items-center group/row p-2 hover:bg-gray-50/50 rounded-xl transition-all border border-transparent hover:border-gray-100">
      <div className="col-span-4">
        <Input 
          value={field.name} 
          onChange={e => onUpdate({ name: e.target.value })} 
          className="h-10 text-xs font-mono font-bold bg-white"
          disabled={field.name === 'id'}
        />
      </div>
      <div className="col-span-3">
        <Select 
          value={field.type} 
          onChange={e => onUpdate({ type: e.target.value })} 
          className="h-10 text-[11px] font-bold bg-white"
          disabled={field.name === 'id'}
          options={[
            { value: 'String', label: 'String' },
            { value: 'Long', label: 'Long (Int64)' },
            { value: 'Integer', label: 'Integer (Int32)' },
            { value: 'Double', label: 'Double (Float64)' },
            { value: 'BigDecimal', label: 'BigDecimal (Money)' },
            { value: 'Boolean', label: 'Boolean (Flag)' },
            { value: 'LocalDateTime', label: 'Timestamp' },
            { value: 'LocalDate', label: 'LocalDate' },
            { value: 'Enum', label: 'Enum (Select)' },
            { value: 'UUID', label: 'UUID (Safe ID)' }
          ]}
        />
      </div>
      <div className="col-span-2 flex items-center justify-center gap-5">
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">Unique</span>
          <Checkbox checked={field.unique} onChange={() => onUpdate({ unique: !field.unique })} />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">Empty</span>
          <Checkbox checked={!field.nullable} onChange={() => onUpdate({ nullable: !field.nullable })} />
        </div>
      </div>
      <div className="col-span-2 flex flex-col items-center gap-1.5">
         {field.type === 'String' ? (
            <div className="w-full flex gap-1">
              <div className="w-1/2">
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter block text-center mb-1">Max</span>
                <Input 
                  type="number" 
                  value={field.length || ''} 
                  onChange={e => onUpdate({ length: parseInt(e.target.value) || null })}
                  className="h-8 w-full text-center text-[10px] font-mono bg-white px-1"
                  placeholder="255"
                />
              </div>
              <div className="w-1/2">
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter block text-center mb-1">Regex</span>
                <Input 
                  type="text" 
                  value={field.pattern || ''} 
                  onChange={e => onUpdate({ pattern: e.target.value })}
                  className="h-8 w-full text-center text-[10px] font-mono bg-white px-1"
                  placeholder=".*"
                  title="Validation Regex Pattern"
                />
              </div>
            </div>
         ) : field.type === 'Enum' ? (
            <>
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">Values</span>
                <Input 
                    value={field.customEnumValues || ''} 
                    onChange={e => onUpdate({ customEnumValues: e.target.value })}
                    className="h-8 w-full text-[9px] font-mono bg-white"
                    placeholder="A,B,C"
                />
            </>
         ) : (
            <div className="h-10 flex items-center justify-center opacity-20"><Search className="w-4 h-4" /></div>
         )}
      </div>
      <div className="col-span-1 flex justify-end">
        {field.name !== 'id' && (
            <Button variant="outline" size="sm" onClick={onRemove} className="opacity-0 group-hover/row:opacity-100 h-8 w-8 p-0 text-gray-300 hover:text-red-500 border-0 bg-transparent transition-all">
                <Trash2 className="w-3.5 h-3.5" />
            </Button>
        )}
      </div>
    </div>
  );
});

const RelationRow = React.memo(({ relation, allEntities, onUpdate, onRemove }: any) => {
  return (
    <div className="grid grid-cols-12 gap-6 items-center bg-gray-50/50 border border-gray-100 p-5 rounded-2xl group/rel hover:border-gray-200 transition-all">
      <div className="col-span-3">
        <Select 
          label="Cardinality"
          value={relation.type} 
          onChange={e => onUpdate({ type: e.target.value })} 
          className="h-10 text-[10px] font-bold bg-white"
          options={[
            { value: 'ManyToOne', label: 'Many To One (↑)' },
            { value: 'OneToMany', label: 'One To Many (↓)' },
            { value: 'OneToOne', label: 'One To One (↔)' },
            { value: 'ManyToMany', label: 'Many To Many (∞)' }
          ]}
        />
      </div>
      <div className="col-span-4">
        <Select 
          label="Target Node"
          value={relation.targetEntity} 
          onChange={e => onUpdate({ targetEntity: e.target.value })}
          className="h-10 text-[10px] font-bold bg-white"
          options={[
              { value: '', label: 'Select Endpoint...' },
              ...allEntities.map((e: Entity) => ({ value: e.name, label: e.name.toUpperCase() }))
          ]}
        />
      </div>
      <div className="col-span-4">
        {/* We can add bi-directional toggle or mappedBy field here if needed */}
        <div className="p-3 bg-white rounded-xl border border-gray-100 flex items-center gap-3">
             <div className="w-6 h-6 rounded bg-blue-50 flex items-center justify-center text-blue-500 uppercase text-[8px] font-bold">FK</div>
             <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tight">AUTO MANAGED IDENTIFIER</p>
        </div>
      </div>
      <div className="col-span-1 flex justify-end">
        <Button variant="outline" size="sm" onClick={onRemove} className="h-8 w-8 p-0 text-gray-300 hover:text-red-500 border-0 bg-transparent opacity-0 group-hover/rel:opacity-100 transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
});
