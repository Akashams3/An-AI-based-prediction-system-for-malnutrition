import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  User,
  Ruler,
  Camera,
  Upload,
  Trash2,
  ArrowLeft,
  Save,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { createAdminChild } from '../services/adminService';

const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/**
 * Admin Child Registration page saving full pediatric records and optional photo to MySQL.
 */
export default function RegisterChildPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    ageInputType: 'dob',
    dob: '',
    ageMonths: '',
    gender: '',
    parentEmail: '',
    guardianName: '',
    guardianPhone: '',
    regionOrWard: '',
    heightCm: '',
    weightKg: '',
    muacCm: '',
    notes: '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedChild, setSavedChild] = useState(null);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setError('');
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
      setError('Unsupported image format. Please use JPG, PNG, or WEBP.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('Photo exceeds 5 MB limit.');
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedChild(null);

    if (!form.name.trim() || !form.gender) {
      setError('Child full name and gender are required.');
      return;
    }
    if (form.ageInputType === 'dob' && !form.dob) {
      setError('Please enter date of birth or switch to Age in Months.');
      return;
    }
    if (form.ageInputType === 'months' && !form.ageMonths) {
      setError('Please enter age in months.');
      return;
    }

    const h = Number(form.heightCm);
    const w = Number(form.weightKg);
    if (!form.heightCm || Number.isNaN(h) || h < 30 || h > 220) {
      setError('Please enter a valid height between 30 and 220 cm.');
      return;
    }
    if (!form.weightKg || Number.isNaN(w) || w < 1 || w > 150) {
      setError('Please enter a valid weight between 1 and 150 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('gender', form.gender);
      fd.append('height_cm', form.heightCm);
      fd.append('weight_kg', form.weightKg);
      if (form.ageInputType === 'dob' && form.dob) fd.append('dob', form.dob);
      if (form.ageInputType === 'months' && form.ageMonths) fd.append('age_months', form.ageMonths);
      if (form.muacCm) fd.append('muac_cm', form.muacCm);
      if (form.parentEmail.trim()) fd.append('parent_email', form.parentEmail.trim());
      if (form.guardianName.trim()) fd.append('guardian_name', form.guardianName.trim());
      if (form.guardianPhone.trim()) fd.append('guardian_phone', form.guardianPhone.trim());
      if (form.regionOrWard.trim()) fd.append('region_or_ward', form.regionOrWard.trim());
      if (form.notes.trim()) fd.append('notes', form.notes.trim());
      if (photoFile) fd.append('photo', photoFile);

      const child = await createAdminChild(fd);
      setSavedChild(child);
      setForm({
        name: '',
        ageInputType: 'dob',
        dob: '',
        ageMonths: '',
        gender: '',
        parentEmail: '',
        guardianName: '',
        guardianPhone: '',
        regionOrWard: '',
        heightCm: '',
        weightKg: '',
        muacCm: '',
        notes: '',
      });
      setPhotoFile(null);
      setPhotoPreview(null);
    } catch (err) {
      setError(err.message || 'Failed to register child.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Register Child</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create a pediatric profile in MySQL with optional parent portal account linking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/children')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Children Records
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedChild && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-[#16A34A]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Registered <strong>{savedChild.name}</strong> ({savedChild.id}) in MySQL.
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate(`/admin/children/${savedChild.id}`)}
              className="rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
            >
              Open Profile
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(`/admin/nutritional-assessment?childId=${encodeURIComponent(savedChild.id)}`)
              }
              className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#16A34A] hover:bg-green-100"
            >
              Add Assessment
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <User className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-slate-900">
              Child &amp; Guardian Details
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="md:col-span-2 lg:col-span-1">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Child Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={handleChange('name')}
                placeholder="Enter full name"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Age Input Method <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={form.ageInputType}
                onChange={handleChange('ageInputType')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              >
                <option value="dob">Date of Birth</option>
                <option value="months">Age in Months</option>
              </select>
            </div>

            {form.ageInputType === 'dob' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Date of Birth <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="date"
                  value={form.dob}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={handleChange('dob')}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Age (months) <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="216"
                  value={form.ageMonths}
                  onChange={handleChange('ageMonths')}
                  placeholder="e.g. 24"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Gender <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={form.gender}
                onChange={handleChange('gender')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              >
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Link Parent Email <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="email"
                value={form.parentEmail}
                onChange={handleChange('parentEmail')}
                placeholder="Registered parent email"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Guardian Name
              </label>
              <input
                type="text"
                value={form.guardianName}
                onChange={handleChange('guardianName')}
                placeholder="Parent / guardian name"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Guardian Phone
              </label>
              <input
                type="tel"
                value={form.guardianPhone}
                onChange={handleChange('guardianPhone')}
                placeholder="+91 ..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Ward / Community Area
              </label>
              <input
                type="text"
                value={form.regionOrWard}
                onChange={handleChange('regionOrWard')}
                placeholder="e.g. Ward 12 / Anganwadi Center 4"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Ruler className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-slate-900">
              Baseline Anthropometric Measurements &amp; Photo
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Height (cm) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={form.heightCm}
                onChange={handleChange('heightCm')}
                placeholder="e.g. 84.5"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Weight (kg) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={form.weightKg}
                onChange={handleChange('weightKg')}
                placeholder="e.g. 11.2"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                MUAC (cm) <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={form.muacCm}
                onChange={handleChange('muacCm')}
                placeholder="e.g. 13.5"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Clinical Notes
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={handleChange('notes')}
                placeholder="Optional baseline observations..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Optional Reference Photo
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              {!photoPreview ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-24 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  <Upload className="h-4 w-4" />
                  Upload JPG, PNG, or WEBP (Max 5 MB)
                </button>
              ) : (
                <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1E3A8A] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {submitting ? 'Registering Child...' : 'Save Child Record'}
          </button>
        </div>
      </form>
    </div>
  );
}
