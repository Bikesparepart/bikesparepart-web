import { z } from 'zod';

/**
 * Form rules. They mirror the backend DTOs for fast feedback; the server
 * remains the authority and its messages are shown when it disagrees.
 */
const INDIAN_MOBILE = /^[6-9]\d{9}$/;
const PINCODE = /^[1-9]\d{5}$/;

/** Strips spaces/dashes/brackets and an optional +91, 91 or 0 prefix. */
export function normalizeIndianMobile(input: string): string {
  let digits = input.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export const mobileField = z
  .string()
  .transform(normalizeIndianMobile)
  .refine((v) => v.length > 0, 'Mobile number is required')
  .refine((v) => v.length === 0 || INDIAN_MOBILE.test(v), 'Enter a valid 10-digit mobile number');

export const fullNameField = z.string().trim().min(1, 'Full name is required').min(2, 'Enter your full name').max(120, 'Use at most 120 characters');

export const optionalNameField = z
  .string()
  .trim()
  .max(120, 'Use at most 120 characters')
  .refine((v) => v.length === 0 || v.length >= 2, 'Enter at least 2 characters');

export const passwordField = z
  .string()
  .min(1, 'Password is required')
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use at most 72 characters')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Include at least one letter and one number');

export const loginSchema = z.object({
  mobileNumber: mobileField,
  password: z.string().min(1, 'Password is required').max(72, 'Use at most 72 characters'),
});

export const signupSchema = z
  .object({
    fullName: fullNameField,
    mobileNumber: mobileField,
    password: passwordField,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    workshopName: optionalNameField,
  })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const profileSchema = z.object({
  fullName: fullNameField,
  workshopName: optionalNameField,
});

/**
 * States and union territories, with the first digit(s) of their PIN codes
 * (India Post zones). Puducherry spans two zones (Yanam is in zone 5).
 * Zone 9 is the Army Postal Service and is accepted with any state.
 */
export const INDIAN_STATES = {
  'Andaman and Nicobar Islands': '7',
  'Andhra Pradesh': '5',
  'Arunachal Pradesh': '7',
  Assam: '7',
  Bihar: '8',
  Chandigarh: '1',
  Chhattisgarh: '4',
  'Dadra and Nagar Haveli and Daman and Diu': '3',
  Delhi: '1',
  Goa: '4',
  Gujarat: '3',
  Haryana: '1',
  'Himachal Pradesh': '1',
  'Jammu and Kashmir': '1',
  Jharkhand: '8',
  Karnataka: '5',
  Kerala: '6',
  Ladakh: '1',
  Lakshadweep: '6',
  'Madhya Pradesh': '4',
  Maharashtra: '4',
  Manipur: '7',
  Meghalaya: '7',
  Mizoram: '7',
  Nagaland: '7',
  Odisha: '7',
  Puducherry: '56',
  Punjab: '1',
  Rajasthan: '3',
  Sikkim: '7',
  'Tamil Nadu': '6',
  Telangana: '5',
  Tripura: '7',
  'Uttar Pradesh': '2',
  Uttarakhand: '2',
  'West Bengal': '7',
} as const satisfies Record<string, string>;
export type IndianState = keyof typeof INDIAN_STATES;
const isIndianState = (v: string): v is IndianState => Object.hasOwn(INDIAN_STATES, v);

/** True when the PIN code belongs to the state's postal zone. */
export function pincodeMatchesState(pincode: string, state: string): boolean {
  if (!isIndianState(state) || !PINCODE.test(pincode)) return false;
  return pincode[0] === '9' || INDIAN_STATES[state].includes(pincode[0]!);
}

/** Keeps only digits (for the PIN field while typing or pasting "560 001"). */
export const digitsOnly = (input: string, max = 6) => input.replace(/\D/g, '').slice(0, max);

const collapseSpaces = (v: string) => v.replace(/\s+/g, ' ').trim();
/** Letters (any script), digits, spaces and the punctuation used in Indian addresses. */
const ADDRESS_CHARS = /^[\p{L}\p{M}\p{N} ,.\/#&'()\-:;]+$/u;
const CITY_CHARS = /^[\p{L}\p{M} .'()\-]+$/u;
const hasLetter = (v: string) => /\p{L}/u.test(v);
const letterCount = (v: string) => (v.match(/\p{L}/gu) ?? []).length;

const addressLineFields = {
  line1: z
    .string()
    .transform(collapseSpaces)
    .pipe(
      z
        .string()
        .min(1, 'House / shop and street are required')
        .min(5, 'Enter the house or shop number and street')
        .max(160, 'Use at most 160 characters')
        .refine((v) => ADDRESS_CHARS.test(v), 'Use letters, numbers, spaces and , . / # - & \' ( ) only')
        .refine(hasLetter, 'Add the street or building name, not just a number'),
    ),
  line2: z
    .string()
    .transform(collapseSpaces)
    .pipe(
      z
        .string()
        .max(160, 'Use at most 160 characters')
        .refine((v) => v.length === 0 || ADDRESS_CHARS.test(v), 'Use letters, numbers, spaces and , . / # - & \' ( ) only')
        .refine((v) => v.length === 0 || (v.length >= 3 && hasLetter(v)), 'Enter a landmark or area name, or leave it empty'),
    ),
  city: z
    .string()
    .transform(collapseSpaces)
    .pipe(
      z
        .string()
        .min(1, 'City is required')
        .max(80, 'Use at most 80 characters')
        .refine((v) => CITY_CHARS.test(v), 'City can contain letters, spaces and . \' - only')
        .refine((v) => letterCount(v) >= 2, 'Enter a valid city name'),
    ),
  state: z
    .string()
    .min(1, 'Select your state')
    .refine(isIndianState, 'Select a state from the list'),
  pincode: z
    .string()
    .transform((v) => v.replace(/\s/g, ''))
    .pipe(
      z
        .string()
        .min(1, 'PIN code is required')
        .refine((v) => /^\d*$/.test(v), 'PIN code can contain digits only')
        .refine((v) => v.length === 6, 'PIN code must be 6 digits')
        .refine((v) => v[0] !== '0', 'PIN code cannot start with 0'),
    ),
};

const pinAndState = z.object({ state: addressLineFields.state, pincode: addressLineFields.pincode });

export const addressSchema = z
  .object({
    fullName: fullNameField,
    mobileNumber: mobileField,
    ...addressLineFields,
  })
  .refine((v) => pincodeMatchesState(v.pincode, v.state), {
    path: ['pincode'],
    message: 'This PIN code is not in the selected state',
    // Check as soon as the PIN and state are valid, even while other fields are not.
    when: (payload) => pinAndState.safeParse(payload.value).success,
  });

export type LoginInput = z.input<typeof loginSchema>;
export type SignupInput = z.input<typeof signupSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type AddressInput = z.input<typeof addressSchema>;
export type AddressValues = z.output<typeof addressSchema>;
