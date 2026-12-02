export type RoleName =
  | 'SUPER_ADMIN'
  | 'ORGAN_DONOR'
  | 'ORGAN_RECIPIENT'
  | 'HOSPITAL_ADMIN'
  | 'TRANSPLANT_COORDINATOR'
  | 'DOCTOR';

export type BloodGroup = 'A_POS' | 'A_NEG' | 'B_POS' | 'B_NEG' | 'AB_POS' | 'AB_NEG' | 'O_POS' | 'O_NEG';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  emailVerified: boolean;
  status: string;
  roles: RoleName[];
  donorProfile?: { id: string; donorCode: string; verificationStatus: string; consentStatus: string } | null;
  recipientProfile?: { id: string; recipientCode: string; caseReferenceNumber: string; verificationStatus: string } | null;
  hospitalAdmin?: { id: string; name: string; verificationStatus: string } | null;
  doctorProfile?: { id: string; hospitalId: string; specialization: string } | null;
  coordinatorProfile?: { id: string; hospitalId: string; employeeCode: string } | null;
}

export interface OrganCategory {
  id: string;
  slug: string;
  name: string;
  categoryType: 'ORGAN' | 'TISSUE';
  description: string;
  educationalNote: string;
  preservationWindow?: string;
  iconName?: string;
  displayOrder: number;
  status: string;
}

export interface Hospital {
  id: string;
  registrationReference: string;
  name: string;
  hospitalType: string;
  email: string;
  contactNumber: string;
  state: string;
  district: string;
  address: string;
  authorizedCoordinator?: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
  status: string;
  departments?: { id: string; name: string; headName?: string }[];
  _count?: { doctors: number; coordinators: number; donorProfiles: number; recipientCases: number };
}

export interface CmsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  postType: 'ARTICLE' | 'NEWS' | 'RESOURCE' | 'BANNER';
  status: string;
  createdAt: string;
  category?: { name: string };
  author?: { fullName: string };
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  status: string;
}

export interface CampaignItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  location?: string;
  startDate: string;
  endDate: string;
  status: string;
}

export function formatBloodGroup(bg?: string | null): string {
  if (!bg) return 'N/A';
  return bg.replace('_POS', '+').replace('_NEG', '-');
}

export function getDashboardPathForRoles(roles: RoleName[]): string {
  if (roles.includes('SUPER_ADMIN')) return '/admin/dashboard';
  if (roles.includes('HOSPITAL_ADMIN')) return '/hospital/dashboard';
  if (roles.includes('DOCTOR')) return '/doctor/dashboard';
  if (roles.includes('TRANSPLANT_COORDINATOR')) return '/coordinator/dashboard';
  if (roles.includes('ORGAN_RECIPIENT')) return '/recipient/dashboard';
  return '/donor/dashboard';
}
