import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Clock, Server, ArrowRight } from 'lucide-react';
import { getAdminPredictions } from '../services/adminService';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

/**
 * Risk Prediction viewer driven by MySQL `risk_predictions` and pluggable AI status.
 */
export default function RiskPredictionPage() {
  const navigate = useNavigate();
  const [riskFilter, setRiskFilter] = useState('All');
  const [items, setItems] = useState([]);
  const [aiStatus, setAiStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPredictions = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminPredictions({
        risk_status: riskFilter !== 'All' ? riskFilter : undefined,
      });
      setItems(res.items || []);
      setAiStatus(res.aiStatus || {});
    } catch (err) {
      setError(err.message || 'Unable to load risk predictions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPredictions();
  }, [riskFilter]);

  if (loading) {
    return <LoadingSpinner message="Loading risk prediction records..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Risk Prediction</h2>
          <p className="mt-1 text-sm text-slate-500">
            AI risk outputs, contributing indicators, and assessments queued for inference.
          </p>
        </div>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="All">All Statuses</option>
          <option value="Pending AI">Pending AI</option>
          <option value="Low Risk">Low Risk</option>
          <option value="Moderate Risk">Moderate Risk</option>
          <option value="High Risk">High Risk</option>
        </select>
      </div>

      {/* Pluggable AI Hook Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border px-5 py-4 ${
          aiStatus.aiConfigured
            ? 'border-green-200 bg-green-50 text-emerald-950'
            : 'border-amber-200 bg-amber-50 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-3">
          <Server className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="text-sm font-bold">
              AI Prediction Engine:{' '}
              {aiStatus.aiConfigured ? 'Connected' : 'Not Configured Yet'}
            </p>
            <p className="mt-0.5 text-xs">{aiStatus.message}</p>
            <p className="mt-1 font-mono text-[11px] opacity-80">
              Integration Endpoints: GET /api/ai/pending-assessments • POST /api/ai/assessments/&lt;code&gt;/result
            </p>
          </div>
        </div>
        <div className="rounded-lg bg-white/80 px-3 py-2 text-xs font-semibold">
          Queued Assessments: {aiStatus.pendingAssessmentsCount ?? 0}
        </div>
      </div>

      {error && (
        <ErrorMessage
          title="Prediction Load Error"
          message={error}
          onRetry={loadPredictions}
        />
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No assessment records found in MySQL yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => {
            const pred = item.prediction;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#2563EB]" />
                      <h3 className="text-sm font-bold text-slate-900">
                        {item.childName} ({item.childId})
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Assessment {item.id} • {item.assessmentDate} • {item.heightCm} cm /{' '}
                      {item.weightKg} kg
                    </p>
                  </div>
                  <RiskBadge status={item.statusLabel} />
                </div>

                {!pred ? (
                  <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                    <Clock className="h-4 w-4 text-amber-600" />
                    <span>
                      Awaiting AI inference. Configure your AI model and post
                      prediction output to store WHO Z-scores and risk factors here.
                    </span>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2 text-xs text-slate-700">
                    <div className="grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2.5 text-center">
                      <div>
                        <span className="block text-[10px] text-slate-400">WFA</span>
                        <span className="font-bold">{pred.wfaZScore ?? '—'}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400">HFA</span>
                        <span className="font-bold">{pred.hfaZScore ?? '—'}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400">WFH</span>
                        <span className="font-bold">{pred.wfhZScore ?? '—'}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400">BAZ</span>
                        <span className="font-bold">{pred.bazZScore ?? '—'}</span>
                      </div>
                    </div>
                    {pred.explanation && <p>{pred.explanation}</p>}
                    {pred.contributingFactors?.length > 0 && (
                      <p>
                        <strong>Factors:</strong>{' '}
                        {pred.contributingFactors.join(', ')}
                      </p>
                    )}
                    {pred.recommendedFollowupWindow && (
                      <p>
                        <strong>Follow-up:</strong> {pred.recommendedFollowupWindow}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/children/${item.childId}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1E3A8A]"
                  >
                    Open Child Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
