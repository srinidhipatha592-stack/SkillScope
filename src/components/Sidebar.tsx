import {
  LayoutDashboard,
  Target,
  Briefcase,
  Layers,
  Table2,
  BookOpen,
  X,
} from 'lucide-react';
import type { DataQualityReport, ViewId } from '../types/skillscope';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  quality: DataQualityReport | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: ViewId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'skill-gap', label: 'Skill Gap Analysis', icon: Target },
  { id: 'matches', label: 'Career Matches', icon: Briefcase },
  { id: 'clusters', label: 'Role Clusters', icon: Layers },
  { id: 'explorer', label: 'Data Explorer', icon: Table2 },
  { id: 'guide', label: 'Project Guide', icon: BookOpen },
];

export function Sidebar({
  activeView,
  onSelectView,
  quality,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: ViewId) => {
    onSelectView(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#E4E7EC]">
      <div>
        <div className="flex h-16 items-center justify-between px-6 border-b border-[#E4E7EC]">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0F766E] text-white font-semibold text-sm">
              S
            </span>
            <span className="text-[17px] font-semibold tracking-tight text-[#101828]">
              SkillScope
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-[#667085] hover:text-[#101828] rounded-md"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#F0FDFA] text-[#0F766E]'
                    : 'text-[#475467] hover:bg-[#F6F7F9] hover:text-[#101828]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#0F766E]' : 'text-[#667085]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="px-6 py-5 border-t border-[#E4E7EC]">
        <p className="text-xs font-medium text-[#667085] mb-1.5">Active Dataset</p>
        {quality ? (
          <div className="space-y-1">
            <p
              className="text-xs font-medium text-[#101828] truncate"
              title={quality.fileName}
            >
              {quality.fileName}
            </p>
            <p className="text-xs text-[#667085] font-mono tabular-nums">
              {quality.cleanedRowCount.toLocaleString()} rows ·{' '}
              {quality.skillTaggedCount.toLocaleString()} tagged
            </p>
            {quality.dateMin && (
              <p className="text-xs text-[#667085] font-mono tabular-nums">
                {quality.dateMin}
                {quality.dateMax && quality.dateMax !== quality.dateMin
                  ? ` to ${quality.dateMax}`
                  : ''}
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#667085]">Loading dataset…</p>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#101828]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
