import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, FlaskConical, CheckCircle2, Info } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ThemeContext';
import { formatBloodGroup } from '../types';
import { Badge, Button, Card, Select, statusVariant } from './ui';

const BLOOD_GROUPS = ['O_NEG', 'O_POS', 'A_NEG', 'A_POS', 'B_NEG', 'B_POS', 'AB_NEG', 'AB_POS'];

export function CompatibilitySimulator() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [donorBloodGroup, setDonorBloodGroup] = useState('O_POS');
  const [recipientBloodGroup, setRecipientBloodGroup] = useState('A_POS');
  const [organCategorySlug, setOrganCategorySlug] = useState('kidneys');
  const [recordComplete, setRecordComplete] = useState(true);
  const [hospitalVerified, setHospitalVerified] = useState(true);
  const [latestResult, setLatestResult] = useState<any>(null);

  const { data: categories } = useQuery({
    queryKey: ['organ-categories'],
    queryFn: async () => (await api.get('/organ-categories')).data.data,
  });

  const { data: history } = useQuery({
    queryKey: ['simulations'],
    queryFn: async () => (await api.get('/simulations')).data.data,
  });

  const runSim = useMutation({
    mutationFn: async () =>
      (
        await api.post('/simulations', {
          donorBloodGroup: donorBloodGroup || null,
          recipientBloodGroup: recipientBloodGroup || null,
          organCategorySlug: organCategorySlug || null,
          recordComplete,
          hospitalVerified,
        })
      ).data.data,
    onSuccess: (data) => {
      setLatestResult(data);
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      toast({ type: 'info', title: 'Educational simulation completed' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 dark:text-amber-200">
          <p className="font-bold">Educational Rule-Based Simulation Disclaimer</p>
          <p className="mt-0.5">
            This module uses deterministic ABO &amp; verification workflow rules strictly for academic demonstration. It
            never uses AI to allocate organs, rank patients, or issue medical recommendations.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-[#0F766E]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Configure Educational Scenario
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Donor Blood Group (Synthetic)
              </label>
              <Select value={donorBloodGroup} onChange={(e) => setDonorBloodGroup(e.target.value)}>
                <option value="">-- Missing / Incomplete --</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {formatBloodGroup(bg)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Recipient Blood Group (Synthetic)
              </label>
              <Select value={recipientBloodGroup} onChange={(e) => setRecipientBloodGroup(e.target.value)}>
                <option value="">-- Missing / Incomplete --</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {formatBloodGroup(bg)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Organ / Tissue Category
            </label>
            <Select value={organCategorySlug} onChange={(e) => setOrganCategorySlug(e.target.value)}>
              {(categories || []).map((c: any) => (
                <option key={c.id} value={c.slug}>
                  {c.name} ({c.categoryType})
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={recordComplete}
                onChange={(e) => setRecordComplete(e.target.checked)}
                className="rounded border-slate-300 text-[#0F766E]"
              />
              Record Completeness Verified
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={hospitalVerified}
                onChange={(e) => setHospitalVerified(e.target.checked)}
                className="rounded border-slate-300 text-[#0F766E]"
              />
              Hospital Verification Complete
            </label>
          </div>

          <Button onClick={() => runSim.mutate()} disabled={runSim.isPending} className="w-full">
            {runSim.isPending ? 'Evaluating Rules...' : 'Run Educational Simulation'}
          </Button>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Info className="h-5 w-5 text-[#0891B2]" />
            Simulation Result
          </h3>

          {latestResult ? (
            <div className="space-y-3">
              <Badge variant={statusVariant(latestResult.outcome)} className="text-sm px-3 py-1">
                {latestResult.outcome.replace(/_/g, ' ')}
              </Badge>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {latestResult.explanation}
              </p>
              <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 text-xs text-red-800 dark:text-red-300 font-medium">
                {latestResult.disclaimer}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center text-slate-500">
              <CheckCircle2 className="h-10 w-10 text-slate-300 mb-2" />
              <p className="text-sm">Select parameters and run the simulation to view the educational rule outcome.</p>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Recent Simulation Log</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-4">Donor</th>
                <th className="py-2 pr-4">Recipient</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Outcome</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(history || []).slice(0, 8).map((s: any) => (
                <tr key={s.id}>
                  <td className="py-2.5 pr-4 font-semibold">{formatBloodGroup(s.donorBloodGroup)}</td>
                  <td className="py-2.5 pr-4 font-semibold">{formatBloodGroup(s.recipientBloodGroup)}</td>
                  <td className="py-2.5 pr-4 capitalize">{s.organCategorySlug || 'N/A'}</td>
                  <td className="py-2.5 pr-4">
                    <Badge variant={statusVariant(s.outcome)}>{s.outcome.replace(/_/g, ' ')}</Badge>
                  </td>
                  <td className="py-2.5 text-slate-500">{new Date(s.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
