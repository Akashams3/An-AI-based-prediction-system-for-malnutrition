import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  User,
  Ruler,
  Weight,
  Camera,
  Upload,
  Trash2,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Save,
  AlertCircle,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { registerParentChild } from '../../services/parentService';

const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Child Registration page saving child info, measurements, and optional photo to FastAPI + MySQL.
 */
export default function ParentRegisterChildPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    ageInputType: 'dob',
    dob: '',
    ageMonths: '',
    gender: '',
    heightCm: '',
    weightKg: '',
    muacCm: '',
    notes: '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoMeta, setPhotoMeta] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedRecord, setSavedRecord] = useState(null);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const handleFieldChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setFormError('');
  };

  const processPhotoFile = (file) => {
    setPhotoError('');
    if (!file) return;

    if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
      setPhotoError(
        'Unsupported file format. Please upload a JPG, PNG, or WEBP image.'
      );
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(
        'Image exceeds the 5 MB file size limit. Please select a smaller photograph.'
      );
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPreview(typeof reader.result === 'string' ? reader.result : null);
      setPhotoMeta({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    processPhotoFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processPhotoFile(file);
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setPhotoMeta(null);
    setPhotoError('');
  };

  const validateForm = () => {
    if (!form.name.trim()) {
      return 'Please enter the child’s full name.';
    }
    if (form.ageInputType === 'dob' && !form.dob) {
      return 'Please select the child’s date of birth (or switch to Age in months).';
    }
    if (form.ageInputType === 'months') {
      const months = Number(form.ageMonths);
      if (!form.ageMonths || Number.isNaN(months) || months < 0 || months > 216) {
        return 'Please enter a valid age in months (0 to 216).';
      }
    }
    if (!form.gender) {
      return 'Please select the child’s gender.';
    }

    const height = Number(form.heightCm);
    if (!form.heightCm || Number.isNaN(height) || height < 30 || height > 220) {
      return 'Please enter a valid height in centimetres (30 to 220 cm).';
    }

    const weight = Number(form.weightKg);
    if (!form.weightKg || Number.isNaN(weight) || weight < 1 || weight > 150) {
      return 'Please enter a valid weight in kilograms (1 to 150 kg).';
    }

    if (form.muacCm) {
      const muac = Number(form.muacCm);
      if (Number.isNaN(muac) || muac < 5 || muac > 50) {
        return 'Optional MUAC must be between 5 and 50 cm.';
      }
    }

    return '';
  };

  const handleSave = async (continueToAssessment = false) => {
    const validationMessage = validateForm();
    if (validationMessage) {
      setFormError(validationMessage);
      setSavedRecord(null);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('gender', form.gender);
      fd.append('height_cm', form.heightCm);
      fd.append('weight_kg', form.weightKg);
      if (form.ageInputType === 'dob' && form.dob) {
        fd.append('dob', form.dob);
      } else if (form.ageMonths) {
        fd.append('age_months', form.ageMonths);
      }
      if (form.muacCm) {
        fd.append('muac_cm', form.muacCm);
      }
      if (form.notes.trim()) {
        fd.append('notes', form.notes.trim());
      }
      if (photoFile) {
        fd.append('photo', photoFile);
      }

      const created = await registerParentChild(fd);
      setSavedRecord(created);

      if (continueToAssessment && created) {
        navigate(`/parent/assessment?childId=${encodeURIComponent(created.id)}`);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to save child record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <UserPlus className="h-3.5 w-3.5" />
            Child Intake Form
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Register Child
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter your child&apos;s basic information, current growth
            measurements, and an optional reference photograph.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/parent/dashboard')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {savedRecord && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                Child registered: {savedRecord.name} ({savedRecord.id})
              </p>
              <p className="text-xs text-emerald-800">
                Saved in MySQL database under your parent account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/parent/children')}
            className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            View My Children
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave(false);
        }}
        className="space-y-6"
      >
        {/* Section A — Child Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0F2A56]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                Section A
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Child Information
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="child-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Child Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="child-name"
                type="text"
                value={form.name}
                onChange={handleFieldChange('name')}
                placeholder="Enter child's full name"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="age-method"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Date of Birth or Age <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="age-method"
                value={form.ageInputType}
                onChange={handleFieldChange('ageInputType')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="dob">Enter Date of Birth</option>
                <option value="months">Enter Age in Months</option>
              </select>
            </div>

            {form.ageInputType === 'dob' ? (
              <div>
                <label
                  htmlFor="child-dob"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Date of Birth <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="child-dob"
                  type="date"
                  value={form.dob}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={handleFieldChange('dob')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="child-age-months"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Age (in months) <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="child-age-months"
                  type="number"
                  min="0"
                  max="216"
                  value={form.ageMonths}
                  onChange={handleFieldChange('ageMonths')}
                  placeholder="e.g. 24"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="child-gender"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Gender <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="child-gender"
                value={form.gender}
                onChange={handleFieldChange('gender')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="child-notes"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="child-notes"
                type="text"
                value={form.notes}
                onChange={handleFieldChange('notes')}
                placeholder="Allergies, feeding observations, etc."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        {/* Section B — Growth Measurements */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Ruler className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                Section B
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Growth Measurements
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <label
                htmlFor="child-height"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Ruler className="h-3.5 w-3.5 text-slate-400" />
                Height (cm) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="child-height"
                type="number"
                step="0.1"
                min="30"
                max="220"
                value={form.heightCm}
                onChange={handleFieldChange('heightCm')}
                placeholder="e.g. 86.5"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="child-weight"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Weight className="h-3.5 w-3.5 text-slate-400" />
                Weight (kg) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="child-weight"
                type="number"
                step="0.1"
                min="1"
                max="150"
                value={form.weightKg}
                onChange={handleFieldChange('weightKg')}
                placeholder="e.g. 11.8"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="child-muac"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                MUAC (cm){' '}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="child-muac"
                type="number"
                step="0.1"
                min="5"
                max="50"
                value={form.muacCm}
                onChange={handleFieldChange('muacCm')}
                placeholder="e.g. 13.5"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0F2A56] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        {/* Section C — Child Photo Upload */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                Section C
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Child Photo Upload (Optional Reference Image)
              </h3>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileInputChange}
            className="sr-only"
          />

          {photoError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{photoError}</span>
            </div>
          )}

          {!photoPreview ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                isDragging
                  ? 'border-teal-600 bg-teal-50/70'
                  : 'border-slate-300 bg-slate-50/80 hover:border-teal-500'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-bold text-slate-900">
                Drag and drop your child&apos;s photograph here
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                Optional clear front-facing photo stored securely on the backend.
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F2A56] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1E3A8A]"
              >
                <Camera className="h-4 w-4" />
                Upload Photo
              </button>

              <p className="mt-3 text-[11px] text-slate-500">
                Accepted formats: JPG, JPEG, PNG, WEBP • Maximum file size: 5 MB
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row">
              <img
                src={photoPreview}
                alt="Child photograph preview"
                className="h-44 w-44 rounded-2xl object-cover shadow-sm ring-1 ring-slate-200"
              />
              <div className="flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Photo Selected
                  </span>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">
                    {photoMeta?.name || 'Uploaded photograph'}
                  </p>
                  {photoMeta?.sizeKb && (
                    <p className="text-xs text-slate-500">
                      File size: {photoMeta.sizeKb} KB
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap justify-center gap-2.5 sm:justify-start">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F2A56] hover:bg-slate-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Change Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Photo
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Important Notice:</strong> An optional photograph is a
              visual reference input only and cannot medically diagnose
              malnutrition on its own.
            </p>
          </div>
        </section>

        {/* Actions */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <button
            type="button"
            onClick={() => navigate('/parent/dashboard')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl border border-[#0F2A56] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F2A56] transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Save Child Details'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              Continue to Assessment
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
