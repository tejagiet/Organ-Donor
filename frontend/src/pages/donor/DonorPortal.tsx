import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  Download,
  FileText,
  Heart,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ThemeContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Skeleton,
  StatCard,
  statusVariant,
} from '../../components/ui';
import { formatBloodGroup, OrganCategory } from '../../types';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/donor/dashboard', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/donor/preferences', label: 'Profile & Consent', icon: <UserCheck className="h-4 w-4" /> },
  { to: '/donor/organs', label: 'Organ Guide', icon: <Heart className="h-4 w-4" /> },
  { to: '/donor/settings', label: 'Account Settings', icon: <Settings className="h-4 w-4" /> },
];

export function DonorPortal() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const { data: donorList, isLoading } = useQuery({
    queryKey: ['my-donor-profile'],
    queryFn: async () => (await api.get('/donors')).data.data.items,
  });

  const { data: organs } = useQuery({
    queryKey: ['organ-categories'],
    queryFn: async () => (await api.get('/organ-categories')).data.data as OrganCategory[],
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const donor = donorList?.[0];

  const [editForm, setEditForm] = useState<any>(null);
  const currentEdit = editForm || {
    mobileNumber: donor?.mobileNumber || '',
    address: donor?.address || '',
    emergencyContact: donor?.emergencyContact || '',
    organCategoryIds: donor?.preferences?.map((p: any) => p.organCategoryId) || [],
  };

  const updateDonor = useMutation({
    mutationFn: () => api.patch(`/donors/${donor.id}`, currentEdit),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-donor-profile'] });
      toast({ type: 'success', title: 'Donor preferences updated' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const withdrawMutation = useMutation({
    mutationFn: () => api.post(`/donors/${donor.id}/withdraw`, { reason: 'Voluntary donor withdrawal' }),
    onSuccess: async () => {
      setWithdrawOpen(false);
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['my-donor-profile'] });
      toast({ type: 'info', title: 'Registration withdrawn' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const downloadCard = async () => {
    try {
      const res = await api.get(`/donors/${donor.id}/card`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `LifeBridge_Card_${donor.donorCode}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  const downloadReport = async () => {
    try {
      const res = await api.post('/reports/export', { reportType: 'donors', format: 'PDF' }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `LifeBridge_Donor_Summary.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  return (
    <DashboardLayout title="Organ Donor Portal" roleLabel="Organ Donor" navItems={NAV_ITEMS}>
      <Routes>
        <Route
          path="dashboard"
          element={
            isLoading ? (
              <Skeleton className="h-64" />
            ) : !donor ? (
              <EmptyState
                icon={<Heart className="h-10 w-10" />}
                title="No Donor Demonstration Profile Yet"
                description="Complete the 18+ prospective donor demonstration form to receive your Donor ID and downloadable PDF card."
                action={
                  <a href="/register/donor">
                    <Button>Create Donor Demo Profile</Button>
                  </a>
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard label="Unique Donor ID" value={donor.donorCode} icon={<UserCheck className="h-5 w-5" />} />
                  <StatCard
                    label="Verification Status"
                    value={donor.verificationStatus}
                    sublabel={donor.preferredHospital?.name || 'No hospital assigned'}
                    icon={<Activity className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Consent Status"
                    value={donor.consentStatus}
                    sublabel={`Blood Group: ${formatBloodGroup(donor.bloodGroup)}`}
                    icon={<Heart className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Appointments"
                    value={donor.appointments?.length || 0}
                    icon={<Calendar className="h-5 w-5" />}
                  />
                </div>

                <Card className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Donor Demonstration Card &amp; Reports
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Includes non-private QR verification code and academic demonstration disclaimer.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={downloadCard}>
                      <Download className="h-4 w-4" /> Download Card PDF
                    </Button>
                    <Button variant="outline" onClick={downloadReport}>
                      <FileText className="h-4 w-4" /> Export Summary PDF
                    </Button>
                  </div>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                  <Card className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Selected Donation Preferences</h3>
                    <div className="flex flex-wrap gap-2">
                      {(donor.preferences || []).map((p: any) => (
                        <Badge key={p.id} variant="info">
                          {p.organCategory.name}
                        </Badge>
                      ))}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white pt-3">Registration Timeline</h3>
                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                      <p>• Registered on {new Date(donor.registrationDate).toLocaleDateString()}</p>
                      {(donor.consentRecords || []).map((c: any) => (
                        <p key={c.id}>
                          • Consent ({c.consentVersion}) — <strong>{c.status}</strong> ({new Date(c.consentedAt).toLocaleDateString()})
                        </p>
                      ))}
                      {(donor.verifications || []).map((v: any) => (
                        <p key={v.id}>
                          • Hospital Verification: <strong>{v.verificationStatus}</strong> — {v.remarks}
                        </p>
                      ))}
                    </div>
                  </Card>

                  <Card className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Appointments &amp; Hospital Communications
                    </h3>
                    {(donor.appointments || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No scheduled counseling appointments.</p>
                    ) : (
                      donor.appointments.map((a: any) => (
                        <div key={a.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>{a.title}</span>
                            <Badge variant={statusVariant(a.status)}>{a.status}</Badge>
                          </div>
                          <p className="text-slate-500 mt-1">
                            {a.hospital?.name} • {new Date(a.scheduledAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white pt-2">Recent Notifications</h3>
                    <div className="space-y-2">
                      {(notifData?.notifications || []).slice(0, 4).map((n: any) => (
                        <div key={n.id} className="text-xs border-l-2 border-[#0F766E] pl-2.5">
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-slate-500">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )
          }
        />

        <Route
          path="preferences"
          element={
            donor ? (
              <div className="space-y-6 max-w-2xl">
                <Card className="space-y-4">
                  <h2 className="text-lg font-bold">Update Permitted Profile &amp; Consent Preferences</h2>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Mobile Number</label>
                      <Input
                        value={currentEdit.mobileNumber}
                        onChange={(e) => setEditForm({ ...currentEdit, mobileNumber: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Synthetic Address</label>
                      <Input
                        value={currentEdit.address}
                        onChange={(e) => setEditForm({ ...currentEdit, address: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Emergency Contact</label>
                      <Input
                        value={currentEdit.emergencyContact}
                        onChange={(e) => setEditForm({ ...currentEdit, emergencyContact: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-2">Organ &amp; Tissue Preferences</label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(organs || []).map((o) => {
                          const active = currentEdit.organCategoryIds.includes(o.id);
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? currentEdit.organCategoryIds.filter((x: string) => x !== o.id)
                                  : [...currentEdit.organCategoryIds, o.id];
                                setEditForm({ ...currentEdit, organCategoryIds: next });
                              }}
                              className={`rounded-xl border px-2 py-2 text-xs font-semibold ${
                                active ? 'border-[#0F766E] bg-teal-50 text-[#0F766E]' : 'border-slate-200'
                              }`}
                            >
                              {o.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Button
                      onClick={() => updateDonor.mutate()}
                      disabled={donor.consentStatus === 'WITHDRAWN' || updateDonor.isPending}
                    >
                      Save Changes
                    </Button>
                  </div>
                </Card>

                {donor.consentStatus !== 'WITHDRAWN' && (
                  <Card className="border-red-200 dark:border-red-900 space-y-3">
                    <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
                      <ShieldAlert className="h-4 w-4" /> Withdraw Academic Registration
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      You may withdraw your demonstration pledge and revoke consent records at any time.
                    </p>
                    <Button variant="danger" size="sm" onClick={() => setWithdrawOpen(true)}>
                      Withdraw Registration
                    </Button>
                  </Card>
                )}

                <ConfirmDialog
                  open={withdrawOpen}
                  title="Confirm Registration Withdrawal"
                  description="This marks your academic donor demonstration profile and consent records as WITHDRAWN."
                  confirmLabel="Yes, Withdraw"
                  onConfirm={() => withdrawMutation.mutate()}
                  onCancel={() => setWithdrawOpen(false)}
                />
              </div>
            ) : (
              <p className="text-sm text-slate-500">Create a donor profile first.</p>
            )
          }
        />

        <Route
          path="organs"
          element={
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(organs || []).map((o) => (
                <Card key={o.id} className="space-y-2">
                  <div className="flex justify-between">
                    <h3 className="font-bold">{o.name}</h3>
                    <Badge variant="info">{o.categoryType}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{o.description}</p>
                  <p className="text-xs text-[#0891B2]">{o.educationalNote}</p>
                </Card>
              ))}
            </div>
          }
        />

        <Route
          path="settings"
          element={
            <AccountSettingsCard user={user} onUpdated={refreshUser} />
          }
        />
      </Routes>
    </DashboardLayout>
  );
}

export function AccountSettingsCard({ user, onUpdated }: { user: any; onUpdated: () => Promise<void> }) {
  const { toast } = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const { data: sessions, refetch } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: async () => (await api.get('/auth/sessions')).data.data,
  });

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/auth/profile', { fullName, phone });
      await onUpdated();
      toast({ type: 'success', title: 'Account updated' });
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  return (
    <div className="grid gap-6 max-w-3xl">
      <Card>
        <h2 className="text-base font-bold mb-4">Account Settings</h2>
        <form onSubmit={saveProfile} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Phone</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Button type="submit">Update Account</Button>
        </form>
      </Card>

      <Card className="space-y-3">
        <h3 className="text-base font-bold">Active Sessions</h3>
        {(sessions || []).map((s: any) => (
          <div key={s.id} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
            <div>
              <p className="font-semibold">{s.userAgent?.slice(0, 60) || 'Web Browser Session'}</p>
              <p className="text-slate-400">Last seen: {new Date(s.lastSeenAt).toLocaleString()}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await api.delete(`/auth/sessions/${s.id}`);
                refetch();
              }}
            >
              Revoke
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}
