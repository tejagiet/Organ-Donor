import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, FileText, FlaskConical, LayoutDashboard, Send, Stethoscope } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ThemeContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { CompatibilitySimulator } from '../../components/CompatibilitySimulator';
import { Badge, Button, Card, Select, StatCard, statusVariant, Textarea } from '../../components/ui';
import { formatBloodGroup } from '../../types';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/doctor/dashboard', label: 'Doctor Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/doctor/cases', label: 'Assigned Cases & Notes', icon: <FileText className="h-4 w-4" /> },
  { to: '/doctor/appointments', label: 'Appointments & Referrals', icon: <Calendar className="h-4 w-4" /> },
  { to: '/doctor/simulation', label: 'Compatibility Simulator', icon: <FlaskConical className="h-4 w-4" /> },
];

export function DoctorPortal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [reviewStatus, setReviewStatus] = useState('REVIEWED_DEMO');

  const { data: casesData } = useQuery({
    queryKey: ['doctor-cases'],
    queryFn: async () => (await api.get('/cases')).data.data.items,
  });

  const { data: recipients } = useQuery({
    queryKey: ['doctor-recipients'],
    queryFn: async () => (await api.get('/recipients')).data.data.items,
  });

  const { data: appointments } = useQuery({
    queryKey: ['doctor-appointments'],
    queryFn: async () => (await api.get('/appointments')).data.data,
  });

  const { data: referrals } = useQuery({
    queryKey: ['doctor-referrals'],
    queryFn: async () => (await api.get('/referrals')).data.data,
  });

  const saveNotes = useMutation({
    mutationFn: () => {
      const target = (casesData || []).find((c: any) => c.id === selectedCaseId);
      if (!target) throw new Error('Select a case first');
      return api.patch(`/cases/${target.id}/status`, {
        status: target.status,
        reviewStatus,
        doctorNotes: notes,
        remarks: `Doctor review status set to ${reviewStatus}`,
      });
    },
    onSuccess: () => {
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['doctor-cases'] });
      toast({ type: 'success', title: 'Case review and internal notes saved' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  const cases = casesData || [];

  return (
    <DashboardLayout title="Doctor Demonstration Portal" roleLabel="Doctor" navItems={NAV_ITEMS}>
      <Routes>
        <Route
          path="dashboard"
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Assigned Cases" value={cases.length} icon={<Stethoscope className="h-5 w-5" />} />
                <StatCard label="Recipient Profiles" value={(recipients || []).length} icon={<FileText className="h-5 w-5" />} />
                <StatCard label="Appointments" value={(appointments || []).length} icon={<Calendar className="h-5 w-5" />} />
                <StatCard label="Hospital Referrals" value={(referrals || []).length} icon={<Send className="h-5 w-5" />} />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-3">
                  <h2 className="text-base font-bold">Synthetic Recipient Profiles</h2>
                  {(recipients || []).map((r: any) => (
                    <div key={r.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>{r.fullName} ({r.caseReferenceNumber})</span>
                        <Badge variant={statusVariant(r.verificationStatus)}>{r.verificationStatus}</Badge>
                      </div>
                      <p className="text-slate-500 mt-1">
                        Age {r.age} • Blood {formatBloodGroup(r.bloodGroup)} • {r.organCategory?.name}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400 mt-1">{r.caseSummary}</p>
                    </div>
                  ))}
                </Card>

                <Card className="space-y-3">
                  <h2 className="text-base font-bold">Upcoming Schedule</h2>
                  {(appointments || []).map((a: any) => (
                    <div key={a.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>{a.title}</span>
                        <Badge variant={statusVariant(a.status)}>{a.status}</Badge>
                      </div>
                      <p className="text-slate-500 mt-1">{new Date(a.scheduledAt).toLocaleString()} • {a.location || 'Hospital Campus'}</p>
                    </div>
                  ))}
                </Card>
              </div>
            </div>
          }
        />

        <Route
          path="cases"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Case Documentation &amp; History</h2>
                {cases.map((c: any) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      setSelectedCaseId(c.id);
                      setNotes(c.doctorNotes || '');
                      setReviewStatus(c.reviewStatus || 'REVIEWED_DEMO');
                    }}
                    className={`cursor-pointer p-3 rounded-xl border text-xs transition ${
                      selectedCaseId === c.id ? 'border-[#0F766E] bg-teal-50/40 dark:bg-teal-950/30' : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex justify-between font-bold">
                      <span>{c.caseNumber} – {c.title}</span>
                      <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                    </div>
                    <p className="text-slate-500 mt-1">Review: {c.reviewStatus} • Docs: {c.documents?.length || 0}</p>
                    {c.doctorNotes && <p className="mt-1.5 text-slate-600 dark:text-slate-300">Note: {c.doctorNotes}</p>}
                  </div>
                ))}
              </Card>

              <Card className="space-y-4">
                <h2 className="text-base font-bold">Update Case Review &amp; Internal Notes</h2>
                <Select value={selectedCaseId} onChange={(e) => setSelectedCaseId(e.target.value)}>
                  <option value="">-- Select Case --</option>
                  {cases.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.caseNumber} – {c.title}</option>
                  ))}
                </Select>
                <Select value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)}>
                  <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                  <option value="IN_CLINICAL_REVIEW_DEMO">IN_CLINICAL_REVIEW_DEMO</option>
                  <option value="REVIEWED_DEMO">REVIEWED_DEMO</option>
                  <option value="ADDITIONAL_DOCS_NEEDED">ADDITIONAL_DOCS_NEEDED</option>
                </Select>
                <Textarea
                  rows={4}
                  placeholder="Enter synthetic internal medical demonstration notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <Button onClick={() => saveNotes.mutate()} disabled={!selectedCaseId || saveNotes.isPending}>
                  Save Review Notes
                </Button>
              </Card>
            </div>
          }
        />

        <Route
          path="appointments"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Appointments</h2>
                {(appointments || []).map((a: any) => (
                  <div key={a.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{a.appointmentCode}: {a.title}</span>
                      <Badge variant={statusVariant(a.status)}>{a.status}</Badge>
                    </div>
                    <p className="text-slate-500 mt-1">{a.purpose}</p>
                  </div>
                ))}
              </Card>
              <Card className="space-y-3">
                <h2 className="text-base font-bold">Hospital Referrals</h2>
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
