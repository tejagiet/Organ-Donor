import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider, ToastProvider } from './context/ThemeContext';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import {
  AboutPage,
  AwarenessPage,
  CampaignsPage,
  CmsLegalPage,
  ContactPage,
  EligibilityPage,
  FaqPage,
  HospitalDirectoryPage,
  HowItWorksPage,
  NewsPage,
  OrgansPage,
} from './pages/public/PublicInfoPages';
import {
  DonorRegisterPage,
  ForgotPasswordPage,
  HospitalRegisterPage,
  LoginPage,
  RecipientRegisterPage,
  RegisterAccountPage,
  ResetPasswordPage,
} from './pages/auth/AuthPages';
import { DonorPortal } from './pages/donor/DonorPortal';
import { RecipientPortal } from './pages/recipient/RecipientPortal';
import { HospitalPortal } from './pages/hospital/HospitalPortal';
import { DoctorPortal } from './pages/doctor/DoctorPortal';
import { CoordinatorPortal } from './pages/coordinator/CoordinatorPortal';
import { AdminPortal } from './pages/admin/AdminPortal';
import { ProtectedRoute } from './routes/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Healthcare Website */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/awareness" element={<AwarenessPage />} />
                  <Route path="/organs" element={<OrgansPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/eligibility" element={<EligibilityPage />} />
                  <Route path="/hospitals" element={<HospitalDirectoryPage />} />
                  <Route path="/campaigns" element={<CampaignsPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/news" element={<NewsPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/privacy-policy" element={<CmsLegalPage slug="privacy-policy" fallbackTitle="Privacy Policy" />} />
                  <Route path="/terms" element={<CmsLegalPage slug="terms" fallbackTitle="Terms and Conditions" />} />

                  {/* Auth & Registrations */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterAccountPage />} />
                  <Route path="/register/donor" element={<DonorRegisterPage />} />
                  <Route path="/register/recipient" element={<RecipientRegisterPage />} />
                  <Route path="/register/hospital" element={<HospitalRegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                </Route>

                {/* Role-Based Portals */}
                <Route
                  path="/admin/*"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <AdminPortal />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/*"
                  element={
                    <ProtectedRoute allowedRoles={['ORGAN_DONOR', 'SUPER_ADMIN']}>
                      <DonorPortal />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/recipient/*"
                  element={
                    <ProtectedRoute allowedRoles={['ORGAN_RECIPIENT', 'SUPER_ADMIN']}>
                      <RecipientPortal />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/*"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
                      <HospitalPortal />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/*"
                  element={
                    <ProtectedRoute allowedRoles={['DOCTOR', 'SUPER_ADMIN']}>
                      <DoctorPortal />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/coordinator/*"
                  element={
                    <ProtectedRoute allowedRoles={['TRANSPLANT_COORDINATOR', 'SUPER_ADMIN']}>
                      <CoordinatorPortal />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
