import type { NextRequest } from 'next/server';
import { exchangeCredentials } from '@/lib/auth-route';

export function POST(request: NextRequest) {
  return exchangeCredentials(request, 'auth/signup');
}
