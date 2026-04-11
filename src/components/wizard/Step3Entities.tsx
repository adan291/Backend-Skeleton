import React, { useState } from 'react';
import { ProjectConfig, Entity, Field, Relation } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

export function Step3Entities({ config, updateConfig }: Props) {
  const [expandedEntity, setExpandedEntity] = useState<string | null>(null);

  const addEntity = () => {
    const newEntity: Entity = {
      id: Date.now().toString(),
      name: 'NewEntity',
      description: '',
      fields: [{ id: Date.now().toString() + 'f', name: 'id', description: 'Primary key', type: 'Long', nullable: false, unique: true, length: null, minLength: null, maxLength: null, notEmpty: false }],
      relations: [],
      auditFields: true,
      softDelete: false
    };
    updateConfig(prev => ({ ...prev, entities: [...prev.entities, newEntity] }));
    setExpandedEntity(newEntity.id);
  };

  const removeEntity = (id: string) => {
    updateConfig(prev => ({ ...prev, entities: prev.entities.filter(e => e.id !== id) }));
  };

  const updateEntity = (id: string, updater: (e: Entity) => Entity) => {
    updateConfig(prev => ({
      ...prev,
      entities: prev.entities.map(e => e.id === id ? updater(e) : e)
    }));
  };

  const addField = (entityId: string) => {
    updateEntity(entityId, e => ({
      ...e,
      fields: [...e.fields, { id: Date.now().toString(), name: 'newField', description: '', type: 'String', nullable: true, unique: false, length: 255, minLength: null, maxLength: null, notEmpty: false }]
    }));
  };

  const removeField = (entityId: string, fieldId: string) => {
    updateEntity(entityId, e => ({
      ...e,
      fields: e.fields.filter(f => f.id !== fieldId)
    }));
  };

  const updateField = (entityId: string, fieldId: string, field: keyof Field, value: any) => {
    updateEntity(entityId, e => ({
      ...e,
      fields: e.fields.map(f => f.id === fieldId ? { ...f, [field]: value } : f)
    }));
  };

  const addRelation = (entityId: string) => {
    updateEntity(entityId, e => ({
      ...e,
      relations: [...e.relations, { id: Date.now().toString(), type: 'ManyToOne', targetEntity: '' }]
    }));
  };

  const removeRelation = (entityId: string, relationId: string) => {
    updateEntity(entityId, e => ({
      ...e,
      relations: e.relations.filter(r => r.id !== relationId)
    }));
  };

  const updateRelation = (entityId: string, relationId: string, field: keyof Relation, value: any) => {
    updateEntity(entityId, e => ({
      ...e,
      relations: e.relations.map(r => r.id === relationId ? { ...r, [field]: value } : r)
    }));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Domain Entities</h3>
        <Button onClick={addEntity} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Entity
        </Button>
      </div>

      {config.entities.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
          <p className="text-gray-500">No entities defined yet. Click "Add Entity" to start.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {config.entities.map(entity => (
            <Card key={entity.id} className="overflow-visible">
              <CardHeader className="py-3 px-4 flex flex-row items-center justify-between cursor-pointer" >
                <div className="flex items-center gap-2 flex-1" onClick={() => setExpandedEntity(expandedEntity === entity.id ? null : entity.id)}>
                  {expandedEntity === entity.id ? <ChevronDown className="w-5 h-5 text-gray-500" /> : <ChevronRight className="w-5 h-5 text-gray-500" />}
                  <span className="font-semibold text-gray-900">{entity.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <Input 
                    value={entity.name} 
                    onChange={e => updateEntity(entity.id, ent => ({ ...ent, name: e.target.value }))}
                    className="h-8 w-48"
                    placeholder="EntityName"
                    onClick={e => e.stopPropagation()}
                  />
                  <Input 
                    value={entity.description || ''} 
                    onChange={e => updateEntity(entity.id, ent => ({ ...ent, description: e.target.value }))}
                    className="h-8 w-64"
                    placeholder="Entity Description"
                    onClick={e => e.stopPropagation()}
                  />
                  <Button variant="danger" className="p-1.5 h-8 w-8 flex items-center justify-center" onClick={(e) => { e.stopPropagation(); removeEntity(entity.id); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              
              {expandedEntity === entity.id && (
                <CardContent className="p-4 bg-white border-t border-gray-100 space-y-6">
                  <div className="flex gap-6">
                    <Checkbox 
                      id={`audit-${entity.id}`} 
                      label="Audit Fields (createdAt, updatedAt)" 
                      checked={entity.auditFields}
                      onChange={e => updateEntity(entity.id, ent => ({ ...ent, auditFields: e.target.checked }))}
                    />
                    <Checkbox 
                      id={`soft-${entity.id}`} 
                      label="Soft Delete (deletedAt)" 
                      checked={entity.softDelete}
                      onChange={e => updateEntity(entity.id, ent => ({ ...ent, softDelete: e.target.checked }))}
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-medium text-sm text-gray-700">Fields</h4>
                      <Button variant="outline" className="text-xs py-1 px-2 h-auto" onClick={() => addField(entity.id)}>+ Add Field</Button>
                    </div>
                    <div className="space-y-2">
                      {entity.fields.map(field => (
                        <div key={field.id} className="flex flex-col gap-2 bg-gray-50 p-3 rounded-md border border-gray-200">
                          <div className="flex items-center gap-3">
                            <Input value={field.name} onChange={e => updateField(entity.id, field.id, 'name', e.target.value)} className="h-8 w-32" placeholder="name" />
                            <Select 
                              value={field.type} 
                              onChange={e => updateField(entity.id, field.id, 'type', e.target.value)}
                              className="h-8 w-32"
                              options={[
                                { value: 'String', label: 'String' },
                                { value: 'Long', label: 'Long' },
                                { value: 'Integer', label: 'Integer' },
                                { value: 'Boolean', label: 'Boolean' },
                                { value: 'LocalDate', label: 'LocalDate' },
                                { value: 'LocalDateTime', label: 'LocalDateTime' },
                                { value: 'BigDecimal', label: 'BigDecimal' },
                                { value: 'UUID', label: 'UUID' },
                                { value: 'Enum', label: 'Enum' }
                              ]}
                            />
                            <div className="flex items-center gap-2">
                              <Checkbox id={`null-${field.id}`} label="Nullable" checked={field.nullable} onChange={e => updateField(entity.id, field.id, 'nullable', e.target.checked)} />
                              <Checkbox id={`uniq-${field.id}`} label="Unique" checked={field.unique} onChange={e => updateField(entity.id, field.id, 'unique', e.target.checked)} />
                            </div>
                            <Input 
                              value={field.defaultValue || ''} 
                              onChange={e => updateField(entity.id, field.id, 'defaultValue', e.target.value)} 
                              className="h-8 w-32" 
                              placeholder="Default Value" 
                            />
                            <Button variant="danger" className="p-1.5 h-8 w-8 ml-auto flex items-center justify-center" onClick={() => removeField(entity.id, field.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <Input 
                              value={field.description || ''} 
                              onChange={e => updateField(entity.id, field.id, 'description', e.target.value)} 
                              className="h-8 flex-1" 
                              placeholder="Field Description" 
                            />
                            {field.type === 'String' && (
                              <>
                                <Input 
                                  type="number" 
                                  value={field.minLength || ''} 
                                  onChange={e => updateField(entity.id, field.id, 'minLength', e.target.value ? parseInt(e.target.value) : null)} 
                                  className="h-8 w-24" 
                                  placeholder="Min Len" 
                                />
                                <Input 
                                  type="number" 
                                  value={field.maxLength || ''} 
                                  onChange={e => updateField(entity.id, field.id, 'maxLength', e.target.value ? parseInt(e.target.value) : null)} 
                                  className="h-8 w-24" 
                                  placeholder="Max Len" 
                                />
                                <Checkbox id={`notempty-${field.id}`} label="Not Empty" checked={field.notEmpty} onChange={e => updateField(entity.id, field.id, 'notEmpty', e.target.checked)} />
                              </>
                            )}
                            {field.type === 'Enum' && (
                              <Input 
                                value={field.customEnumValues || ''} 
                                onChange={e => updateField(entity.id, field.id, 'customEnumValues', e.target.value)} 
                                className="h-8 w-64" 
                                placeholder="Values (e.g. USER,ADMIN)" 
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-medium text-sm text-gray-700">Relations</h4>
                      <Button variant="outline" className="text-xs py-1 px-2 h-auto" onClick={() => addRelation(entity.id)}>+ Add Relation</Button>
                    </div>
                    {entity.relations.length === 0 ? (
                      <p className="text-xs text-gray-500 italic">No relations defined.</p>
                    ) : (
                      <div className="space-y-2">
                        {entity.relations.map(relation => (
                          <div key={relation.id} className="flex items-center gap-3 bg-gray-50 p-2 rounded-md border border-gray-200">
                            <Select 
                              value={relation.type} 
                              onChange={e => updateRelation(entity.id, relation.id, 'type', e.target.value)}
                              className="h-8 w-40"
                              options={[
                                { value: 'OneToMany', label: 'OneToMany' },
                                { value: 'ManyToOne', label: 'ManyToOne' },
                                { value: 'ManyToMany', label: 'ManyToMany' },
                                { value: 'OneToOne', label: 'OneToOne' }
                              ]}
                            />
                            <span className="text-sm text-gray-500">with</span>
                            <Select 
                              value={relation.targetEntity} 
                              onChange={e => updateRelation(entity.id, relation.id, 'targetEntity', e.target.value)}
                              className="h-8 flex-1"
                              options={[
                                { value: '', label: 'Select target entity...' },
                                ...config.entities.filter(e => e.id !== entity.id).map(e => ({ value: e.name, label: e.name }))
                              ]}
                            />
                            <Button variant="danger" className="p-1.5 h-8 w-8 flex items-center justify-center" onClick={() => removeRelation(entity.id, relation.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
