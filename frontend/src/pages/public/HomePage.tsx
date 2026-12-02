import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Heart,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import { useSeo } from '../../hooks/useSeo';
import { Badge, Button, Card, Skeleton } from '../../components/ui';
import { CmsPost, OrganCategory } from '../../types';

export function HomePage() {
  useSeo({
    title: 'Home – Organ Donor Management & Awareness System',
    description:
      'Academic digital platform demonstrating organ donation awareness, donor pledges, hospital verification, and transplant coordination.',
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['public-stats'],
    queryFn: async () => (await api.get('/analytics/public')).data.data,
  });

  const { data: cms, isLoading: cmsLoading } = useQuery({
    queryKey: ['public-cms'],
    queryFn: async () => (await api.get('/cms/public')).data.data,
  });

  const organs: OrganCategory[] = cms?.organCategories || [];
  const posts: CmsPost[] = (cms?.posts || []).slice(0, 3);

  return (
    <div className="space-y-20 pb-20">
      {/* Animated Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F766E] via-[#0d625b] to-[#0891B2] text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,_#ffffff,_transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Academic Healthcare Workflow Demonstration (Synthetic Data)
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Bridging Awareness, Verification &amp; Transplant Coordination
            </h1>
            <p className="text-base sm:text-lg text-teal-50/90 max-w-2xl leading-relaxed">
              LifeBridge is a centralized digital platform demonstrating prospective organ pledges, synthetic recipient case tracking, institutional verification, and transparent multi-role coordination.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/register/donor">
                <Button size="lg" className="bg-white text-[#0F766E] hover:bg-teal-50">
                  Register as Demo Donor <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register/recipient">
                <Button size="lg" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20">
                  Recipient Case Portal
                </Button>
              </Link>
              <Link to="/register/hospital">
                <Button size="lg" variant="ghost" className="text-white hover:bg-white/10">
                  Hospital Onboarding
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-100">
                  Demonstration Impact Snapshot
                </span>
                <Badge variant="info" className="bg-white/20 text-white">
                  Synthetic Data
                </Badge>
              </div>
              {statsLoading ? (
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="h-20 bg-white/20" />
                  <Skeleton className="h-20 bg-white/20" />
                  <Skeleton className="h-20 bg-white/20" />
                  <Skeleton className="h-20 bg-white/20" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-4">
                    <Users className="h-5 w-5 text-teal-200 mb-1" />
                    <p className="text-2xl font-extrabold">{stats?.donorsCount ?? 0}</p>
                    <p className="text-xs text-teal-100">Demo Donor Pledges</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <Activity className="h-5 w-5 text-cyan-200 mb-1" />
                    <p className="text-2xl font-extrabold">{stats?.recipientsCount ?? 0}</p>
                    <p className="text-xs text-teal-100">Synthetic Cases</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <Building2 className="h-5 w-5 text-emerald-200 mb-1" />
                    <p className="text-2xl font-extrabold">{stats?.verifiedHospitalsCount ?? 0}</p>
                    <p className="text-xs text-teal-100">Verified Hospitals</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <HeartHandshake className="h-5 w-5 text-rose-200 mb-1" />
                    <p className="text-2xl font-extrabold">{stats?.activeCampaignsCount ?? 0}</p>
                    <p className="text-xs text-teal-100">Awareness Drives</p>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-teal-100/80">
                * All metrics reflect database-driven synthetic academic demonstration records. Actual medical decisions remain solely with authorized transplant authorities.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Organ & Tissue Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge variant="info">Educational Directory</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Organ &amp; Tissue Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Explore educational information across 10 vital organs and tissues supported in LifeBridge.
            </p>
          </div>
          <Link to="/organs" className="text-sm font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1">
            View Full Educational Guide <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {cmsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {organs.map((item) => (
              <Card key={item.id} className="hover:border-[#0F766E]/50 transition flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="h-9 w-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-400 flex items-center justify-center">
                      <Heart className="h-4 w-4" />
                    </div>
                    <Badge variant={item.categoryType === 'ORGAN' ? 'info' : 'neutral'}>
                      {item.categoryType}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{item.name}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                    {item.description}
                  </p>
                </div>
                <p className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-[#0891B2]">
                  {item.preservationWindow || 'Academic Reference'}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Workflow Section */}
      <section className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <Badge variant="success">End-to-End Workflow</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              How the Academic Demonstration Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Every role interacts through audited, permission-scoped workflows without exposing private records publicly.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Role Registration',
                desc: 'Prospective donors (18+), recipients, and hospitals register synthetic demonstration profiles.',
                icon: <Users className="h-5 w-5" />,
              },
              {
                step: '02',
                title: 'Hospital Verification',
                desc: 'Verified hospitals review donor pledges, recipient cases, and uploaded synthetic documents.',
                icon: <ShieldCheck className="h-5 w-5" />,
              },
              {
                step: '03',
                title: 'Coordination & Review',
                desc: 'Doctors and Transplant Coordinators track referrals, appointments, and rule-based simulations.',
                icon: <FileCheck2 className="h-5 w-5" />,
              },
              {
                step: '04',
                title: 'Cards & Analytics',
                desc: 'Donors download QR-enabled PDF demonstration cards; admins export live analytics.',
                icon: <CheckCircle2 className="h-5 w-5" />,
              },
            ].map((w) => (
              <Card key={w.step} className="relative">
                <span className="text-xs font-extrabold text-[#0891B2]">STEP {w.step}</span>
                <div className="mt-3 h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] flex items-center justify-center">
                  {w.icon}
                </div>
                <h3 className="mt-4 font-bold text-slate-900 dark:text-white">{w.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{w.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Educational Articles */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge variant="neutral">CMS Knowledge Hub</Badge>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Educational Articles &amp; Announcements
            </h2>
          </div>
          <Link to="/news" className="text-sm font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1">
            All Articles &amp; News <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <Card key={post.id} className="flex flex-col justify-between">
              <div>
                <Badge variant="info">{post.postType}</Badge>
                <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{post.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{post.excerpt}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>{post.author?.fullName || 'LifeBridge Editorial'}</span>
                <span>{new Date(post.createdAt).toLocaleDateString()}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
