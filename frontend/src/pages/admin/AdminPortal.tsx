import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  FileEdit,
  FlaskConical,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ThemeContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { CompatibilitySimulator } from '../../components/CompatibilitySimulator';
import { Badge, Button, Card, ConfirmDialog, Input, Select, statusVariant, Textarea } from '../../components/ui';
import { formatBloodGroup } from '../../types';
import { AccountSettingsCard } from '../donor/DonorPortal';
import { AdminAnalyticsView } from './AdminAnalytics';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard & Analytics', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/users', label: 'Users & Roles', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/hospitals', label: 'Hospitals & Staff', icon: <Building2 className="h-4 w-4" /> },
  { to: '/admin/registries', label: 'Donors & Recipients', icon: <Heart className="h-4 w-4" /> },
  { to: '/admin/cases', label: 'Cases & Verifications', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/admin/organs', label: 'Organ Categories', icon: <Activity className="h-4 w-4" /> },
  { to: '/admin/cms', label: 'Content Manager (CMS)', icon: <FileEdit className="h-4 w-4" /> },
  { to: '/admin/communications', label: 'Notifications & Support', icon: <Bell className="h-4 w-4" /> },
  { to: '/admin/simulation', label: 'Simulator', icon: <FlaskConical className="h-4 w-4" /> },
  { to: '/admin/logs', label: 'Audit & Login Logs', icon: <ScrollText className="h-4 w-4" /> },
  { to: '/admin/settings', label: 'System & Profile', icon: <Settings className="h-4 w-4" /> },
];

export function AdminPortal() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [userSearch, setUserSearch] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);

  const { data: users } = useQuery({
    queryKey: ['admin-users', userSearch],
    queryFn: async () => (await api.get('/admin/users', { params: { search: userSearch || undefined } })).data.data,
  });

  const { data: hospitals } = useQuery({
    queryKey: ['admin-hospitals'],
    queryFn: async () => (await api.get('/hospitals')).data.data,
  });

  const { data: donors } = useQuery({
    queryKey: ['admin-donors'],
    queryFn: async () => (await api.get('/donors')).data.data.items,
  });

  const { data: recipients } = useQuery({
    queryKey: ['admin-recipients'],
    queryFn: async () => (await api.get('/recipients')).data.data.items,
  });

  const { data: cases } = useQuery({
    queryKey: ['admin-cases'],
    queryFn: async () => (await api.get('/cases')).data.data.items,
  });

  const { data: organs } = useQuery({
    queryKey: ['organ-categories'],
    queryFn: async () => (await api.get('/organ-categories')).data.data,
  });

  const { data: cmsData } = useQuery({
    queryKey: ['admin-cms'],
    queryFn: async () => (await api.get('/cms/admin/all')).data.data,
  });

  const { data: tickets } = useQuery({
    queryKey: ['admin-tickets'],
    queryFn: async () => (await api.get('/support/tickets')).data.data,
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data.data,
  });

  const { data: loginLogs } = useQuery({
    queryKey: ['admin-login-logs'],
    queryFn: async () => (await api.get('/admin/login-logs')).data.data,
  });

  const { data: sysSettings } = useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => (await api.get('/settings')).data.data,
  });

  // Mutations
  const updateUserStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/admin/users/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ type: 'success', title: 'User status updated' });
    },
  });

  const bulkStatus = useMutation({
    mutationFn: (status: string) => api.post('/admin/users/bulk-status', { userIds: selectedUserIds, status }),
    onSuccess: () => {
      setSelectedUserIds([]);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ type: 'success', title: 'Bulk status update applied' });
    },
  });

  const hospitalAction = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'suspend' }) =>
      api.post(`/hospitals/${id}/${action}`, { remarks: `Actioned by Super Admin` }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-hospitals'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      toast({ type: 'success', title: 'Hospital status updated' });
    },
  });

  // CMS State
  const [postForm, setPostForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    postType: 'ARTICLE',
    status: 'PUBLISHED',
  });
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', category: 'General' });
  const [campaignForm, setCampaignForm] = useState({
    title: '',
    summary: '',
    content: '',
    location: '',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
  });
  const [notifForm, setNotifForm] = useState({ title: '', message: '', targetRole: '' });
  const [organForm, setOrganForm] = useState({ name: '', categoryType: 'ORGAN', description: '', educationalNote: '' });

  const createPost = useMutation({
    mutationFn: () => api.post('/cms/posts', postForm),
    onSuccess: () => {
      setPostForm({ title: '', excerpt: '', content: '', postType: 'ARTICLE', status: 'PUBLISHED' });
      queryClient.invalidateQueries({ queryKey: ['admin-cms'] });
      toast({ type: 'success', title: 'CMS post saved' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const createFaq = useMutation({
    mutationFn: () => api.post('/cms/faqs', faqForm),
    onSuccess: () => {
      setFaqForm({ question: '', answer: '', category: 'General' });
      queryClient.invalidateQueries({ queryKey: ['admin-cms'] });
      toast({ type: 'success', title: 'FAQ published' });
    },
  });

  const createCampaign = useMutation({
    mutationFn: () => api.post('/cms/campaigns', campaignForm),
    onSuccess: () => {
      setCampaignForm({ title: '', summary: '', content: '', location: '', startDate: '2026-12-01', endDate: '2026-12-31' });
      queryClient.invalidateQueries({ queryKey: ['admin-cms'] });
      toast({ type: 'success', title: 'Campaign published' });
    },
  });

  const sendBroadcast = useMutation({
    mutationFn: () =>
      api.post('/notifications', {
        title: notifForm.title,
        message: notifForm.message,
        targetRole: notifForm.targetRole || null,
        category: 'AWARENESS_ANNOUNCEMENT',
      }),
    onSuccess: () => {
      setNotifForm({ title: '', message: '', targetRole: '' });
      toast({ type: 'success', title: 'Notification dispatched' });
    },
  });

  return (
    <DashboardLayout title="Super Administrator Control Panel" roleLabel="Super Administrator" navItems={NAV_ITEMS}>
      <Routes>
        <Route path="dashboard" element={<AdminAnalyticsView />} />

        <Route
          path="users"
          element={
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Input
                  className="max-w-xs"
                  placeholder="Search users by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                {selectedUserIds.length > 0 && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => bulkStatus.mutate('ACTIVE')}>
                      Activate ({selectedUserIds.length})
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => bulkStatus.mutate('SUSPENDED')}>
                      Suspend ({selectedUserIds.length})
                    </Button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-3">Select</th>
                      <th className="py-2 pr-3">User</th>
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(users || []).map((u: any) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-3">
                          <input
                            type="checkbox"
                            checked={selectedUserIds.includes(u.id)}
                            onChange={(e) =>
                              setSelectedUserIds((prev) =>
                                e.target.checked ? [...prev, u.id] : prev.filter((id) => id !== u.id)
                              )
                            }
                          />
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="font-bold">{u.fullName}</p>
                          <p className="text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-2.5 pr-3">
                          {u.userRoles?.map((r: any) => (
                            <Badge key={r.id} variant="info">{r.role.displayName}</Badge>
                          ))}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge variant={statusVariant(u.status)}>{u.status}</Badge>
                        </td>
                        <td className="py-2.5 flex gap-1.5">
                          {u.status !== 'ACTIVE' ? (
                            <Button size="sm" onClick={() => updateUserStatus.mutate({ id: u.id, status: 'ACTIVE' })}>
                              Activate
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => updateUserStatus.mutate({ id: u.id, status: 'SUSPENDED' })}>
                              Suspend
                            </Button>
                          )}
                          <Button size="sm" variant="danger" onClick={() => setDeleteUserId(u.id)}>
                            Archive
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ConfirmDialog
                open={!!deleteUserId}
                title="Archive User Account"
                description="This softly deactivates the user account while preserving audit history."
                confirmLabel="Archive Account"
                onConfirm={async () => {
                  await api.delete(`/admin/users/${deleteUserId}`);
                  setDeleteUserId(null);
                  queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                  toast({ type: 'info', title: 'User archived' });
                }}
                onCancel={() => setDeleteUserId(null)}
              />
            </Card>
          }
        />

        <Route
          path="hospitals"
          element={
            <Card className="space-y-4">
              <h2 className="text-base font-bold">Hospital Approvals &amp; Governance</h2>
              <div className="space-y-3">
                {(hospitals || []).map((h: any) => (
                  <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="text-sm font-bold">{h.name}</p>
                      <p className="text-slate-500">
                        {h.registrationReference} • {h.district}, {h.state} • Doctors: {h._count?.doctors || 0}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant(h.verificationStatus)}>{h.verificationStatus}</Badge>
                      {h.verificationStatus !== 'VERIFIED' && (
                        <Button size="sm" onClick={() => hospitalAction.mutate({ id: h.id, action: 'approve' })}>
                          <ShieldCheck className="h-3.5 w-3.5" /> Approve
                        </Button>
                      )}
                      {h.verificationStatus !== 'SUSPENDED' && (
                        <Button size="sm" variant="danger" onClick={() => hospitalAction.mutate({ id: h.id, action: 'suspend' })}>
                          Suspend
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          }
        />

        <Route
          path="registries"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Donor Registry ({(donors || []).length})</h2>
                {(donors || []).map((d: any) => (
                  <div key={d.id} className="flex justify-between items-center p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="font-bold">{d.fullName} ({d.donorCode})</p>
                      <p className="text-slate-500">{formatBloodGroup(d.bloodGroup)} • {d.state} • {d.preferredHospital?.name || 'No Hospital'}</p>
                    </div>
                    <Badge variant={statusVariant(d.verificationStatus)}>{d.verificationStatus}</Badge>
                  </div>
                ))}
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Recipient Cases ({(recipients || []).length})</h2>
                {(recipients || []).map((r: any) => (
                  <div key={r.id} className="flex justify-between items-center p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="font-bold">{r.fullName} ({r.caseReferenceNumber})</p>
                      <p className="text-slate-500">{r.organCategory?.name} • {formatBloodGroup(r.bloodGroup)} • {r.hospital?.name}</p>
                    </div>
                    <Badge variant={statusVariant(r.verificationStatus)}>{r.verificationStatus}</Badge>
                  </div>
                ))}
              </Card>
            </div>
          }
        />

        <Route
          path="cases"
          element={
            <Card className="space-y-3">
              <h2 className="text-base font-bold">All Demonstration Cases ({(cases || []).length})</h2>
              {(cases || []).map((c: any) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs flex justify-between items-center">
                  <div>
                    <p className="font-bold">{c.caseNumber} – {c.title}</p>
                    <p className="text-slate-500">Hospital: {c.hospital?.name} • Organ: {c.organCategory?.name}</p>
                  </div>
                  <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                </div>
              ))}
            </Card>
          }
        />

        <Route
          path="organs"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Add Organ / Tissue Category</h2>
                <Input placeholder="Name" value={organForm.name} onChange={(e) => setOrganForm({ ...organForm, name: e.target.value })} />
                <Select value={organForm.categoryType} onChange={(e) => setOrganForm({ ...organForm, categoryType: e.target.value })}>
                  <option value="ORGAN">ORGAN</option>
                  <option value="TISSUE">TISSUE</option>
                </Select>
                <Textarea placeholder="Description" value={organForm.description} onChange={(e) => setOrganForm({ ...organForm, description: e.target.value })} />
                <Textarea placeholder="Educational Note" value={organForm.educationalNote} onChange={(e) => setOrganForm({ ...organForm, educationalNote: e.target.value })} />
                <Button
                  onClick={async () => {
                    await api.post('/organ-categories', organForm);
                    setOrganForm({ name: '', categoryType: 'ORGAN', description: '', educationalNote: '' });
                    queryClient.invalidateQueries({ queryKey: ['organ-categories'] });
                    toast({ type: 'success', title: 'Organ category saved' });
                  }}
                >
                  Save Category
                </Button>
              </Card>
              <Card className="space-y-2">
                <h2 className="text-base font-bold">Configured Categories ({(organs || []).length})</h2>
                {(organs || []).map((o: any) => (
                  <div key={o.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                    <span className="font-bold">{o.name}</span>
                    <Badge variant="info">{o.categoryType}</Badge>
                  </div>
                ))}
              </Card>
            </div>
          }
        />

        <Route
          path="cms"
          element={
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-3">
                  <h2 className="text-base font-bold">Publish CMS Article / News / Banner</h2>
                  <Input placeholder="Title" value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={postForm.postType} onChange={(e) => setPostForm({ ...postForm, postType: e.target.value })}>
                      <option value="ARTICLE">ARTICLE</option>
                      <option value="NEWS">NEWS</option>
                      <option value="RESOURCE">RESOURCE</option>
                      <option value="BANNER">BANNER</option>
                    </Select>
                    <Select value={postForm.status} onChange={(e) => setPostForm({ ...postForm, status: e.target.value })}>
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="HIDDEN">HIDDEN</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </Select>
                  </div>
                  <Input placeholder="Short Excerpt" value={postForm.excerpt} onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })} />
                  <Textarea rows={4} placeholder="Article Content..." value={postForm.content} onChange={(e) => setPostForm({ ...postForm, content: e.target.value })} />
                  <Button onClick={() => createPost.mutate()}>Publish CMS Post</Button>
                </Card>

                <Card className="space-y-3">
                  <h2 className="text-base font-bold">Create Awareness Campaign</h2>
                  <Input placeholder="Campaign Title" value={campaignForm.title} onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })} />
                  <Input placeholder="Summary" value={campaignForm.summary} onChange={(e) => setCampaignForm({ ...campaignForm, summary: e.target.value })} />
                  <Input placeholder="Location" value={campaignForm.location} onChange={(e) => setCampaignForm({ ...campaignForm, location: e.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
                    <Input type="date" value={campaignForm.startDate} onChange={(e) => setCampaignForm({ ...campaignForm, startDate: e.target.value })} />
                    <Input type="date" value={campaignForm.endDate} onChange={(e) => setCampaignForm({ ...campaignForm, endDate: e.target.value })} />
                  </div>
                  <Textarea rows={2} placeholder="Campaign Details" value={campaignForm.content} onChange={(e) => setCampaignForm({ ...campaignForm, content: e.target.value })} />
                  <Button onClick={() => createCampaign.mutate()}>Publish Campaign</Button>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-3">
                  <h2 className="text-base font-bold">Manage FAQs</h2>
                  <Input placeholder="Question" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} />
                  <Textarea rows={2} placeholder="Answer" value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} />
                  <Button size="sm" onClick={() => createFaq.mutate()}>Add FAQ</Button>
                  <div className="space-y-2 pt-2">
                    {(cmsData?.faqs || []).map((f: any) => (
                      <div key={f.id} className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between items-center">
                        <span className="font-semibold truncate pr-2">{f.question}</span>
                        <Badge variant={statusVariant(f.status)}>{f.status}</Badge>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="space-y-2">
                  <h2 className="text-base font-bold">CMS Posts ({(cmsData?.posts || []).length})</h2>
                  {(cmsData?.posts || []).map((p: any) => (
                    <div key={p.id} className="text-xs p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 flex justify-between items-center">
                      <div>
                        <p className="font-bold">{p.title}</p>
                        <p className="text-slate-500">{p.postType} • v{p.version}</p>
                      </div>
                      <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                    </div>
                  ))}
                </Card>
              </div>
            </div>
          }
        />

        <Route
          path="communications"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Dispatch Role / Global Notification</h2>
                <Input placeholder="Title" value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} />
                <Select value={notifForm.targetRole} onChange={(e) => setNotifForm({ ...notifForm, targetRole: e.target.value })}>
                  <option value="">All Users (Global)</option>
                  <option value="ORGAN_DONOR">Organ Donors</option>
                  <option value="ORGAN_RECIPIENT">Organ Recipients</option>
                  <option value="HOSPITAL_ADMIN">Hospital Admins</option>
                  <option value="DOCTOR">Doctors</option>
                  <option value="TRANSPLANT_COORDINATOR">Coordinators</option>
                </Select>
                <Textarea rows={3} placeholder="Message" value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} />
                <Button onClick={() => sendBroadcast.mutate()}>Send Notification</Button>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <LifeBuoy className="h-4 w-4 text-[#0F766E]" /> Support Tickets ({(tickets || []).length})
                </h2>
                {(tickets || []).map((t: any) => (
                  <div key={t.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-2">
                    <div className="flex justify-between font-bold">
                      <span>{t.ticketNumber}: {t.subject}</span>
                      <Badge variant={statusVariant(t.status)}>{t.status}</Badge>
                    </div>
                    <p className="text-slate-500">{t.messages?.[0]?.message}</p>
                    {t.status !== 'RESOLVED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await api.patch(`/support/tickets/${t.id}/status`, { status: 'RESOLVED' });
                          queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
                        }}
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                ))}
              </Card>
            </div>
          }
        />

        <Route path="simulation" element={<CompatibilitySimulator />} />

        <Route
          path="logs"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Audit Logs</h2>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {(auditLogs || []).map((l: any) => (
                    <div key={l.id} className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                      <div className="flex justify-between font-bold">
                        <span>{l.action}</span>
                        <span className="text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-500">{l.entityType} • {l.user?.email || 'System'} • {l.details}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Login Activity Logs</h2>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {(loginLogs || []).map((l: any) => (
                    <div key={l.id} className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                      <div>
                        <p className="font-bold">{l.email}</p>
                        <p className="text-slate-500">{new Date(l.createdAt).toLocaleString()} • {l.reason || 'Authenticated'}</p>
                      </div>
                      <Badge variant={l.success ? 'success' : 'danger'}>{l.success ? 'SUCCESS' : 'FAILED'}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          }
        />

        <Route
          path="settings"
          element={
            <div className="space-y-6">
              <Card className="space-y-3 max-w-3xl">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#0F766E]" /> System Settings
                </h2>
                {(sysSettings || []).map((s: any) => (
                  <div key={s.id} className="grid sm:grid-cols-3 gap-2 items-center text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="font-bold">{s.key}</span>
                    <span className="sm:col-span-2 text-slate-600 dark:text-slate-300">{s.value}</span>
                  </div>
                ))}
              </Card>
              <AccountSettingsCard user={user} onUpdated={refreshUser} />
            </div>
          }
        />
      </Routes>
    </DashboardLayout>
  );
}
