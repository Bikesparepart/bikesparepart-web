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

export const addressSchema = z.object({
  fullName: fullNameField,
  mobileNumber: mobileField,
  line1: z.string().trim().min(1, 'Address is required').min(3, 'Address is too short').max(160, 'Use at most 160 characters'),
  line2: z.string().trim().max(160, 'Use at most 160 characters'),
  city: z.string().trim().min(1, 'City is required').min(2, 'City is too short').max(80, 'Use at most 80 characters'),
  state: z.string().trim().min(1, 'State is required').min(2, 'State is too short').max(80, 'Use at most 80 characters'),
  pincode: z
    .string()
    .trim()
    .min(1, 'PIN code is required')
    .refine((v) => PINCODE.test(v), 'Enter a valid 6-digit PIN code'),
});

export type LoginInput = z.input<typeof loginSchema>;
export type SignupInput = z.input<typeof signupSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type AddressInput = z.input<typeof addressSchema>;
export type AddressValues = z.output<typeof addressSchema>;
