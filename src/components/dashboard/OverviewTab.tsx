import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Clock,
  FileText,
  ShieldAlert,
  UserPlus,
  Users,
  Megaphone,
} from 'lucide-react';
import type { DocumentRequest, Incident, Resident } from '../../types/database';
import { formatShortDate } from '../../utils/risk';
import { StatCardsSkeleton, TableSkeleton } from '../SkeletonLoader';
import { RequestStatusBadge, RiskLevelBadge } from '../StatusBadge';

interface OverviewTabProps {
  loading: boolean;
  residents: Resident[];
  requests: DocumentRequest[];
  incidents: Incident[];
  onNavigateTab: (tab: string) => void;
}

const statGridVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const statCardVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' as const },
  },
};

const listContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.15,
    },
  },
};

const listItemVariants = {
  hidden: { opacity: 0, x: -16 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
};

export function OverviewTab({
  loading,
  residents,
  requests,
  incidents,
  onNavigateTab,
}: OverviewTabProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <StatCardsSkeleton />
        <TableSkeleton rows={4} columns={3} />
      </div>
    );
  }

  const totalResidents = residents.length;
  const pendingRequests = requests.filter(
    (r) => r.status === 'pending' || r.status === 'processing'
  ).length;
  const highRiskIncidents = incidents.filter(
    (inc) => (inc.official_risk_level ?? inc.risk_level) === 'high'
  ).length;

  const recentRequests = requests.slice(0, 5);
  const recentIncidents = incidents.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* 3 Primary Stat Cards */}
      <motion.section
        aria-label="Key barangay statistics"
        variants={statGridVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-5 md:grid-cols-3"
      >
        <motion.div
          variants={statCardVariants}
          className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Residents
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {totalResidents}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Registered in Barangay Sugcad</span>
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a]">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={statCardVariants}
          className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Requests
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {pendingRequests}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Awaiting clearance or release</span>
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={statCardVariants}
          className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                High-Risk Incidents
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {highRiskIncidents}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-rose-700">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Priority Lupon attention</span>
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
        </motion.div>
      </motion.section>

      {/* 3-Column Bottom Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        {/* Column 1: Recent Requests */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Recent Filings
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('requests')}
              className="text-xs font-semibold text-[#1e3a8a] hover:underline"
            >
              View all
            </button>
          </div>
          {recentRequests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No document requests recorded yet.
            </div>
          ) : (
            <motion.ul
              variants={listContainerVariants}
              initial="hidden"
              animate="visible"
              className="divide-y divide-slate-100"
            >
              {recentRequests.map((req) => (
                <motion.li
                  key={req.id}
                  variants={listItemVariants}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {req.residents
                        ? `${req.residents.first_name} ${req.residents.last_name}`
                        : 'Unknown Resident'}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {req.document_types?.name ?? 'Barangay Document'} ·{' '}
                      <span className="tabular-nums">{formatShortDate(req.requested_at)}</span>
                    </p>
                  </div>
                  <RequestStatusBadge status={req.status} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>

        {/* Column 2: Latest Incidents */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Latest Incidents
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('incidents')}
              className="text-xs font-semibold text-[#1e3a8a] hover:underline"
            >
              Open blotter
            </button>
          </div>
          {recentIncidents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No blotter incidents logged yet.
            </div>
          ) : (
            <motion.ul
              variants={listContainerVariants}
              initial="hidden"
              animate="visible"
              className="divide-y divide-slate-100"
            >
              {recentIncidents.map((inc) => (
                <motion.li
                  key={inc.id}
                  variants={listItemVariants}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {inc.incident_type}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      vs. {inc.respondent_name} ·{' '}
                      <span className="tabular-nums">{formatShortDate(inc.recorded_at)}</span>
                    </p>
                  </div>
                  <RiskLevelBadge level={inc.official_risk_level ?? inc.risk_level} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>

        {/* Column 3: Quick Actions */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Quick Actions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Common Barangay Sugcad desk workflows
            </p>
          </div>
          <div className="p-4 space-y-2.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigateTab('residents')}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-[#1e3a8a]/30 hover:bg-[#1e3a8a]/5 hover:text-[#1e3a8a] transition-colors"
            >
              <UserPlus className="h-4 w-4 shrink-0 text-[#1e3a8a]" aria-hidden="true" />
              <span>Add or Manage Residents</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigateTab('requests')}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-[#1e3a8a]/30 hover:bg-[#1e3a8a]/5 hover:text-[#1e3a8a] transition-colors"
            >
              <FileText className="h-4 w-4 shrink-0 text-[#1e3a8a]" aria-hidden="true" />
              <span>Process Document Queue</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigateTab('incidents')}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-800 transition-colors"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>Log Incident & AI Risk Score</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigateTab('analytics')}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-[#1e3a8a]/30 hover:bg-[#1e3a8a]/5 hover:text-[#1e3a8a] transition-colors"
            >
              <BarChart3 className="h-4 w-4 shrink-0 text-[#1e3a8a]" aria-hidden="true" />
              <span>View Demand Forecast</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigateTab('announcements')}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-[#1e3a8a]/30 hover:bg-[#1e3a8a]/5 hover:text-[#1e3a8a] transition-colors"
            >
              <Megaphone className="h-4 w-4 shrink-0 text-[#1e3a8a]" aria-hidden="true" />
              <span>Post Barangay Announcement</span>
            </motion.button>
          </div>
        </div>
      </section>
    </div>
  );
}
