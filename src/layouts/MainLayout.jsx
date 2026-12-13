import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AcademicCapIcon,
  ArchiveBoxIcon,
  BookOpenIcon,
  BrandSignalIcon,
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
  { to: '/guidelines', label: 'Guidelines', icon: BookOpenIcon },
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
  const displayName = user?.staff_name || user?.username || 'User';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'U';

  const renderSidebar = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-white">
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Top Brand + Collapse Button */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#EAECEF] px-4">
            <div className={`flex items-center gap-3 overflow-hidden ${isCompact ? 'mx-auto' : ''}`}>
              <div className="dvs-brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_6px_14px_-3px_rgba(62,56,245,0.45)]">
                <BrandSignalIcon className="h-5 w-5" />
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold tracking-tight text-[#12131A]">
                    {ENV.APP_NAME}
                  </p>
                  <p className="text-[11px] font-medium text-[#646A7B]">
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
                className="rounded-lg p-1.5 text-[#7A8194] transition hover:bg-[#F4F5FA] hover:text-[#12131A]"
                aria-label="Collapse sidebar"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          {!isMobile && isCompact && (
            <div className="flex justify-center border-b border-[#EAECEF] py-2">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                title="Expand sidebar"
                className="rounded-lg p-1.5 text-[#7A8194] transition hover:bg-[#F4F5FA] hover:text-[#12131A]"
                aria-label="Expand sidebar"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Navigation Items */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {!isCompact && (
              <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider text-[#9298AA] uppercase">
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
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-150 ${
                      isCompact ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-[#EEF2FF] font-semibold text-[#3E38F5]'
                        : 'font-medium text-[#5E6472] hover:bg-[#F6F7FB] hover:text-[#12131A]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                          isActive ? 'text-[#3E38F5]' : 'text-[#7A8194] group-hover:text-[#12131A]'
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
        <div className="shrink-0 border-t border-[#EAECEF] bg-[#FAFBFD] p-3">
          {isCompact ? (
            <button
              type="button"
              onClick={logout}
              title={`Sign Out (${user?.username})`}
              className="dvs-btn-secondary flex h-10 w-full items-center justify-center rounded-full text-[#5E6472] hover:border-[#FECDD3] hover:bg-[#FFF1F2] hover:text-[#E11D48]"
              aria-label="Sign Out"
            >
              <LogoutIcon className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-2xl border border-[#EAECEF] bg-white p-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="dvs-brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white uppercase">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#12131A]">{displayName}</p>
                    <p className="truncate text-[11px] text-[#646A7B]">
                      @{user?.username}
                      {user?.department_code ? ` • ${user.department_code}` : ''}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#3E38F5] uppercase">
                  {user?.role}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="dvs-btn-secondary mt-2.5 flex w-full items-center justify-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold"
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
    <div className="min-h-screen bg-[#F5F6FB] text-[#12131A] lg:flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#EAECEF] bg-white transition-[width] duration-200 ease-in-out lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F111A]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-[#EAECEF] bg-white shadow-2xl">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="dvs-btn-secondary rounded-xl p-2 lg:hidden"
                aria-label="Open navigation menu"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-[#EAECEF] bg-[#F5F6FB] px-3.5 py-1.5 text-xs sm:text-sm">
                <span className="font-medium text-[#646A7B]">DVS</span>
                <span className="text-[#CBD1E0]">/</span>
                <span className="truncate font-semibold text-[#12131A]">
                  {activeItem?.label || 'Workspace'}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#3E38F5] md:inline-flex">
                {isAdmin ? 'Examination Control Center' : 'Examiner Workspace'}
              </span>

              <div className="flex items-center gap-2.5 rounded-full border border-[#EAECEF] bg-[#FAFBFD] py-1 pr-3 pl-1.5">
                <div className="dvs-brand-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white uppercase">
                  {initials}
                </div>
                <div className="hidden leading-tight sm:block">
                  <p className="max-w-[140px] truncate text-xs font-semibold text-[#12131A]">
                    {displayName}
                  </p>
                  <p className="text-[10px] font-medium text-[#646A7B]">
                    {isAdmin ? 'Administrator' : 'Examiner'}
                  </p>
                </div>
              </div>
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
