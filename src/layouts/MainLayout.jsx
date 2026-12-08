import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AcademicCapIcon,
  ArchiveBoxIcon,
  BookOpenIcon,
  ChartBarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  DocumentDuplicateIcon,
  DocumentTextIcon,
  HomeIcon,
  LogoutIcon,
  UploadCloudIcon,
  UsersIcon,
} from '../components/common/Icons';
import { ENV } from '../config/env';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { to: '/assign-scripts', label: 'Assign Answer Scripts', icon: ClipboardCheckIcon },
  { to: '/courses', label: 'Course Management', icon: BookOpenIcon },
  { to: '/question-papers', label: 'Question Paper & Answer Key Management', icon: DocumentTextIcon },
  { to: '/packets', label: 'Packet Management', icon: ArchiveBoxIcon },
  { to: '/templates', label: 'Template Management', icon: DocumentDuplicateIcon },
  { to: '/upload-scripts', label: 'Upload Answer Scripts', icon: UploadCloudIcon },
  { to: '/staff', label: 'Staff Management', icon: UsersIcon },
  { to: '/reports', label: 'Reports', icon: ChartBarIcon },
  { to: '/students', label: 'Student Management', icon: AcademicCapIcon },
];

const EXAMINER_NAV = [
  { to: '/examiner/scripts', label: 'My Assigned Scripts', icon: DocumentTextIcon },
  { to: '/examiner/question-papers', label: 'Question Papers & Answer Keys', icon: BookOpenIcon },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN' || user?.is_superuser;
  const navItems = isAdmin ? ADMIN_NAV : EXAMINER_NAV;
  const activeItem = navItems.find((item) => location.pathname.startsWith(item.to));

  const renderSidebar = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-white">
        <div>
          {/* Top Brand + Collapse Button */}
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-3.5">
            <div className={`flex items-center gap-3 overflow-hidden ${isCompact ? 'mx-auto' : ''}`}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-xs font-bold tracking-tight text-white shadow-xs">
                DVS
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold tracking-tight text-slate-900">
                    {ENV.APP_NAME}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    {isAdmin ? 'Admin Console' : 'Examiner Portal'}
                  </p>
                </div>
              )}
            </div>

            {!isMobile && !isCompact && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Collapse sidebar"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Collapse sidebar"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          {!isMobile && isCompact && (
            <div className="flex justify-center border-b border-slate-100 py-2">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                title="Expand sidebar"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Expand sidebar"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Navigation Items */}
          <nav className="space-y-1 px-2.5 py-4">
            {!isCompact && (
              <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {isAdmin ? 'Workspace' : 'Evaluation'}
              </p>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={isCompact ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      isCompact ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-teal-50/90 font-semibold text-[#0F766E] ring-1 ring-teal-200/80'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && !isCompact && (
                        <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#0F766E]" />
                      )}
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                          isActive ? 'text-[#0F766E]' : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      />
                      {!isCompact && <span className="leading-snug">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Sign Out */}
        <div className="border-t border-slate-100 p-3">
          {isCompact ? (
            <button
              type="button"
              onClick={logout}
              title={`Sign Out (${user?.username})`}
              className="flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              aria-label="Sign Out"
            >
              <LogoutIcon className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-xl border border-[#E5EAE8] bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-[#0F766E] uppercase">
                    {(user?.staff_name || user?.username || 'U').slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {user?.staff_name || user?.username}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      @{user?.username}
                      {user?.department_code ? ` • ${user.department_code}` : ''}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800 uppercase">
                  {user?.role}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogoutIcon className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFB] text-slate-900 lg:flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E5EAE8] bg-white transition-[width] duration-200 ease-in-out lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-[#E5EAE8] bg-white shadow-xl">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[#E5EAE8] bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-400">DVS</span>
                <span className="text-slate-300">/</span>
                <span className="font-semibold text-slate-900">
                  {activeItem?.label || 'Workspace'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden rounded-full border border-teal-200 bg-teal-50/70 px-3 py-1 text-xs font-medium text-[#0F766E] sm:inline-flex">
                {isAdmin ? 'Examination Control Center' : 'Examiner Workspace'}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
