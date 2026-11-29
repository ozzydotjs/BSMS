import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Printer,
  Search,
} from 'lucide-react';
import type { DocumentRequest, DocumentRequestStatus } from '../../types/database';
import {
  formatAuditTimestamp,
  formatCurrencyPhp,
  formatShortDate,
} from '../../utils/risk';
import { TableSkeleton } from '../SkeletonLoader';
import { RequestStatusBadge } from '../StatusBadge';
import { PrintableCertificateModal } from './PrintableCertificateModal';

interface DocumentRequestsTabProps {
  loading: boolean;
  requests: DocumentRequest[];
  onUpdateStatus: (requestId: string, nextStatus: DocumentRequestStatus) => Promise<void>;
}

const STATUS_OPTIONS: { value: DocumentRequestStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'ready', label: 'Ready' },
  { value: 'claimed', label: 'Claimed' },
];

export function DocumentRequestsTab({
  loading,
  requests,
  onUpdateStatus,
}: DocumentRequestsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<DocumentRequest | null>(null);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((req) => {
      const residentName = req.residents
        ? `${req.residents.first_name} ${req.residents.last_name}`.toLowerCase()
        : '';
      const docName = (req.document_types?.name ?? '').toLowerCase();
      const ticket = req.id.toLowerCase();
      const status = req.status.toLowerCase();
      return (
        residentName.includes(q) ||
        docName.includes(q) ||
        ticket.includes(q) ||
        status.includes(q)
      );
    });
  }, [requests, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * rowsPerPage;
  const paginatedRows = filteredRequests.slice(startIdx, startIdx + rowsPerPage);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleRowsPerPageChange = (value: number) => {
    setRowsPerPage(value);
    setCurrentPage(1);
  };

  const handleStatusChange = async (requestId: string, nextStatus: DocumentRequestStatus) => {
    setUpdatingId(requestId);
    try {
      await onUpdateStatus(requestId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Search & Page-Size Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by resident, document type, ticket ID, or status..."
            aria-label="Search document requests"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="requests-page-size" className="text-xs font-medium text-slate-600">
            Rows per page
          </label>
          <select
            id="requests-page-size"
            value={rowsPerPage}
            onChange={(e) => handleRowsPerPageChange(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Requests Table */}
      {loading ? (
        <TableSkeleton rows={8} columns={6} />
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
          <FileText className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No matching document requests
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {searchQuery
              ? `No requests matched "${searchQuery}". Try clearing your search filter.`
              : 'Submitted resident document applications will appear here.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="max-h-[600px] overflow-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 shadow-xs">
                <tr>
                  <th scope="col" className="px-5 py-3.5">Ticket</th>
                  <th scope="col" className="px-5 py-3.5">Resident</th>
                  <th scope="col" className="px-5 py-3.5">Document Type</th>
                  <th scope="col" className="px-5 py-3.5">Fee</th>
                  <th scope="col" className="px-5 py-3.5">Requested</th>
                  <th scope="col" className="px-5 py-3.5">Status</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginatedRows.map((req, index) => {
                  const residentName = req.residents
                    ? `${req.residents.first_name} ${req.residents.last_name}`
                    : 'Unknown Resident';
                  const fee = req.document_types?.fee ?? 0;

                  return (
                    <motion.tr
                      key={req.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.04, ease: 'easeOut' }}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap">
                        #{req.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {residentName}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                        {req.document_types?.name ?? 'Barangay Certificate'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {fee === 0 ? 'Free' : formatCurrencyPhp(fee)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(req.requested_at)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <RequestStatusBadge status={req.status} />
                          <select
                            aria-label={`Update status for ${residentName}`}
                            value={req.status}
                            disabled={updatingId === req.id}
                            onChange={(e) =>
                              handleStatusChange(
                                req.id,
                                e.target.value as DocumentRequestStatus
                              )
                            }
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20 disabled:opacity-50"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        {(req.processed_by || req.processed_at) && (
                          <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                            className="mt-1.5 text-[11px] text-slate-500"
                          >
                            Processed by {req.processed_by || 'Staff'}
                            {req.processed_at ? ` at ${formatAuditTimestamp(req.processed_at)}` : ''}
                          </motion.p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setPrintTarget(req)}
                          aria-label={`Print certificate for ${residentName}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1e3a8a]/40 hover:bg-[#1e3a8a]/5 hover:text-[#1e3a8a] transition-colors"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Print</span>
                        </motion.button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-600 tabular-nums">
              Showing <span className="font-semibold text-slate-900">{startIdx + 1}</span>–
              <span className="font-semibold text-slate-900">
                {Math.min(startIdx + rowsPerPage, filteredRequests.length)}
              </span>{' '}
              of <span className="font-semibold text-slate-900">{filteredRequests.length}</span>{' '}
              requests
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <span className="px-2 text-xs font-medium text-slate-600 tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <PrintableCertificateModal
        request={printTarget}
        onClose={() => setPrintTarget(null)}
      />
    </div>
  );
}
