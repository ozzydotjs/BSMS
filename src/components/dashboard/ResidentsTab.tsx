import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchResidentsPaginated,
  RESIDENTS_PAGE_SIZE,
  type ResidentInput,
} from '../../services/barangayData';
import type { Household, Resident } from '../../types/database';
import { calculateAge, formatShortDate } from '../../utils/risk';
import { TableSkeleton } from '../SkeletonLoader';
import { AddResidentModal } from './AddResidentModal';

interface ResidentsTabProps {
  households: Household[];
  onCreateResident: (input: ResidentInput) => Promise<void>;
  onUpdateResident: (residentId: string, input: ResidentInput) => Promise<void>;
  onDeleteResident: (residentId: string) => Promise<void>;
}

export function ResidentsTab({
  households,
  onCreateResident,
  onUpdateResident,
  onDeleteResident,
}: ResidentsTabProps) {
  const [rows, setRows] = useState<Resident[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingResident, setEditingResident] = useState<Resident | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(0);
      setDebouncedSearch(searchTerm.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchResidentsPaginated(page, debouncedSearch, RESIDENTS_PAGE_SIZE);
      setRows(result.rows);
      setTotalCount(result.totalCount);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load residents list.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const totalPages = Math.max(1, Math.ceil(totalCount / RESIDENTS_PAGE_SIZE));
  const startEntry = totalCount === 0 ? 0 : page * RESIDENTS_PAGE_SIZE + 1;
  const endEntry = Math.min(totalCount, (page + 1) * RESIDENTS_PAGE_SIZE);

  const handleModalSubmit = async (input: ResidentInput, residentId?: string) => {
    if (residentId) {
      await onUpdateResident(residentId, input);
    } else {
      await onCreateResident(input);
    }
    await loadPage();
  };

  const handleDelete = async (residentId: string) => {
    setDeletingId(residentId);
    try {
      await onDeleteResident(residentId);
      setConfirmDeleteId(null);
      if (rows.length === 1 && page > 0) {
        setPage((p) => p - 1);
      } else {
        await loadPage();
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search resident by first or last name..."
            aria-label="Search residents"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
          />
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setEditingResident(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#172554] transition-colors"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Add Resident</span>
        </motion.button>
      </div>

      {/* Data Table */}
      {loading ? (
        <TableSkeleton rows={8} columns={6} />
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
          <Users className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No resident records found</p>
          <p className="mt-1 text-xs text-slate-500">
            {debouncedSearch
              ? `No Barangay Sugcad residents matched "${debouncedSearch}".`
              : 'Click "Add Resident" above to register a household member.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5">Resident Name</th>
                  <th scope="col" className="px-5 py-3.5">Birthdate</th>
                  <th scope="col" className="px-5 py-3.5">Purok</th>
                  <th scope="col" className="px-5 py-3.5">Household Address</th>
                  <th scope="col" className="px-5 py-3.5">Contact No.</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.map((res) => {
                  const isConfirming = confirmDeleteId === res.id;
                  const fullName = `${res.first_name} ${res.last_name}`;
                  const age = calculateAge(res.birthdate);
                  const isSenior = age !== null && age >= 60;

                  return (
                    <tr key={res.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>
                            {fullName}
                            {age !== null ? ` (${age})` : ''}
                          </span>
                          {isSenior && (
                            <motion.div className="inline-flex">
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                                className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                              >
                                Senior Citizen
                              </motion.span>
                            </motion.div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(res.birthdate)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {res.households?.purok ?? 'Unassigned'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                        {res.households?.address ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {res.contact_number || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === res.id}
                              onClick={() => handleDelete(res.id)}
                              className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {deletingId === res.id ? 'Removing...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingResident(res);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${fullName}`}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-[#1e3a8a]/40 hover:bg-[#1e3a8a]/5 hover:text-[#1e3a8a] transition-colors"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(res.id)}
                              aria-label={`Delete ${fullName}`}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer (50 rows per page) */}
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-600 tabular-nums">
              Showing <span className="font-semibold text-slate-900">{startEntry}</span>–
              <span className="font-semibold text-slate-900">{endEntry}</span> of{' '}
              <span className="font-semibold text-slate-900">{totalCount}</span> residents
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <span className="px-2 text-xs font-medium text-slate-600 tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <AddResidentModal
        open={modalOpen}
        households={households}
        editingResident={editingResident}
        onClose={() => {
          setModalOpen(false);
          setEditingResident(null);
        }}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
