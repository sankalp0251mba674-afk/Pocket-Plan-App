import React from 'react';
import {
  LayoutDashboard,
  Upload,
  TableProperties,
  Lightbulb,
  Cpu,
  Sigma,
  Briefcase,
  FileText,
  X,
  Database,
  Trash2,
} from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  datasets: AnalyzedDatasetRecord[];
  activeDatasetId: string | null;
  onSelectDataset: (id: string) => void;
  onRemoveDataset: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: Upload },
  { id: 'profiling', label: 'Data Profiling', icon: TableProperties },
  { id: 'insights', label: 'AI Insights', icon: Lightbulb },
  { id: 'algorithms', label: 'Algorithm Recommendations', icon: Cpu },
  { id: 'statistics', label: 'Statistical Analysis', icon: Sigma },
  { id: 'business', label: 'Business Recommendations', icon: Briefcase },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  datasets,
  activeDatasetId,
  onSelectDataset,
  onRemoveDataset,
  mobileOpen,
  onCloseMobile,
}) => {
  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64 select-none">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectSection('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-[#0F254A] text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
            P
          </span>
          <span className="font-display font-bold text-base tracking-tight text-[#0F254A] whitespace-nowrap">
            PocketPlan AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                isActive
                  ? 'bg-[#0F254A] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-purple-300' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {datasets.length > 0 && (
        <div className="border-t border-slate-200 px-3 py-3 max-h-56 overflow-y-auto">
          <div className="px-2 mb-2 text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>Session Datasets</span>
            <span className="font-mono-tabular">{datasets.length}</span>
          </div>
          <div className="space-y-1">
            {datasets.map((ds) => {
              const selected = ds.id === activeDatasetId;
              return (
                <div
                  key={ds.id}
                  className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-xs transition-colors ${
                    selected
                      ? 'bg-purple-50 text-[#0F254A] font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDataset(ds.id);
                      onCloseMobile();
                    }}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    title={ds.profile.fileName}
                  >
                    <Database className="w-3.5 h-3.5 shrink-0 text-[#6D28D9]" />
                    <span className="truncate">{ds.profile.fileName}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveDataset(ds.id)}
                    aria-label={`Remove ${ds.profile.fileName}`}
                    className="p-1 text-slate-400 hover:text-red-600 rounded opacity-70 group-hover:opacity-100 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500 leading-relaxed">
        Local browser profiling · Only schema, statistics & sample rows are sent to Gemini AI.
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
