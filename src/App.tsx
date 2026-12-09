import React, { useCallback, useState } from 'react';
import { Menu, Upload } from 'lucide-react';
import type {
  AnalyzedDatasetRecord,
  DatasetProfile,
  GeminiAnalysisResult,
  NavSection,
} from './types/analytics';
import {
  buildCompactAnalysisPayload,
  parseCsvStringToProfile,
  parseUploadedFile,
  type ParsedWorkbookHandle,
} from './utils/dataProcessor';
import { SAMPLE_DATASETS } from './utils/sampleDatasets';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { UploadDatasetView } from './components/UploadDatasetView';
import { DataProfilingView } from './components/DataProfilingView';
import { AiInsightsView } from './components/AiInsightsView';
import { AlgorithmRecommendationsView } from './components/AlgorithmRecommendationsView';
import { StatisticalAnalysisView } from './components/StatisticalAnalysisView';
import { BusinessRecommendationsView } from './components/BusinessRecommendationsView';
import { ReportsView } from './components/ReportsView';

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  upload: 'Upload Dataset',
  profiling: 'Data Profiling',
  insights: 'AI Insights',
  algorithms: 'Algorithm Recommendations',
  statistics: 'Statistical Analysis',
  business: 'Business Recommendations',
  reports: 'Reports',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [datasets, setDatasets] = useState<AnalyzedDatasetRecord[]>([]);
  const [activeDatasetId, setActiveDatasetId] = useState<string | null>(null);
  const [activeWorkbook, setActiveWorkbook] = useState<ParsedWorkbookHandle | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeRecord = datasets.find((d) => d.id === activeDatasetId) ?? null;

  const runGeminiAnalysis = useCallback(async (recordId: string, profile: DatasetProfile) => {
    setDatasets((prev) =>
      prev.map((d) =>
        d.id === recordId ? { ...d, aiStatus: 'analyzing', aiError: undefined } : d
      )
    );

    try {
      const payload = buildCompactAnalysisPayload(profile);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        const msg =
          data?.details || data?.error || `Analysis request failed (${response.status}).`;
        throw new Error(msg);
      }

      const result = data as GeminiAnalysisResult;
      setDatasets((prev) =>
        prev.map((d) =>
          d.id === recordId
            ? { ...d, aiStatus: 'completed', aiAnalysis: result, aiError: undefined }
            : d
        )
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reach Gemini analysis endpoint.';
      setDatasets((prev) =>
        prev.map((d) =>
          d.id === recordId ? { ...d, aiStatus: 'error', aiError: message } : d
        )
      );
    }
  }, []);

  const registerAndAnalyzeProfile = useCallback(
    (profile: DatasetProfile) => {
      const newRecord: AnalyzedDatasetRecord = {
        id: profile.id,
        profile,
        aiAnalysis: null,
        aiStatus: 'analyzing',
      };
      setDatasets((prev) => [newRecord, ...prev]);
      setActiveDatasetId(newRecord.id);
      void runGeminiAnalysis(newRecord.id, profile);
    },
    [runGeminiAnalysis]
  );

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setIsParsing(true);
    try {
      const { profile, workbookHandle } = await parseUploadedFile(file);
      setActiveWorkbook(workbookHandle ?? null);
      registerAndAnalyzeProfile(profile);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to parse uploaded file.';
      setUploadError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const handleSelectSheet = (sheetName: string) => {
    if (!activeWorkbook) return;
    setUploadError(null);
    try {
      const sheetProfile = activeWorkbook.extractSheet(sheetName);
      registerAndAnalyzeProfile(sheetProfile);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Unable to read worksheet "${sheetName}".`;
      setUploadError(msg);
    }
  };

  const handleLoadSampleDataset = (sampleId: string) => {
    const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
    if (!sample) return;
    setUploadError(null);
    setActiveWorkbook(null);
    setIsParsing(true);
    try {
      const profile = parseCsvStringToProfile(sample.fileName, sample.csv);
      registerAndAnalyzeProfile(profile);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to parse sample dataset.';
      setUploadError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const handleRemoveDataset = (id: string) => {
    setDatasets((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (activeDatasetId === id) {
        setActiveDatasetId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  const handleRetryAnalysis = (record: AnalyzedDatasetRecord) => {
    void runGeminiAnalysis(record.id, record.profile);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        datasets={datasets}
        activeDatasetId={activeDatasetId}
        onSelectDataset={(id) => {
          setActiveDatasetId(id);
          setActiveWorkbook(null);
        }}
        onRemoveDataset={handleRemoveDataset}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="font-semibold text-[#0F254A] whitespace-nowrap shrink-0">
                PocketPlan AI
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-600 font-medium truncate">
                {SECTION_LABELS[activeSection]}
              </span>
              {activeRecord && (
                <>
                  <span className="text-slate-300 hidden sm:inline">/</span>
                  <span className="text-slate-500 truncate hidden sm:inline max-w-[220px]">
                    {activeRecord.profile.fileName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('upload')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Dataset</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-6xl mx-auto">
            {activeSection === 'dashboard' && (
              <DashboardView
                datasets={datasets}
                activeRecord={activeRecord}
                onNavigate={setActiveSection}
                onRetryAnalysis={handleRetryAnalysis}
              />
            )}
            {activeSection === 'upload' && (
              <UploadDatasetView
                activeRecord={activeRecord}
                activeWorkbook={activeWorkbook}
                isParsing={isParsing}
                uploadError={uploadError}
                onFileSelected={handleFileSelected}
                onSelectSheet={handleSelectSheet}
                onLoadSampleDataset={handleLoadSampleDataset}
                onRunAiAnalysis={handleRetryAnalysis}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'profiling' && (
              <DataProfilingView
                activeRecord={activeRecord}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'insights' && (
              <AiInsightsView
                activeRecord={activeRecord}
                onRetryAnalysis={handleRetryAnalysis}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'algorithms' && (
              <AlgorithmRecommendationsView
                activeRecord={activeRecord}
                onRetryAnalysis={handleRetryAnalysis}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'statistics' && (
              <StatisticalAnalysisView
                activeRecord={activeRecord}
                onRetryAnalysis={handleRetryAnalysis}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'business' && (
              <BusinessRecommendationsView
                activeRecord={activeRecord}
                onRetryAnalysis={handleRetryAnalysis}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'reports' && (
              <ReportsView
                activeRecord={activeRecord}
                onNavigate={setActiveSection}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
