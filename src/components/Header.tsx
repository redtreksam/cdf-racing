import { CalendarDays, FolderOpen, LayoutDashboard, LogOut, ShieldCheck, UserCog, UsersRound, Users } from 'lucide-react';

export type ActiveTab = 'races' | 'team' | 'staff' | 'documents' | 'users' | 'admin';

type Props = {
  totalRaces: number;
  totalTeamMembers: number;
  totalStaff: number;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onLogoClick: () => void;
  isAdmin: boolean;
  userEmail: string | null;
  onSignOut: () => void;
};

export default function Header({
  totalRaces,
  totalTeamMembers,
  totalStaff,
  activeTab,
  onTabChange,
  onLogoClick,
  isAdmin,
  userEmail,
  onSignOut,
}: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <button
          onClick={onLogoClick}
          className="flex items-center gap-2.5 transition-transform hover:scale-[1.02] active:scale-95"
        >
          <span className="flex h-10 w-[118px] items-center overflow-hidden rounded-lg bg-black px-2 py-1 shadow-sm shadow-primary-600/20">
            <img src="/CDF_logo.png" alt="Cycling Development Foundation" className="h-full w-full object-contain" />
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className="font-display text-base font-extrabold tracking-tight text-slate-900">
              CDF Race Hub
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Team Calendar
            </span>
          </span>
        </button>

        <nav className="order-3 flex w-full gap-1 rounded-xl bg-slate-100 p-1 sm:order-2 sm:w-auto" aria-label="Primary">
          <button
            onClick={() => onTabChange('races')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none ${
              activeTab === 'races' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Race Calendar
            <span className="text-xs text-slate-400">{totalRaces}</span>
          </button>
          <button
            onClick={() => onTabChange('team')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none ${
              activeTab === 'team' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UsersRound className="h-4 w-4" />
            Team List
            <span className="text-xs text-slate-400">{totalTeamMembers}</span>
          </button>
          <button
            onClick={() => onTabChange('staff')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none ${
              activeTab === 'staff' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UserCog className="h-4 w-4" />
            Staff
            <span className="text-xs text-slate-400">{totalStaff}</span>
          </button>
          <button
            onClick={() => onTabChange('documents')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none ${
              activeTab === 'documents' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <FolderOpen className="h-4 w-4" />
            Documents
          </button>
          {isAdmin && (
            <button
              onClick={() => onTabChange('admin')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none ${
                activeTab === 'admin' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Admin
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => onTabChange('users')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none ${
                activeTab === 'users' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Users className="h-4 w-4" />
              Users
            </button>
          )}
        </nav>

        <div className="order-2 flex items-center gap-2 sm:order-3">
          <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 lg:flex">
            <CalendarDays className="h-4 w-4 text-primary-600" />
            <span>{totalRaces} races this season</span>
          </div>
          {isAdmin && (
            <span className="hidden items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700 ring-1 ring-inset ring-primary-200 md:flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </span>
          )}
          <span className="hidden max-w-[180px] truncate text-sm font-medium text-slate-600 sm:block">
            {userEmail}
          </span>
          <button
            onClick={onSignOut}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
