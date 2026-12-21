'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormError, MobileInput, PasswordInput } from '@/features/auth/auth-fields';
import { useSession } from '@/hooks/use-session';
import { authPost, errorMessage } from '@/lib/api';
import { safeNextPath } from '@/lib/constants';
import { firstName } from '@/lib/format';
import type { UserProfile } from '@/lib/types';
import { loginSchema, type LoginInput } from '@/lib/validation';

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get('next'));
  const { signedIn } = useSession();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<LoginInput, unknown, { mobileNumber: string; password: string }>({ resolver: zodResolver(loginSchema), defaultValues: { mobileNumber: '', password: '' } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const { user } = await authPost<{ user: UserProfile }>('login', values);
      signedIn(user);
      toast.success(`Welcome back, ${firstName(user.fullName)}`);
      router.replace(next);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold">Welcome back</h1>
      <p className="mt-1.5 text-sm text-foreground-muted">Log in to order genuine parts for your bikes.</p>
      <form onSubmit={submit} noValidate className="mt-8">
        <FormError message={error} />
        <div className="grid gap-4">
          <Field label="Mobile number" error={errors.mobileNumber?.message}>
            {(props) => <MobileInput {...props} {...form.register('mobileNumber')} autoFocus />}
          </Field>
          <Field label="Password" error={errors.password?.message}>
            {(props) => <PasswordInput {...props} {...form.register('password')} autoComplete="current-password" />}
          </Field>
        </div>
        <Button type="submit" size="lg" className="mt-6 w-full" loading={isSubmitting}>
          Log in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-foreground-muted">
        New to bikesparepart?{' '}
        <Link href={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-bold text-brand-text hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
