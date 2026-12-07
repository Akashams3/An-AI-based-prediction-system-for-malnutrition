import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  Send,
  Info,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  createAdminAssessment,
  getAdminAssessments,
  getAdminChildren,
} from '../services/adminService';
import DataTable from '../components/common/DataTable';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

/**
 * Admin Nutritional Assessment intake & WHO Z-score display page backed by MySQL.
 */
export default function NutritionalAssessmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialChildId = searchParams.get('childId') || '';

  const [children, setChildren] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [aiStatus, setAiStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [childId, setChildId] = useState(initialChildId);
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [muacCm, setMuacCm] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [childList, assessRes] = await Promise.all([
        getAdminChildren(),
        getAdminAssessments(),
      ]);
      setChildren(childList);
      setAssessments(assessRes.items || []);
      setAiStatus(assessRes.aiStatus || {});

      const targetId = initialChildId || childId || childList[0]?.id || '';
      setChildId(targetId);
      const matched = childList.find((c) => c.id === targetId);
      if (matched && !heightCm) {
        setHeightCm(matched.heightCm ? String(matched.heightCm) : '');
        setWeightKg(matched.weightKg ? String(matched.weightKg) : '');
        setMuacCm(matched.muacCm ? String(matched.muacCm) : '');
      }
    } catch (err) {
      setError(err.message || 'Unable to load assessments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectChild = (e) => {
    const nextId = e.target.value;
    setChildId(nextId);
    const matched = children.find((c) => c.id === nextId);
    if (matched) {
      setHeightCm(matched.heightCm ? String(matched.heightCm) : '');
      setWeightKg(matched.weightKg ? String(matched.weightKg) : '');
      setMuacCm(matched.muacCm ? String(matched.muacCm) : '');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!childId) {
      setError('Please select a registered child.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAdminAssessment({
        child_id: childId,
        height_cm: Number(heightCm),
        weight_kg: Number(weightKg),
        muac_cm: muacCm ? Number(muacCm) : null,
        notes: notes.trim() || null,
      });
      setSuccessMsg(
        `Assessment ${res.assessment.id} saved. ${res.aiResult?.message || ''}`
      );
      setNotes('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to save assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'Assessment ID',
      render: (row) => <span className="font-semibold text-[#1E3A8A]">{row.id}</span>,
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
        <span className="text-xs text-slate-700">
          {row.heightCm} cm / {row.weightKg} kg / {row.muacCm ? `${row.muacCm} cm` : '—'}
        </span>
      ),
    },
    {
      key: 'zScores',
      header: 'WHO Z-Scores (WFA / HFA / WFH / BAZ)',
      render: (row) =>
        row.prediction ? (
          <span className="font-mono text-xs text-slate-700">
            {row.prediction.wfaZScore ?? '—'} / {row.prediction.hfaZScore ?? '—'} /{' '}
            {row.prediction.wfhZScore ?? '—'} / {row.prediction.bazZScore ?? '—'}
          </span>
        ) : (
          <span className="text-xs text-slate-400">Pending AI Configuration</span>
        ),
    },
    {
      key: 'assessmentDate',
      header: 'Date',
    },
    {
      key: 'statusLabel',
      header: 'Status',
      render: (row) => <RiskBadge status={row.statusLabel} />,
    },
  ];

  if (loading) {
    return <LoadingSpinner message="Loading nutritional assessments..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Nutritional Assessment
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Record anthropometric measurements in MySQL and inspect WHO Z-score outputs.
        </p>
      </div>

      {!aiStatus.aiConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>{aiStatus.message}</p>
        </div>
      )}

      {error && (
        <ErrorMessage
          title="Assessment Error"
          message={error}
          onRetry={loadData}
        />
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Submission Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ClipboardCheck className="h-5 w-5 text-[#2563EB]" />
          <h3 className="text-base font-semibold text-slate-900">
            New Anthropometric Screening
          </h3>
        </div>

        {children.length === 0 ? (
          <div className="flex items-center justify-between rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <span>No registered children found in MySQL yet.</span>
            <button
              type="button"
              onClick={() => navigate('/admin/register-child')}
              className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white"
            >
              Register Child
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Child <span className="text-[#DC2626]">*</span>
                </label>
                <select
                  value={childId}
                  onChange={handleSelectChild}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Height (cm) <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Weight (kg) <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  MUAC (cm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={muacCm}
                  onChange={(e) => setMuacCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Clinical observations / feeding notes (optional)"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Saving...' : 'Submit Assessment'}
              </button>
            </div>
          </>
        )}
      </form>

      {/* Assessments Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-slate-900">
          Recorded Assessments ({assessments.length})
        </h3>
        <DataTable
          columns={columns}
          data={assessments}
          onRowClick={(row) => navigate(`/admin/children/${row.childId}`)}
          emptyMessage="No nutritional assessments recorded yet."
        />
      </section>
    </div>
  );
}
