import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FlaskConical,
  LayoutDashboard,
  Stethoscope,
  Users,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ThemeContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { CompatibilitySimulator } from '../../components/CompatibilitySimulator';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton, StatCard, statusVariant } from '../../components/ui';
import { formatBloodGroup } from '../../types';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/hospital/dashboard', label: 'Hospital Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/hospital/verifications', label: 'Verifications', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/hospital/staff', label: 'Doctors & Coordinators', icon: <Stethoscope className="h-4 w-4" /> },
  { to: '/hospital/cases', label: 'Cases & Appointments', icon: <Calendar className="h-4 w-4" /> },
  { to: '/hospital/simulation', label: 'Simulator', icon: <FlaskConical className="h-4 w-4" /> },
];

export function HospitalPortal() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const hospitalId = user?.hospitalAdmin?.id;

  const { data: stats, isLoading } = useQuery({
    queryKey: ['hospital-dashboard', hospitalId],
    enabled: !!hospitalId,
    queryFn: async () => (await api.get(`/hospitals/${hospitalId}/dashboard`)).data.data,
  });

  const { data: donorsData } = useQuery({
    queryKey: ['hospital-donors'],
    queryFn: async () => (await api.get('/donors')).data.data.items,
  });

  const { data: recipientsData } = useQuery({
    queryKey: ['hospital-recipients'],
    queryFn: async () => (await api.get('/recipients')).data.data.items,
  });

  const { data: doctors } = useQuery({
    queryKey: ['hospital-doctors'],
    queryFn: async () => (await api.get('/doctors')).data.data,
  });

  const { data: coordinators } = useQuery({
    queryKey: ['hospital-coordinators'],
    queryFn: async () => (await api.get('/coordinators')).data.data,
  });

  const { data: casesData } = useQuery({
    queryKey: ['hospital-cases'],
    queryFn: async () => (await api.get('/cases')).data.data.items,
  });

  const [docForm, setDocForm] = useState({
    fullName: '',
    email: '',
    registrationNumber: '',
    specialization: '',
    department: 'Nephrology',
  });
  const [coordForm, setCoordForm] = useState({
    fullName: '',
    email: '',
    employeeCode: '',
    department: 'Transplant Coordination',
  });
  const [aptForm, setAptForm] = useState({
    title: '',
    purpose: '',
    scheduledAt: '',
    location: '',
    recipientProfileId: '',
  });

  const verifyDonor = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.post(`/donors/${id}/verify`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hospital-donors'] });
      queryClient.invalidateQueries({ queryKey: ['hospital-dashboard'] });
      toast({ type: 'success', title: 'Donor verification updated' });
    },
  });

  const verifyRecipient = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.post(`/recipients/${id}/verify`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hospital-recipients'] });
      queryClient.invalidateQueries({ queryKey: ['hospital-dashboard'] });
      toast({ type: 'success', title: 'Recipient verification updated' });
    },
  });

  const addDoctor = useMutation({
    mutationFn: () => api.post('/doctors', { ...docForm, hospitalId }),
    onSuccess: () => {
      setDocForm({ fullName: '', email: '', registrationNumber: '', specialization: '', department: 'Nephrology' });
      queryClient.invalidateQueries({ queryKey: ['hospital-doctors'] });
      toast({ type: 'success', title: 'Doctor added to hospital' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const addCoordinator = useMutation({
    mutationFn: () => api.post('/coordinators', { ...coordForm, hospitalId }),
    onSuccess: () => {
      setCoordForm({ fullName: '', email: '', employeeCode: '', department: 'Transplant Coordination' });
      queryClient.invalidateQueries({ queryKey: ['hospital-coordinators'] });
      toast({ type: 'success', title: 'Coordinator added to hospital' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const scheduleApt = useMutation({
    mutationFn: () =>
      api.post('/appointments', {
        ...aptForm,
        hospitalId,
        recipientProfileId: aptForm.recipientProfileId || null,
      }),
    onSuccess: () => {
      setAptForm({ title: '', purpose: '', scheduledAt: '', location: '', recipientProfileId: '' });
      queryClient.invalidateQueries({ queryKey: ['hospital-dashboard'] });
      toast({ type: 'success', title: 'Appointment scheduled' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const exportHospitalReport = async (format: 'PDF' | 'CSV') => {
    try {
      const res = await api.post('/reports/export', { reportType: 'cases', format }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Hospital_Report.${format.toLowerCase()}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  if (!hospitalId) {
    return (
      <DashboardLayout title="Hospital Portal" roleLabel="Hospital Admin" navItems={NAV_ITEMS}>
        <EmptyState
          title="No Hospital Linked"
          description="Register a hospital or sign in with the Hospital Administrator demo account."
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={user?.hospitalAdmin?.name || 'Hospital Management Portal'}
      roleLabel="Hospital Admin"
      navItems={NAV_ITEMS}
    >
      <Routes>
        <Route
          path="dashboard"
          element={
            isLoading ? (
              <Skeleton className="h-64" />
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <StatCard label="Registered Donors" value={stats?.totalDonors ?? 0} icon={<Users className="h-5 w-5" />} />
                  <StatCard label="Recipient Cases" value={stats?.totalRecipients ?? 0} icon={<Activity className="h-5 w-5" />} />
                  <StatCard label="Pending Verifications" value={stats?.pendingVerifications ?? 0} icon={<ClipboardCheck className="h-5 w-5" />} />
                  <StatCard label="Active Cases" value={stats?.activeCases ?? 0} icon={<Stethoscope className="h-5 w-5" />} />
                  <StatCard label="Completed Cases" value={stats?.completedCases ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} />
                  <StatCard label="Available Coordinators" value={stats?.availableCoordinators ?? 0} icon={<Users className="h-5 w-5" />} />
                </div>

                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold">Hospital Reports</h2>
                    <p className="text-xs text-slate-500">Export hospital-scoped demonstration reports.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => exportHospitalReport('PDF')}>
                      <Download className="h-4 w-4" /> Export PDF
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => exportHospitalReport('CSV')}>
                      <Download className="h-4 w-4" /> Export CSV
                    </Button>
                  </div>
                </Card>

                <Card className="space-y-3">
                  <h3 className="text-sm font-bold">Upcoming Appointments</h3>
                  {(stats?.upcomingAppointments || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No upcoming appointments.</p>
                  ) : (
                    stats.upcomingAppointments.map((a: any) => (
                      <div key={a.id} className="flex justify-between items-center text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                        <div>
                          <p className="font-semibold">{a.title}</p>
                          <p className="text-slate-500">{new Date(a.scheduledAt).toLocaleString()}</p>
                        </div>
                        <Badge variant={statusVariant(a.status)}>{a.status}</Badge>
                      </div>
                    ))
                  )}
                </Card>
              </div>
            )
          }
        />

        <Route
          path="verifications"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Donor Verifications</h2>
                {(donorsData || []).map((d: any) => (
                  <div key={d.id} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="font-bold">{d.fullName} ({d.donorCode})</p>
                      <p className="text-slate-500">Blood: {formatBloodGroup(d.bloodGroup)} • {d.district}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant(d.verificationStatus)}>{d.verificationStatus}</Badge>
                      {d.verificationStatus === 'PENDING' && (
                        <Button size="sm" onClick={() => verifyDonor.mutate({ id: d.id, status: 'VERIFIED' })}>
                          Verify
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Recipient Verifications</h2>
                {(recipientsData || []).map((r: any) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="font-bold">{r.fullName} ({r.caseReferenceNumber})</p>
                      <p className="text-slate-500">{r.organCategory?.name} • Blood: {formatBloodGroup(r.bloodGroup)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant(r.verificationStatus)}>{r.verificationStatus}</Badge>
                      {r.verificationStatus === 'PENDING' && (
                        <Button size="sm" onClick={() => verifyRecipient.mutate({ id: r.id, status: 'VERIFIED' })}>
                          Verify
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          }
        />

        <Route
          path="staff"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-4">
                <h2 className="text-base font-bold">Manage Doctors</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input placeholder="Doctor Full Name" value={docForm.fullName} onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })} />
                  <Input placeholder="Email" value={docForm.email} onChange={(e) => setDocForm({ ...docForm, email: e.target.value })} />
                  <Input placeholder="Reg Number" value={docForm.registrationNumber} onChange={(e) => setDocForm({ ...docForm, registrationNumber: e.target.value })} />
                  <Input placeholder="Specialization" value={docForm.specialization} onChange={(e) => setDocForm({ ...docForm, specialization: e.target.value })} />
                </div>
                <Button size="sm" onClick={() => addDoctor.mutate()}>Add Doctor</Button>
                <div className="space-y-2 pt-2">
                  {(doctors || []).map((d: any) => (
                    <div key={d.id} className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                      <div>
                        <p className="font-bold">{d.user.fullName}</p>
                        <p className="text-slate-500">{d.specialization} • {d.registrationNumber}</p>
                      </div>
                      <Badge variant={statusVariant(d.status)}>{d.status}</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="space-y-4">
                <h2 className="text-base font-bold">Manage Transplant Coordinators</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input placeholder="Coordinator Name" value={coordForm.fullName} onChange={(e) => setCoordForm({ ...coordForm, fullName: e.target.value })} />
                  <Input placeholder="Email" value={coordForm.email} onChange={(e) => setCoordForm({ ...coordForm, email: e.target.value })} />
                  <Input placeholder="Employee Code" value={coordForm.employeeCode} onChange={(e) => setCoordForm({ ...coordForm, employeeCode: e.target.value })} />
                  <Input placeholder="Department" value={coordForm.department} onChange={(e) => setCoordForm({ ...coordForm, department: e.target.value })} />
                </div>
                <Button size="sm" onClick={() => addCoordinator.mutate()}>Add Coordinator</Button>
                <div className="space-y-2 pt-2">
                  {(coordinators || []).map((c: any) => (
                    <div key={c.id} className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                      <div>
                        <p className="font-bold">{c.user.fullName}</p>
                        <p className="text-slate-500">{c.employeeCode} • {c.department}</p>
                      </div>
                      <Badge variant="success">{c.availability}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          }
        />

        <Route
          path="cases"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Hospital Demonstration Cases</h2>
                {(casesData || []).map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{c.caseNumber} – {c.title}</span>
                      <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                    </div>
                    <p className="text-slate-500">Organ: {c.organCategory?.name} • Review: {c.reviewStatus}</p>
                  </div>
                ))}
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Schedule Appointment</h2>
                <Input placeholder="Title" value={aptForm.title} onChange={(e) => setAptForm({ ...aptForm, title: e.target.value })} />
                <Input placeholder="Purpose" value={aptForm.purpose} onChange={(e) => setAptForm({ ...aptForm, purpose: e.target.value })} />
                <Input type="datetime-local" value={aptForm.scheduledAt} onChange={(e) => setAptForm({ ...aptForm, scheduledAt: e.target.value })} />
                <Input placeholder="Location" value={aptForm.location} onChange={(e) => setAptForm({ ...aptForm, location: e.target.value })} />
                <Select value={aptForm.recipientProfileId} onChange={(e) => setAptForm({ ...aptForm, recipientProfileId: e.target.value })}>
                  <option value="">-- Optional Recipient --</option>
                  {(recipientsData || []).map((r: any) => (
                    <option key={r.id} value={r.id}>{r.fullName} ({r.caseReferenceNumber})</option>
                  ))}
                </Select>
                <Button onClick={() => scheduleApt.mutate()}>Schedule Appointment</Button>
              </Card>
            </div>
          }
        />

        <Route path="simulation" element={<CompatibilitySimulator />} />
      </Routes>
    </DashboardLayout>
  );
}
