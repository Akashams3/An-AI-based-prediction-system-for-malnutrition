import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  User,
  ArrowRight,
  ClipboardCheck,
} from 'lucide-react';
import SearchBar from '../../components/common/SearchBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import RiskBadge from '../../components/common/RiskBadge';
import { getParentChildren } from '../../services/parentService';
import { resolveMediaUrl } from '../../services/apiClient';

/**
 * Displays all children registered in MySQL strictly under the authenticated Parent / Guardian.
 */
export default function ParentChildrenPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadChildren = async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const items = await getParentChildren(query);
      setChildren(items);
    } catch (err) {
      setError(err.message || 'Unable to load children.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadChildren(search.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">My Children</h2>
          <p className="mt-1 text-sm text-slate-600">
            View and manage child profiles stored under your parent account.
          </p>
        </div>

        <Link
          to="/parent/register-child"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
        >
          <UserPlus className="h-4 w-4" />
          Register Child
        </Link>
      </div>

      <div className="max-w-sm">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Filter your children by name or ID..."
          ariaLabel="Filter my children"
        />
      </div>

      {error && (
        <ErrorMessage
          title="Unable to load children"
          message={error}
          onRetry={() => loadChildren(search.trim())}
        />
      )}

      {loading ? (
        <LoadingSpinner message="Loading your registered children..." />
      ) : children.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <Users className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            {search ? `No child matched "${search}"` : 'No Children Registered Yet'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            {search
              ? 'Try clearing your search filter.'
              : 'Add your child’s information and measurements to start tracking nutritional growth.'}
          </p>
          {!search && (
            <Link
              to="/parent/register-child"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              <UserPlus className="h-4 w-4" />
              Register Your First Child
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {children.map((child) => (
            <div
              key={child.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {child.photoUrl ? (
                      <img
                        src={resolveMediaUrl(child.photoUrl)}
                        alt={child.name}
                        className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-200"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#0F2A56] text-white">
                        <User className="h-6 w-6 text-teal-300" />
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {child.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {child.id} • {child.ageDisplay} • {child.gender}
                      </p>
                    </div>
                  </div>

                  <RiskBadge status={child.riskStatus} />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-400">Height</span>
                    <span className="font-bold text-slate-800">
                      {child.heightCm ?? '—'} cm
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">Weight</span>
                    <span className="font-bold text-slate-800">
                      {child.weightKg ?? '—'} kg
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">MUAC</span>
                    <span className="font-bold text-slate-800">
                      {child.muacCm ? `${child.muacCm} cm` : 'Not set'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <Link
                  to={`/parent/assessment?childId=${encodeURIComponent(child.id)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Start Assessment
                </Link>
                <button
                  type="button"
                  onClick={() => navigate(`/parent/children/${child.id}`)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F2A56] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
                >
                  View Profile
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
