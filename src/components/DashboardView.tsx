import React from 'react';
import {
  Upload,
  ArrowRight,
  AlertCircle,
  Loader2,
  Cpu,
  TableProperties,
  Sigma,
  Briefcase,
  FileText,
  RefreshCw,
} from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';

interface DashboardViewProps {
  datasets: AnalyzedDatasetRecord[];
  activeRecord: AnalyzedDatasetRecord | null;
  onNavigate: (section: NavSection) => void;
  onRetryAnalysis: (record: AnalyzedDatasetRecord) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  datasets,
  activeRecord,
  onNavigate,
  onRetryAnalysis,
}) => {
  const totalDatasets = datasets.length;
  const profile = activeRecord?.profile ?? null;
  const aiAnalysis = activeRecord?.aiAnalysis ?? null;

  const totalRecommendations = aiAnalysis
    ? aiAnalysis.analyticalObjectives.reduce((acc, obj) => acc + obj.algorithms.length, 0) +
      aiAnalysis.statisticalTechniques.length +
      aiAnalysis.executiveRecommendations.length
    : 0;

  const kpis = [
    {
      label: 'Total Datasets Analysed',
      value: String(totalDatasets),
      subtext: totalDatasets === 0 ? 'Awaiting first upload' : 'Across current session',
    },
    {
      label: 'Number of Records',
      value: profile ? profile.rowCount.toLocaleString() : '0',
      subtext: profile ? `In ${profile.fileName}` : 'No active dataset',
    },
    {
      label: 'Number of Columns',
      value: profile ? String(profile.columnCount) : '0',
      subtext: profile
        ? `${profile.columns.filter((c) => c.inferredType === 'numerical').length} numerical · ${
            profile.columns.filter((c) => c.inferredType === 'categorical').length
          } categorical`
        : 'Schema not loaded',
    },
    {
      label: 'Data Quality Score',
      value: profile ? `${profile.quality.overallScore}/100` : '0/100',
      subtext: profile ? `${profile.quality.grade} · Rule-based audit` : 'Calculated after upload',
    },
    {
      label: 'Missing Values',
      value: profile ? profile.quality.totalMissingCells.toLocaleString() : '0',
      subtext: profile ? `${profile.quality.missingCellPercentage}% of total cells` : 'No data scanned',
    },
    {
      label: 'AI Recommendations',
      value: String(totalRecommendations),
      subtext: aiAnalysis
        ? `${aiAnalysis.analyticalObjectives.length} objectives · ${aiAnalysis.statisticalTechniques.length} statistical`
        : activeRecord?.aiStatus === 'analyzing'
          ? 'Generating recommendations...'
          : 'Run AI analysis to generate',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome / Hero Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-semibold text-[#6D28D9] tracking-wide">
              PocketPlan AI · Intelligent Data Analytics Advisor
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F254A] leading-tight">
              Turn your raw data into intelligent business decisions with AI.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Upload any CSV or Excel dataset to automatically profile data quality, uncover analytical
              objectives, receive dynamically selected machine learning and statistical recommendations,
              and export an executive decision report.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F254A] text-white text-sm font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Dataset</span>
            </button>
            {profile && (
              <button
                type="button"
                onClick={() => onNavigate('profiling')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Inspect Profiling</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 6 Required KPI Cards */}
      <section aria-label="Dataset summary metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2"
            >
              <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
              <span className="text-2xl font-bold text-[#0F254A] font-mono-tabular">
                {kpi.value}
              </span>
              <span className="text-xs text-slate-500 truncate">{kpi.subtext}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Empty State vs Active Dataset Workspace */}
      {!activeRecord ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="max-w-3xl space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-[#0F254A]">
                How PocketPlan AI Analyses Your Data
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                No dataset has been uploaded yet. All metrics above remain at zero until you upload a
                CSV or Excel file or load one of the three benchmark datasets on the Upload page.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-sm font-semibold text-[#0F254A]">
                  01. Upload CSV or Excel Workbook
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Drag and drop .csv, .xlsx, or .xls files with automatic sheet selection and
                  complete-row parsing.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-sm font-semibold text-[#0F254A]">
                  02. Complete-Dataset Quality Audit
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Detects missing cells, duplicates, mixed formatting, invalid types, and statistical
                  outliers via explainable rules.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-sm font-semibold text-[#0F254A]">
                  03. Dynamic Gemini AI Advisory
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Discovers domain objectives, ranks tailored ML algorithms and statistical tests, and
                  flags data limitations honestly.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-sm font-semibold text-[#0F254A]">
                  04. Business Insights & Executive Report
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Translates analytical models into financial and operational decisions and exports a
                  complete 10-section report.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          {/* AI Status / Domain Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            {activeRecord.aiStatus === 'analyzing' && (
              <div className="flex items-center gap-3 text-sm text-[#0F254A]">
                <Loader2 className="w-5 h-5 animate-spin text-[#6D28D9] shrink-0" />
                <div>
                  <div className="font-semibold">
                    Gemini AI is analyzing "{activeRecord.profile.fileName}"
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Evaluating {activeRecord.profile.rowCount.toLocaleString()} records across{' '}
                    {activeRecord.profile.columnCount} columns to discover objectives and select
                    optimal algorithms...
                  </div>
                </div>
              </div>
            )}

            {activeRecord.aiStatus === 'error' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 text-sm text-red-700">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Gemini AI Analysis Could Not Complete</div>
                    <p className="text-xs text-red-600 mt-0.5">{activeRecord.aiError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRetryAnalysis(activeRecord)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry AI Analysis</span>
                </button>
              </div>
            )}

            {activeRecord.aiStatus === 'completed' && aiAnalysis && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-xs font-medium text-[#6D28D9]">
                      Active Dataset Executive Summary
                    </div>
                    <h2 className="text-lg font-semibold text-[#0F254A] mt-0.5">
                      {aiAnalysis.datasetDomainSummary}
                    </h2>
                  </div>
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    Analysed {new Date(aiAnalysis.analyzedAt).toLocaleString()}
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {aiAnalysis.whatDatasetRepresents}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('profiling')}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-[#1E3A8A] hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F254A]">Data Profiling</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Quality & cleaning preview
                      </div>
                    </div>
                    <TableProperties className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('algorithms')}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-[#6D28D9] hover:bg-purple-50/40 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F254A]">Algorithms</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {aiAnalysis.analyticalObjectives.length} objectives ranked
                      </div>
                    </div>
                    <Cpu className="w-4 h-4 text-[#6D28D9] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('statistics')}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-[#1E3A8A] hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F254A]">Statistics</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {aiAnalysis.statisticalTechniques.length} methods · correlations
                      </div>
                    </div>
                    <Sigma className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('business')}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-[#1E3A8A] hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F254A]">Business Value</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Decisions & ROI cases
                      </div>
                    </div>
                    <Briefcase className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('reports')}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-[#1E3A8A] hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F254A]">Export Report</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        HTML / Markdown / PDF
                      </div>
                    </div>
                    <FileText className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  </button>
                </div>
              </div>
            )}

            {activeRecord.aiStatus === 'idle' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#0F254A]">
                    Dataset "{activeRecord.profile.fileName}" profiled and ready for AI advisory
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click Analyse with Gemini AI to generate tailored objectives, algorithms, and business insights.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRetryAnalysis(activeRecord)}
                  className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-purple-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Analyse with Gemini AI
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
