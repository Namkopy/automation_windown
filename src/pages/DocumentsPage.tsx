import React, { useCallback, useEffect, useState } from 'react';
import { formatDateOnly, StatusBadge } from '../components/StatusBadge';
import { extractApiErrorMessage } from '../services/api';
import { csxApiService } from '../services/csx-api.service';
import {
  DocumentCategory,
  DocumentItem,
  PaginationMeta,
} from '../types/api.types';

export const DocumentsPage: React.FC = () => {
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<DocumentCategory | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await csxApiService.getDocuments({
          page,
          limit: 20,
          category,
          search: search.trim() || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        });
        setItems(res.items);
        setMeta(res.meta);
      } catch (err) {
        setError(extractApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [category, search, fromDate, toDate],
  );

  useEffect(() => {
    void loadDocuments(1);
  }, [loadDocuments]);

  const handleOpenLocal = async (filePath: string | null) => {
    if (!filePath) return;
    if (!window.electronAPI) {
      setError('Local file opening is available inside the Electron desktop app.');
      return;
    }
    const res = await window.electronAPI.openLocalDocument(filePath);
    if (!res.ok) {
      setError(res.error || 'Could not open local document');
    }
  };

  const inputClass =
    'rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          Documents
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Search, filter, and open locally downloaded CSX publications.
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadDocuments(1);
        }}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none md:grid-cols-5"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title..."
          className={inputClass}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as DocumentCategory | '')}
          className={inputClass}
        >
          <option value="">All Categories</option>
          <option value="STOCKINFO">STOCKINFO</option>
          <option value="POST_SECURITIES">POST SECURITIES</option>
          <option value="MONTHLY_NEWSLETTER">MONTHLY NEWSLETTER</option>
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className={inputClass}
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className={inputClass}
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Apply Filters'}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3">Run Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  {loading ? 'Loading documents...' : 'No documents found.'}
                </td>
              </tr>
            ) : (
              items.map((doc) => (
                <tr
                  key={doc.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="max-w-md px-4 py-3">
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {doc.title}
                    </div>
                    {doc.filePath && (
                      <div className="truncate font-mono text-xs text-slate-500">
                        {doc.filePath}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {doc.category.replace(/_/g, ' ')}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatDateOnly(doc.publicationDate)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={doc.runType || 'MANUAL'} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={doc.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={!doc.filePath}
                      onClick={() => void handleOpenLocal(doc.filePath)}
                      className="rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Open File
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={meta.page <= 1 || loading}
            onClick={() => void loadDocuments(meta.page - 1)}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={meta.page >= meta.totalPages || loading}
            onClick={() => void loadDocuments(meta.page + 1)}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
