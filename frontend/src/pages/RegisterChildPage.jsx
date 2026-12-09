import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import GroupPredictionForm from '../components/common/GroupPredictionForm';
import { predictAdminCsv, predictAdminGroup } from '../services/adminService';

export default function RegisterChildPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const districtCode = searchParams.get('districtCode') || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            New Group / District Prediction
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select a district baseline or upload a CSV to predict Stunting,
            Wasting, and Underweight prevalence.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/children')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          District &amp; Group Records
        </button>
      </div>

      <GroupPredictionForm
        initialDistrictCode={districtCode}
        onPredict={predictAdminGroup}
        onPredictCsv={predictAdminCsv}
      />
    </div>
  );
}
