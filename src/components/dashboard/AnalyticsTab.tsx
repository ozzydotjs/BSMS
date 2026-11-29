import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Filter, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DocumentType, MonthlyRequestAnalytic } from '../../types/database';
import {
  filterAnalyticsByDocumentCategory,
  formatMonthLabel,
  runForecastPipeline,
  type DocumentFilterCategory,
  type ForecastAnalysisResult,
} from '../../utils/forecasting';
import { ChartSkeleton, TableSkeleton } from '../SkeletonLoader';

interface AnalyticsTabProps {
  loading: boolean;
  monthlyAnalytics: MonthlyRequestAnalytic[];
  documentTypes: DocumentType[];
}

const FILTER_OPTIONS: { value: DocumentFilterCategory; label: string }[] = [
  { value: 'all', label: 'All Document Types' },
  { value: 'clearance', label: 'Clearance' },
  { value: 'residency', label: 'Residency' },
  { value: 'indigency', label: 'Indigency' },
];

export function AnalyticsTab({
  loading,
  monthlyAnalytics,
  documentTypes,
}: AnalyticsTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<DocumentFilterCategory>('all');
  const [forecast, setForecast] = useState<ForecastAnalysisResult | null>(null);
  const [computing, setComputing] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);

  const filteredRows = useMemo(
    () => filterAnalyticsByDocumentCategory(monthlyAnalytics, documentTypes, selectedCategory),
    [monthlyAnalytics, documentTypes, selectedCategory]
  );

  useEffect(() => {
    let active = true;
    if (loading) return;

    setComputing(true);
    setForecastError(null);
    runForecastPipeline(filteredRows)
      .then((res) => {
        if (active) setForecast(res);
      })
      .catch((err) => {
        if (active) {
          setForecastError(
            err instanceof Error ? err.message : 'Unable to execute Holt-Winters forecast.'
          );
        }
      })
      .finally(() => {
        if (active) setComputing(false);
      });

    return () => {
      active = false;
    };
  }, [filteredRows, loading]);

  if (loading || computing) {
    return (
      <div className="space-y-6">
        <ChartSkeleton />
        <TableSkeleton rows={3} columns={4} />
      </div>
    );
  }

  const hasData = Boolean(forecast && forecast.chartData.length > 0);

  return (
    <div className="space-y-6">
      {/* Header & Document Type Filter */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a]">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Holt-Winters Document Demand Forecast
            </h2>
            <p className="text-xs text-slate-500">
              Time-series projection from Barangay Sugcad monthly_request_analytics (Seasonal Period:{' '}
              <span className="font-mono font-semibold text-slate-700">
                {forecast?.seasonalPeriod ?? 1}
              </span>
              )
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <label htmlFor="analytics-doc-filter" className="text-xs font-semibold text-slate-700">
            Filter by Document Type
          </label>
          <select
            id="analytics-doc-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as DocumentFilterCategory)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
          >
            {FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {forecastError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {forecastError}
        </div>
      )}

      {!hasData ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
          <BarChart3 className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No monthly request analytics available
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Once document requests accumulate across months, the Holt-Winters model will chart projections here.
          </p>
        </div>
      ) : (
        <motion.div
          key={selectedCategory}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="space-y-6"
        >
          {/* Next 3 Months Forecast Cards */}
          <section aria-label="Upcoming 3-month projections" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {forecast!.nextMonths.map((item) => (
              <div
                key={item.month}
                className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Projected · {formatMonthLabel(item.month)}
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-[#7c3aed] tabular-nums">
                  {item.predicted} requests
                </p>
                <p className="mt-1 text-xs text-slate-500">Holt-Winters expected volume</p>
              </div>
            ))}
          </section>

          {/* Recharts Composed Chart */}
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Historical Volume vs. 3-Month Moving Average & Holt-Winters Forecast
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {forecast!.chartData.length} monthly periods
              </span>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={forecast!.chartData}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    stroke="#cbd5e1"
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    stroke="#cbd5e1"
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '0.5rem',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="historical"
                    name="Historical Requests"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="movingAverage"
                    name="3-Month Moving Avg"
                    stroke="#64748b"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="holtWintersForecast"
                    name="Holt-Winters Forecast"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                    strokeDasharray="2 4"
                    dot={{ r: 4 }}
                    connectNulls={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </motion.section>

          {/* Accuracy Metrics Table (MAE / RMSE / MAPE) */}
          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Rolling Out-of-Sample Accuracy Metrics
                </h3>
                <p className="text-xs text-slate-500">
                  Evaluated across {forecast!.evaluationCount} rolling 1-step-ahead test window(s)
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Forecasting Model</th>
                    <th scope="col" className="px-6 py-3.5">MAE</th>
                    <th scope="col" className="px-6 py-3.5">RMSE</th>
                    <th scope="col" className="px-6 py-3.5">MAPE (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr className="hover:bg-slate-50/80">
                    <td className="px-6 py-4 font-semibold text-[#7c3aed]">
                      Holt-Winters Exponential Smoothing (WASM)
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-800 tabular-nums">
                      {forecast!.holtWintersMetrics.mae.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-800 tabular-nums">
                      {forecast!.holtWintersMetrics.rmse.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-800 tabular-nums">
                      {forecast!.holtWintersMetrics.mape.toFixed(2)}%
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/80">
                    <td className="px-6 py-4 font-semibold text-slate-700">
                      3-Month Moving Average Baseline
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-800 tabular-nums">
                      {forecast!.movingAverageMetrics.mae.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-800 tabular-nums">
                      {forecast!.movingAverageMetrics.rmse.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-800 tabular-nums">
                      {forecast!.movingAverageMetrics.mape.toFixed(2)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </motion.div>
      )}
    </div>
  );
}
