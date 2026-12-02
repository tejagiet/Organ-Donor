import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  Download,
  FileUp,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  User,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ThemeContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Skeleton,
  StatCard,
  statusVariant,
  Textarea,
} from '../../components/ui';
import { formatBloodGroup } from '../../types';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/recipient/dashboard', label: 'Case Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/recipient/documents', label: 'Documents & Requests', icon: <FileUp className="h-4 w-4" /> },
  { to: '/recipient/support', label: 'Support Queries', icon: <HelpCircle className="h-4 w-4" /> },
];

export function RecipientPortal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: list, isLoading } = useQuery({
    queryKey: ['my-recipient-case'],
    queryFn: async () => (await api.get('/recipients')).data.data.items,
  });

  const { data: tickets } = useQuery({
    queryKey: ['my-support-tickets'],
    queryFn: async () => (await api.get('/support/tickets')).data.data,
  });

  const recipient = list?.[0];
  const primaryCase = recipient?.caseRecords?.[0];

  const [docTitle, setDocTitle] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [reqSummary, setReqSummary] = useState('');
  const [ticketForm, setTicketForm] = useState({ subject: '', message: '' });

  const uploadDoc = useMutation({
    mutationFn: async () => {
      if (!docFile || !primaryCase) throw new Error('Select a file and active case');
      const fd = new FormData();
      fd.append('file', docFile);
      fd.append('caseRecordId', primaryCase.id);
      fd.append('title', docTitle || docFile.name);
      fd.append('documentType', 'SYNTHETIC_SUPPORTING_DOC');
      return api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    onSuccess: () => {
      setDocTitle('');
      setDocFile(null);
      queryClient.invalidateQueries({ queryKey: ['my-recipient-case'] });
      toast({ type: 'success', title: 'Synthetic document uploaded' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const submitRequest = useMutation({
    mutationFn: () =>
      api.post(`/recipients/${recipient.id}/requests`, {
        organCategoryId: recipient.organCategoryId,
        requestType: 'ASSISTANCE_DEMO',
        summary: reqSummary,
      }),
    onSuccess: () => {
      setReqSummary('');
      queryClient.invalidateQueries({ queryKey: ['my-recipient-case'] });
      toast({ type: 'success', title: 'Assistance demonstration request submitted' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const cancelReq = useMutation({
    mutationFn: (requestId: string) => api.post(`/recipients/requests/${requestId}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-recipient-case'] });
      toast({ type: 'info', title: 'Demonstration request cancelled' });
    },
  });

  const downloadSummary = async () => {
    try {
      const res = await api.get(`/recipients/${recipient.id}/summary-pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Case_${recipient.caseReferenceNumber}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  const createTicket = useMutation({
    mutationFn: () => api.post('/support/tickets', { ...ticketForm, category: 'RECIPIENT_QUERY' }),
    onSuccess: () => {
      setTicketForm({ subject: '', message: '' });
      queryClient.invalidateQueries({ queryKey: ['my-support-tickets'] });
      toast({ type: 'success', title: 'Support query submitted' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  return (
    <DashboardLayout title="Organ Recipient Portal" roleLabel="Organ Recipient" navItems={NAV_ITEMS}>
      <Routes>
        <Route
          path="dashboard"
          element={
            isLoading ? (
              <Skeleton className="h-64" />
            ) : !recipient ? (
              <EmptyState
                icon={<User className="h-10 w-10" />}
                title="No Recipient Case Registered"
                description="Register a synthetic recipient case to track hospital verification and coordinator assignment."
                action={
                  <a href="/register/recipient">
                    <Button>Register Recipient Case</Button>
                  </a>
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard
                    label="Case Reference"
                    value={recipient.caseReferenceNumber}
                    sublabel={`ID: ${recipient.recipientCode}`}
                    icon={<Activity className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Hospital Verification"
                    value={recipient.verificationStatus}
                    sublabel={recipient.hospital?.name || 'Pending Hospital'}
                    icon={<ShieldCheck className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Assigned Coordinator"
                    value={recipient.assignedCoordinator?.user?.fullName || 'Pending'}
                    sublabel={`Organ: ${recipient.organCategory?.name} (${formatBloodGroup(recipient.bloodGroup)})`}
                    icon={<User className="h-5 w-5" />}
                  />
                  <StatCard
                    label="Appointments"
                    value={recipient.appointments?.length || 0}
                    icon={<Calendar className="h-5 w-5" />}
                  />
                </div>

                <Card className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white">Case Summary &amp; Compliance</h2>
                    <p className="text-xs text-slate-500">
                      Direct donor-recipient contact is disabled. All case progressions are managed by verified hospitals.
                    </p>
                  </div>
                  <Button onClick={downloadSummary}>
                    <Download className="h-4 w-4" /> Download Case Summary PDF
                  </Button>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                  <Card className="space-y-3">
                    <h3 className="text-sm font-bold">Case Progress Timeline</h3>
                    {primaryCase?.statusHistory?.length ? (
                      primaryCase.statusHistory.map((h: any) => (
                        <div key={h.id} className="border-l-2 border-[#0891B2] pl-3 py-1 text-xs">
                          <div className="flex items-center gap-2">
                            <Badge variant={statusVariant(h.toStatus)}>{h.toStatus}</Badge>
                            <span className="text-slate-400">{new Date(h.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="mt-1 text-slate-600 dark:text-slate-400">{h.remarks}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">Awaiting hospital case timeline updates.</p>
                    )}
                  </Card>

                  <Card className="space-y-3">
                    <h3 className="text-sm font-bold">Appointment Schedule</h3>
                    {(recipient.appointments || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No scheduled appointments yet.</p>
                    ) : (
                      recipient.appointments.map((a: any) => (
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
                  </Card>
                </div>
              </div>
            )
          }
        />

        <Route
          path="documents"
          element={
            recipient ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-4">
                  <h2 className="text-base font-bold">Upload Synthetic Supporting Document</h2>
                  {primaryCase ? (
                    <div className="space-y-3">
                      <Input
                        placeholder="Document Title (e.g. Synthetic Evaluation Form)"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                      />
                      <Input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.txt"
                        onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      />
                      <Button onClick={() => uploadDoc.mutate()} disabled={!docFile || uploadDoc.isPending}>
                        Upload Synthetic Document
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Assign a hospital first to attach case documents.</p>
                  )}

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase text-slate-500">Uploaded Documents</h3>
                    {(primaryCase?.documents || []).map((d: any) => (
                      <div key={d.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                        <span>{d.title}</span>
                        <Badge variant={statusVariant(d.verificationStatus)}>{d.verificationStatus}</Badge>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="space-y-4">
                  <h2 className="text-base font-bold">Assistance Requests (Demonstration)</h2>
                  <Textarea
                    rows={3}
                    placeholder="Describe your synthetic assistance request..."
                    value={reqSummary}
                    onChange={(e) => setReqSummary(e.target.value)}
                  />
                  <Button
                    onClick={() => submitRequest.mutate()}
                    disabled={reqSummary.length < 10 || submitRequest.isPending}
                  >
                    Submit Assistance Request
                  </Button>

                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {(recipient.requests || []).map((r: any) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div>
                          <p className="font-semibold">{r.requestType}</p>
                          <p className="text-slate-500">{r.summary}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                          {r.status !== 'CANCELLED' && (
                            <Button size="sm" variant="outline" onClick={() => cancelReq.mutate(r.id)}>
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Register a recipient case first.</p>
            )
          }
        />

        <Route
          path="support"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-4">
                <h2 className="text-base font-bold">Submit Support Query</h2>
                <Input
                  placeholder="Subject"
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                />
                <Textarea
                  rows={4}
                  placeholder="Describe your question..."
                  value={ticketForm.message}
                  onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                />
                <Button onClick={() => createTicket.mutate()} disabled={createTicket.isPending}>
                  Submit Query
                </Button>
              </Card>
              <Card className="space-y-3">
                <h2 className="text-base font-bold">My Support Tickets</h2>
                {(tickets || []).map((t: any) => (
                  <div key={t.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{t.ticketNumber}: {t.subject}</span>
                      <Badge variant={statusVariant(t.status)}>{t.status}</Badge>
                    </div>
                    <p className="text-slate-500 mt-1">{t.messages?.[0]?.message}</p>
                  </div>
                ))}
              </Card>
            </div>
          }
        />
      </Routes>
    </DashboardLayout>
  );
}
