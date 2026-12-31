import { useRef } from 'react';
import { Download, Menu, Upload } from 'lucide-react';
import type { ViewId } from '../types/skillscope';

interface TopBarProps {
  activeView: ViewId;
  onOpenMobileMenu: () => void;
  onUploadFile: (file: File) => void;
  onExportCsv: () => void;
  hasData: boolean;
}

const VIEW_LABELS: Record<ViewId, string> = {
  overview: 'Overview',
  'skill-gap': 'Skill Gap Analysis',
  matches: 'Career Matches',
  clusters: 'Role Clusters',
  explorer: 'Data Explorer',
  guide: 'Project Guide',
};

export function TopBar({
  activeView,
  onOpenMobileMenu,
  onUploadFile,
  onExportCsv,
  hasData,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E4E7EC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#475467] hover:text-[#101828] rounded-md whitespace-nowrap shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap"
        >
          <span className="text-[#667085] hidden sm:inline">SkillScope</span>
          <span className="text-[#D0D5DD] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-[#101828] truncate">
            {VIEW_LABELS[activeView]}
          </h1>
        </nav>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:bg-[#F6F7F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload CSV</span>
        </button>
        <button
          type="button"
          disabled={!hasData}
          onClick={onExportCsv}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>
    </header>
  );
}
