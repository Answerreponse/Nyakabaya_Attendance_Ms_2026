import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BarChart3, CalendarCheck, Users } from 'lucide-react';
import BrandLogo from '../components/layout/BrandLogo.jsx';
import Footer from '../components/layout/Footer.jsx';
import LanguageSelector from '../components/ui/LanguageSelector.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';

export function AuthLayout() {
  const { t } = useTranslation();

  const features = [
    { icon: Users, text: t('auth.feature1') },
    { icon: CalendarCheck, text: t('auth.feature2') },
    { icon: BarChart3, text: t('auth.feature3') },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="relative hidden w-[44%] flex-col overflow-hidden border-r border-brand-950 bg-brand-950 text-white lg:flex xl:w-[38%]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.5]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 14px)',
          }}
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-brand-800/40 to-transparent" aria-hidden="true" />

        <div className="relative flex h-24 shrink-0 items-center border-b border-white/10 px-10 xl:px-14">
          <BrandLogo onDark />
        </div>

        <div className="relative flex flex-1 items-center px-10 xl:px-14">
          <div className="w-full max-w-md">
            <div className="mb-7 h-px w-10 bg-accent-400" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent-300">
              {t('app.familyName')}
            </p>
            <h1 className="mt-4 text-[2rem] font-semibold leading-[1.15] tracking-tight xl:text-[2.35rem]">
              {t('app.name')}
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-brand-100/75">{t('auth.brandTagline')}</p>

            <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.text} className="flex items-center gap-3 py-3.5 text-[13px] text-brand-50/90">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.06]">
                      <Icon className="h-4 w-4 text-accent-300" />
                    </span>
                    {feature.text}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="relative h-16 shrink-0 border-t border-white/10" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col bg-slate-50/70 dark:bg-slate-950">
        <div className="flex h-24 shrink-0 items-center justify-between border-b border-slate-200/80 px-5 sm:px-10 dark:border-slate-800">
          <div className="lg:hidden">
            <BrandLogo />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <LanguageSelector compact />
            <ThemeToggle compact />
          </div>
        </div>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[420px]">
            <Outlet />
          </div>
        </main>

        <Footer compact />
      </div>
    </div>
  );
}

export default AuthLayout;
