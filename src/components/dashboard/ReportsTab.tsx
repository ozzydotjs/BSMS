import { motion } from 'motion/react';
import { AlertTriangle, Download, FileSpreadsheet, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { DocumentRequest, Incident, Resident } from '../../types/database';
import { downloadCsv, jsonToCsv } from '../../utils/csv';
import { formatShortDate } from '../../utils/risk';

interface ReportsTabProps {
  residents: Resident[];
  requests: DocumentRequest[];
  incidents: Incident[];
}

export function ReportsTab({ residents, requests, incidents }: ReportsTabProps) {
  const dateStamp = new Date().toISOString().slice(0, 10);

  const handleExportResidents = () => {
    const csv = jsonToCsv(residents, [
      { header: 'Resident ID', accessor: (r) => r.id },
      { header: 'First Name', accessor: (r) => r.first_name },
      { header: 'Last Name', accessor: (r) => r.last_name },
      { header: 'Birthdate', accessor: (r) => r.birthdate },
      { header: 'Purok', accessor: (r) => r.households?.purok ?? '' },
      { header: 'Household Address', accessor: (r) => r.households?.address ?? '' },
      { header: 'Contact Number', accessor: (r) => r.contact_number },
    ]);
    downloadCsv(`barangay-sugcad-residents-${dateStamp}.csv`, csv);
    toast.success(`Exported ${residents.length} resident records to CSV`);
  };

  const handleExportRequests = () => {
    const csv = jsonToCsv(requests, [
      { header: 'Request ID', accessor: (r) => r.id },
      {
        header: 'Resident Name',
        accessor: (r) =>
          r.residents ? `${r.residents.first_name} ${r.residents.last_name}` : '',
      },
      { header: 'Document Type', accessor: (r) => r.document_types?.name ?? '' },
      { header: 'Fee (PHP)', accessor: (r) => r.document_types?.fee ?? 0 },
      { header: 'Status', accessor: (r) => r.status },
      { header: 'Requested Date', accessor: (r) => formatShortDate(r.requested_at) },
    ]);
    downloadCsv(`barangay-sugcad-document-requests-${dateStamp}.csv`, csv);
    toast.success(`Exported ${requests.length} document requests to CSV`);
  };

  const handleExportIncidents = () => {
    const csv = jsonToCsv(incidents, [
      { header: 'Incident ID', accessor: (inc) => inc.id },
      {
        header: 'Complainant',
        accessor: (inc) =>
          inc.residents ? `${inc.residents.first_name} ${inc.residents.last_name}` : '',
      },
      { header: 'Respondent', accessor: (inc) => inc.respondent_name },
      { header: 'Incident Type', accessor: (inc) => inc.incident_type },
      { header: 'Narrative', accessor: (inc) => inc.narrative },
      { header: 'Likelihood Score', accessor: (inc) => inc.likelihood_score },
      { header: 'Consequence Score', accessor: (inc) => inc.consequence_score },
      { header: 'Risk Score', accessor: (inc) => inc.risk_score },
      { header: 'System Risk Level', accessor: (inc) => inc.risk_level },
      { header: 'Official Risk Level', accessor: (inc) => inc.official_risk_level ?? 'Not Reviewed' },
      { header: 'Incident Date & Time', accessor: (inc) => inc.recorded_at },
    ]);
    downloadCsv(`barangay-sugcad-incident-blotter-${dateStamp}.csv`, csv);
    toast.success(`Exported ${incidents.length} incident blotter records to CSV`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-display text-base font-bold text-slate-900">
          Barangay Sugcad Official CSV Exports
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Download UTF-8 spreadsheet-ready registries for municipal reporting and archival backup.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Residents */}
        <article className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-slate-900">
              Residents Registry CSV
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Complete roster of registered Barangay Sugcad residents with purok, address, birthdate, and contact number.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-mono text-slate-500 tabular-nums">
              {residents.length} record{residents.length === 1 ? '' : 's'} ready
            </p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExportResidents}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#172554] transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Residents CSV</span>
            </motion.button>
          </div>
        </article>

        {/* Card 2: Document Requests */}
        <article className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-slate-900">
              Document Requests CSV
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Audit ledger of all certificate filings, applicant names, assessed fees, current status, and filing dates.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-mono text-slate-500 tabular-nums">
              {requests.length} record{requests.length === 1 ? '' : 's'} ready
            </p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExportRequests}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#172554] transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Requests CSV</span>
            </motion.button>
          </div>
        </article>

        {/* Card 3: Incident Blotter */}
        <article className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-slate-900">
              Incident Blotter CSV
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Full blotter archive containing parties, narratives, timestamps, 5×5 scores, system risk levels, and official reviews.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-mono text-slate-500 tabular-nums">
              {incidents.length} record{incidents.length === 1 ? '' : 's'} ready
            </p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExportIncidents}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#172554] transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Incident Blotter CSV</span>
            </motion.button>
          </div>
        </article>
      </div>
    </div>
  );
}
