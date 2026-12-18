import { useEffect, useState, type FormEvent } from 'react';
import { FolderPlus, Pencil, Plus, Trash2, X } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { NavigationPillFormat } from '../../../../core/components/NavigationPillFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { sanitizeHtml } from '../../../../core/security/html_sanitizer';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import type { MaterialCategory, MaterialItem } from '../../data/sources/material_local_source';
import { useMaterialApoyo } from '../hooks/useMaterialApoyo';

const CATEGORIES = [
  { id: 'historias_infantiles', label: 'Historias Infantiles' },
  { id: 'recepcion_sabado', label: 'Recepción de Sábado' },
  { id: 'bienvenidas', label: 'Bienvenidas' },
  { id: 'dramatizaciones', label: 'Dramatizaciones' },
  { id: 'bando_oracion', label: 'Bando de Oración' },
];

const CREATE_CATEGORY_OPTION = '__create_category__';
const getTimestamp = () => Date.now();

function formatMarkdown(text: string, title?: string): string {
  const cleaned = title
    ? text.replace(new RegExp(`^###\\s+${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\n+`, 'i'), '')
    : text;
  return cleaned
    .replace(/^###\s+(.*)$/gm, '<h4>$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n\n+/g, '</p><p>')
    .replace(/\n/g, '<br />');
}

export function MaterialApoyoPage() {
  const { data: defaults, customs, customCategories, position, isLoading, error, saveCustoms, saveCategories, savePosition, clearError } = useMaterialApoyo();
  const categories = [
    ...CATEGORIES,
    ...customCategories.filter((item) => !item.deletedAt),
  ];
  const [category, setCategory] = useState(() => position && categories.some((item) => item.id === position.category) ? position.category : CATEGORIES[0].id);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(() => position?.itemId ?? null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '' });
  const [formCategory, setFormCategory] = useState(CATEGORIES[0].id);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [renamingCategoryId, setRenamingCategoryId] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState('');
  const [categoryToDelete, setCategoryToDelete] = useState<MaterialCategory | null>(null);
  const [materialToDelete, setMaterialToDelete] = useState<MaterialItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState(CATEGORIES[0].id);
  const [navTab, setNavTab] = useState<'categories' | 'items' | null>(null);
  const [materialFilter, setMaterialFilter] = useState('');

  const openNewMaterial = () => {
    setEditingItemId(null);
    setForm({ title: '', content: '' });
    setFormCategory(category);
    setCreatingCategory(false);
    setCategoryError(null);
    setModalOpen(true);
  };

  const openEditMaterial = (item: MaterialItem) => {
    setEditingItemId(item.id);
    setForm({ title: item.title, content: item.content });
    setFormCategory(item.category);
    setCreatingCategory(false);
    setCategoryError(null);
    setModalOpen(true);
  };

  const createCategory = () => {
    const label = newCategoryName.trim();
    if (!label) {
      setCategoryError('Escribe un nombre para la categoría.');
      return;
    }
    if (categories.some((item) => item.label.localeCompare(label, undefined, { sensitivity: 'accent' }) === 0)) {
      setCategoryError('Ya existe una categoría con ese nombre.');
      return;
    }

    const id = `custom_${crypto.randomUUID()}`;
    const nextCategory = { id, label, updatedAt: getTimestamp() };
    saveCategories([...customCategories, nextCategory]);
    setFormCategory(id);
    setCategory(id);
    setSelectedItemId(null);
    setNewCategoryName('');
    setCreatingCategory(false);
    setCategoryError(null);
  };

  const handleSaveMaterial = (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;

    let savedItemId = editingItemId;
    if (editingItemId) {
      const existing = customs.find((item) => item.id === editingItemId);
      if (!existing) {
        setCategoryError('No se encontró el material que intentas editar. Cierra y vuelve a abrir el formulario.');
        return;
      }
      saveCustoms(customs.map((item) => item.id === editingItemId
        ? { ...item, category: formCategory, title: form.title.trim(), content: form.content.trim() }
        : item));
    } else {
      savedItemId = crypto.randomUUID();
      saveCustoms([{
        id: savedItemId,
        category: formCategory,
        title: form.title.trim(),
        is_custom: true,
        content: form.content.trim(),
      }, ...customs]);
    }

    setCategory(formCategory);
    setSelectedItemId(savedItemId);
    setForm({ title: '', content: '' });
    setEditingItemId(null);
    setModalOpen(false);
  };

  const saveCategoryName = (item: MaterialCategory) => {
    const label = categoryDraft.trim();
    if (!label) {
      setCategoryError('El nombre de la categoría no puede quedar vacío.');
      return;
    }
    if (categories.some((other) => other.id !== item.id && other.label.localeCompare(label, undefined, { sensitivity: 'accent' }) === 0)) {
      setCategoryError('Ya existe una categoría con ese nombre.');
      return;
    }
    saveCategories(customCategories.map((other) => other.id === item.id
      ? { ...other, label, updatedAt: getTimestamp() }
      : other));
    setRenamingCategoryId(null);
    setCategoryError(null);
  };

  const requestDeleteCategory = (item: MaterialCategory) => {
    setCategoryToDelete(item);
    setCategoryError(null);
    const fallbackCategory = categories.find((other) => other.id !== item.id);
    setDeleteTarget(fallbackCategory?.id ?? CATEGORIES[0].id);
  };

  const confirmDeleteCategory = () => {
    if (!categoryToDelete) return;
    const affectedMaterials = customs.filter((item) => item.category === categoryToDelete.id);
    if (affectedMaterials.length && !deleteTarget) {
      setCategoryError('Selecciona una categoría de destino para los materiales.');
      return;
    }
    const now = getTimestamp();
    if (affectedMaterials.length) {
      saveCustoms(customs.map((item) => item.category === categoryToDelete.id
        ? { ...item, category: deleteTarget }
        : item));
    }
    saveCategories(customCategories.map((item) => item.id === categoryToDelete.id
      ? { ...item, updatedAt: now, deletedAt: now }
      : item));
    if (category === categoryToDelete.id) {
      setCategory(deleteTarget || CATEGORIES[0].id);
      setSelectedItemId(null);
    }
    setCategoryToDelete(null);
    setCategoryError(null);
  };

  const confirmDeleteMaterial = () => {
    if (!materialToDelete) return;
    saveCustoms(customs.filter((item) => item.id !== materialToDelete.id));
    if (selectedItemId === materialToDelete.id) setSelectedItemId(null);
    setMaterialToDelete(null);
  };

  const filtered = [...customs, ...defaults].filter((item) => item.category === category);
  const selectedIndex = filtered.findIndex((item) => item.id === selectedItemId);
  const safeIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const current = filtered[safeIndex] ?? null;
  const currentItemId = current?.id;
  const swipe = useSwipeNavigation(
    () => { if (safeIndex > 0) setSelectedItemId(filtered[safeIndex - 1].id); },
    () => { if (safeIndex < filtered.length - 1) setSelectedItemId(filtered[safeIndex + 1].id); },
  );

  useEffect(() => {
    if (currentItemId) savePosition({ category, itemId: currentItemId });
  }, [category, currentItemId, savePosition]);
  const materialsToMove = categoryToDelete
    ? customs.filter((item) => item.category === categoryToDelete.id).length
    : 0;

  const visibleMaterials = materialFilter.trim()
    ? filtered.filter((item) => item.title.toLowerCase().includes(materialFilter.trim().toLowerCase()))
    : filtered;

  return (
    <>
      <div className="page-header">
        <h2>Material de Apoyo</h2>
        <button type="button" data-tour="material-new" className="btn-primary" onClick={openNewMaterial}>
          <Plus size={16} /><span>Nuevo material</span>
        </button>
      </div>

      {navTab && (
        <div className="modal-backdrop" onClick={() => setNavTab(null)}>
          <div className="modal-card modal-wide" onClick={(event) => event.stopPropagation()}>
            <div className="day-tabs nav-modal-tabs">
              <button type="button" className={`day-tab ${navTab === 'categories' ? 'active' : ''}`} onClick={() => setNavTab('categories')}>Categorías</button>
              <button type="button" className={`day-tab ${navTab === 'items' ? 'active' : ''}`} onClick={() => setNavTab('items')}>Materiales ({filtered.length})</button>
            </div>
            {navTab === 'categories' ? (
              <div className="modal-body col-gap">
                {categories.map((item) => {
                  const customCat = customCategories.find((c) => c.id === item.id && !c.deletedAt);
                  return (
                    <div key={item.id} className={`study-row-card ${category === item.id ? 'active' : ''}`}>
                      {customCat && renamingCategoryId === item.id ? (
                        <div className="row-gap">
                          <input autoFocus type="text" className="form-input" value={categoryDraft} onChange={(event) => setCategoryDraft(event.target.value)} />
                          <button type="button" className="btn-primary" onClick={() => saveCategoryName(customCat)}>Guardar</button>
                          <button type="button" className="btn-secondary" aria-label="Cancelar cambio de nombre" onClick={() => setRenamingCategoryId(null)}><X size={15} /></button>
                        </div>
                      ) : (
                        <>
                          <button type="button" className="study-item-btn" onClick={() => { setCategory(item.id); setSelectedItemId(null); setNavTab('items'); }}>
                            <span>{item.label}</span>
                          </button>
                          {customCat && (
                            <div className="row-gap">
                              <button type="button" className="btn-secondary" aria-label={`Renombrar ${item.label}`} onClick={() => { setRenamingCategoryId(item.id); setCategoryDraft(item.label); setCategoryError(null); }}><Pencil size={15} /></button>
                              <button type="button" className="btn-danger-icon" aria-label={`Eliminar ${item.label}`} onClick={() => requestDeleteCategory(customCat)}><Trash2 size={15} /></button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <>
                <input autoFocus type="search" className="form-input" placeholder="Buscar material..." value={materialFilter} onChange={(event) => setMaterialFilter(event.target.value)} />
                <div className="modal-body col-gap">
                  {visibleMaterials.map((item) => {
                    const idx = filtered.findIndex((f) => f.id === item.id);
                    return (
                      <div key={item.id} className={`study-row-card ${idx === safeIndex ? 'active' : ''}`}>
                        <button type="button" className="study-item-btn" onClick={() => { setSelectedItemId(item.id); setNavTab(null); }}>
                          <span>{idx + 1}. {item.title}</span>
                        </button>
                        {item.is_custom && (
                          <button type="button" className="btn-danger-icon" title={`Eliminar ${item.title}`} aria-label={`Eliminar ${item.title}`} onClick={() => setMaterialToDelete(item)}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
            <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setNavTab(null)}>Cerrar</button></div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form className="modal-card" onClick={(event) => event.stopPropagation()} onSubmit={handleSaveMaterial}>
            <h3>{editingItemId ? 'Editar material' : 'Nuevo material'}</h3>
            <input type="text" className="form-input" placeholder="Título..." value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            <select
              aria-label="Categoría del material"
              className="form-select"
              value={creatingCategory ? CREATE_CATEGORY_OPTION : formCategory}
              onChange={(event) => {
                if (event.target.value === CREATE_CATEGORY_OPTION) {
                  setCreatingCategory(true);
                  setNewCategoryName('');
                } else {
                  setCreatingCategory(false);
                  setFormCategory(event.target.value);
                }
              }}
            >
              {categories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              <option value={CREATE_CATEGORY_OPTION}>+ Crear nueva categoría</option>
            </select>
            {creatingCategory && (
              <div className="row-gap">
                <input autoFocus type="text" className="form-input" placeholder="Nombre de la nueva categoría..." value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} />
                <button type="button" className="btn-secondary" onClick={createCategory}><FolderPlus size={15} /><span>Crear</span></button>
              </div>
            )}
            <textarea className="lesson-note-box" placeholder="Contenido..." value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} required />
            <div className="row-end">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
              <button type="submit" className="btn-primary">{editingItemId ? 'Guardar cambios' : 'Guardar'}</button>
            </div>
          </form>
        </div>
      )}

      {categoryToDelete && (
        <div className="modal-backdrop" onClick={() => setCategoryToDelete(null)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-cat-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="delete-cat-title">Eliminar categoría</h3>
            <p>¿Eliminar “{categoryToDelete.label}”? {materialsToMove ? `${materialsToMove} material(es) se moverán a la categoría que elijas.` : 'No contiene materiales propios.'}</p>
            {materialsToMove > 0 && (
              <select aria-label="Mover materiales a" className="form-select" value={deleteTarget} onChange={(event) => setDeleteTarget(event.target.value)}>
                {categories.filter((item) => item.id !== categoryToDelete.id).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            )}
            <div className="row-end">
              <button type="button" className="btn-secondary" onClick={() => setCategoryToDelete(null)}>Cancelar</button>
              <button type="button" className="btn-danger-icon" onClick={confirmDeleteCategory}>Eliminar categoría</button>
            </div>
          </div>
        </div>
      )}

      {materialToDelete && (
        <div className="modal-backdrop" onClick={() => setMaterialToDelete(null)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-mat-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="delete-mat-title">Eliminar material</h3>
            <p>¿Eliminar “{materialToDelete.title}”?</p>
            <div className="row-end">
              <button type="button" className="btn-secondary" onClick={() => setMaterialToDelete(null)}>Cancelar</button>
              <button type="button" className="btn-danger-icon" onClick={confirmDeleteMaterial}>Eliminar material</button>
            </div>
          </div>
        </div>
      )}

      <ContainerFormat>
        <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
          {current ? (
            <div key={current.id} className={`col-gap ${swipe.animClass}`}>
              {current.is_custom && (
                <div className="row-end">
                  <button type="button" aria-label="Editar material" className="btn-secondary" onClick={() => openEditMaterial(current)}><Pencil size={15} /></button>
                  <button type="button" aria-label="Eliminar material" className="btn-secondary" onClick={() => setMaterialToDelete(current)}><Trash2 size={15} /></button>
                </div>
              )}
              <div className="lesson-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(`<p>${formatMarkdown(current.content, current.title)}</p>`) }} />
              <hr className="divider" />
              <div className="row-end">
                <span className="status-badge">{safeIndex + 1} de {filtered.length}</span>
              </div>
            </div>
          ) : isLoading ? (
            <div className="col-gap" aria-busy="true" aria-label="Cargando materiales">
              {[1, 2].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
            </div>
          ) : <p>No hay materiales en esta categoría.</p>}
        </div>
      </ContainerFormat>
      <NavigationPillFormat
        title={current ? `${safeIndex + 1}. ${current.title}` : 'Material'}
        prevLabel="Material anterior"
        nextLabel="Material siguiente"
        prevDisabled={safeIndex <= 0}
        nextDisabled={safeIndex >= filtered.length - 1}
        onPrev={() => { if (safeIndex > 0) setSelectedItemId(filtered[safeIndex - 1].id); }}
        onNext={() => { if (safeIndex < filtered.length - 1) setSelectedItemId(filtered[safeIndex + 1].id); }}
        onOpen={() => { setMaterialFilter(''); setNavTab('items'); }}
      />
      <SnackBarFormat message={categoryError ?? error ?? ''} type="error" onClose={() => { setCategoryError(null); clearError(); }} />
    </>
  );
}
