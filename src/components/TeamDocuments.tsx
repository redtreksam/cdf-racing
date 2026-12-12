import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Download, FileText, FolderOpen, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import {
  MAX_TEAM_DOCUMENT_SIZE_MB,
  TEAM_DOCUMENTS_BUCKET,
  TEAM_DOCUMENT_CATEGORY_META,
  supabase,
  type TeamDocument,
  type TeamDocumentCategory,
} from '@/lib/supabase';

type Props = {
  isAdmin: boolean;
  userEmail: string | null;
};

type DocumentForm = {
  title: string;
  category: TeamDocumentCategory;
  file: File | null;
};

const EMPTY_FORM: DocumentForm = { title: '', category: 'general', file: null };

const CATEGORY_ORDER: TeamDocumentCategory[] = ['policy', 'guide', 'general'];

export default function TeamDocuments({ isAdmin, userEmail }: Props) {
  const [documents, setDocuments] = useState<TeamDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<DocumentForm>(EMPTY_FORM);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from('team_documents')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as TeamDocument[];
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setDocuments(await refresh());
    } catch {
      setLoadError('Could not load the documents. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) => d.title.toLowerCase().includes(q) || d.file_name.toLowerCase().includes(q)
    );
  }, [documents, query]);

  const grouped = useMemo(() => {
    return CATEGORY_ORDER.map((category) => ({
      category,
      items: filtered.filter((d) => (CATEGORY_ORDER.includes(d.category) ? d.category === category : false)),
    })).filter((group) => group.items.length > 0);
  }, [filtered]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      setActionError('Please give the document a name.');
      return;
    }
    if (!form.file) {
      setActionError('Please choose a file to upload.');
      return;
    }
    if (form.file.size > MAX_TEAM_DOCUMENT_SIZE_MB * 1024 * 1024) {
      setActionError(`Files can be up to ${MAX_TEAM_DOCUMENT_SIZE_MB} MB.`);
      return;
    }
    setSubmitting(true);
    setActionError(null);
    const path = `${crypto.randomUUID()}/${form.file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    try {
      const { error: upErr } = await supabase.storage
        .from(TEAM_DOCUMENTS_BUCKET)
        .upload(path, form.file, { contentType: form.file.type || 'application/octet-stream', upsert: false });
      if (upErr) throw upErr;
      const { error: rowErr } = await supabase.from('team_documents').insert({
        title: form.title.trim(),
        category: form.category,
        storage_path: path,
        file_name: form.file.name,
        uploaded_by: userEmail?.trim() || null,
      });
      if (rowErr) {
        await supabase.storage.from(TEAM_DOCUMENTS_BUCKET).remove([path]);
        throw rowErr;
      }
      setForm(EMPTY_FORM);
      setShowForm(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await load();
    } catch (e) {
      console.error('team document upload failed', e);
      setActionError('Could not upload the document. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(doc: TeamDocument) {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    setActionError(null);
    try {
      const { error: rowErr } = await supabase.from('team_documents').delete().eq('id', doc.id);
      if (rowErr) throw rowErr;
      const { error: fileErr } = await supabase.storage
        .from(TEAM_DOCUMENTS_BUCKET)
        .remove([doc.storage_path]);
      if (fileErr) throw fileErr;
      await load();
    } catch (e) {
      console.error('team document delete failed', e);
      setActionError('Could not delete the document. Please try again.');
    }
  }

  async function handleDownload(doc: TeamDocument) {
    setActionError(null);
    try {
      const { data, error } = await supabase.storage
        .from(TEAM_DOCUMENTS_BUCKET)
        .createSignedUrl(doc.storage_path, 60, { download: doc.file_name });
      if (error || !data?.signedUrl) throw error ?? new Error('Could not generate a download link.');
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.error('team document download failed', e);
      setActionError('Could not download the document. Please try again.');
    }
  }

  if (loading) {
    return (
      <section className="animate-fade-in">
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm font-medium text-slate-400">
          Loading the documents…
        </div>
      </section>
    );
  }

  return (
    <section className="animate-fade-in">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600">CDF Racing Team</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Documents
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Team policies, guides, and reference material — available to everyone in the team.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-sm font-semibold text-primary-700">
          <FolderOpen className="h-4 w-4" />
          {documents.length} {documents.length === 1 ? 'document' : 'documents'}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setShowForm((v) => !v);
              setActionError(null);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors ${
              showForm
                ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? 'Cancel' : 'Add document'}
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <form
          onSubmit={handleUpload}
          className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Name</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Team Selection Policy"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as TeamDocumentCategory }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              {CATEGORY_ORDER.map((c) => (
                <option key={c} value={c}>
                  {TEAM_DOCUMENT_CATEGORY_META[c].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
              File (up to {MAX_TEAM_DOCUMENT_SIZE_MB} MB)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              required
              onChange={(e) => setForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-700 hover:file:bg-primary-100"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {submitting ? 'Uploading…' : 'Upload document'}
            </button>
            {actionError && (
              <span className="flex items-center gap-1.5 text-sm text-error-600">
                <AlertCircle className="h-4 w-4" />
                {actionError}
              </span>
            )}
          </div>
        </form>
      )}

      {actionError && !showForm && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {loadError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {documents.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-500">
            <FolderOpen className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-800">No documents yet</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            {isAdmin
              ? 'Click "Add document" above to upload the first team document.'
              : 'Team policies and guides will appear here once an admin uploads them.'}
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-300" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-800">No documents found</h2>
          <p className="mt-1 text-sm text-slate-500">Try a different search.</p>
        </div>
      ) : (
        <div className="mt-5 space-y-8">
          {grouped.map(({ category, items }) => {
            const meta = TEAM_DOCUMENT_CATEGORY_META[category];
            const Icon = meta.icon;
            return (
              <div key={category}>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${meta.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {items.length} {items.length === 1 ? 'document' : 'documents'}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-primary-200"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                        <FileText className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800" title={doc.title}>
                          {doc.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-400" title={doc.file_name}>
                          {doc.file_name}
                          {doc.uploaded_by ? ` · ${doc.uploaded_by}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDownload(doc)}
                        title="Download"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => handleDelete(doc)}
                          title="Delete"
                          className="shrink-0 rounded-lg border border-error-200 p-1.5 text-error-600 transition-colors hover:bg-error-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
