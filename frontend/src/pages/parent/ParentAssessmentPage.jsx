import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  UserPlus,
  Send,
  Info,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  getParentChildren,
  submitParentAssessment,
} from '../../services/parentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';

/**
 * Nutritional Assessment Submission page storing records in MySQL via FastAPI
 * and invoking the pluggable AI stub.
 */
export default function ParentAssessmentPage() {
  const [searchParams] = useSearchParams();
  const initialChildId = searchParams.get('childId') || '';

  const [children, setChildren] = useState([]);
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [muacCm, setMuacCm] = useState('');
  const [notes, setNotes] = useState('');

  const [statusState, setStatusState] = useState('idle');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadingChildren(true);
    getParentChildren()
      .then((items) => {
        if (cancelled) return;
        setChildren(items);
        const defaultChild =
          items.find((c) => c.id === initialChildId) || items[0] || null;
        if (defaultChild) {
          setSelectedChildId(defaultChild.id);
          setHeightCm(defaultChild.heightCm ? String(defaultChild.heightCm) : '');
          setWeightKg(defaultChild.weightKg ? String(defaultChild.weightKg) : '');
          setMuacCm(defaultChild.muacCm ? String(defaultChild.muacCm) : '');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatusState('error');
          setStatusMessage(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingChildren(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialChildId]);

  const selectedChild = children.find((c) => c.id === selectedChildId);

  const handleSelectChild = (e) => {
    const nextId = e.target.value;
    setSelectedChildId(nextId);
    const matched = children.find((c) => c.id === nextId);
    if (matched) {
      setHeightCm(matched.heightCm ? String(matched.heightCm) : '');
      setWeightKg(matched.weightKg ? String(matched.weightKg) : '');
      setMuacCm(matched.muacCm ? String(matched.muacCm) : '');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');

    if (!selectedChild) {
      setStatusState('error');
      setStatusMessage('Please select or register a child first.');
      return;
    }

    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!heightCm || Number.isNaN(h) || h < 30 || h > 220) {
      setStatusState('error');
      setStatusMessage('Please enter a valid height between 30 and 220 cm.');
      return;
    }
    if (!weightKg || Number.isNaN(w) || w < 1 || w > 150) {
      setStatusState('error');
      setStatusMessage('Please enter a valid weight between 1 and 150 kg.');
      return;
    }

    setStatusState('loading');
    try {
      const res = await submitParentAssessment({
        child_id: selectedChild.id,
        height_cm: h,
        weight_kg: w,
        muac_cm: muacCm ? Number(muacCm) : null,
        notes: notes.trim() || null,
      });
      setStatusState('success');
      setStatusMessage(
        `Assessment ${res.assessment.id} saved in MySQL. ${res.aiResult?.message || ''}`
      );
      setNotes('');
    } catch (err) {
      setStatusState('error');
      setStatusMessage(err.message || 'Failed to submit assessment.');
    }
  };

  if (loadingChildren) {
    return <LoadingSpinner message="Loading your registered children..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0F2A56]">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Screening Submission
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Nutritional Assessment
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Submit current anthropometric measurements to store in MySQL and
            queue for AI screening analysis.
          </p>
        </div>

        <Link
          to="/parent/register-child"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2A56] shadow-sm hover:bg-slate-50"
        >
          <UserPlus className="h-4 w-4" />
          Register Another Child
        </Link>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3.5 text-xs leading-relaxed text-teal-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
        <p>
          <strong>Assessment Workflow:</strong> Measurements are saved directly
          to the MySQL database. When the AI inference model is configured,
          WHO Z-scores and risk predictions will automatically populate on the
          Guidance page.
        </p>
      </div>

      {children.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
          <ClipboardCheck className="mx-auto h-10 w-10 text-teal-700" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            Register a Child Before Starting an Assessment
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            You need at least one child profile under your account before
            submitting anthropometric measurements.
          </p>
          <Link
            to="/parent/register-child"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
          >
            <UserPlus className="h-4 w-4" />
            Go to Child Registration
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {statusState === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626] sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {statusState === 'success' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs text-emerald-950 sm:text-sm">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{statusMessage}</span>
              </div>
              <Link
                to="/parent/history"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0F2A56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
              >
                View Assessment History
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <div>
            <label
              htmlFor="assessment-child"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Select Registered Child
            </label>
            <select
              id="assessment-child"
              value={selectedChildId}
              onChange={handleSelectChild}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.name} ({child.id} • {child.ageDisplay})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="assess-height"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Current Height (cm) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="assess-height"
                type="number"
                step="0.1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="assess-weight"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Current Weight (kg) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="assess-weight"
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="assess-muac"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                MUAC (cm){' '}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="assess-muac"
                type="number"
                step="0.1"
                value={muacCm}
                onChange={(e) => setMuacCm(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="assess-notes"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Caregiver Observations / Feeding Notes{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="assess-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any appetite changes, recent illness, or feeding notes..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={statusState === 'loading'}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              {statusState === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Assessment...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Nutritional Assessment
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
