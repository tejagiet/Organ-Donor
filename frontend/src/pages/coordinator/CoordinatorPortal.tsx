import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileCheck,
  FlaskConical,
  LayoutDashboard,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ThemeContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { CompatibilitySimulator } from '../../components/CompatibilitySimulator';
import { Badge, Button, Card, Input, Select, StatCard, statusVariant, Textarea } from '../../components/ui';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/coordinator/dashboard', label: 'Coordination Hub', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/coordinator/cases', label: 'Cases & Approvals', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/coordinator/referrals', label: 'Referrals & Documents', icon: <Send className="h-4 w-4" /> },
  { to: '/coordinator/simulation', label: 'Simulator', icon: <FlaskConical className="h-4 w-4" /> },
];

export function CoordinatorPortal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: casesData } = useQuery({
    queryKey: ['coord-cases'],
    queryFn: async () => (await api.get('/cases')).data.data.items,
  });
  const { data: hospitals } = useQuery({
    queryKey: ['public-hospitals'],
    queryFn: async () => (await api.get('/hospitals', { params: { publicOnly: 'true' } })).data.data,
  });
  const { data: referrals } = useQuery({
    queryKey: ['coord-referrals'],
    queryFn: async () => (await api.get('/referrals')).data.data,
  });
  const { data: documents } = useQuery({
    queryKey: ['coord-docs'],
    queryFn: async () => (await api.get('/documents')).data.data,
  });
  const { data: appointments } = useQuery({
    queryKey: ['coord-apts'],
    queryFn: async () => (await api.get('/appointments')).data.data,
  });

  const [caseUpdate, setCaseUpdate] = useState({ id: '', status: 'COORDINATOR_ASSIGNED', coordinatorNotes: '' });
  const [refForm, setRefForm] = useState({ caseRecordId: '', toHospitalId: '', reason: '' });

  const cases = casesData || [];

  const updateCase = useMutation({
    mutationFn: () =>
      api.patch(`/cases/${caseUpdate.id}/status`, {
        status: caseUpdate.status,
        coordinatorNotes: caseUpdate.coordinatorNotes,
        remarks: 'Updated by Transplant Coordinator',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coord-cases'] });
      toast({ type: 'success', title: 'Case coordination status updated' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const verifyDoc = useMutation({
    mutationFn: (docId: string) => api.patch(`/documents/${docId}/verify`, { verificationStatus: 'VERIFIED' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coord-docs'] });
      toast({ type: 'success', title: 'Document verified' });
    },
  });

  const createReferral = useMutation({
    mutationFn: () => {
      const c = cases.find((x: any) => x.id === refForm.caseRecordId);
      if (!c) throw new Error('Select a valid case');
      return api.post('/referrals', {
        caseRecordId: c.id,
        fromHospitalId: c.hospitalId,
        toHospitalId: refForm.toHospitalId,
        reason: refForm.reason,
      });
    },
    onSuccess: () => {
      setRefForm({ caseRecordId: '', toHospitalId: '', reason: '' });
      queryClient.invalidateQueries({ queryKey: ['coord-referrals'] });
      toast({ type: 'success', title: 'Referral created' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  return (
    <DashboardLayout title="Transplant Coordination Portal" roleLabel="Transplant Coordinator" navItems={NAV_ITEMS}>
      <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3.5 flex items-center gap-3 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
        <span>
          <strong>Governance Guard:</strong> Transplant Coordinators manage administrative documentation, referrals, and scheduling only — never independent organ allocation or surgical authorization.
        </span>
      </div>

      <Routes>
        <Route
          path="dashboard"
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Assigned Cases" value={cases.length} icon={<ClipboardCheck className="h-5 w-5" />} />
                <StatCard label="Documents" value={(documents || []).length} icon={<FileCheck className="h-5 w-5" />} />
                <StatCard label="Referrals" value={(referrals || []).length} icon={<Send className="h-5 w-5" />} />
                <StatCard label="Appointments" value={(appointments || []).length} icon={<Calendar className="h-5 w-5" />} />
              </div>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Case Progress Overview</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {cases.map((c: any) => (
                    <div key={c.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>{c.caseNumber} – {c.title}</span>
                        <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                      </div>
                      <p className="text-slate-500">Hospital: {c.hospital?.name} • Organ: {c.organCategory?.name}</p>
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
              <Card className="space-y-4">
                <h2 className="text-base font-bold">Update Case Progress &amp; Administrative Approvals</h2>
                <Select value={caseUpdate.id} onChange={(e) => setCaseUpdate({ ...caseUpdate, id: e.target.value })}>
                  <option value="">-- Select Case --</option>
                  {cases.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.caseNumber} – {c.title}</option>
                  ))}
                </Select>
                <Select value={caseUpdate.status} onChange={(e) => setCaseUpdate({ ...caseUpdate, status: e.target.value })}>
                  {['REGISTERED', 'UNDER_VERIFICATION', 'VERIFIED', 'IN_REVIEW', 'COORDINATOR_ASSIGNED', 'SCHEDULED', 'COMPLETED', 'ON_HOLD'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
                <Textarea
                  rows={3}
                  placeholder="Coordinator notes..."
                  value={caseUpdate.coordinatorNotes}
                  onChange={(e) => setCaseUpdate({ ...caseUpdate, coordinatorNotes: e.target.value })}
                />
                <Button onClick={() => updateCase.mutate()} disabled={!caseUpdate.id || updateCase.isPending}>
                  Update Case Status
                </Button>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Document Verification Queue</h2>
                {(documents || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No uploaded synthetic documents pending.</p>
                ) : (
                  documents.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                      <div>
                        <p className="font-bold">{d.title}</p>
                        <p className="text-slate-500">{d.caseRecord?.caseNumber} • {d.fileName}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusVariant(d.verificationStatus)}>{d.verificationStatus}</Badge>
                        {d.verificationStatus === 'PENDING' && (
                          <Button size="sm" onClick={() => verifyDoc.mutate(d.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </Card>
            </div>
          }
        />

        <Route
          path="referrals"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Coordinate Hospital Referral</h2>
                <Select value={refForm.caseRecordId} onChange={(e) => setRefForm({ ...refForm, caseRecordId: e.target.value })}>
                  <option value="">-- Select Case --</option>
                  {cases.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.caseNumber} – {c.title}</option>
                  ))}
                </Select>
                <Select value={refForm.toHospitalId} onChange={(e) => setRefForm({ ...refForm, toHospitalId: e.target.value })}>
                  <option value="">-- Destination Hospital --</option>
                  {(hospitals || []).map((h: any) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </Select>
                <Input placeholder="Referral Reason" value={refForm.reason} onChange={(e) => setRefForm({ ...refForm, reason: e.target.value })} />
                <Button onClick={() => createReferral.mutate()} disabled={!refForm.caseRecordId || !refForm.toHospitalId}>
                  Create Referral
                </Button>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold">Active Referrals</h2>
                {(referrals || []).map((r: any) => (
                  <div key={r.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{r.referralCode}</span>
                      <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                    </div>
                    <p className="text-slate-500 mt-1">{r.fromHospital?.name} → {r.toHospital?.name}</p>
                    <p className="mt-1">{r.reason}</p>
                  </div>
                ))}
              </Card>
            </div>
          }
        />

        <Route path="simulation" element={<CompatibilitySimulator />} />
      </Routes>
    </DashboardLayout>
  );
}
