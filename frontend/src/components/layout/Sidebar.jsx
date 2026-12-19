import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  CalendarCheck,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { classNames } from '../../utils/format.js';
import BrandLogo from './BrandLogo.jsx';

const MAIN_NAV = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/members', labelKey: 'nav.members', icon: Users, permission: 'members.view' },
  { to: '/attendance', labelKey: 'nav.attendance', icon: CalendarCheck, permission: 'attendance.view' },
  { to: '/fines', labelKey: 'nav.fines', icon: Wallet, permission: 'fines.view' },
  { to: '/reports', labelKey: 'nav.reports', icon: BarChart3, permission: 'reports.view' },
];

const ADMIN_NAV = [
  { to: '/users', labelKey: 'nav.users', icon: UserCog, permission: 'users.manage' },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, permission: 'settings.view' },
];

function NavItem({ item, collapsed, onNavigate }) {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  if (item.permission && !hasPermission(item.permission)) return null;
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? t(item.labelKey) : undefined}
      className={({ isActive }) =>
        classNames(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
          collapsed && 'justify-center px-2',
          isActive
            ? 'bg-brand-700 text-white shadow-soft dark:bg-brand-600'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
        )
      }
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed ? <span className="truncate">{t(item.labelKey)}</span> : null}
    </NavLink>
  );
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  const showAdmin = ADMIN_NAV.some((item) => !item.permission || hasPermission(item.permission));
  const isCollapsed = collapsed && !mobileOpen;

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={classNames(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 dark:border-slate-800 dark:bg-slate-900',
          isCollapsed ? 'w-24' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div
          className={classNames(
            'flex h-28 shrink-0 items-center border-b border-slate-100 dark:border-slate-800',
            isCollapsed ? 'justify-center px-0' : 'justify-between px-5'
          )}
        >
          <BrandLogo collapsed={isCollapsed} />
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 lg:hidden"
            aria-label={t('nav.closeMenu')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {!isCollapsed ? (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {t('nav.mainMenu')}
            </p>
          ) : null}
          {MAIN_NAV.map((item) => (
            <NavItem
              key={item.to}
              item={item}
              collapsed={isCollapsed}
              onNavigate={onCloseMobile}
            />
          ))}

          {showAdmin ? (
            <>
              {!isCollapsed ? (
                <p className="px-3 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {t('nav.administration')}
                </p>
              ) : (
                <div className="mx-auto my-3 h-px w-8 bg-slate-200 dark:bg-slate-700" />
              )}
              {ADMIN_NAV.map((item) => (
                <NavItem
                  key={item.to}
                  item={item}
                  collapsed={isCollapsed}
                  onNavigate={onCloseMobile}
                />
              ))}
            </>
          ) : null}
        </nav>

        <div className="border-t border-slate-100 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onToggleCollapse}
            className={classNames(
              'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200',
              isCollapsed && 'justify-center px-2'
            )}
            title={isCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
            {!isCollapsed ? <span>{t('nav.collapseSidebar')}</span> : null}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
