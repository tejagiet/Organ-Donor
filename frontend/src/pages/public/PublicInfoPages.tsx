import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Heart,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useSeo } from '../../hooks/useSeo';
import { useToast } from '../../context/ThemeContext';
import { Badge, Button, Card, Input, Skeleton, Textarea } from '../../components/ui';
import { CampaignItem, CmsPost, FaqItem, Hospital, OrganCategory } from '../../types';

function PageHeader({ badge, title, subtitle }: { badge: string; title: string; subtitle: string }) {
  return (
    <div className="bg-gradient-to-r from-[#0F766E] to-[#0891B2] text-white py-12 px-4">
      <div className="mx-auto max-w-7xl">
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{badge}</span>
        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-teal-50/90">{subtitle}</p>
      </div>
    </div>
  );
}

export function AboutPage() {
  useSeo({ title: 'About LifeBridge' });
  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const page = (cms?.pages || []).find((p: any) => p.slug === 'about');

  return (
    <div>
      <PageHeader
        badge="Academic Overview"
        title={page?.title || 'About LifeBridge'}
        subtitle={page?.subtitle || 'Centralized Organ Donor Awareness & Workflow Demonstration'}
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <Card className="space-y-4">
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            {page?.content ||
              'LifeBridge is an academic full-stack healthcare demonstration system modeling organ donation awareness, prospective donor pledging, synthetic recipient case management, hospital verification, and transplant coordination.'}
          </p>
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-4 text-sm text-amber-900 dark:text-amber-200">
            <strong>Important Academic Notice:</strong> All records in this system are synthetic demonstration entries.
            Actual organ allocation and medical decisions remain exclusively with authorized medical institutions and government transplant authorities.
          </div>
        </Card>
      </div>
    </div>
  );
}

export function AwarenessPage() {
  useSeo({ title: 'Organ Donation Awareness' });
  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const articles: CmsPost[] = (cms?.posts || []).filter((p: CmsPost) => p.postType === 'ARTICLE');

  return (
    <div>
      <PageHeader
        badge="Public Education"
        title="Organ Donation Awareness"
        subtitle="Evidence-based educational resources explaining ethical principles, family conversations, and institutional oversight."
      />
      <div className="mx-auto max-w-7xl px-4 py-12 grid gap-6 md:grid-cols-2">
        {articles.map((a) => (
          <Card key={a.id} className="space-y-3">
            <Badge variant="info">{a.category?.name || 'Education'}</Badge>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{a.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{a.content}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function OrgansPage() {
  useSeo({ title: 'Organ & Tissue Information' });
  const [filter, setFilter] = useState<'ALL' | 'ORGAN' | 'TISSUE'>('ALL');
  const [search, setSearch] = useState('');

  const { data: organs, isLoading } = useQuery({
    queryKey: ['organ-categories'],
    queryFn: async () => (await api.get('/organ-categories')).data.data as OrganCategory[],
  });

  const filtered = (organs || []).filter((o) => {
    if (filter !== 'ALL' && o.categoryType !== filter) return false;
    if (search && !o.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <PageHeader
        badge="Medical Education Reference"
        title="Organ & Tissue Categories"
        subtitle="Explore educational information covering Heart, Kidneys, Liver, Lungs, Pancreas, Intestines, Cornea, Skin, Bone, and Heart Valves."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex gap-2">
            {(['ALL', 'ORGAN', 'TISSUE'] as const).map((t) => (
              <Button key={t} variant={filter === t ? 'primary' : 'outline'} size="sm" onClick={() => setFilter(t)}>
                {t}
              </Button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search organ or tissue..."
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((item) => (
              <Card key={item.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] flex items-center justify-center">
                      <Heart className="h-4 w-4" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{item.name}</h2>
                  </div>
                  <Badge variant={item.categoryType === 'ORGAN' ? 'info' : 'neutral'}>{item.categoryType}</Badge>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{item.description}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
                  <strong>Educational Note:</strong> {item.educationalNote}
                </p>
                {item.preservationWindow && (
                  <p className="text-xs font-semibold text-[#0891B2]">
                    Reference Window: {item.preservationWindow}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  useSeo({ title: 'How Organ Donation Works' });
  const steps = [
    {
      title: '1. Awareness & Informed Pledge',
      body: 'Adults (18+) learn about organ and tissue categories and record a non-binding educational pledge in the Donor Portal.',
    },
    {
      title: '2. Institutional Verification',
      body: 'Hospitals registered and verified by the Super Administrator review synthetic donor pledges and recipient case records.',
    },
    {
      title: '3. Multidisciplinary Coordination',
      body: 'Assigned Doctors and Transplant Coordinators review synthetic documentation, schedule appointments, and manage referrals.',
    },
    {
      title: '4. Rule-Based Educational Simulation',
      body: 'Authorized users explore deterministic ABO blood group and completeness rules without automated organ allocation.',
    },
    {
      title: '5. Consent Control & Transparency',
      body: 'Donors may update preferences or withdraw registration at any time, generating full audit trail entries.',
    },
  ];

  return (
    <div>
      <PageHeader
        badge="Process Overview"
        title="How Organ Donation Workflows Operate"
        subtitle="Step-by-step lifecycle of awareness, verification, coordination, and governance."
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        {steps.map((s) => (
          <Card key={s.title} className="flex items-start gap-4">
            <CheckCircle2 className="h-6 w-6 text-[#0F766E] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">{s.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.body}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function EligibilityPage() {
  useSeo({ title: 'Educational Eligibility Information' });
  return (
    <div>
      <PageHeader
        badge="Eligibility & Age Rules"
        title="Educational Eligibility Information"
        subtitle="Important guidelines regarding age restrictions, synthetic data usage, and non-legal demonstration status."
      />
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Age Requirement (18+ Workflow Guard)</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Minors (individuals under 18 years of age) may freely browse all public awareness and educational pages on LifeBridge,
            but are strictly prevented from entering the donor authorization workflow.
          </p>
        </Card>
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Academic &amp; Synthetic Data Policy</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Users must only submit synthetic academic information. Never enter real Aadhaar numbers, genuine medical records,
            or sensitive personal health data. Organ trading, payment, and direct donor-recipient arrangements are prohibited.
          </p>
        </Card>
        <div className="flex gap-3">
          <Link to="/register/donor">
            <Button>Proceed to Donor Demo Registration</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function HospitalDirectoryPage() {
  useSeo({ title: 'Verified Hospital Directory' });
  const [search, setSearch] = useState('');
  const { data: hospitals, isLoading } = useQuery({
    queryKey: ['public-hospitals', search],
    queryFn: async () =>
      (await api.get('/hospitals', { params: { publicOnly: 'true', search: search || undefined } })).data
        .data as Hospital[],
  });

  return (
    <div>
      <PageHeader
        badge="Verified Institutions"
        title="Hospital Directory"
        subtitle="Verified demonstration hospitals participating in the LifeBridge academic network."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by hospital name, district, or reference..."
            className="pl-9"
          />
        </div>

        {isLoading ? (
          <Skeleton className="h-48" />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {(hospitals || []).map((h) => (
              <Card key={h.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="h-10 w-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-[#0891B2] flex items-center justify-center">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <Badge variant="success">
                    <ShieldCheck className="h-3 w-3 mr-1" /> Verified
                  </Badge>
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{h.name}</h2>
                <p className="text-xs text-slate-500">{h.hospitalType}</p>
                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#0F766E]" /> {h.district}, {h.state}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#0F766E]" /> {h.contactNumber}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#0F766E]" /> {h.email}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CampaignsPage() {
  useSeo({ title: 'Awareness Campaigns' });
  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const campaigns: CampaignItem[] = cms?.campaigns || [];

  return (
    <div>
      <PageHeader
        badge="Community Drives"
        title="Awareness Campaigns"
        subtitle="Campus seminars, workshops, and community awareness events managed via the LifeBridge CMS."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 grid gap-6 md:grid-cols-2">
        {campaigns.map((c) => (
          <Card key={c.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="success">{c.status}</Badge>
              <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(c.startDate).toLocaleDateString()} – {new Date(c.endDate).toLocaleDateString()}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{c.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{c.content}</p>
            {c.location && (
              <p className="text-xs font-medium text-[#0891B2] flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {c.location}
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function FaqPage() {
  useSeo({ title: 'Frequently Asked Questions' });
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const faqs: FaqItem[] = cms?.faqs || [];

  return (
    <div>
      <PageHeader
        badge="Help Center"
        title="Frequently Asked Questions"
        subtitle="Common questions regarding LifeBridge academic workflows, privacy, and verification."
      />
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-3">
        {faqs.map((f) => {
          const isOpen = openId === f.id;
          return (
            <Card key={f.id} className="p-0 overflow-hidden">
              <button
                onClick={() => setOpenId(isOpen ? null : f.id)}
                className="w-full flex items-center justify-between p-5 text-left font-semibold text-slate-900 dark:text-white"
              >
                <span className="flex items-center gap-2.5 text-sm sm:text-base">
                  <HelpCircle className="h-4 w-4 text-[#0F766E] shrink-0" />
                  {f.question}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
                  {f.answer}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function NewsPage() {
  useSeo({ title: 'News & Announcements' });
  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const posts: CmsPost[] = cms?.posts || [];
  const announcements = cms?.announcements || [];

  return (
    <div>
      <PageHeader
        badge="CMS Updates"
        title="News & Announcements"
        subtitle="Latest published updates, educational articles, and platform announcements."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
        {announcements.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">System Announcements</h2>
            {announcements.map((a: any) => (
              <div key={a.id} className="rounded-2xl border border-cyan-200 bg-cyan-50 dark:bg-cyan-950/30 dark:border-cyan-900 p-4">
                <p className="font-bold text-sm text-cyan-950 dark:text-cyan-200">{a.title}</p>
                <p className="text-xs text-cyan-900 dark:text-cyan-300 mt-1">{a.content}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          {posts.map((p) => (
            <Card key={p.id} className="space-y-3">
              <Badge variant="info">{p.postType}</Badge>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{p.content}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  useSeo({ title: 'Contact & Support' });
  const { toast } = useToast();
  const [form, setForm] = useState({ contactName: '', contactEmail: '', subject: '', message: '' });

  const submitTicket = useMutation({
    mutationFn: () => api.post('/support/tickets', form),
    onSuccess: () => {
      toast({ type: 'success', title: 'Support query submitted' });
      setForm({ contactName: '', contactEmail: '', subject: '', message: '' });
    },
    onError: (err) => toast({ type: 'error', title: getApiErrorMessage(err) }),
  });

  return (
    <div>
      <PageHeader
        badge="Support Desk"
        title="Contact LifeBridge"
        subtitle="Send an academic demonstration inquiry or support query."
      />
      <div className="mx-auto max-w-5xl px-4 py-12 grid gap-8 md:grid-cols-5">
        <Card className="md:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Academic Project Info</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            GIET Polytechnic College – Department of Artificial Intelligence (Academic Demonstration Project).
          </p>
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#0F766E]" /> support@lifebridge.demo</p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#0F766E]" /> +91-1800-000-DEMO</p>
          </div>
        </Card>

        <Card className="md:col-span-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitTicket.mutate();
            }}
            className="space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Submit a Support Query</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                required
                placeholder="Your Name"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
              <Input
                required
                type="email"
                placeholder="Email Address"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
            </div>
            <Input
              required
              placeholder="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
            <Textarea
              required
              rows={4}
              placeholder="Describe your inquiry (synthetic data only)..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
            <Button type="submit" disabled={submitTicket.isPending}>
              {submitTicket.isPending ? 'Sending...' : 'Submit Inquiry'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export function CmsLegalPage({ slug, fallbackTitle }: { slug: string; fallbackTitle: string }) {
  useSeo({ title: fallbackTitle });
  const { data: cms } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });
  const page = (cms?.pages || []).find((p: any) => p.slug === slug);

  return (
    <div>
      <PageHeader badge="Governance" title={page?.title || fallbackTitle} subtitle={page?.subtitle || 'Platform Policy'} />
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-amber-600 text-xs font-bold">
            <AlertTriangle className="h-4 w-4" /> Academic Demonstration Policy
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {page?.content}
          </p>
        </Card>
      </div>
    </div>
  );
}
