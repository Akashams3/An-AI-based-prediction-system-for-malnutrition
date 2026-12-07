import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  ArrowRight,
  X,
  User,
} from 'lucide-react';
import SearchBar from '../components/common/SearchBar';
import DataTable from '../components/common/DataTable';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ConfirmationModal from '../components/common/ConfirmationModal';
import {
  deleteAdminChild,
  getAdminChildren,
  updateAdminChild,
} from '../services/adminService';
import { resolveMediaUrl } from '../services/apiClient';

/**
 * Searchable, filterable, and sortable Children Records page backed by MySQL.
 */
export default function ChildrenRecordsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [search, setSearch] = useState(initialSearch);
  const [riskFilter, setRiskFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');

  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingChild, setEditingChild] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingChild, setDeletingChild] = useState(null);

  const loadChildren = async () => {
    setLoading(true);
    setError('');
    try {
      const items = await getAdminChildren({
        search: search.trim() || undefined,
        risk_status: riskFilter !== 'All' ? riskFilter : undefined,
        gender: genderFilter !== 'All' ? genderFilter : undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
      });
      setChildren(items);
    } catch (err) {
      setError(err.message || 'Unable to load children records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadChildren();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, riskFilter, genderFilter, sortBy, sortDir]);

  const openEditModal = (child) => {
    setEditingChild(child);
    setEditForm({
      name: child.name || '',
      ageMonths: child.ageMonths ?? '',
      gender: child.gender || 'Female',
      heightCm: child.heightCm ?? '',
      weightKg: child.weightKg ?? '',
      muacCm: child.muacCm ?? '',
      guardianName: child.guardianName || '',
      guardianPhone: child.guardianPhone || '',
      regionOrWard: child.regionOrWard || '',
      notes: child.notes || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingChild) return;
    setSavingEdit(true);
    try {
      const payload = {
        name: editForm.name,
        ageMonths: editForm.ageMonths !== '' ? Number(editForm.ageMonths) : null,
        gender: editForm.gender,
        heightCm: editForm.heightCm !== '' ? Number(editForm.heightCm) : null,
        weightKg: editForm.weightKg !== '' ? Number(editForm.weightKg) : null,
        muacCm: editForm.muacCm !== '' ? Number(editForm.muacCm) : null,
        guardianName: editForm.guardianName,
        guardianPhone: editForm.guardianPhone,
        regionOrWard: editForm.regionOrWard,
        notes: editForm.notes,
      };
      await updateAdminChild(editingChild.id, payload);
      setEditingChild(null);
      loadChildren();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingChild) return;
    try {
      await deleteAdminChild(deletingChild.id);
      setDeletingChild(null);
      loadChildren();
    } catch (err) {
      setError(err.message);
      setDeletingChild(null);
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'Child ID',
      render: (row) => (
        <span className="font-semibold text-[#1E3A8A]">{row.id}</span>
      ),
    },
    {
      key: 'name',
      header: 'Child',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          {row.photoUrl ? (
            <img
              src={resolveMediaUrl(row.photoUrl)}
              alt={row.name}
              className="h-8 w-8 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <User className="h-4 w-4" />
            </div>
          )}
          <div>
            <p className="font-semibold text-slate-900">{row.name}</p>
            <p className="text-xs text-slate-500">
              {row.ageDisplay} • {row.gender}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'guardian',
      header: 'Guardian / Ward',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-800">
            {row.guardianName || '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            {row.regionOrWard || row.guardianPhone || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'measurements',
      header: 'Latest Measurements',
      render: (row) => (
        <span className="text-xs text-slate-700">
          {row.heightCm ?? '—'} cm / {row.weightKg ?? '—'} kg
          {row.muacCm ? ` / MUAC ${row.muacCm}` : ''}
        </span>
      ),
    },
    {
      key: 'riskStatus',
      header: 'Risk Status',
      render: (row) => <RiskBadge status={row.riskStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div
          className="flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => navigate(`/admin/children/${row.id}`)}
            className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-100"
          >
            Profile
            <ArrowRight className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            aria-label={`Edit ${row.name}`}
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingChild(row)}
            aria-label={`Delete ${row.name}`}
            className="rounded-md border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Children Records</h2>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, update, and manage all registered children in MySQL.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/register-child')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1E3A8A]"
        >
          <UserPlus className="h-4 w-4" />
          Register Child
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search name, ID, guardian..."
          ariaLabel="Search children"
        />

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Risk Statuses</option>
          <option value="Pending AI">Pending AI</option>
          <option value="Low Risk">Low Risk</option>
          <option value="Moderate Risk">Moderate Risk</option>
          <option value="High Risk">High Risk</option>
        </select>

        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Genders</option>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
          <option value="Other">Other</option>
        </select>

        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="created_at">Sort: Created Date</option>
            <option value="name">Sort: Name</option>
            <option value="age_months">Sort: Age</option>
            <option value="risk_status">Sort: Risk Status</option>
          </select>
          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {sortDir.toUpperCase()}
          </button>
        </div>
      </div>

      {error && (
        <ErrorMessage
          title="Unable to load children"
          message={error}
          onRetry={loadChildren}
        />
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Users className="h-4 w-4 text-[#2563EB]" />
          <span>Registered Children ({children.length})</span>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading children records..." />
        ) : (
          <DataTable
            columns={columns}
            data={children}
            onRowClick={(row) => navigate(`/admin/children/${row.id}`)}
            emptyMessage="No child records matched your filters."
          />
        )}
      </div>

      {/* Edit Modal */}
      {editingChild && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Edit Child Record ({editingChild.id})
              </h3>
              <button
                type="button"
                onClick={() => setEditingChild(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Age (months)
                  </label>
                  <input
                    type="number"
                    value={editForm.ageMonths}
                    onChange={(e) => setEditForm({ ...editForm, ageMonths: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Gender
                  </label>
                  <select
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ward / Area
                  </label>
                  <input
                    type="text"
                    value={editForm.regionOrWard}
                    onChange={(e) => setEditForm({ ...editForm, regionOrWard: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editForm.heightCm}
                    onChange={(e) => setEditForm({ ...editForm, heightCm: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editForm.weightKg}
                    onChange={(e) => setEditForm({ ...editForm, weightKg: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Guardian Name
                  </label>
                  <input
                    type="text"
                    value={editForm.guardianName}
                    onChange={(e) => setEditForm({ ...editForm, guardianName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Guardian Phone
                  </label>
                  <input
                    type="text"
                    value={editForm.guardianPhone}
                    onChange={(e) => setEditForm({ ...editForm, guardianPhone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingChild(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(deletingChild)}
        title="Delete Child Record"
        message={
          deletingChild
            ? `Are you sure you want to permanently delete ${deletingChild.name} (${deletingChild.id}) and all associated assessments and alerts?`
            : ''
        }
        confirmLabel="Delete Record"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingChild(null)}
      />
    </div>
  );
}
