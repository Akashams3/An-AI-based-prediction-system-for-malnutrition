import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { History, ClipboardCheck, ArrowRight } from 'lucide-react';
import DataTable from '../../components/common/DataTable';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';
import { getCoordinatorAssessments } from '../../services/parentService';

export default function ParentHistoryPage() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const items = await getCoordinatorAssessments();
      setAssessments(items);
    } catch (err) {
      setError(err.message || 'Unable to load history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => <span className="font-semibold text-[#0F2A56]">{row.id}</span>,
    },
    {
      key: 'groupName',
      header: 'Group / District',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.groupName}</p>
          <p className="text-xs text-slate-500">{row.stateName}</p>
        </div>
      ),
    },
    {
      key: 'prevalence',
      header: 'Stunting / Wasting / UW',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">
          {row.stuntingPct}% / {row.wastingPct}% / {row.underweightPct}%
        </span>
      ),
    },
    { key: 'assessmentDate', header: 'Date' },
    {
      key: 'riskStatus',
      header: 'Risk',
      render: (row) => <RiskBadge status={row.riskStatus} />,
    },
    {
      key: 'adminStatus',
      header: 'Admin Status',
      render: (row) => {
        const s = row.adminStatus || 'Pending';
        return (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              s === 'Evaluated'
                ? 'bg-emerald-50 text-emerald-700'
                : s === 'Received'
                  ? 'bg-blue-50 text-[#2563EB]'
                  : 'bg-amber-50 text-amber-800'
            }`}
          >
            {s}
          </span>
        );
      },
    },
    {
      key: 'action',
      header: 'Details',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/parent/children/${row.id}`);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700"
        >
          View
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Group Prediction History
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Saved district and community malnutrition forecasts.
          </p>
        </div>

        <Link
          to="/parent/assessment"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <ClipboardCheck className="h-4 w-4" />
          New Prediction
        </Link>
      </div>

      {error && <ErrorMessage title="History Error" message={error} onRetry={loadHistory} />}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <History className="h-5 w-5 text-[#0F2A56]" />
          <h3 className="text-base font-bold text-slate-900">
            Submitted Assessments ({assessments.length})
          </h3>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading prediction history..." />
        ) : (
          <DataTable
            columns={columns}
            data={assessments}
            onRowClick={(row) => navigate(`/parent/children/${row.id}`)}
            emptyMessage="No group assessments submitted yet."
          />
        )}
      </section>
    </div>
  );
}
