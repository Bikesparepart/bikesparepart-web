import { describe, expect, it } from 'vitest';
import { brandInitials, calloutPosition, catalogHref, parseCatalogQuery, partHref, partIllustration, partsApiParams } from '@/lib/catalog';
import { isProtectedPath, safeNextPath, supportEmailHref, supportPhoneHref } from '@/lib/constants';
import { discountPercent, formatCc, formatCurrency, formatMobile, plural } from '@/lib/format';
import { secondsUntilExpiry } from '@/lib/session';
import { addressSchema, loginSchema, normalizeIndianMobile, signupSchema } from '@/lib/validation';

const BRAND = '11111111-1111-4111-8111-111111111111';
const MODEL = '22222222-2222-4222-8222-222222222222';
const CATEGORY = '33333333-3333-4333-8333-333333333333';

describe('mobile numbers', () => {
  it('normalises common Indian formats to 10 digits', () => {
    expect(normalizeIndianMobile('+91 98765-43210')).toBe('9876543210');
    expect(normalizeIndianMobile('09876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('919876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('(98765) 43210')).toBe('9876543210');
  });

  it('formats E.164 numbers for display', () => {
    expect(formatMobile('+919876543210')).toBe('+91 98765 43210');
    expect(formatMobile('+14155550123')).toBe('+14155550123');
  });
});

describe('form schemas', () => {
  it('validates login', () => {
    expect(loginSchema.safeParse({ mobileNumber: '98765 43210', password: 'x' }).success).toBe(true);
    const bad = loginSchema.safeParse({ mobileNumber: '12345', password: '' });
    expect(bad.success).toBe(false);
  });

  it('mirrors the API password rule and checks the confirmation', () => {
    const base = { fullName: 'Ravi Kumar', mobileNumber: '9876543210', workshopName: '' };
    expect(signupSchema.safeParse({ ...base, password: 'abcdefgh', confirmPassword: 'abcdefgh' }).success).toBe(false);
    expect(signupSchema.safeParse({ ...base, password: 'abcdefg1', confirmPassword: 'abcdefg2' }).success).toBe(false);
    const ok = signupSchema.safeParse({ ...base, password: 'abcdefg1', confirmPassword: 'abcdefg1' });
    expect(ok.success).toBe(true);
    expect(ok.success && ok.data.mobileNumber).toBe('9876543210');
  });

  it('requires a valid PIN code and address', () => {
    const address = { fullName: 'Ravi', mobileNumber: '9876543210', line1: '12 MG Road', line2: '', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' };
    expect(addressSchema.safeParse(address).success).toBe(true);
    expect(addressSchema.safeParse({ ...address, pincode: '060001' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...address, line1: 'ab' }).success).toBe(false);
  });
});

describe('formatting', () => {
  it('formats rupees, with paise only when present', () => {
    expect(formatCurrency(4290)).toBe('₹4,290');
    expect(formatCurrency(33.34)).toBe('₹33.34');
    expect(formatCurrency(125000)).toBe('₹1,25,000');
  });

  it('formats engine size, counts and discounts', () => {
    expect(formatCc(149.5)).toBe('149.5 cc');
    expect(formatCc(150)).toBe('150 cc');
    expect(plural(1, 'part')).toBe('1 part');
    expect(plural(3, 'part')).toBe('3 parts');
    expect(discountPercent(4250, 4600)).toBe(8);
    expect(discountPercent(500, 400)).toBe(0);
  });
});

describe('catalogue URLs', () => {
  it('round-trips filters through the URL', () => {
    const href = catalogHref({ vehicle: { brandId: BRAND, modelId: MODEL, variant: 'UG BS4' }, categoryId: CATEGORY, plateNo: 'E-01', quality: 'oem', search: ' DH41 ', sort: 'price-desc' });
    const query = parseCatalogQuery(new URL(href, 'http://x').searchParams);
    expect(query).toMatchObject({ vehicle: { brandId: BRAND, modelId: MODEL, variant: 'UG BS4' }, categoryId: CATEGORY, plateNo: 'E-01', quality: 'oem', search: 'DH41', sort: 'price-desc' });
  });

  it('drops invalid values instead of sending them to the API', () => {
    const query = parseCatalogQuery(new URLSearchParams('brandId=nope&modelId=../x&variant=V&quality=gold&sort=random&categoryId=1'));
    expect(query.vehicle).toEqual({ brandId: undefined, modelId: undefined, variant: undefined });
    expect(query.quality).toBeUndefined();
    expect(query.sort).toBe('name');
    expect(query.categoryId).toBeUndefined();
  });

  it('maps filters to API parameters', () => {
    const params = partsApiParams({ vehicle: { modelId: MODEL, variant: 'V' }, quality: 'aftermarket', search: '', sort: 'newest' }, 2);
    expect(params).toMatchObject({ modelId: MODEL, variant: 'V', quality: 'AFTERMARKET', sortBy: 'createdAt', sortOrder: 'desc', page: 2, limit: 20, search: undefined });
  });

  it('keeps the bike on part links for fitment', () => {
    expect(partHref('p1', { modelId: MODEL, variant: 'UG BS4' })).toBe(`/parts/p1?modelId=${MODEL}&variant=UG+BS4`);
    expect(partHref('p1', { brandId: BRAND })).toBe('/parts/p1');
    expect(catalogHref()).toBe('/catalog');
  });
});

describe('catalogue visuals', () => {
  it('picks the most specific illustration', () => {
    expect(partIllustration('Front Fork Oil Seal', 'suspension')).toBe('/parts/fork.svg');
    expect(partIllustration('Oil Filter', 'consumables')).toBe('/parts/oil-filter.svg');
    expect(partIllustration('Clutch Cable', 'controls')).toBe('/parts/cable.svg');
    expect(partIllustration('Mystery bracket', 'engine')).toBe('/parts/piston.svg');
    expect(partIllustration(undefined, 'unknown')).toBe('/parts/generic.svg');
  });

  it('builds brand monograms', () => {
    expect(brandInitials('Royal Enfield')).toBe('RE');
    expect(brandInitials('KTM')).toBe('KTM');
    expect(brandInitials('Bajaj')).toBe('Ba');
  });

  it('places the first call-out at the top centre', () => {
    const p = calloutPosition(0, 4);
    expect(p.x).toBeCloseTo(0.5);
    expect(p.y).toBeCloseTo(0.14);
  });
});

describe('navigation safety', () => {
  it('only allows internal return targets', () => {
    expect(safeNextPath('/orders/1?x=1')).toBe('/orders/1?x=1');
    expect(safeNextPath('https://evil.example')).toBe('/');
    expect(safeNextPath('//evil.example')).toBe('/');
    expect(safeNextPath('/\\evil.example')).toBe('/');
    expect(safeNextPath('/login')).toBe('/');
    expect(safeNextPath(null)).toBe('/');
  });

  it('knows which pages need a session', () => {
    expect(isProtectedPath('/checkout')).toBe(true);
    expect(isProtectedPath('/orders/abc')).toBe(true);
    expect(isProtectedPath('/cartoon')).toBe(false);
    expect(isProtectedPath('/catalog')).toBe(false);
  });
});

describe('session cookies', () => {
  it('reads the refresh token lifetime from the JWT', () => {
    const now = Date.UTC(2026, 0, 1);
    const payload = Buffer.from(JSON.stringify({ sub: 'u', exp: now / 1000 + 3600 })).toString('base64url');
    expect(secondsUntilExpiry(`h.${payload}.s`, now)).toBe(3600);
    expect(secondsUntilExpiry('not-a-jwt', now)).toBeNull();
  });
});

describe('support contact links', () => {
  it('dials the support number and emails support with a readable subject', () => {
    expect(supportPhoneHref).toBe('tel:+916304446544');
    expect(supportEmailHref()).toBe('mailto:support@bikesparepart.com');
    expect(supportEmailHref('Order KBS-2026-0001')).toBe('mailto:support@bikesparepart.com?subject=Order%20KBS-2026-0001');
  });
});
