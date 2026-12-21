'use client';

import { CircleHalf, Moon, Motorcycle, Sun } from '@phosphor-icons/react/ssr';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Card, IconTile } from '@/components/ui/feedback';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { APP_NAME, TAGLINE } from '@/lib/constants';
import { cn } from '@/lib/utils';

const OPTIONS: { value: 'system' | 'light' | 'dark'; icon: IconComponent; title: string; subtitle: string }[] = [
  { value: 'system', icon: CircleHalf, title: 'System default', subtitle: 'Match your device’s light or dark setting' },
  { value: 'light', icon: Sun, title: 'Light', subtitle: 'Light grey background' },
  { value: 'dark', icon: Moon, title: 'Dark', subtitle: 'Easier on the eyes at night' },
];

const noop = () => () => {};

/** Preferences stored in this browser only. */
export function SettingsView() {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const current = mounted ? (theme ?? 'system') : null;

  return (
    <PageContainer className="max-w-3xl">
      <PageTitle title="Settings" />
      <h2 className="eyebrow mb-2 text-foreground-muted">Appearance</h2>
      <Card className="p-2 sm:p-2">
        <fieldset className="grid gap-1">
          <legend className="sr-only">Theme</legend>
          {OPTIONS.map((option) => (
            <label key={option.value} className={cn('flex cursor-pointer items-center gap-3 rounded-xl p-3 transition hover:bg-muted', current === option.value && 'bg-brand-tint hover:bg-brand-tint')}>
              <AppIcon icon={option.icon} className="size-6 text-brand-text" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{option.title}</span>
                <span className="block text-xs text-foreground-muted">{option.subtitle}</span>
              </span>
              <input type="radio" name="theme" value={option.value} checked={current === option.value} onChange={() => setTheme(option.value)} className="size-4 accent-brand" />
            </label>
          ))}
        </fieldset>
      </Card>

      <h2 className="eyebrow mt-8 mb-2 text-foreground-muted">About</h2>
      <Card className="flex items-center gap-3">
        <IconTile icon={Motorcycle} />
        <div>
          <p className="font-bold">{APP_NAME}</p>
          <p className="text-sm text-foreground-muted">{TAGLINE}</p>
        </div>
      </Card>
    </PageContainer>
  );
}
