import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Sliders,
  Upload,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Activity,
} from 'lucide-react';
import {
  getAiStatus,
  getDistrictDetail,
  getDistrictStates,
  getDistricts,
} from '../../services/publicService';
import RiskBadge from './RiskBadge';

/**
 * Reusable Group / District Malnutrition Prediction form supporting:
 * 1) Selecting a State + District from MySQL (auto-filling all 96 NFHS-5 indicators)
 * 2) Adjusting key public-health drivers for live what-if forecasting
 * 3) Batch CSV upload matching malnutrition_input_template.csv
 */
export default function GroupPredictionForm({
  onPredict,
  onPredictCsv,
  initialDistrictCode = '',
  lockedState = '',
  lockedDistrict = '',
  onSuccess,
}) {
  const [states, setStates] = useState([]);
  const [selectedState, setSelectedState] = useState('');
  const [districts, setDistricts] = useState([]);
  const [selectedDistrictCode, setSelectedDistrictCode] = useState(initialDistrictCode);

  const [groupName, setGroupName] = useState('');
  const [notes, setNotes] = useState('');
  const [keyMeta, setKeyMeta] = useState([]);
  const [indicators, setIndicators] = useState({});

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingDistrict, setLoadingDistrict] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [csvUploading, setCsvUploading] = useState(false);
  const [error, setError] = useState('');
  const [predictionResult, setPredictionResult] = useState(null);
  const [csvResultCount, setCsvResultCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getDistrictStates(), getAiStatus()])
      .then(([stateList, aiInfo]) => {
        if (cancelled) return;
        setStates(stateList);
        const meta = aiInfo.keyIndicatorMeta || [];
        setKeyMeta(meta);
        if (aiInfo.medians) {
          setIndicators(aiInfo.medians);
        }
        if (lockedState) {
          setSelectedState(lockedState);
        } else if (stateList.length > 0 && !selectedState) {
          setSelectedState(stateList[0]);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingInit(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    let cancelled = false;
    getDistricts({ state: selectedState, limit: 200 })
      .then((list) => {
        if (cancelled) return;
        setDistricts(list);
        if (lockedDistrict) {
          const matched = list.find(
            (d) => d.districtName.toLowerCase() === lockedDistrict.toLowerCase()
          );
          if (matched) {
            setSelectedDistrictCode(matched.id);
            return;
          }
        }
        if (!initialDistrictCode && list.length > 0) {
          setSelectedDistrictCode(list[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedState]);

  useEffect(() => {
    if (!selectedDistrictCode) return;
    let cancelled = false;
    setLoadingDistrict(true);
    getDistrictDetail(selectedDistrictCode)
      .then((res) => {
        if (cancelled) return;
        const d = res.district;
        if (d) {
          setGroupName(`${d.districtName} (${d.stateName})`);
          if (d.indicators) {
            setIndicators(d.indicators);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingDistrict(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDistrictCode]);

  const handleIndicatorChange = (key, value) => {
    setIndicators((prev) => ({
      ...prev,
      [key]: value === '' ? '' : Number(value),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPredictionResult(null);
    setCsvResultCount(0);

    if (!groupName.trim()) {
      setError('Please enter a Group or District name.');
      return;
    }

    const activeDistrict = districts.find((d) => d.id === selectedDistrictCode);
    setSubmitting(true);
    try {
      const result = await onPredict({
        district_code: selectedDistrictCode || null,
        group_name: groupName.trim(),
        state_name: activeDistrict?.stateName || selectedState || 'Custom Region',
        district_name: activeDistrict?.districtName || groupName.trim(),
        indicators,
        notes: notes.trim() || null,
      });
      setPredictionResult(result);
      if (onSuccess) onSuccess(result);
    } catch (err) {
      setError(err.message || 'Prediction failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onPredictCsv) return;

    setError('');
    setPredictionResult(null);
    setCsvResultCount(0);
    setCsvUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await onPredictCsv(fd);
      setCsvResultCount(res.count || 0);
      if (onSuccess) onSuccess(res.items?.[0]);
    } catch (err) {
      setError(err.message || 'CSV batch prediction failed.');
    } finally {
      setCsvUploading(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
        Loading districts and survey indicators...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626] sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {predictionResult && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Prediction Saved: {predictionResult.groupName} ({predictionResult.id})
                </h4>
                <p className="text-xs text-slate-600">
                  {predictionResult.recommendedFollowup}
                </p>
              </div>
            </div>
            <RiskBadge status={predictionResult.riskStatus} size="lg" />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
              <span className="text-xs text-slate-500">Predicted Stunting</span>
              <p className="mt-1 text-2xl font-bold text-[#0F2A56]">
                {predictionResult.stuntingPct}%
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
              <span className="text-xs text-slate-500">Predicted Wasting</span>
              <p className="mt-1 text-2xl font-bold text-[#0F2A56]">
                {predictionResult.wastingPct}%
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
              <span className="text-xs text-slate-500">Predicted Underweight</span>
              <p className="mt-1 text-2xl font-bold text-[#0F2A56]">
                {predictionResult.underweightPct}%
              </p>
            </div>
          </div>

          {predictionResult.contributingFactors?.length > 0 && (
            <div className="mt-3 text-xs text-slate-700">
              <strong>Key Contributing Factors:</strong>{' '}
              {predictionResult.contributingFactors.join(' • ')}
            </div>
          )}
        </div>
      )}

      {csvResultCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Processed and saved {csvResultCount} group predictions from CSV.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Region / District Baseline Selection */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-5 w-5 text-[#2563EB]" />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Region / District Selection
                </h3>
                <p className="text-xs text-slate-500">
                  Select a district to load its baseline health and nutrition indicators
                </p>
              </div>
            </div>

            {onPredictCsv && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0F2A56] hover:bg-slate-100">
                {csvUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {csvUploading ? 'Processing CSV...' : 'Batch Upload CSV'}
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                State / UT
              </label>
              <select
                value={selectedState}
                disabled={Boolean(lockedState)}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setSelectedDistrictCode('');
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 disabled:bg-slate-100"
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                District Baseline {loadingDistrict && '(loading...)'}
              </label>
              <select
                value={selectedDistrictCode}
                disabled={Boolean(lockedDistrict)}
                onChange={(e) => setSelectedDistrictCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 disabled:bg-slate-100"
              >
                <option value="">Custom Group (Use Medians)</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.districtName} ({d.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Group / Assessment Label <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Block A Community Cluster"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800"
              />
            </div>
          </div>
        </section>

        {/* Step 2: Key Public Health & Nutrition Indicators */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Sliders className="h-5 w-5 text-teal-700" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Key Group Nutrition &amp; Health Indicators (%)
              </h3>
              <p className="text-xs text-slate-500">
                Adjust survey percentages below to forecast Stunting, Wasting, and Underweight prevalence
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {keyMeta.map((m) => (
              <div
                key={m.key}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    {m.label}
                  </label>
                  <span className="text-xs font-bold text-[#0F2A56]">
                    {indicators[m.key] !== undefined && indicators[m.key] !== ''
                      ? `${Number(indicators[m.key]).toFixed(1)}%`
                      : '—'}
                  </span>
                </div>
                <input
                  type="range"
                  min={m.min}
                  max={m.max}
                  step="0.5"
                  value={indicators[m.key] ?? 0}
                  onChange={(e) => handleIndicatorChange(m.key, e.target.value)}
                  className="mt-2 w-full accent-[#2563EB]"
                />
              </div>
            ))}
          </div>

          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Field / Survey Notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any regional observations, intervention campaigns, or survey context..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800"
            />
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A56] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1E3A8A] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running AI Prediction...
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4" />
                  Run AI Group Prediction
                  <Send className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
