import React from 'react';
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  Upload,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';

interface AiInsightsViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  onRetryAnalysis: (record: AnalyzedDatasetRecord) => void;
  onNavigate: (section: NavSection) => void;
}

export const AiInsightsView: React.FC<AiInsightsViewProps> = ({
  activeRecord,
  onRetryAnalysis,
  onNavigate,
}) => {
  if (!activeRecord) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0F254A]">AI Insights</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Upload a dataset to have Gemini AI interpret what your data represents, discover business
          problems, and map target and independent variables.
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
          Analyzing "{activeRecord.profile.fileName}" with Gemini AI
        </h2>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Evaluating schema, summary statistics, correlations, and quality findings to synthesize
          tailored analytical objectives and preprocessing guidance...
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
            <h2 className="text-base font-semibold">AI Insights Unavailable</h2>
            <p className="text-xs text-red-600 mt-1">
              {activeRecord.aiError || 'Run Gemini AI analysis to generate dataset insights.'}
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
          <h1 className="text-2xl font-bold text-[#0F254A]">AI Dataset Insights</h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeRecord.profile.fileName} · {ai.datasetDomainSummary}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('algorithms')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Explore Algorithm Recommendations</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Dataset Understanding & Sufficiency */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#0F254A]">What This Dataset Represents</h2>
          <p className="text-sm text-slate-700 leading-relaxed">{ai.whatDatasetRepresents}</p>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Identified Business & Decision Problems
            </h3>
            <ul className="space-y-2 text-sm text-slate-700">
              {ai.identifiedBusinessProblems.map((prob, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-xs font-semibold text-[#6D28D9] mt-0.5">
                    0{i + 1}.
                  </span>
                  <span>{prob}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F254A]">Data Sufficiency Audit</h2>
            <span
              className={`text-xs font-semibold ${
                ai.dataSufficiencyAssessment.isSufficientForML ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {ai.dataSufficiencyAssessment.isSufficientForML ? 'ML Ready' : 'Limited Sample / Exploratory'}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {ai.dataSufficiencyAssessment.assessmentSummary}
          </p>

          {ai.dataSufficiencyAssessment.warnings.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-amber-700">Key Caveats</div>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {ai.dataSufficiencyAssessment.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {ai.dataSufficiencyAssessment.additionalDataSuggestions.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-[#0F254A]">Recommended Additional Data</div>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {ai.dataSufficiencyAssessment.additionalDataSuggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Discovered Analytical Objectives & Variable Mapping */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[#0F254A]">
          Discovered Analytical Objectives & Variable Roles
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ai.analyticalObjectives.map((obj) => (
            <div
              key={obj.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-[#6D28D9]">{obj.analyticalApproach}</span> ·{' '}
                  <span>{obj.feasibilityStatus}</span>
                </div>
                <h3 className="text-base font-bold text-[#0F254A]">{obj.objectiveTitle}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{obj.feasibilityNote}</p>

                <div className="grid grid-cols-1 gap-2 pt-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-500 font-medium">Target Variable: </span>
                    <span className="font-semibold text-[#0F254A]">{obj.targetVariable}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-500 font-medium">Input Variables: </span>
                    <span className="text-slate-800">{obj.relevantInputVariables.join(', ')}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Best Match: <strong className="text-[#0F254A]">{obj.bestAlgorithmName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('algorithms')}
                  className="text-[#6D28D9] font-semibold hover:underline cursor-pointer"
                >
                  Inspect Models
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* AI Preprocessing Recommendations */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F254A]">
              Recommended Data Preprocessing Pipeline
            </h2>
            <p className="text-xs text-slate-500">
              Tailored steps required prior to modeling (testable non-destructively in Data Profiling)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profiling')}
            className="text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Preview Cleaning Changes
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {ai.preprocessingRecommendations.map((step) => (
            <div key={step.stepOrder} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-[#0F254A]">
                    Step {step.stepOrder}
                  </span>{' '}
                  · <span>{step.category}</span> ·{' '}
                  <span
                    className={`font-semibold ${
                      step.priority === 'Critical'
                        ? 'text-red-700'
                        : step.priority === 'High'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {step.priority} Priority
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#0F254A]">{step.stepName}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{step.whyNecessary}</p>
                <p className="text-xs text-slate-700">
                  <span className="font-medium">Method:</span> {step.recommendedMethod}
                </p>
              </div>
              <div className="md:w-72 shrink-0 p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <div className="font-semibold text-[#0F254A]">Affected Columns</div>
                <div className="text-slate-600 break-words">
                  {step.affectedColumns.length > 0 ? step.affectedColumns.join(', ') : 'All relevant columns'}
                </div>
                <div className="text-slate-500 pt-1">{step.previewEffect}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Visualizations */}
      {ai.recommendedVisualizations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0F254A]">
            AI-Recommended Analytical Charts
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ai.recommendedVisualizations.map((viz, idx) => (
              <div key={idx} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-[#0F254A]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                  <span>{viz.title}</span>
                </div>
                <div className="text-slate-500 capitalize">
                  {viz.chartType} chart
                  {viz.xColumn ? ` · X: ${viz.xColumn}` : ''}
                  {viz.yColumn ? ` · Y: ${viz.yColumn}` : ''}
                </div>
                <p className="text-slate-600 leading-relaxed">{viz.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
