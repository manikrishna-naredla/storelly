import React, { useState, useEffect } from 'react';
import {
  Plus,
  Layers,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Check,
  X,
  Loader2,
  FolderOpen,
  Palette,
  GripVertical,
  CheckCircle2,
  Pin,
  Archive,
  RotateCcw,
  Copy,
  Sparkles,
  PackagePlus,
  Search,
} from 'lucide-react';
import { BusinessProfile, Category, CatalogItem } from '../../types';
import {
  getCategories,
  getCatalogItems,
  createCategory,
  updateCategory,
  deleteCategory,
  updateCatalogItem,
  reorderCategories,
  generateSlug,
} from '../../services/firebaseService';
import { BUSINESS_TYPES } from '../../services/businessConfig';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { ImageSizeWarning } from '../common/ImageSizeWarning';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { CATEGORY_COLOR_PALETTE, getCategoryColorConfig } from './CatalogManager';

interface CategoryManagerProps {
  business: BusinessProfile;
  onCategoriesUpdated?: (categories: Category[]) => void;
}

const SEASON_TAG_SUGGESTIONS = ['New Year', 'Sankranti', 'Diwali', 'Wedding', 'Summer', 'Reel Drop', 'Festive'];

export const CategoryManager: React.FC<CategoryManagerProps> = ({ business, onCategoriesUpdated }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState<'active' | 'archived'>('active');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [catSeasonTag, setCatSeasonTag] = useState('');
  const [catIsPinned, setCatIsPinned] = useState(false);
  const [catIsArchived, setCatIsArchived] = useState(false);
  const [catDesc, setCatDesc] = useState('');
  const [catColor, setCatColor] = useState('indigo');
  const [catImage, setCatImage] = useState('');
  const [catImageFileSize, setCatImageFileSize] = useState<number | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedCatId, setCopiedCatId] = useState<string | null>(null);

  // Batch Group Items Modal State (for grouping 10-30 reel items into a collection album)
  const [groupingCat, setGroupingCat] = useState<Category | null>(null);
  const [groupingSelectedIds, setGroupingSelectedIds] = useState<Set<string>>(new Set());
  const [groupingSearch, setGroupingSearch] = useState('');
  const [isSavingGrouping, setIsSavingGrouping] = useState(false);

  // Delete State
  const [catToDelete, setCatToDelete] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Drag-and-drop / Reorder state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const bizMeta = BUSINESS_TYPES[business.type] || BUSINESS_TYPES.retail;

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [cats, catalogItems] = await Promise.all([
        getCategories(business.id),
        getCatalogItems(business.id),
      ]);
      setCategories(cats);
      setItems(catalogItems);
      if (onCategoriesUpdated) {
        onCategoriesUpdated(cats);
      }
    } catch (err) {
      console.error('Error loading categories:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [business.id]);

  const openCreateModal = () => {
    setEditingCat(null);
    setCatName('');
    setCatSlug('');
    setSlugTouched(false);
    setCatSeasonTag('');
    setCatIsPinned(false);
    setCatIsArchived(false);
    setCatDesc('');
    setCatColor('indigo');
    setCatImage('');
    setCatImageFileSize(undefined);
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatSlug(cat.slug || generateSlug(cat.name));
    setSlugTouched(true);
    setCatSeasonTag(cat.seasonTag || '');
    setCatIsPinned(Boolean(cat.isPinned));
    setCatIsArchived(Boolean(cat.isArchived));
    setCatDesc(cat.description || '');
    setCatColor(cat.color || 'indigo');
    setCatImage(cat.image || '');
    setCatImageFileSize(undefined);
    setError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      setError('Category / Collection name is required');
      return;
    }

    const finalSlug = generateSlug(catSlug.trim() || catName.trim()) || generateSlug(catName.trim());

    try {
      setIsSaving(true);
      setError(null);

      let updatedCats: Category[] = [];

      if (editingCat) {
        await updateCategory(business.id, editingCat.id, {
          name: catName.trim(),
          slug: finalSlug,
          seasonTag: (catSeasonTag.trim() || null) as any,
          isPinned: catIsPinned,
          isArchived: catIsArchived,
          description: (catDesc.trim() || null) as any,
          color: catColor,
          image: (catImage.trim() || null) as any,
        });
        updatedCats = categories.map((c) =>
          c.id === editingCat.id
            ? {
                ...c,
                name: catName.trim(),
                slug: finalSlug,
                seasonTag: catSeasonTag.trim() || undefined,
                isPinned: catIsPinned,
                isArchived: catIsArchived,
                description: catDesc.trim() || undefined,
                color: catColor,
                image: catImage.trim() || undefined,
              }
            : c
        );
        setCategories(updatedCats);
        setSuccessMsg(`Collection "${catName.trim()}" updated successfully!`);
      } else {
        const newCat = await createCategory(business.id, {
          name: catName.trim(),
          slug: finalSlug,
          seasonTag: catSeasonTag.trim() || undefined,
          isPinned: catIsPinned,
          isArchived: false,
          description: catDesc.trim() || undefined,
          color: catColor,
          image: catImage.trim() || undefined,
          sortOrder: categories.length,
          isActive: true,
        });
        updatedCats = [...categories, newCat];
        setCategories(updatedCats);
        setSuccessMsg(`Collection "${catName.trim()}" created successfully!`);
      }

      if (onCategoriesUpdated) {
        onCategoriesUpdated(updatedCats);
      }

      setIsModalOpen(false);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to save collection');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (cat: Category) => {
    try {
      await updateCategory(business.id, cat.id, {
        isActive: !cat.isActive,
      });
      const updated = categories.map((c) =>
        c.id === cat.id ? { ...c, isActive: !c.isActive } : c
      );
      setCategories(updated);
      if (onCategoriesUpdated) {
        onCategoriesUpdated(updated);
      }
    } catch (err) {
      console.error('Error toggling category:', err);
    }
  };

  const handleTogglePinned = async (cat: Category) => {
    const nextPinned = !cat.isPinned;
    try {
      await updateCategory(business.id, cat.id, { isPinned: nextPinned });
      const updated = categories.map((c) =>
        c.id === cat.id ? { ...c, isPinned: nextPinned } : c
      );
      setCategories(updated);
      if (onCategoriesUpdated) {
        onCategoriesUpdated(updated);
      }
      setSuccessMsg(nextPinned ? `Pinned "${cat.name}" to top of storefront!` : `Unpinned "${cat.name}".`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error pinning collection:', err);
    }
  };

  const handleToggleArchived = async (cat: Category) => {
    const nextArchived = !cat.isArchived;
    try {
      await updateCategory(business.id, cat.id, { isArchived: nextArchived });
      const updated = categories.map((c) =>
        c.id === cat.id ? { ...c, isArchived: nextArchived } : c
      );
      setCategories(updated);
      if (onCategoriesUpdated) {
        onCategoriesUpdated(updated);
      }
      setSuccessMsg(nextArchived ? `Archived "${cat.name}".` : `Restored "${cat.name}" to active collections.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error archiving collection:', err);
    }
  };

  const handleCopyCollectionUrl = (cat: Category) => {
    const slug = cat.slug || generateSlug(cat.name);
    const url = `${window.location.origin}/${business.slug}/collection/${slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCatId(cat.id);
    setTimeout(() => setCopiedCatId(null), 2000);
  };

  const openGroupItemsModal = (cat: Category) => {
    setGroupingCat(cat);
    setGroupingSearch('');
    const preSelected = new Set<string>(
      items
        .filter(
          (itm) =>
            itm.categoryId === cat.id ||
            itm.categoryId?.toLowerCase() === cat.name.toLowerCase()
        )
        .map((itm) => itm.id)
    );
    setGroupingSelectedIds(preSelected);
  };

  const handleSaveGroupedItems = async () => {
    if (!groupingCat) return;
    try {
      setIsSavingGrouping(true);
      const updates: Promise<void>[] = [];
      const nextItems = items.map((itm) => {
        const wasInCat =
          itm.categoryId === groupingCat.id ||
          itm.categoryId?.toLowerCase() === groupingCat.name.toLowerCase();
        const shouldBeInCat = groupingSelectedIds.has(itm.id);

        if (shouldBeInCat && !wasInCat) {
          updates.push(updateCatalogItem(business.id, itm.id, { categoryId: groupingCat.id }));
          return { ...itm, categoryId: groupingCat.id };
        }
        if (!shouldBeInCat && wasInCat) {
          updates.push(updateCatalogItem(business.id, itm.id, { categoryId: '' }));
          return { ...itm, categoryId: '' };
        }
        return itm;
      });

      await Promise.all(updates);
      setItems(nextItems);
      const assignedCount = groupingSelectedIds.size;
      setGroupingCat(null);
      setSuccessMsg(`Saved ${assignedCount} item(s) to "${groupingCat.name}" album.`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err?.message || 'Failed to update collection items');
    } finally {
      setIsSavingGrouping(false);
    }
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length || isReordering) return;

    const newCats = [...categories];
    const [moved] = newCats.splice(index, 1);
    newCats.splice(targetIndex, 0, moved);

    setCategories(newCats);
    if (onCategoriesUpdated) {
      onCategoriesUpdated(newCats);
    }

    // Persist new sortOrder
    try {
      setIsReordering(true);
      await reorderCategories(
        business.id,
        newCats.map((c) => c.id)
      );
    } catch (err) {
      console.error('Error saving reordered categories:', err);
    } finally {
      setIsReordering(false);
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }

    const newCats = [...categories];
    const [moved] = newCats.splice(draggedIndex, 1);
    newCats.splice(targetIndex, 0, moved);
    setDraggedIndex(null);
    setCategories(newCats);

    if (onCategoriesUpdated) {
      onCategoriesUpdated(newCats);
    }

    try {
      setIsReordering(true);
      await reorderCategories(
        business.id,
        newCats.map((c) => c.id)
      );
    } catch (err) {
      console.warn('Reorder drag drop note:', err);
    } finally {
      setIsReordering(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!catToDelete) return;
    try {
      setIsDeleting(true);
      await deleteCategory(business.id, catToDelete.id);
      const remaining = categories.filter((c) => c.id !== catToDelete.id);
      setCategories(remaining);
      if (onCategoriesUpdated) {
        onCategoriesUpdated(remaining);
      }
      setCatToDelete(null);
      setSuccessMsg('Category deleted successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error deleting category:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  // Count items assigned to each category
  const getItemCountForCategory = (catId: string, catName: string) => {
    return items.filter(
      (item) =>
        item.categoryId === catId ||
        item.categoryId?.toLowerCase() === catName.toLowerCase()
    ).length;
  };

  const activeCategoriesList = categories.filter((c) => c.isArchived !== true);
  const archivedCategoriesList = categories.filter((c) => c.isArchived === true);
  const displayedCategories = (viewFilter === 'archived' ? archivedCategoriesList : activeCategoriesList)
    .slice()
    .sort((a, b) => {
      if (viewFilter === 'active') {
        const pinDiff = (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
      }
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-heading">
            Collections &amp; Categories
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Organize {bizMeta.itemPlural.toLowerCase()} into festival albums &amp; shareable reel drop links.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Collection / Category</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}

      {/* Active vs Archived Collection Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setViewFilter('active')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
            viewFilter === 'active'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          Active ({activeCategoriesList.length})
        </button>
        <button
          type="button"
          onClick={() => setViewFilter('archived')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
            viewFilter === 'archived'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Archived ({archivedCategoriesList.length})</span>
        </button>
      </div>

      {/* Suggested Categories Quick Chips */}
      {viewFilter === 'active' && bizMeta.suggestedCategories && (
        <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-700" />
            Quick Ideas for {bizMeta.label}:
          </span>
          {bizMeta.suggestedCategories.map((sug) => {
            const alreadyAdded = categories.some(
              (c) => c.name.toLowerCase() === sug.toLowerCase()
            );
            return (
              <button
                key={sug}
                type="button"
                disabled={alreadyAdded}
                onClick={async () => {
                  const newCat = await createCategory(business.id, {
                    name: sug,
                    slug: generateSlug(sug),
                    color: 'emerald',
                    sortOrder: categories.length,
                    isActive: true,
                    isPinned: false,
                    isArchived: false,
                  });
                  const updated = [...categories, newCat];
                  setCategories(updated);
                  if (onCategoriesUpdated) onCategoriesUpdated(updated);
                  setSuccessMsg(`Added collection "${sug}"`);
                  setTimeout(() => setSuccessMsg(null), 3000);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  alreadyAdded
                    ? 'bg-emerald-100/50 text-emerald-600 cursor-default opacity-60'
                    : 'bg-white hover:bg-emerald-600 hover:text-white text-emerald-800 border border-emerald-200 shadow-2xs cursor-pointer'
                }`}
              >
                + {sug}
              </button>
            );
          })}
        </div>
      )}

      {/* Categories List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : displayedCategories.length > 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs divide-y divide-slate-100 overflow-hidden">
          {displayedCategories.map((cat, idx) => {
            const colorCfg = getCategoryColorConfig(cat.color);
            const itemCount = getItemCountForCategory(cat.id, cat.name);
            const isDragging = draggedIndex === idx;
            const catSlugResolved = cat.slug || generateSlug(cat.name);

            return (
              <div
                key={cat.id}
                draggable={viewFilter === 'active'}
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDrop={(e) => handleDrop(e, idx)}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isDragging
                    ? 'opacity-40 bg-slate-100'
                    : cat.isArchived
                    ? 'bg-slate-50/80 opacity-80'
                    : !cat.isActive
                    ? 'bg-slate-50/60 opacity-65'
                    : 'hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  {viewFilter === 'active' && (
                    <>
                      <div className="hidden sm:flex items-center gap-1 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing">
                        <GripVertical className="w-4 h-4" />
                      </div>

                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0 || isReordering}
                          onClick={() => handleMoveOrder(idx, 'up')}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 rounded cursor-pointer"
                          title="Move up"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === displayedCategories.length - 1 || isReordering}
                          onClick={() => handleMoveOrder(idx, 'down')}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 rounded cursor-pointer"
                          title="Move down"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}

                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                    {idx + 1}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${colorCfg.dot}`} />
                        <span>{cat.name}</span>
                      </span>

                      {cat.isPinned && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                          <Pin className="w-2.5 h-2.5" />
                          <span>Pinned</span>
                        </span>
                      )}

                      {cat.seasonTag && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>{cat.seasonTag}</span>
                        </span>
                      )}

                      <span className="text-[11px] font-medium text-slate-500">
                        ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                      </span>

                      {!cat.isActive && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                          Hidden
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-mono text-[10px] bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 truncate max-w-[240px]">
                        /{business.slug}/collection/{catSlugResolved}
                      </span>
                      {cat.description && (
                        <span className="line-clamp-1 text-slate-500">{cat.description}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openGroupItemsModal(cat)}
                    className="px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                    title="Group 10–30 items into this collection album"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>Group Items</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyCollectionUrl(cat)}
                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                    title="Copy direct collection link"
                  >
                    {copiedCatId === cat.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTogglePinned(cat)}
                    className={`p-2 rounded-xl border transition cursor-pointer ${
                      cat.isPinned
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-white text-slate-400 border-slate-200 hover:text-amber-600'
                    }`}
                    title={cat.isPinned ? 'Unpin from storefront top' : 'Pin collection to top'}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className={`p-2 rounded-xl border transition cursor-pointer ${
                      cat.isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-400 border-slate-200'
                    }`}
                    title={cat.isActive ? 'Hide on Storefront' : 'Publish on Storefront'}
                  >
                    {cat.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleArchived(cat)}
                    className={`p-2 rounded-xl border transition cursor-pointer ${
                      cat.isArchived
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                    title={cat.isArchived ? 'Restore collection' : 'Archive seasonal collection'}
                  >
                    {cat.isArchived ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(cat)}
                    className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition cursor-pointer"
                    title="Edit Collection"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatToDelete(cat)}
                    className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition cursor-pointer"
                    title="Delete Collection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {viewFilter === 'archived' ? 'No Archived Collections' : 'No Collections Created Yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {viewFilter === 'archived'
              ? 'Past seasonal collections you archive will live safely here without deleting products.'
              : 'Create categories or festival reel collections to share dedicated album links on Instagram & WhatsApp.'}
          </p>
          {viewFilter === 'active' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Collection</span>
            </button>
          )}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingCat ? 'Edit Collection / Category' : 'New Collection / Category'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 pt-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Collection / Category Name *
                </label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCatName(val);
                    if (!slugTouched) {
                      setCatSlug(generateSlug(val));
                    }
                  }}
                  placeholder="e.g. Sankranti Kurtas, Reel Favorites, Starters"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              {/* Shareable Album URL Slug */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Album Link Slug
                </label>
                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                  <span className="px-2.5 py-2 text-[11px] text-slate-500 font-mono border-r border-slate-200 shrink-0">
                    /{business.slug}/collection/
                  </span>
                  <input
                    type="text"
                    value={catSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                    }}
                    placeholder="sankranti-drop"
                    className="w-full px-2.5 py-2 text-xs bg-white font-mono focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Seasonal / Festival Tag */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Festival / Season Tag (Optional)
                </label>
                <input
                  type="text"
                  value={catSeasonTag}
                  onChange={(e) => setCatSeasonTag(e.target.value)}
                  placeholder="e.g. Sankranti, New Year, Reel Drop"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {SEASON_TAG_SUGGESTIONS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setCatSeasonTag(catSeasonTag === tag ? '' : tag)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                        catSeasonTag === tag
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pin & Archive Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={catIsPinned}
                    onChange={(e) => setCatIsPinned(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Pin to Top</span>
                    <span className="text-[10px] text-slate-500">Shows first on storefront bar</span>
                  </div>
                </label>

                {editingCat && (
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={catIsArchived}
                      onChange={(e) => setCatIsArchived(e.target.checked)}
                      className="w-4 h-4 text-slate-700 rounded"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">Archive Season</span>
                      <span className="text-[10px] text-slate-500">Hide from storefront without deleting</span>
                    </div>
                  </label>
                )}
              </div>

              {/* Category Color Palette Picker */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5 text-slate-500" />
                  <span>Collection Badge Color</span>
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {CATEGORY_COLOR_PALETTE.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCatColor(c.id)}
                      className={`px-2 py-1.5 rounded-xl border text-[10px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        catColor === c.id
                          ? `${c.bg} ${c.text} ${c.border} ring-2 ring-emerald-500 shadow-xs font-extrabold`
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Brief note about this reel drop or festival album..."
                  rows={2}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <ImageUploadInput
                  label="Collection Cover Banner"
                  value={catImage}
                  onChange={setCatImage}
                  aspectRatio="banner"
                  helperText="Optional cover shown at the top of the collection album."
                  onFileSizeChange={setCatImageFileSize}
                />
                <ImageSizeWarning fileSize={catImageFileSize} />
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCat ? 'Save Changes' : 'Create Collection'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Group Items Modal (Add 10-30 Reel / Catalog Items to Collection) */}
      {groupingCat && (() => {
        const filteredCatalog = items.filter((itm) => {
          const q = groupingSearch.trim().toLowerCase();
          if (!q) return true;
          return (
            itm.name.toLowerCase().includes(q) ||
            (itm.reelCode && itm.reelCode.toLowerCase().includes(q))
          );
        });

        const allVisibleSelected =
          filteredCatalog.length > 0 &&
          filteredCatalog.every((itm) => groupingSelectedIds.has(itm.id));

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="relative w-full max-w-lg max-h-[85vh] flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Group Items into "{groupingCat.name}"
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {groupingSelectedIds.size} item(s) selected for this collection album
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGroupingCat(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 border-b border-slate-100 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={groupingSearch}
                    onChange={(e) => setGroupingSearch(e.target.value)}
                    placeholder="Search item name or reel code..."
                    className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = new Set(groupingSelectedIds);
                    if (allVisibleSelected) {
                      filteredCatalog.forEach((itm) => next.delete(itm.id));
                    } else {
                      filteredCatalog.forEach((itm) => next.add(itm.id));
                    }
                    setGroupingSelectedIds(next);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                >
                  {allVisibleSelected ? 'Clear Shown' : 'Select All Shown'}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
                {filteredCatalog.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">
                    No catalog items match "{groupingSearch}".
                  </p>
                ) : (
                  filteredCatalog.map((itm) => {
                    const checked = groupingSelectedIds.has(itm.id);
                    return (
                      <label
                        key={itm.id}
                        className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition ${
                          checked ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = new Set(groupingSelectedIds);
                            if (checked) next.delete(itm.id);
                            else next.add(itm.id);
                            setGroupingSelectedIds(next);
                          }}
                          className="w-4 h-4 text-emerald-600 rounded shrink-0"
                        />
                        {itm.images?.[0] && (
                          <img
                            src={itm.images[0]}
                            alt={itm.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">{itm.name}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span>{business.currencySymbol}{itm.price}</span>
                            {itm.reelCode && (
                              <span className="font-mono bg-slate-100 px-1.5 rounded text-slate-600">
                                #{itm.reelCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setGroupingCat(null)}
                  disabled={isSavingGrouping}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGroupedItems}
                  disabled={isSavingGrouping}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  {isSavingGrouping && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Album Items ({groupingSelectedIds.size})</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation */}
      <ConfirmActionModal
        isOpen={!!catToDelete}
        title={`Delete Collection "${catToDelete?.name}"?`}
        message="Items in this collection will not be deleted, but they will become uncategorized until reassigned."
        confirmText="Delete Collection"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setCatToDelete(null)}
      />
    </div>
  );
};
