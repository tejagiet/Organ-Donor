import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Building2,
  CheckCircle2,
  ClipboardList,
  Download,
  HeartHandshake,
  LifeBuoy,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ThemeContext';
import { Button, Card, Input, Select, Skeleton, StatCard } from '../../components/ui';

const CHART_COLORS = ['#0F766E', '#0891B2', '#16A34A', '#F59E0B', '#EF4444', '#6366F1', '#EC4899'];

export function AdminAnalyticsView() {
  const { toast } = useToast();
  const [filter, setFilter] = useState({
    startDate: '',
    endDate: '',
    hospitalId: '',
    state: '',
    verificationStatus: '',
  });

  const { data: hospitals } = useQuery({
    queryKey: ['admin-hospitals-filter'],
    queryFn: async () => (await api.get('/hospitals')).data.data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics', filter],
    queryFn: async () =>
      (
        await api.get('/analytics/overview', {
          params: Object.fromEntries(Object.entries(filter).filter(([, v]) => v)),
        })
      ).data.data,
  });

  const exportFile = async (reportType: string, format: 'PDF' | 'CSV') => {
    try {
      const res = await api.post('/reports/export', { reportType, format, filter }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `LifeBridge_${reportType}_Report.${format.toLowerCase()}`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast({ type: 'success', title: `Exported ${reportType} ${format}` });
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  if (isLoading) return <Skeleton className="h-96" />;

  const s = data?.summary || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      {/* 10 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Donors" value={s.totalDonors ?? 0} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Total Recipients" value={s.totalRecipients ?? 0} icon={<HeartHandshake className="h-5 w-5" />} />
        <StatCard label="Total Hospitals" value={s.totalHospitals ?? 0} icon={<Building2 className="h-5 w-5" />} />
        <StatCard label="Verified Hospitals" value={s.verifiedHospitals ?? 0} icon={<ShieldCheck className="h-5 w-5" />} />
        <StatCard label="Pending Verifications" value={s.pendingVerifications ?? 0} icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="Registered Doctors" value={s.totalDoctors ?? 0} icon={<Stethoscope className="h-5 w-5" />} />
        <StatCard label="Coordinators" value={s.totalCoordinators ?? 0} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Active Demo Cases" value={s.activeCases ?? 0} icon={<Activity className="h-5 w-5" />} />
        <StatCard label="Completed Cases" value={s.completedCases ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Support Requests" value={s.totalSupportRequests ?? 0} icon={<LifeBuoy className="h-5 w-5" />} />
      </div>

      {/* Filters & Report Export Bar */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Analytics Filters &amp; Export</h2>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => exportFile('donors', 'PDF')}>
              <Download className="h-3.5 w-3.5" /> Donors PDF
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportFile('donors', 'CSV')}>
              Donors CSV
            </Button>
            <Button size="sm" variant="secondary" onClick={() => exportFile('recipients', 'PDF')}>
              Recipients PDF
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportFile('cases', 'CSV')}>
              Cases CSV
            </Button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input type="date" value={filter.startDate} onChange={(e) => setFilter({ ...filter, startDate: e.target.value })} />
          <Input type="date" value={filter.endDate} onChange={(e) => setFilter({ ...filter, endDate: e.target.value })} />
          <Select value={filter.hospitalId} onChange={(e) => setFilter({ ...filter, hospitalId: e.target.value })}>
            <option value="">All Hospitals</option>
            {(hospitals || []).map((h: any) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </Select>
          <Input placeholder="Filter by State..." value={filter.state} onChange={(e) => setFilter({ ...filter, state: e.target.value })} />
          <Select value={filter.verificationStatus} onChange={(e) => setFilter({ ...filter, verificationStatus: e.target.value })}>
            <option value="">All Verification Status</option>
            <option value="PENDING">PENDING</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="REJECTED">REJECTED</option>
          </Select>
        </div>
      </Card>

      {/* Interactive Recharts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="h-80 flex flex-col">
          <h3 className="text-sm font-bold mb-3">Monthly Registration Trends</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyTrends || []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="month" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="donors" stroke="#0F766E" strokeWidth={2.5} name="Donors" />
                <Line type="monotone" dataKey="recipients" stroke="#0891B2" strokeWidth={2.5} name="Recipients" />
                <Line type="monotone" dataKey="hospitals" stroke="#F59E0B" strokeWidth={2} name="Hospitals" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="h-80 flex flex-col">
          <h3 className="text-sm font-bold mb-3">Blood Group Distribution</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bloodGroupDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="bloodGroup" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="donors" fill="#0F766E" name="Donors" radius={[6, 6, 0, 0]} />
                <Bar dataKey="recipients" fill="#0891B2" name="Recipients" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="h-80 flex flex-col">
          <h3 className="text-sm font-bold mb-3">Organ &amp; Tissue Preference Distribution</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.organPreferenceDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0891B2" name="Pledges" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="h-80 flex flex-col">
          <h3 className="text-sm font-bold mb-3">Case Status &amp; Verification Overview</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.caseStatusDistribution || []}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {(charts.caseStatusDistribution || []).map((_: any, idx: number) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
