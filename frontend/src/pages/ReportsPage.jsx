import React, { useEffect, useState } from 'react';
import {
  FileBarChart2,
  Download,
  Printer,
  BookmarkPlus,
} from 'lucide-react';
import {
  downloadReportCsv,
  getReportSummary,
  getSavedReports,
  saveGeneratedReport,
} from '../services/adminService';
import DataTable from '../components/common/DataTable';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

/**
 * Clinical Reports & Analytics page backed by MySQL queries, CSV export, and printable view.
 */
export default function ReportsPage() {
  const [riskFilter, setRiskFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [summary, setSummary] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingSnapshot, setSavingSnapshot] = useState(false);

  const loadReports = async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, repList] = await Promise.all([
        getReportSummary({
          risk_status: riskFilter !== 'All' ? riskFilter : undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }),
        getSavedReports(),
      ]);
      setSummary(sumRes.summary);
      setSavedReports(repList);
    } catch (err) {
      setError(err.message || 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [riskFilter, dateFrom, dateTo]);

  const handleSaveSnapshot = async () => {
    setSavingSnapshot(true);
    try {
      await saveGeneratedReport({
        title: `Nutrition Screening Report (${riskFilter})`,
        risk_status: riskFilter,
        date_from: dateFrom || null,
        date_to: dateTo || null,
      });
      loadReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await downloadReportCsv({
        risk_status: riskFilter !== 'All' ? riskFilter : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    { key: 'id', header: 'Assessment ID' },
    { key: 'childId', header: 'Child ID' },
    { key: 'childName', header: 'Child Name' },
    { key: 'gender', header: 'Gender' },
    { key: 'assessmentDate', header: 'Date' },
    {
      key: 'measurements',
      header: 'Height / Weight',
      render: (row) => `${row.heightCm} cm / ${row.weightKg} kg`,
    },
    {
      key: 'riskStatus',
      header: 'Status',
      render: (row) => <RiskBadge status={row.statusLabel} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Reports</h2>
          <p className="mt-1 text-sm text-slate-500">
            Filter live MySQL screening analytics, save report snapshots, export CSV, or print.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={savingSnapshot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BookmarkPlus className="h-4 w-4 text-[#2563EB]" />
            {savingSnapshot ? 'Saving...' : 'Save Snapshot'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 print:hidden">
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="All">All Risk Categories</option>
          <option value="Pending AI">Pending AI</option>
          <option value="Low Risk">Low Risk</option>
          <option value="Moderate Risk">Moderate Risk</option>
          <option value="High Risk">High Risk</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Date From"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Date To"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <ErrorMessage
          title="Report Error"
          message={error}
          onRetry={loadReports}
        />
      )}

      {loading ? (
        <LoadingSpinner message="Generating analytics from MySQL..." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Matched Children</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {summary?.totalChildren ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Matched Assessments</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {summary?.totalAssessments ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Total Alerts</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {summary?.totalAlerts ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Pending Review Alerts</p>
              <p className="mt-1 text-2xl font-bold text-[#DC2626]">
                {summary?.pendingAlerts ?? 0}
              </p>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileBarChart2 className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-semibold text-slate-900">
                Screening Records ({summary?.assessments?.length ?? 0})
              </h3>
            </div>
            <DataTable
              columns={columns}
              data={summary?.assessments || []}
              emptyMessage="No screening records match the selected date and risk filters."
            />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:hidden">
            <h3 className="mb-3 text-base font-semibold text-slate-900">
              Saved Report Snapshots ({savedReports.length})
            </h3>
            {savedReports.length === 0 ? (
              <p className="text-xs text-slate-500">
                No snapshots saved yet. Click &ldquo;Save Snapshot&rdquo; above to
                record a report in MySQL.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {savedReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {rep.id} — {rep.title}
                      </p>
                      <p className="text-slate-500">
                        Filter: {rep.filterRiskStatus} • Children: {rep.totalChildrenCount} •
                        Assessments: {rep.totalAssessmentsCount}
                      </p>
                    </div>
                    <span className="text-slate-400">
                      {rep.createdAt?.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
