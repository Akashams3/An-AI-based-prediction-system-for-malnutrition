import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import GroupPredictionForm from '../../components/common/GroupPredictionForm';
import { useAuth } from '../../context/AuthContext';
import {
  predictGroupAssessment,
  predictGroupCsv,
} from '../../services/parentService';

export default function ParentAssessmentPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const districtCode = searchParams.get('districtCode') || '';

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0F2A56]">
          <ClipboardCheck className="h-3.5 w-3.5" />
          AI Group Screening
        </span>
        <h2 className="mt-2 text-2xl font-bold text-slate-900">
          Run Group / District Prediction
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Forecast Stunting, Wasting, and Underweight prevalence for your assigned district
          {user?.districtName ? ` (${user.districtName}, ${user.stateName})` : ''}.
        </p>
      </div>

      <GroupPredictionForm
        initialDistrictCode={districtCode}
        lockedState={user?.stateName || ''}
        lockedDistrict={user?.districtName || ''}
        onPredict={predictGroupAssessment}
        onPredictCsv={predictGroupCsv}
      />
    </div>
  );
}
