'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { FormError, MobileInput, PasswordInput } from '@/features/auth/auth-fields';
import { useSession } from '@/hooks/use-session';
import { authPost, errorMessage } from '@/lib/api';
import { safeNextPath } from '@/lib/constants';
import { firstName } from '@/lib/format';
import type { UserProfile } from '@/lib/types';
import { signupSchema, type SignupInput } from '@/lib/validation';
import type { z } from 'zod';

export function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get('next'));
  const { signedIn } = useSession();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<SignupInput, unknown, z.output<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: '', mobileNumber: '', password: '', confirmPassword: '', workshopName: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const { user } = await authPost<{ user: UserProfile }>('signup', {
        fullName: values.fullName,
        mobileNumber: values.mobileNumber,
        password: values.password,
        workshopName: values.workshopName || undefined,
      });
      signedIn(user);
      toast.success(`Welcome to bikesparepart, ${firstName(user.fullName)}!`);
      router.replace(next === '/' ? '/garage?welcome=1' : next);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold">Create your account</h1>
      <p className="mt-1.5 text-sm text-foreground-muted">Save your bikes, track orders and check out faster.</p>
      <form onSubmit={submit} noValidate className="mt-8">
        <FormError message={error} />
        <div className="grid gap-4">
          <Field label="Full name" error={errors.fullName?.message}>
            {(props) => <Input {...props} {...form.register('fullName')} autoComplete="name" placeholder="Ravi Kumar" maxLength={120} autoFocus />}
          </Field>
          <Field label="Mobile number" error={errors.mobileNumber?.message}>
            {(props) => <MobileInput {...props} {...form.register('mobileNumber')} />}
          </Field>
          <Field label="Password" error={errors.password?.message} hint="At least 8 characters, with letters and numbers">
            {(props) => <PasswordInput {...props} {...form.register('password')} autoComplete="new-password" />}
          </Field>
          <Field label="Confirm password" error={errors.confirmPassword?.message}>
            {(props) => <PasswordInput {...props} {...form.register('confirmPassword')} autoComplete="new-password" />}
          </Field>
          <Field label="Workshop / garage name (optional)" error={errors.workshopName?.message} hint="For mechanics and workshops">
            {(props) => <Input {...props} {...form.register('workshopName')} autoComplete="organization" maxLength={120} />}
          </Field>
        </div>
        <Button type="submit" size="lg" className="mt-6 w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-foreground-muted">
        Already have an account?{' '}
        <Link href={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-bold text-brand-text hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
