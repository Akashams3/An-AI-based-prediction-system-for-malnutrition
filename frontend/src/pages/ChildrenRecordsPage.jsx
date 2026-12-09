import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Layers, MapPin, Trash2, ArrowRight, Plus } from 'lucide-react';
import SearchBar from '../components/common/SearchBar';
import DataTable from '../components/common/DataTable';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ConfirmationModal from '../components/common/ConfirmationModal';
import { deleteAdminGroup, getAdminGroups } from '../services/adminService';
import { getDistrictStates, getDistricts } from '../services/publicService';

export default function ChildrenRecordsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [activeTab, setActiveTab] = useState('assessments'); // assessments | districts
  const [search, setSearch] = useState(initialSearch);
  const [stateFilter, setStateFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [states, setStates] = useState([]);

  const [groups, setGroups] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingItem, setDeletingItem] = useState(null);

  useEffect(() => {
    getDistrictStates().then(setStates).catch(() => {});
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'assessments') {
        const items = await getAdminGroups({
          search: search.trim() || undefined,
          state: stateFilter !== 'All' ? stateFilter : undefined,
          risk_status: riskFilter !== 'All' ? riskFilter : undefined,
        });
        setGroups(items);
      } else {
        const items = await getDistricts({
          search: search.trim() || undefined,
          state: stateFilter !== 'All' ? stateFilter : undefined,
          risk_status: riskFilter !== 'All' ? riskFilter : undefined,
          limit: 150,
        });
        setDistricts(items);
      }
    } catch (err) {
      setError(err.message || 'Unable to load records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [activeTab, search, stateFilter, riskFilter]);

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    try {
      await deleteAdminGroup(deletingItem.id);
      setDeletingItem(null);
      loadData();
    } catch (err) {
      setError(err.message);
      setDeletingItem(null);
    }
  };

  const groupColumns = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => <span className="font-semibold text-[#1E3A8A]">{row.id}</span>,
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
      key: 'rates',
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
      header: 'Review Status',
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
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/admin/children/${row.id}`)}
            className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#2563EB]"
          >
            Detail
            <ArrowRight className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingItem(row)}
            className="rounded-md border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const districtColumns = [
    { key: 'id', header: 'Code' },
    { key: 'districtName', header: 'District' },
    { key: 'stateName', header: 'State / UT' },
    {
      key: 'baseline',
      header: 'Baseline Rates (Stunt / Waste / UW)',
      render: (row) => (
        <span className="text-xs text-slate-700">
          {row.baselineStuntingPct ?? '—'}% / {row.baselineWastingPct ?? '—'}% /{' '}
          {row.baselineUnderweightPct ?? '—'}%
        </span>
      ),
    },
    {
      key: 'riskStatus',
      header: 'Baseline Risk',
      render: (row) => <RiskBadge status={row.riskStatus} />,
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <button
          type="button"
          onClick={() =>
            navigate(`/admin/register-child?districtCode=${encodeURIComponent(row.id)}`)
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]"
        >
          Predict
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
            District &amp; Group Records
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Review group assessments submitted by Coordinators or browse baseline districts.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('assessments')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'assessments'
              ? 'bg-[#1E3A8A] text-white'
              : 'border border-slate-200 bg-white text-slate-700'
          }`}
        >
          <Layers className="h-4 w-4" />
          Saved Group Assessments
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('districts')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'districts'
              ? 'bg-[#1E3A8A] text-white'
              : 'border border-slate-200 bg-white text-slate-700'
          }`}
        >
          <MapPin className="h-4 w-4" />
          District Baselines (706)
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search district, state, or group..."
        />
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="All">All States / UTs</option>
          {states.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="All">All Risk Statuses</option>
          <option value="High Risk">High Risk</option>
          <option value="Moderate Risk">Moderate Risk</option>
          <option value="Low Risk">Low Risk</option>
        </select>
      </div>

      {error && <ErrorMessage title="Error" message={error} onRetry={loadData} />}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        {loading ? (
          <LoadingSpinner message="Loading records..." />
        ) : activeTab === 'assessments' ? (
          <DataTable
            columns={groupColumns}
            data={groups}
            onRowClick={(row) => navigate(`/admin/children/${row.id}`)}
            emptyMessage="No coordinator group assessments submitted yet. Switch to District Baselines to browse districts."
          />
        ) : (
          <DataTable
            columns={districtColumns}
            data={districts}
            emptyMessage="No districts matched your filters."
          />
        )}
      </div>

      <ConfirmationModal
        isOpen={Boolean(deletingItem)}
        title="Delete Group Assessment"
        message={
          deletingItem
            ? `Delete ${deletingItem.groupName} (${deletingItem.id}) and its linked alerts?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
}
