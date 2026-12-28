import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  CopyPlus,
  Download,
  Edit2,
  ExternalLink,
  FileText,
  Inbox,
  Loader2,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  BusinessProfile,
  CustomForm,
  CustomFormField,
  CustomFormFieldType,
  CustomFormSubmission,
} from '../../types';
import { generateSlug, getGrowthModuleUrl } from '../../services/firebaseService';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import {
  deleteCustomForm,
  deleteFormSubmission,
  duplicateCustomForm,
  listCustomForms,
  listFormSubmissions,
  saveCustomForm,
} from '../../services/standaloneModulesService';
import { exportToCSV } from '../../utils/csvExport';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { ModuleQrModal } from '../common/ModuleQrModal';
import { ModuleActivityLeadsPanel } from './ModuleActivityLeadsPanel';
import { notifyCrmUpdated } from '../../services/crmSyncService';

interface CustomFormManagerProps {
  business: BusinessProfile;
  onOpenCrm?: () => void;
}

const FIELD_TYPE_OPTIONS: Array<{ value: CustomFormFieldType; label: string }> = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'whatsapp_phone', label: 'WhatsApp Phone' },
  { value: 'date_picker', label: 'Date Picker' },
  { value: 'dropdown_select', label: 'Dropdown Select' },
  { value: 'long_notes', label: 'Long Notes' },
];

const DEFAULT_FIELDS = (): CustomFormField[] => [
  {
    id: `f_name_${Date.now()}`,
    label: 'Full Name / Brand Name',
    type: 'short_text',
    placeholder: 'e.g. Your Full Name',
    required: true,
  },
  {
    id: `f_phone_${Date.now() + 1}`,
    label: 'WhatsApp Number',
    type: 'whatsapp_phone',
    placeholder: '10-digit WhatsApp number',
    required: true,
  },
  {
    id: `f_notes_${Date.now() + 2}`,
    label: 'Requirement Details',
    type: 'long_notes',
    placeholder: 'Tell us about your event, budget, or campaign...',
    required: false,
  },
];

export const CustomFormManager: React.FC<CustomFormManagerProps> = ({
  business,
  onOpenCrm,
}) => {
  const [activeTab, setActiveTab] = useState<'forms' | 'submissions' | 'leads'>('forms');
  const [forms, setForms] = useState<CustomForm[]>([]);
  const [submissions, setSubmissions] = useState<CustomFormSubmission[]>([]);
  const [selectedFormFilter, setSelectedFormFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form Builder Modal
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingForm, setEditingForm] = useState<CustomForm | null>(null);
  const [title, setTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [submitButtonText, setSubmitButtonText] = useState('Submit Enquiry');
  const [fields, setFields] = useState<CustomFormField[]>(DEFAULT_FIELDS);
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);

  // QR & Share
  const [qrForm, setQrForm] = useState<CustomForm | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Delete Confirms
  const [formToDelete, setFormToDelete] = useState<CustomForm | null>(null);
  const [submissionToDelete, setSubmissionToDelete] = useState<CustomFormSubmission | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [fetchedForms, fetchedSubs] = await Promise.all([
        listCustomForms(business.id, false),
        listFormSubmissions(business.id),
      ]);
      setForms(fetchedForms);
      setSubmissions(fetchedSubs);
    } catch (err: any) {
      showToast(err?.message || 'Could not load custom forms.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [business.id]);

  const getFormUrl = (f: CustomForm) => getGrowthModuleUrl(business, `/form/${f.formSlug}`);

  const openCreateBuilder = () => {
    setEditingForm(null);
    setTitle('');
    setFormSlug('');
    setSlugTouched(false);
    setDescription('');
    setSubmitButtonText('Submit Enquiry');
    setFields(DEFAULT_FIELDS());
    setIsActive(true);
    setBuilderError(null);
    setIsBuilderOpen(true);
  };

  const openEditBuilder = (form: CustomForm) => {
    setEditingForm(form);
    setTitle(form.title);
    setFormSlug(form.formSlug);
    setSlugTouched(true);
    setDescription(form.description || '');
    setSubmitButtonText(form.submitButtonText || 'Submit Enquiry');
    setFields(
      form.fields?.length > 0
        ? form.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined }))
        : DEFAULT_FIELDS()
    );
    setIsActive(form.isActive);
    setBuilderError(null);
    setIsBuilderOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched && !editingForm) {
      setFormSlug(generateSlug(val));
    }
  };

  const addField = () => {
    setFields((prev) => [
      ...prev,
      {
        id: `field_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        label: 'New Question',
        type: 'short_text',
        placeholder: '',
        required: false,
      },
    ]);
  };

  const updateField = (index: number, patch: Partial<CustomFormField>) => {
    setFields((prev) =>
      prev.map((f, i) => (i === index ? { ...f, ...patch } : f))
    );
  };

  const moveField = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      copy.splice(target, 0, removed);
      return copy;
    });
  };

  const removeField = (index: number) => {
    if (fields.length <= 1) return;
    setFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setBuilderError('Form title is required.');
      return;
    }
    const cleanFields = fields.filter((f) => f.label.trim().length > 0);
    if (cleanFields.length === 0) {
      setBuilderError('Add at least one field to your form.');
      return;
    }

    try {
      setIsSaving(true);
      setBuilderError(null);
      await saveCustomForm(business.id, {
        ...(editingForm || {}),
        title: title.trim(),
        formSlug: formSlug.trim() || generateSlug(title),
        description: description.trim(),
        submitButtonText: submitButtonText.trim() || 'Submit Enquiry',
        fields: cleanFields,
        isActive,
      });
      setIsBuilderOpen(false);
      await loadData();
      showToast(editingForm ? 'Form updated successfully.' : 'Custom form created.');
    } catch (err: any) {
      setBuilderError(err?.message || 'Could not save custom form.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDuplicate = async (form: CustomForm) => {
    try {
      await duplicateCustomForm(business.id, form);
      await loadData();
      showToast(`Duplicated "${form.title}" as draft.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not duplicate form.', 'error');
    }
  };

  const handleToggleActive = async (form: CustomForm) => {
    try {
      await saveCustomForm(business.id, {
        ...form,
        isActive: !form.isActive,
      });
      setForms((prev) =>
        prev.map((f) => (f.id === form.id ? { ...f, isActive: !form.isActive } : f))
      );
      showToast(form.isActive ? 'Form paused.' : 'Form is now live!');
    } catch (err: any) {
      showToast(err?.message || 'Could not toggle form status.', 'error');
    }
  };

  const handleDeleteForm = async () => {
    if (!formToDelete) return;
    try {
      setIsDeleting(true);
      await deleteCustomForm(business.id, formToDelete.id);
      setForms((prev) => prev.filter((f) => f.id !== formToDelete.id));
      setFormToDelete(null);
      showToast('Custom form deleted.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete form.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteSubmission = async () => {
    if (!submissionToDelete) return;
    try {
      setIsDeleting(true);
      await deleteFormSubmission(business.id, submissionToDelete.id);
      setSubmissions((prev) => prev.filter((s) => s.id !== submissionToDelete.id));
      setSubmissionToDelete(null);
      notifyCrmUpdated(business.id);
      showToast('Submission deleted.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete submission.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyUrl = (form: CustomForm) => {
    navigator.clipboard.writeText(getFormUrl(form));
    setCopiedId(form.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const visibleSubmissions =
    selectedFormFilter === 'all'
      ? submissions
      : submissions.filter((s) => s.formId === selectedFormFilter);

  const handleExportCSV = (formId?: string) => {
    const list = formId ? submissions.filter((s) => s.formId === formId) : visibleSubmissions;
    if (list.length === 0) {
      showToast('No submissions available to export.', 'error');
      return;
    }
    const answerKeys: string[] = Array.from(
      new Set<string>(list.flatMap((s) => Object.keys(s.answers || {})))
    );
    const rows = list.map((s) => {
      const row: Record<string, any> = {
        FormTitle: s.formTitle,
        Name: s.submitterName,
        WhatsApp: `+91${s.submitterPhone}`,
        SubmittedAt: new Date(s.createdAt).toLocaleString('en-IN'),
      };
      answerKeys.forEach((k) => {
        row[k] = s.answers?.[k] || '';
      });
      return row;
    });
    const suffix = formId ? forms.find((f) => f.id === formId)?.formSlug || formId : 'all';
    exportToCSV(`PageBee_Form_Submissions_${business.slug || business.id}_${suffix}`, rows);
    showToast(`Exported ${rows.length} submission(s) to CSV.`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#14532D] text-white border-[#166534]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] text-[11px] font-extrabold uppercase tracking-wider">
              <ClipboardList className="w-3.5 h-3.5" />
              Custom Enquiry &amp; Collab Forms
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] font-heading">
              Custom Form Builder &amp; CRM Sync
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Build dedicated shareable forms for brand collabs, bridal makeup enquiries, or custom orders. Every submitter auto-syncs into your PageBee CRM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportCSV()}
              className="px-3.5 py-2 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={openCreateBuilder}
              className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Custom Form</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex bg-[#F6FAF7] p-1 rounded-xl border border-slate-200 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('forms')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'forms'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#0F172A] hover:bg-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>My Forms ({forms.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('submissions')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'submissions'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#0F172A] hover:bg-white'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Submissions ({submissions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'leads'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#0F172A] hover:bg-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Recent Activity &amp; Leads</span>
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="text-xs font-bold text-slate-500 hover:text-[#14532D] flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-[#14532D] animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading custom forms...</p>
        </div>
      ) : activeTab === 'forms' ? (
        forms.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] flex items-center justify-center mx-auto">
              <ClipboardList className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-[#0F172A]">
              Build your first Enquiry or Collab Form
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Example: &ldquo;Brand Collaboration Form&rdquo; or &ldquo;Bridal Makeup Enquiry&rdquo; with its own link (/{business.slug}/form/collab) and instant QR code.
            </p>
            <button
              type="button"
              onClick={openCreateBuilder}
              className="px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Form</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {forms.map((form) => {
              const liveUrl = getFormUrl(form);
              const subCount = submissions.filter((s) => s.formId === form.id).length;

              return (
                <div
                  key={form.id}
                  className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                    form.isActive
                      ? 'border-[#14532D]/25 shadow-xs'
                      : 'border-slate-200 opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${
                          form.isActive
                            ? 'bg-[#F6FAF7] text-[#14532D] border-[#14532D]/20'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {form.isActive ? 'Active' : 'Paused'}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFormFilter(form.id);
                          setActiveTab('submissions');
                        }}
                        className="text-xs font-extrabold text-[#166534] hover:underline cursor-pointer"
                      >
                        {subCount} {subCount === 1 ? 'Response' : 'Responses'} →
                      </button>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-[#0F172A]">{form.title}</h3>
                      {form.description && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {form.description}
                        </p>
                      )}
                      <div className="mt-2 text-[11px] font-mono text-slate-500 bg-[#F6FAF7] px-2.5 py-1.5 rounded-lg border border-slate-100 truncate">
                        /{business.slug}/form/{form.formSlug} • {form.fields?.length || 0} fields
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(form)}
                        className="py-2 px-2 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {copiedId === form.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === form.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setQrForm(form)}
                        className="py-2 px-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#14532D]" />
                        <span>QR Code</span>
                      </button>

                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </a>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(form)}
                        className="text-xs font-bold text-slate-600 hover:text-[#14532D] flex items-center gap-1 cursor-pointer"
                      >
                        {form.isActive ? (
                          <>
                            <PauseCircle className="w-4 h-4" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-4 h-4 text-[#166534]" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleExportCSV(form.id)}
                          className="p-2 rounded-lg hover:bg-[#F6FAF7] text-slate-600 hover:text-[#14532D] cursor-pointer"
                          title="Export responses CSV"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(form)}
                          className="p-2 rounded-lg hover:bg-[#F6FAF7] text-slate-600 hover:text-[#14532D] cursor-pointer"
                          title="Duplicate form"
                        >
                          <CopyPlus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditBuilder(form)}
                          className="p-2 rounded-lg hover:bg-[#F6FAF7] text-slate-600 hover:text-[#14532D] cursor-pointer"
                          title="Edit form"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormToDelete(form)}
                          className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete form"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === 'submissions' ? (
        /* Submissions View */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600">Filter by Form:</label>
              <select
                value={selectedFormFilter}
                onChange={(e) => setSelectedFormFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F6FAF7] border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
              >
                <option value="all">All Forms ({submissions.length})</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title} ({submissions.filter((s) => s.formId === f.id).length})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                handleExportCSV(selectedFormFilter === 'all' ? undefined : selectedFormFilter)
              }
              className="px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV ({visibleSubmissions.length})</span>
            </button>
          </div>

          {visibleSubmissions.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#0F172A]">No submissions yet</p>
              <p className="text-xs text-slate-500">
                Responses submitted on your custom form links appear here and auto-sync into Unified CRM &amp; Leads.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleSubmissions.map((sub) => {
                const waHref = buildWhatsAppLink(
                  sub.submitterPhone,
                  `Hi ${sub.submitterName}, thank you for submitting "${sub.formTitle}" on ${business.name}!`
                );
                return (
                  <div
                    key={sub.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/15">
                          {sub.formTitle}
                        </span>
                        <h4 className="text-sm font-extrabold text-[#0F172A] mt-1">
                          {sub.submitterName} • +91 {sub.submitterPhone}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {new Date(sub.createdAt).toLocaleString('en-IN')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {waHref !== '#' && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setSubmissionToDelete(sub)}
                          className="p-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete submission"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {Object.entries(sub.answers || {}).map(([label, val]) => (
                        <div
                          key={label}
                          className="bg-[#F6FAF7] rounded-xl p-2.5 border border-slate-100"
                        >
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            {label}
                          </div>
                          <div className="text-xs font-semibold text-[#0F172A] mt-0.5 break-words">
                            {val || '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <ModuleActivityLeadsPanel
          business={business}
          moduleType="custom_form"
          formSubmissions={submissions}
          onRefresh={loadData}
          onOpenMasterCrm={onOpenCrm}
        />
      )}

      {/* Dynamic Form Builder Modal */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F172A]">
                {editingForm ? 'Edit Custom Form' : 'Create Custom Enquiry / Collab Form'}
              </h3>
              <button
                type="button"
                onClick={() => setIsBuilderOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {builderError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {builderError}
              </div>
            )}

            <form onSubmit={handleSaveForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Form Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. Brand Collaboration Form"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Shareable URL Slug *
                  </label>
                  <input
                    type="text"
                    value={formSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setFormSlug(generateSlug(e.target.value));
                    }}
                    placeholder="e.g. brand-collab"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] font-mono text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Form Intro / Instructions
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Share brief instructions shown at the top of the form..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F6FAF7] text-xs text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                />
              </div>

              {/* Dynamic Fields */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#14532D]">
                    Form Fields ({fields.length})
                  </h4>
                  <button
                    type="button"
                    onClick={addField}
                    className="px-3 py-1.5 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Field</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {fields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-slate-200 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) => updateField(idx, { label: e.target.value })}
                            placeholder="Field label"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <select
                            value={field.type}
                            onChange={(e) =>
                              updateField(idx, {
                                type: e.target.value as CustomFormFieldType,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                          >
                            {FIELD_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3 flex items-center justify-end gap-1">
                          <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700 mr-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) =>
                                updateField(idx, { required: e.target.checked })
                              }
                              className="accent-[#14532D]"
                            />
                            <span>Req</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => moveField(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveField(idx, 1)}
                            disabled={idx === fields.length - 1}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeField(idx)}
                            disabled={fields.length <= 1}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-500 disabled:opacity-30 cursor-pointer"
                            title="Remove field"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {field.type === 'dropdown_select' ? (
                        <div>
                          <input
                            type="text"
                            value={(field.options || []).join(', ')}
                            onChange={(e) =>
                              updateField(idx, {
                                options: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Dropdown options separated by comma (e.g. Reel, Story, Package)"
                            className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                          />
                        </div>
                      ) : field.type !== 'date_picker' ? (
                        <div>
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                            placeholder="Optional helper placeholder text"
                            className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 focus:outline-none focus:border-[#14532D]"
                          />
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Submit Button Text
                  </label>
                  <input
                    type="text"
                    value={submitButtonText}
                    onChange={(e) => setSubmitButtonText(e.target.value)}
                    placeholder="Submit Enquiry"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F6FAF7] text-xs font-bold text-[#0F172A]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-[#0F172A] cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#14532D]"
                  />
                  <span>Publish form immediately</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBuilderOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingForm ? 'Save Form Changes' : 'Create Form'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Per-Form QR Code Modal */}
      <ModuleQrModal
        isOpen={Boolean(qrForm)}
        onClose={() => setQrForm(null)}
        title={qrForm?.title || 'Custom Form'}
        subtitle={qrForm?.description || 'Scan to open and submit this mobile form'}
        badge="Custom Form QR"
        url={qrForm ? getFormUrl(qrForm) : ''}
        businessName={business.name}
        logoUrl={business.logo || business.profileImage}
      />

      {/* Delete Confirmations */}
      <ConfirmActionModal
        isOpen={Boolean(formToDelete)}
        title="Delete Custom Form?"
        message={`Delete "${formToDelete?.title}"? Existing submissions remain stored unless deleted individually.`}
        confirmText="Delete Form"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteForm}
        onCancel={() => setFormToDelete(null)}
      />

      <ConfirmActionModal
        isOpen={Boolean(submissionToDelete)}
        title="Delete Submission?"
        message={`Remove response from ${submissionToDelete?.submitterName}?`}
        confirmText="Delete"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteSubmission}
        onCancel={() => setSubmissionToDelete(null)}
      />
    </div>
  );
};
