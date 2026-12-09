import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Upload, ArrowRight } from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';

interface BusinessRecommendationsViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  onRetryAnalysis: (record: AnalyzedDatasetRecord) => void;
  onNavigate: (section: NavSection) => void;
}

export const BusinessRecommendationsView: React.FC<BusinessRecommendationsViewProps> = ({
  activeRecord,
  onRetryAnalysis,
  onNavigate,
}) => {
  if (!activeRecord) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0F254A]">Business Recommendations</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Upload a dataset to translate analytical findings into actionable management decisions,
          financial outcomes, and strategic limitations.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F254A] text-white text-sm font-semibold hover:bg-[#1E3A8A] cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Dataset</span>
        </button>
      </div>
    );
  }

  if (activeRecord.aiStatus === 'analyzing') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#6D28D9] mx-auto" />
        <h2 className="text-lg font-semibold text-[#0F254A]">
          Synthesizing Business Strategy for "{activeRecord.profile.fileName}"
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Connecting analytical models to concrete financial, operational, and management actions...
        </p>
      </div>
    );
  }

  if (activeRecord.aiStatus === 'error' || !activeRecord.aiAnalysis) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
        <div className="flex items-start gap-3 text-red-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold">Business Insights Unavailable</h2>
            <p className="text-xs text-red-600 mt-1">
              {activeRecord.aiError || 'Run Gemini AI analysis to generate business recommendations.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onRetryAnalysis(activeRecord)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Run Gemini AI Analysis</span>
        </button>
      </div>
    );
  }

  const ai = activeRecord.aiAnalysis;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F254A]">Business Insights & Recommendations</h1>
          <p className="text-sm text-slate-600 mt-1">
            Strategic decisions, observed facts vs. projected outcomes, and operational impact for{' '}
            <span className="font-semibold text-[#0F254A]">{activeRecord.profile.fileName}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Generate Full Report</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Executive Recommendations */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F254A]">
          Executive Action Priorities
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ai.executiveRecommendations.map((rec, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-800"
            >
              <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{rec}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Per-Objective Business Deep Dive */}
      <section className="space-y-6">
        {ai.analyticalObjectives.map((obj, idx) => {
          const ins = obj.businessInsight;
          return (
            <div
              key={obj.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div className="pb-4 border-b border-slate-100">
                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-[#6D28D9]">Objective 0{idx + 1}</span> ·{' '}
                  <span>{obj.analyticalApproach}</span> · Recommended Model:{' '}
                  <strong className="text-[#0F254A]">{obj.bestAlgorithmName}</strong>
                </div>
                <h2 className="text-lg font-bold text-[#0F254A] mt-1">{obj.objectiveTitle}</h2>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  <strong className="text-[#0F254A]">Business Problem:</strong> {ins.businessProblem}
                </p>
              </div>

              {/* Explicit Distinction: Observed Data Facts vs Potential Model Outcomes */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-emerald-50/50 border border-emerald-200/80 space-y-2">
                  <div className="text-xs font-bold text-emerald-900">
                    Actual Observations from Uploaded Data
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    Verified directly from profiling statistics and schema:
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-800 list-disc pl-4">
                    {ins.actualDataObservations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-purple-50/50 border border-purple-200/80 space-y-2">
                  <div className="text-xs font-bold text-[#0F254A]">
                    Potential Outcomes (Require Model Execution & Testing)
                  </div>
                  <p className="text-[11px] text-[#6D28D9]">
                    Expected insights after cleaning, training, and validating {obj.bestAlgorithmName}:
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-800 list-disc pl-4">
                    {ins.potentialModelOutcomes.map((out, i) => (
                      <li key={i}>{out}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="font-semibold text-[#0F254A]">Patterns to Discover</div>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {ins.patternsToDiscover.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="font-semibold text-[#0F254A]">Management Decisions</div>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {ins.managementDecisions.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="font-semibold text-[#0F254A]">Financial / Operational Benefits</div>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {ins.potentialFinancialOrOperationalBenefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {ins.limitations.length > 0 && (
                <div className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <span className="font-semibold text-slate-700">Key Limitations: </span>
                  {ins.limitations.join(' · ')}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
