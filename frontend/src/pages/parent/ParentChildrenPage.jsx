import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import SearchBar from '../../components/common/SearchBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';
import { getDistrictStates, getDistrictsPage } from '../../services/publicService';
import { useAuth } from '../../context/AuthContext';

const PAGE_SIZE = 12;

/**
 * Paginated District Explorer listing baseline districts.
 */
export default function ParentChildrenPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const assignedState = user?.stateName || '';
  const [states, setStates] = useState([]);
  const [stateFilter, setStateFilter] = useState(assignedState || 'All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (assignedState) {
      setStateFilter(assignedState);
    } else {
      getDistrictStates().then(setStates).catch(() => {});
    }
  }, [assignedState]);

  const loadDistricts = async (targetPage = page) => {
    setLoading(true);
    setError('');
    const effectiveState = assignedState || (stateFilter !== 'All' ? stateFilter : undefined);
    try {
      const res = await getDistrictsPage({
        state: effectiveState,
        risk_status: riskFilter !== 'All' ? riskFilter : undefined,
        search: search.trim() || undefined,
        page: targetPage,
        page_size: PAGE_SIZE,
      });
      setDistricts(res.items || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Unable to load districts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    const timer = setTimeout(() => loadDistricts(1), 200);
    return () => clearTimeout(timer);
  }, [stateFilter, riskFilter, search]);

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPage(nextPage);
    loadDistricts(nextPage);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">District Explorer</h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse baseline districts ({total} total).{' '}
            {user?.districtName && (
              <span className="font-semibold text-teal-800">
                Your assigned district: {user.districtName}, {user.stateName}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search district or state..."
        />
        <select
          value={assignedState || stateFilter}
          onChange={(e) => !assignedState && setStateFilter(e.target.value)}
          disabled={Boolean(assignedState)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-80"
        >
          {assignedState ? (
            <option value={assignedState}>{assignedState} (Assigned)</option>
          ) : (
            <>
              <option value="All">All States / UTs</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </>
          )}
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="All">All Risk Levels</option>
          <option value="High Risk">High Risk</option>
          <option value="Moderate Risk">Moderate Risk</option>
          <option value="Low Risk">Low Risk</option>
        </select>
      </div>

      {error && (
        <ErrorMessage
          title="Unable to load districts"
          message={error}
          onRetry={() => loadDistricts(page)}
        />
      )}

      {loading ? (
        <LoadingSpinner message="Loading districts..." />
      ) : districts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No districts matched your filters.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {districts.map((d) => {
              const isOwnDistrict =
                !user?.districtName ||
                (d.districtName.toLowerCase() === user.districtName.toLowerCase() &&
                  d.stateName.toLowerCase() === user.stateName.toLowerCase());

              return (
                <div
                  key={d.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-teal-700" />
                        <h3 className="text-base font-bold text-slate-900">
                          {d.districtName}
                        </h3>
                      </div>
                      <RiskBadge status={d.riskStatus} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {d.stateName} • {d.id}
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                      <div>
                        <span className="block text-[10px] text-slate-400">Stunting</span>
                        <span className="font-bold text-slate-900">
                          {d.baselineStuntingPct ?? '—'}%
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400">Wasting</span>
                        <span className="font-bold text-slate-900">
                          {d.baselineWastingPct ?? '—'}%
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400">Underweight</span>
                        <span className="font-bold text-slate-900">
                          {d.baselineUnderweightPct ?? '—'}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOwnDistrict && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/parent/assessment?districtCode=${encodeURIComponent(d.id)}`)
                      }
                      className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F2A56] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
                    >
                      Simulate &amp; Predict
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
            <span className="text-xs font-medium text-slate-600">
              Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} districts)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
