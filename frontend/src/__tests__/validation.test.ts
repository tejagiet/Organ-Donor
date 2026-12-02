import { describe, expect, it } from 'vitest';
import { formatBloodGroup, getDashboardPathForRoles } from '../types';

describe('LifeBridge Frontend Helpers', () => {
  it('formats blood group enums cleanly for display', () => {
    expect(formatBloodGroup('O_POS')).toBe('O+');
    expect(formatBloodGroup('AB_NEG')).toBe('AB-');
    expect(formatBloodGroup(null)).toBe('N/A');
  });

  it('routes each role to its dedicated portal dashboard', () => {
    expect(getDashboardPathForRoles(['SUPER_ADMIN'])).toBe('/admin/dashboard');
    expect(getDashboardPathForRoles(['ORGAN_DONOR'])).toBe('/donor/dashboard');
    expect(getDashboardPathForRoles(['ORGAN_RECIPIENT'])).toBe('/recipient/dashboard');
    expect(getDashboardPathForRoles(['HOSPITAL_ADMIN'])).toBe('/hospital/dashboard');
    expect(getDashboardPathForRoles(['DOCTOR'])).toBe('/doctor/dashboard');
    expect(getDashboardPathForRoles(['TRANSPLANT_COORDINATOR'])).toBe('/coordinator/dashboard');
  });
});
