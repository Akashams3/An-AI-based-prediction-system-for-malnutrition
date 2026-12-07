import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, ClipboardCheck, ArrowRight } from 'lucide-react';
import DataTable from '../../components/common/DataTable';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';
import { getParentAssessments } from '../../services/parentService';

/**
 * Displays chronological assessment history from MySQL scoped strictly to the logged-in parent.
 */
export default function ParentHistoryPage() {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const items = await getParentAssessments();
      setAssessments(items);
    } catch (err) {
      setError(err.message || 'Unable to load assessment history.');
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
      header: 'Assessment ID',
      render: (row) => (
        <span className="font-semibold text-[#0F2A56]">{row.id}</span>
      ),
    },
    {
      key: 'childName',
      header: 'Child',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.childName}</p>
          <p className="text-xs text-slate-500">{row.childId}</p>
        </div>
      ),
    },
    {
      key: 'measurements',
      header: 'Height / Weight / MUAC',
      render: (row) => (
        <span className="text-xs text-slate-600">
          {row.heightCm} cm / {row.weightKg} kg /{' '}
          {row.muacCm ? `${row.muacCm} cm` : 'Not provided'}
        </span>
      ),
    },
    {
      key: 'assessmentDate',
      header: 'Assessment Date',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <RiskBadge status={row.statusLabel} />,
    },
    {
      key: 'action',
      header: 'Results',
      render: (row) => (
        <Link
          to={`/parent/guidance?childId=${encodeURIComponent(row.childId)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
        >
          View Results
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Assessment History
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Past nutritional assessment submissions stored for your registered children.
          </p>
        </div>

        <Link
          to="/parent/assessment"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <ClipboardCheck className="h-4 w-4" />
          New Assessment
        </Link>
      </div>

      {error && (
        <ErrorMessage
          title="Unable to load history"
          message={error}
          onRetry={loadHistory}
        />
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <History className="h-5 w-5 text-[#0F2A56]" />
          <h3 className="text-base font-bold text-slate-900">
            Submitted Records ({assessments.length})
          </h3>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading assessment records..." />
        ) : (
          <DataTable
            columns={columns}
            data={assessments}
            emptyMessage="No nutritional assessments submitted for your children yet."
          />
        )}
      </section>
    </div>
  );
}
