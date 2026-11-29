import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Brain,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import type { NewIncidentInput } from '../../services/barangayData';
import type { Incident, Resident, RiskLevel } from '../../types/database';
import { calculateRiskScore, deriveRiskLevel } from '../../utils/risk';
import { TableSkeleton } from '../SkeletonLoader';
import { RiskLevelBadge } from '../StatusBadge';

interface IncidentLoggingTabProps {
  loading: boolean;
  incidents: Incident[];
  residents: Resident[];
  onLogIncident: (input: NewIncidentInput) => Promise<void>;
}

const INCIDENT_CLASSIFICATIONS = [
  'Noise Disturbance',
  'Boundary / Property Dispute',
  'Physical Altercation',
  'Verbal Threats / Harassment',
  'Vandalism / Property Damage',
  'Domestic Dispute',
  'Public Safety Hazard',
  'Other Barangay Matter',
];

function getTodayDateString(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function getCurrentTimeString(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function formatIncidentDateTime(iso: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function IncidentLoggingTab({
  loading,
  incidents,
  residents,
  onLogIncident,
}: IncidentLoggingTabProps) {
  const [complainantId, setComplainantId] = useState('');
  const [respondentName, setRespondentName] = useState('');
  const [incidentType, setIncidentType] = useState(INCIDENT_CLASSIFICATIONS[0]);
  const [incidentDate, setIncidentDate] = useState(getTodayDateString);
  const [incidentTime, setIncidentTime] = useState(getCurrentTimeString);
  const [narrative, setNarrative] = useState('');
  const [likelihoodScore, setLikelihoodScore] = useState<number>(2);
  const [consequenceScore, setConsequenceScore] = useState<number>(2);
  const [officialRiskLevel, setOfficialRiskLevel] = useState<string>('');
  const [aiRationale, setAiRationale] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const effectiveComplainantId = complainantId || residents[0]?.id || '';

  const liveScore = useMemo(
    () => calculateRiskScore(likelihoodScore, consequenceScore),
    [likelihoodScore, consequenceScore]
  );
  const liveRiskLevel = useMemo(() => deriveRiskLevel(liveScore), [liveScore]);

  const handleAnalyzeWithAi = async () => {
    if (narrative.trim().length < 10) {
      toast.error('Please enter an incident narrative (at least 10 characters) for AI assessment.');
      return;
    }

    setAnalyzing(true);
    setAiRationale(null);
    try {
      const response = await fetch('/api/analyze-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incident_type: incidentType,
          narrative: narrative.trim(),
          respondent_name: respondentName.trim(),
        }),
      });

      const payload = (await response.json()) as {
        likelihood_score?: number;
        consequence_score?: number;
        rationale?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'AI risk assessment failed.');
      }

      if (typeof payload.likelihood_score === 'number') {
        setLikelihoodScore(payload.likelihood_score);
      }
      if (typeof payload.consequence_score === 'number') {
        setConsequenceScore(payload.consequence_score);
      }
      setAiRationale(payload.rationale ?? null);
      toast.success('AI risk assessment applied');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to reach AI risk assessment.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveComplainantId) {
      toast.error('Please register or select a complainant resident first.');
      return;
    }
    if (!respondentName.trim() || !narrative.trim()) {
      toast.error('Respondent name and incident narrative are required.');
      return;
    }

    setSubmitting(true);
    try {
      await onLogIncident({
        complainant_id: effectiveComplainantId,
        respondent_name: respondentName.trim(),
        incident_type: incidentType,
        narrative: narrative.trim(),
        likelihood_score: likelihoodScore,
        consequence_score: consequenceScore,
        official_risk_level: officialRiskLevel ? (officialRiskLevel as RiskLevel) : null,
        incident_date: incidentDate,
        incident_time: incidentTime,
      });

      setRespondentName('');
      setNarrative('');
      setLikelihoodScore(2);
      setConsequenceScore(2);
      setOfficialRiskLevel('');
      setAiRationale(null);
      setIncidentDate(getTodayDateString());
      setIncidentTime(getCurrentTimeString());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Barangay Sugcad Incident Blotter & Risk Registry
            </h2>
            <p className="text-xs text-slate-500">
              Official dispute log with AI-assisted 5×5 risk matrix and printable LGU summary.
            </p>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#172554] transition-colors shrink-0"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print Blotter Report</span>
          </motion.button>
        </div>

        {/* Blotter Form + 5x5 Risk Evaluator */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-8 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Log Barangay Sugcad Incident
              </h2>
              <p className="text-xs text-slate-500">
                Record blotter details, run AI-assisted risk scoring, and assign official Lupon review.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="inc-complainant" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Complainant (Resident)
                </label>
                <select
                  id="inc-complainant"
                  required
                  value={effectiveComplainantId}
                  onChange={(e) => setComplainantId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                >
                  {residents.length === 0 ? (
                    <option value="">No residents available</option>
                  ) : (
                    residents.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.last_name}, {res.first_name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="inc-respondent" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Respondent Name
                </label>
                <input
                  id="inc-respondent"
                  type="text"
                  required
                  value={respondentName}
                  onChange={(e) => setRespondentName(e.target.value)}
                  placeholder="Full name of respondent"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="inc-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Incident Classification
                </label>
                <select
                  id="inc-type"
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                >
                  {INCIDENT_CLASSIFICATIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="inc-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date of Incident
                </label>
                <input
                  id="inc-date"
                  type="date"
                  required
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                />
              </div>

              <div>
                <label htmlFor="inc-time" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Time of Incident
                </label>
                <input
                  id="inc-time"
                  type="time"
                  required
                  value={incidentTime}
                  onChange={(e) => setIncidentTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="inc-narrative" className="block text-xs font-semibold text-slate-700">
                  Incident Narrative & Details
                </label>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={analyzing || narrative.trim().length < 10}
                  onClick={handleAnalyzeWithAi}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1e3a8a]/30 bg-[#1e3a8a]/5 px-3 py-1.5 text-xs font-semibold text-[#1e3a8a] hover:bg-[#1e3a8a]/10 disabled:opacity-50 transition-colors"
                >
                  {analyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{analyzing ? 'Analyzing...' : 'AI Risk Assessment'}</span>
                </motion.button>
              </div>
              <textarea
                id="inc-narrative"
                rows={4}
                required
                value={narrative}
                onChange={(e) => setNarrative(e.target.value)}
                placeholder="Describe what occurred, parties involved, location in Barangay Sugcad, and immediate safety concerns..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
              />
            </div>

            {aiRationale && (
              <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1e3a8a] mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">AI Risk Assessment Rationale</p>
                  <p className="mt-0.5 leading-relaxed">{aiRationale}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="inc-likelihood" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Likelihood (1–5)
                </label>
                <select
                  id="inc-likelihood"
                  value={likelihoodScore}
                  onChange={(e) => setLikelihoodScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                >
                  <option value={1}>1 — Rare / Isolated</option>
                  <option value={2}>2 — Unlikely</option>
                  <option value={3}>3 — Possible</option>
                  <option value={4}>4 — Likely</option>
                  <option value={5}>5 — Almost Certain</option>
                </select>
              </div>

              <div>
                <label htmlFor="inc-consequence" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Consequence (1–5)
                </label>
                <select
                  id="inc-consequence"
                  value={consequenceScore}
                  onChange={(e) => setConsequenceScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                >
                  <option value={1}>1 — Minor Nuisance</option>
                  <option value={2}>2 — Moderate</option>
                  <option value={3}>3 — Serious Dispute</option>
                  <option value={4}>4 — Major Harm / Loss</option>
                  <option value={5}>5 — Severe Hazard</option>
                </select>
              </div>

              <div>
                <label htmlFor="inc-official-risk" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Official Risk Level (Optional)
                </label>
                <select
                  id="inc-official-risk"
                  value={officialRiskLevel}
                  onChange={(e) => setOfficialRiskLevel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                >
                  <option value="">Not Yet Reviewed (Leave Unset)</option>
                  <option value="low">Low Risk</option>
                  <option value="medium">Medium Risk</option>
                  <option value="high">High Risk</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={submitting || residents.length === 0}
                className="rounded-lg bg-[#1e3a8a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#172554] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Recording Incident...' : 'Record Incident Blotter'}
              </motion.button>
            </div>
          </form>
        </section>

        {/* Live 5x5 Risk Evaluation Preview Card */}
        <aside className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <ShieldAlert className="h-5 w-5 text-[#1e3a8a]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              5×5 Risk Matrix Preview
            </h3>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-4 border border-slate-100">
            <div>
              <p className="text-xs font-medium text-slate-500">System Risk Score</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {liveScore}
                <span className="text-sm font-normal text-slate-400"> / 25</span>
              </p>
            </div>
            <RiskLevelBadge level={liveRiskLevel} />
          </div>

          {/* 5x5 Grid */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Likelihood (Rows) × Consequence (Cols)
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {[5, 4, 3, 2, 1].map((rowL) =>
                [1, 2, 3, 4, 5].map((colC) => {
                  const cellScore = rowL * colC;
                  const cellLevel = deriveRiskLevel(cellScore);
                  const isActive = rowL === likelihoodScore && colC === consequenceScore;
                  const colorClass =
                    cellLevel === 'high'
                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                      : cellLevel === 'medium'
                        ? 'bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-200';

                  return (
                    <button
                      key={`${rowL}-${colC}`}
                      type="button"
                      onClick={() => {
                        setLikelihoodScore(rowL);
                        setConsequenceScore(colC);
                      }}
                      title={`Likelihood ${rowL} × Consequence ${colC} = ${cellScore}`}
                      className={`flex h-9 items-center justify-center rounded border text-xs font-mono font-bold tabular-nums transition-all ${colorClass} ${
                        isActive
                          ? 'ring-2 ring-[#1e3a8a] ring-offset-1 scale-105 shadow-sm'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {cellScore}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="text-xs text-slate-500 space-y-1 border-t border-slate-100 pt-3">
            <p>
              <strong className="text-emerald-700">1–6 Low:</strong> Standard barangay mediation
            </p>
            <p>
              <strong className="text-amber-700">7–14 Medium:</strong> Scheduled Lupon hearing
            </p>
            <p>
              <strong className="text-rose-700">15–25 High:</strong> Urgent intervention & escalation
            </p>
          </div>
        </aside>
      </div>

      {/* Recorded Incident Blotter Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900">
            Recorded Incident Blotter
          </h3>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {incidents.length} total cases
          </span>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : incidents.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
            <AlertTriangle className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">No incidents recorded</p>
            <p className="mt-1 text-xs text-slate-500">
              Logged Barangay Sugcad disputes and risk evaluations will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Incident & Narrative</th>
                    <th scope="col" className="px-5 py-3.5">Parties</th>
                    <th scope="col" className="px-5 py-3.5">Date & Time</th>
                    <th scope="col" className="px-5 py-3.5">Score</th>
                    <th scope="col" className="px-5 py-3.5">System Risk Level</th>
                    <th scope="col" className="px-5 py-3.5">Official Risk Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {incidents.map((inc) => {
                    const complainantName = inc.residents
                      ? `${inc.residents.first_name} ${inc.residents.last_name}`
                      : 'Registered Resident';
                    return (
                      <tr key={inc.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5 max-w-sm">
                          <p className="font-semibold text-slate-900">{inc.incident_type}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                            {inc.narrative}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                          <p className="font-semibold text-slate-800">{complainantName}</p>
                          <p className="text-slate-500">vs. {inc.respondent_name}</p>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>{formatIncidentDateTime(inc.recorded_at)}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                          {inc.likelihood_score}×{inc.consequence_score} = {inc.risk_score}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <RiskLevelBadge level={inc.risk_level} />
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <RiskLevelBadge level={inc.official_risk_level} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
      </div>

      {/* Print-Only Official LGU Blotter Report */}
      <div className="hidden print:block printable-sheet space-y-6 bg-white text-slate-900">
        <div className="border-b-2 border-[#1e3a8a] pb-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">
            Republic of the Philippines · Province of Albay · Municipality of Polangui
          </p>
          <h1 className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-[#1e3a8a]">
            Barangay Sugcad — Office of the Lupong Tagapamayapa
          </h1>
          <p className="mt-1 text-sm font-bold uppercase tracking-wider text-slate-900">
            Official Incident Blotter Summary Report
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500">
            Generated on {new Date().toLocaleString('en-PH')} · Total Cases: {incidents.length}
          </p>
        </div>

        <table className="w-full border-collapse border border-slate-300 text-left text-xs">
          <thead>
            <tr className="bg-slate-100 text-[11px] font-bold uppercase text-slate-700">
              <th className="border border-slate-300 px-3 py-2">Case #</th>
              <th className="border border-slate-300 px-3 py-2">Date & Time</th>
              <th className="border border-slate-300 px-3 py-2">Complainant</th>
              <th className="border border-slate-300 px-3 py-2">Respondent</th>
              <th className="border border-slate-300 px-3 py-2">Classification & Narrative</th>
              <th className="border border-slate-300 px-3 py-2">Score</th>
              <th className="border border-slate-300 px-3 py-2">System / Official Risk</th>
            </tr>
          </thead>
          <tbody>
            {incidents.length === 0 ? (
              <tr>
                <td colSpan={7} className="border border-slate-300 px-3 py-6 text-center text-slate-500">
                  No blotter incidents recorded.
                </td>
              </tr>
            ) : (
              incidents.map((inc, idx) => {
                const complainantName = inc.residents
                  ? `${inc.residents.first_name} ${inc.residents.last_name}`
                  : 'Registered Resident';
                return (
                  <tr key={inc.id} className="align-top">
                    <td className="border border-slate-300 px-3 py-2 font-mono">
                      #{idx + 1}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-mono whitespace-nowrap">
                      {formatIncidentDateTime(inc.recorded_at)}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-semibold">
                      {complainantName}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      {inc.respondent_name}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      <p className="font-semibold">{inc.incident_type}</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{inc.narrative}</p>
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-mono whitespace-nowrap">
                      {inc.likelihood_score}×{inc.consequence_score}={inc.risk_score}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 uppercase font-semibold whitespace-nowrap">
                      Sys: {inc.risk_level} / Off: {inc.official_risk_level ?? 'Pending'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="mt-10 grid grid-cols-2 gap-12 pt-8 text-center text-xs">
          <div>
            <div className="mx-auto w-56 border-b border-slate-800 pb-1 font-semibold uppercase">
              Barangay Secretary
            </div>
            <p className="mt-1 text-slate-600">Prepared & Certified By</p>
          </div>
          <div>
            <div className="mx-auto w-56 border-b border-slate-800 pb-1 font-semibold uppercase">
              Punong Barangay · Barangay Sugcad
            </div>
            <p className="mt-1 text-slate-600">Attested & Noted By</p>
          </div>
        </div>
      </div>
    </div>
  );
}
