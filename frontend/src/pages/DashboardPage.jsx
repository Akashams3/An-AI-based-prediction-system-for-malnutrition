import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  ClipboardCheck,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  UserPlus,
  Activity,
  FileBarChart2,
  Info,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import DashboardCard from '../components/common/DashboardCard';
import ChartCard from '../components/common/ChartCard';
import DataTable from '../components/common/DataTable';
import RiskBadge from '../components/common/RiskBadge';
import AlertCard from '../components/common/AlertCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { getAdminDashboard, reviewAdminAlert } from '../services/adminService';

const STAT_ICONS = {
  'total-children': Users,
  'total-assessments': ClipboardCheck,
  'low-risk': ShieldCheck,
  'moderate-risk': AlertCircle,
  'high-risk': AlertTriangle,
};

/**
 * Primary Admin healthcare dashboard backed completely by FastAPI + MySQL queries.
 */
export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleMarkAlertReviewed = async (alertId) => {
    try {
      const updated = await reviewAdminAlert(alertId, { status: 'Reviewed' });
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          recentAlerts: prev.recentAlerts.map((item) =>
            item.id === alertId ? updated : item
          ),
        };
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const assessmentColumns = [
    {
      key: 'childId',
      header: 'Child ID',
      render: (row) => (
        <span className="font-semibold text-[#1E3A8A]">{row.childId}</span>
      ),
    },
    {
      key: 'childName',
      header: 'Child Name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.childName}</p>
          <p className="text-xs text-slate-500">
            {row.ageMonths ?? '—'} mos • {row.gender}
          </p>
        </div>
      ),
    },
    {
      key: 'measurements',
      header: 'Weight / Height',
      render: (row) => (
        <span className="text-xs text-slate-600">
          {row.weightKg} kg / {row.heightCm} cm
        </span>
      ),
    },
    {
      key: 'assessmentDate',
      header: 'Assessment Date',
    },
    {
      key: 'riskStatus',
      header: 'Risk Status',
      render: (row) => <RiskBadge status={row.riskStatus} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/admin/children/${row.childId}`);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1E3A8A]"
        >
          Profile
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ),
    },
  ];

  if (loading) {
    return <LoadingSpinner message="Loading pediatric nutrition dashboard..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        title="Dashboard Unavailable"
        message={error}
        onRetry={loadDashboard}
      />
    );
  }

  const stats = data?.stats || [];
  const riskDistribution = (data?.riskDistribution || []).filter((r) => r.value > 0);
  const monthlyTrends = data?.monthlyTrends || [];
  const recentAssessments = data?.recentAssessments || [];
  const recentAlerts = data?.recentAlerts || [];
  const aiStatus = data?.aiStatus || {};

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Pediatric Nutrition Dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Live clinical nutrition metrics, growth assessments, and alerts from MySQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/admin/register-child')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1E3A8A]"
          >
            <UserPlus className="h-4 w-4" />
            Register Child
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/nutritional-assessment')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <ClipboardCheck className="h-4 w-4 text-[#2563EB]" />
            New Assessment
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/alerts')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
            View Alerts
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/reports')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <FileBarChart2 className="h-4 w-4 text-[#1E3A8A]" />
            Reports
          </button>
        </div>
      </div>

      {/* AI Configuration Status Banner */}
      {!aiStatus.aiConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>{aiStatus.message}</p>
        </div>
      )}

      {/* KPI Cards */}
      <section
        aria-label="Dashboard Statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        {stats.map((stat) => (
          <DashboardCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
            trend={stat.trend}
            icon={STAT_ICONS[stat.id]}
            color={stat.color}
          />
        ))}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Risk Distribution Overview"
          subtitle="Live breakdown of registered children by status"
        >
          {riskDistribution.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No registered children in database yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {riskDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value} children`, 'Count']}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Monthly Assessment Trends"
          subtitle="Screening volume and identified risk cases from MySQL"
          action={
            <button
              type="button"
              onClick={() => navigate('/admin/risk-prediction')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1E3A8A]"
            >
              <Activity className="h-3.5 w-3.5" />
              Risk Prediction
            </button>
          }
        >
          {monthlyTrends.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No assessment history recorded yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={monthlyTrends}
                  margin={{ top: 10, right: 16, left: -10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="totalAssessments"
                    name="Total Assessments"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="moderateRisk"
                    name="Moderate Risk"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="highRisk"
                    name="High Risk"
                    stroke="#DC2626"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </section>

      {/* Recent Assessments + Recent Alerts */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Recent Child Assessments
              </h3>
              <p className="text-xs text-slate-500">
                Latest anthropometric screenings recorded in MySQL
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/children')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1E3A8A]"
            >
              View All Records
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <DataTable
            columns={assessmentColumns}
            data={recentAssessments}
            onRowClick={(row) => navigate(`/admin/children/${row.childId}`)}
            emptyMessage="No recent assessments recorded in the database."
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Recent Early Warning Alerts
              </h3>
              <p className="text-xs text-slate-500">
                Flagged cases requiring clinical follow-up
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/alerts')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1E3A8A]"
            >
              Manage Alerts
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentAlerts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No early warning alerts recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {recentAlerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  onViewChild={(childId) => navigate(`/admin/children/${childId}`)}
                  onMarkReviewed={handleMarkAlertReviewed}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
