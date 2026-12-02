import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, KeyRound, ShieldAlert, UserPlus } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ThemeContext';
import { useSeo } from '../../hooks/useSeo';
import { getDashboardPathForRoles, Hospital, OrganCategory } from '../../types';
import { Badge, Button, Card, Input, Select, Textarea } from '../../components/ui';

const DEMO_ACCOUNTS = [
  { role: 'Super Administrator', email: 'admin@lifebridge.demo', pass: 'Demo@1234' },
  { role: 'Organ Donor', email: 'donor@lifebridge.demo', pass: 'Demo@1234' },
  { role: 'Organ Recipient', email: 'recipient@lifebridge.demo', pass: 'Demo@1234' },
  { role: 'Hospital Admin', email: 'hospital@lifebridge.demo', pass: 'Demo@1234' },
  { role: 'Transplant Coordinator', email: 'coordinator@lifebridge.demo', pass: 'Demo@1234' },
  { role: 'Doctor', email: 'doctor@lifebridge.demo', pass: 'Demo@1234' },
];

const loginFormSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  useSeo({ title: 'Login' });
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginFormSchema>>({
    resolver: zodResolver(loginFormSchema),
  });

  const onSubmit = async (values: z.infer<typeof loginFormSchema>) => {
    try {
      const user = await login(values.email, values.password);
      toast({ type: 'success', title: `Signed in as ${user.fullName}` });
      navigate(getDashboardPathForRoles(user.roles));
    } catch (err) {
      toast({ type: 'error', title: 'Login Failed', description: getApiErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 grid gap-8 md:grid-cols-12 items-start">
      <Card className="md:col-span-6 p-6 sm:p-8 space-y-5">
        <div>
          <Badge variant="info">Portal Access</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">Sign In to LifeBridge</h1>
          <p className="text-xs text-slate-500 mt-1">
            Access your role-based academic demonstration dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
            <Input type="email" placeholder="you@lifebridge.demo" {...register('email')} />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
            <div className="relative">
              <Input type={showPwd ? 'text' : 'password'} placeholder="••••••••" {...register('password')} className="pr-10" />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-[#0F766E] font-semibold hover:underline">
              Forgot password?
            </Link>
            <Link to="/register" className="text-[#0891B2] font-semibold hover:underline">
              Create account
            </Link>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      </Card>

      <Card className="md:col-span-6 p-6 space-y-4 bg-teal-50/50 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Academic Demonstration Credentials
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Click any role below to auto-fill synthetic demonstration credentials for testing role-based dashboards:
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setValue('email', acc.email);
                setValue('password', acc.pass);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-left hover:border-[#0F766E] transition cursor-pointer"
            >
              <p className="text-xs font-bold text-[#0F766E] dark:text-teal-400">{acc.role}</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{acc.email}</p>
              <p className="text-[10px] text-slate-400">Pass: {acc.pass}</p>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function RegisterAccountPage() {
  useSeo({ title: 'Create Account' });
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'ORGAN_DONOR',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      toast({
        type: 'success',
        title: 'Account created',
        description: `Demo verification token: ${res.data.data.verificationTokenDemo?.slice(0, 12)}...`,
      });
      navigate('/login');
    } catch (err) {
      toast({ type: 'error', title: 'Registration failed', description: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-[#0F766E]" />
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Role-Based Registration</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Select Demonstration Role</label>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="ORGAN_DONOR">Organ Donor</option>
              <option value="ORGAN_RECIPIENT">Organ Recipient</option>
              <option value="HOSPITAL_ADMIN">Hospital Administrator</option>
              <option value="DOCTOR">Doctor</option>
              <option value="TRANSPLANT_COORDINATOR">Transplant Coordinator</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name (Synthetic)</label>
            <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Phone (Synthetic)</label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Password (min 8 chars, 1 uppercase, 1 number)</label>
            <div className="relative">
              <Input
                required
                type={showPwd ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-2.5 text-slate-400"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creating Account...' : 'Register Account'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function DonorRegisterPage() {
  useSeo({ title: 'Donor Registration (Academic Demo)' });
  const { user, login, refreshUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const { data: hospitals } = useQuery({
    queryKey: ['public-hospitals'],
    queryFn: async () => (await api.get('/hospitals', { params: { publicOnly: 'true' } })).data.data as Hospital[],
  });

  const organs: OrganCategory[] = cms?.organCategories || [];

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    dateOfBirth: '1995-06-15',
    bloodGroup: 'O_POS',
    email: user?.email || '',
    password: '',
    mobileNumber: '+91-90000-00001',
    state: 'Andhra Pradesh',
    district: 'East Godavari',
    address: 'Synthetic Campus Address',
    emergencyContact: 'Demo Guardian (+91-90000-99999)',
    preferredHospitalId: '',
    organCategoryIds: [] as string[],
    acknowledgedDemo: false,
    acknowledgedNonLegal: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const toggleOrgan = (id: string) => {
    setForm((prev) => ({
      ...prev,
      organCategoryIds: prev.organCategoryIds.includes(id)
        ? prev.organCategoryIds.filter((x) => x !== id)
        : [...prev.organCategoryIds, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!user) {
        await api.post('/auth/register', {
          email: form.email,
          password: form.password,
          fullName: form.fullName,
          phone: form.mobileNumber,
          role: 'ORGAN_DONOR',
        });
        await login(form.email, form.password);
      }

      await api.post('/donors', {
        ...form,
        preferredHospitalId: form.preferredHospitalId || null,
      });
      await refreshUser();
      toast({ type: 'success', title: 'Donor Demonstration Profile Created' });
      navigate('/donor/dashboard');
    } catch (err) {
      toast({ type: 'error', title: 'Registration Error', description: getApiErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-4 flex gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-900 dark:text-amber-200">
          <strong>Synthetic Demonstration Only:</strong> Underage individuals (under 18) cannot enter the donation workflow.
          Do not enter Aadhaar numbers or real clinical records. This does not represent legal or medical authorization.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-6">
          Prospective Donor Registration (Demo)
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date of Birth (Must be 18+)</label>
              <Input
                required
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Blood Group</label>
              <Select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {['O_POS', 'O_NEG', 'A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG'].map((b) => (
                  <option key={b} value={b}>
                    {b.replace('_POS', '+').replace('_NEG', '-')}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number (Synthetic)</label>
              <Input required value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <Input
                required
                type="email"
                disabled={!!user}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            {!user && (
              <div>
                <label className="block text-xs font-semibold mb-1">Account Password</label>
                <Input
                  required
                  type="password"
                  placeholder="Min 8 chars, 1 Uppercase, 1 Number"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">State</label>
              <Input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">District</label>
              <Input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Synthetic Address</label>
            <Input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Emergency Contact (Synthetic)</label>
              <Input
                required
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Hospital</label>
              <Select
                value={form.preferredHospitalId}
                onChange={(e) => setForm({ ...form, preferredHospitalId: e.target.value })}
              >
                <option value="">-- Select Verified Hospital --</option>
                {(hospitals || []).map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.district})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Donation Preferences (Select at least one)</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {organs.map((o) => {
                const selected = form.organCategoryIds.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => toggleOrgan(o.id)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      selected
                        ? 'border-[#0F766E] bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {o.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.acknowledgedDemo}
                onChange={(e) => setForm({ ...form, acknowledgedDemo: e.target.checked })}
                className="mt-0.5"
              />
              I acknowledge this is an academic demonstration using synthetic data only.
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.acknowledgedNonLegal}
                onChange={(e) => setForm({ ...form, acknowledgedNonLegal: e.target.checked })}
                className="mt-0.5"
              />
              I understand this submission is not an official medical or legal organ donation authorization.
            </label>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Submitting...' : 'Submit Donor Demonstration Profile'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function RecipientRegisterPage() {
  useSeo({ title: 'Recipient Case Registration (Demo)' });
  const { user, login, refreshUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const { data: hospitals } = useQuery({
    queryKey: ['public-hospitals'],
    queryFn: async () => (await api.get('/hospitals', { params: { publicOnly: 'true' } })).data.data as Hospital[],
  });

  const organs: OrganCategory[] = cms?.organCategories || [];
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    password: '',
    age: 38,
    bloodGroup: 'O_POS',
    organCategoryId: '',
    hospitalId: '',
    state: 'Andhra Pradesh',
    district: 'East Godavari',
    caseSummary: 'Synthetic academic recipient case for hospital verification demonstration.',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!user) {
        await api.post('/auth/register', {
          email: form.email,
          password: form.password,
          fullName: form.fullName,
          role: 'ORGAN_RECIPIENT',
        });
        await login(form.email, form.password);
      }

      await api.post('/recipients', {
        ...form,
        organCategoryId: form.organCategoryId || organs[0]?.id,
        hospitalId: form.hospitalId || null,
      });
      await refreshUser();
      toast({ type: 'success', title: 'Recipient Case Registered' });
      navigate('/recipient/dashboard');
    } catch (err) {
      toast({ type: 'error', title: 'Submission Failed', description: getApiErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Recipient Demonstration Case Registration
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name (Synthetic)</label>
              <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Age</label>
              <Input required type="number" min={1} max={115} value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <Input required type="email" disabled={!!user} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            {!user && (
              <div>
                <label className="block text-xs font-semibold mb-1">Account Password</label>
                <Input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Blood Group</label>
              <Select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {['O_POS', 'O_NEG', 'A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG'].map((b) => (
                  <option key={b} value={b}>{b.replace('_POS', '+').replace('_NEG', '-')}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Organ / Tissue Category</label>
              <Select required value={form.organCategoryId} onChange={(e) => setForm({ ...form, organCategoryId: e.target.value })}>
                <option value="">-- Select Category --</option>
                {organs.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hospital Reference</label>
              <Select value={form.hospitalId} onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}>
                <option value="">-- Select Hospital --</option>
                {(hospitals || []).map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">State / District</label>
              <Input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Synthetic Case Summary</label>
            <Textarea required rows={3} value={form.caseSummary} onChange={(e) => setForm({ ...form, caseSummary: e.target.value })} />
          </div>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Submitting...' : 'Submit Recipient Case'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function HospitalRegisterPage() {
  useSeo({ title: 'Hospital Registration' });
  const { toast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    registrationReference: '',
    hospitalType: 'Multi-Specialty Teaching Hospital',
    email: '',
    contactNumber: '',
    state: '',
    district: '',
    address: '',
    authorizedCoordinator: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/hospitals', form);
      toast({
        type: 'success',
        title: 'Hospital Registered (Pending Review)',
        description: 'A Super Administrator must approve your hospital before it appears in the public directory.',
      });
      navigate('/hospitals');
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-5">
        <div>
          <Badge variant="warning">Pending Super Admin Approval</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">Hospital Onboarding (Demo)</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input required placeholder="Hospital Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input required placeholder="Registration Reference (e.g. HOSP-2026-099)" value={form.registrationReference} onChange={(e) => setForm({ ...form, registrationReference: e.target.value })} />
            <Input required placeholder="Hospital Type" value={form.hospitalType} onChange={(e) => setForm({ ...form, hospitalType: e.target.value })} />
            <Input required type="email" placeholder="Official Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input required placeholder="Contact Number" value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} />
            <Input placeholder="Authorized Coordinator Name" value={form.authorizedCoordinator} onChange={(e) => setForm({ ...form, authorizedCoordinator: e.target.value })} />
            <Input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            <Input required placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
          </div>
          <Textarea required rows={2} placeholder="Hospital Full Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Submitting...' : 'Submit Hospital Registration'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function ForgotPasswordPage() {
  useSeo({ title: 'Forgot Password' });
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [tokenPreview, setTokenPreview] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setTokenPreview(res.data.data?.demoResetToken || null);
      toast({ type: 'success', title: 'Password reset instructions generated' });
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 space-y-4">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Reset Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input required type="email" placeholder="Account email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="w-full">Request Reset Token</Button>
        </form>
        {tokenPreview && (
          <div className="rounded-xl bg-teal-50 dark:bg-teal-950/40 p-3 text-xs space-y-2">
            <p className="font-bold text-[#0F766E]">Demo Reset Token Generated:</p>
            <code className="block break-all text-[11px]">{tokenPreview}</code>
            <Link to={`/reset-password?token=${tokenPreview}`} className="text-[#0891B2] font-semibold underline block">
              Continue to Reset Password →
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  useSeo({ title: 'Set New Password' });
  const { toast } = useToast();
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast({ type: 'success', title: 'Password updated! Please log in.' });
      navigate('/login');
    } catch (err) {
      toast({ type: 'error', title: getApiErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 space-y-4">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Set New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input required placeholder="Reset Token" value={token} onChange={(e) => setToken(e.target.value)} />
          <Input required type="password" placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <Button type="submit" className="w-full">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
