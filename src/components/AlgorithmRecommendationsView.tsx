import React, { useEffect, useState } from 'react';
import { Award, AlertCircle, Loader2, RefreshCw, Upload, Info } from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';

interface AlgorithmRecommendationsViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  onRetryAnalysis: (record: AnalyzedDatasetRecord) => void;
  onNavigate: (section: NavSection) => void;
}

export const AlgorithmRecommendationsView: React.FC<AlgorithmRecommendationsViewProps> = ({
  activeRecord,
  onRetryAnalysis,
  onNavigate,
}) => {
  const objectives = activeRecord?.aiAnalysis?.analyticalObjectives ?? [];
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string>('');

  useEffect(() => {
    if (objectives.length > 0 && !objectives.some((o) => o.id === selectedObjectiveId)) {
      setSelectedObjectiveId(objectives[0].id);
    }
  }, [objectives, selectedObjectiveId]);

  if (!activeRecord) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0F254A]">Algorithm Recommendations</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Upload a dataset to receive dynamically ranked machine learning and statistical model
          recommendations tailored to your data structure and objectives.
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
          Selecting Optimal Algorithms for "{activeRecord.profile.fileName}"
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Gemini AI is ranking analytical approaches and candidate models based on your dataset&apos;s
          sample size, feature types, and discovered objectives.
        </p>
      </div>
    );
  }

  if (activeRecord.aiStatus === 'error' || !activeRecord.aiAnalysis || objectives.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
        <div className="flex items-start gap-3 text-red-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold">Algorithm Recommendations Unavailable</h2>
            <p className="text-xs text-red-600 mt-1">
              {activeRecord.aiError || 'Run Gemini AI analysis to generate algorithm recommendations.'}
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

  const activeObj = objectives.find((o) => o.id === selectedObjectiveId) ?? objectives[0];
  const sortedAlgorithms = [...activeObj.algorithms].sort((a, b) => a.rank - b.rank);
  const bestAlgorithm =
    sortedAlgorithms.find((a) => a.isBestForObjective) ?? sortedAlgorithms[0] ?? null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0F254A]">Algorithm Recommendations</h1>
        <p className="text-sm text-slate-600 mt-1">
          Dynamically selected models for <span className="font-semibold text-[#0F254A]">{activeRecord.profile.fileName}</span>.
          Select an analytical objective below to inspect ranked candidates.
        </p>
      </div>

      {/* Methodology Advisory Note */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
        <span>
          Suitability scores reflect qualitative methodological alignment with your dataset&apos;s
          size, feature types, and quality—they are not experimentally measured predictive accuracy.
          Actual accuracy must be verified through model training and cross-validation.
        </span>
      </div>

      {/* Interactive Objective Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl">
        {objectives.map((obj, idx) => {
          const isSelected = obj.id === activeObj.id;
          return (
            <button
              key={obj.id}
              type="button"
              onClick={() => setSelectedObjectiveId(obj.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer ${
                isSelected
                  ? 'bg-white text-[#0F254A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              0{idx + 1}. {obj.objectiveTitle}
            </button>
          );
        })}
      </div>

      {/* Active Objective Header & Best Algorithm Highlight */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-xs font-medium text-[#6D28D9]">
              {activeObj.analyticalApproach} · {activeObj.feasibilityStatus}
            </div>
            <h2 className="text-xl font-bold text-[#0F254A]">{activeObj.objectiveTitle}</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{activeObj.feasibilityNote}</p>
          </div>
          <div className="text-xs space-y-1 shrink-0 bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 lg:w-72">
            <div>
              <span className="text-slate-500">Target Variable: </span>
              <span className="font-semibold text-[#0F254A]">{activeObj.targetVariable}</span>
            </div>
            <div>
              <span className="text-slate-500">Input Variables: </span>
              <span className="text-slate-800">{activeObj.relevantInputVariables.join(', ')}</span>
            </div>
          </div>
        </div>

        {/* Best-Suited Algorithm Spotlight */}
        {bestAlgorithm && (
          <div className="p-5 rounded-xl bg-[#0F254A] text-white space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-200">
                <Award className="w-4 h-4 text-purple-300 shrink-0" />
                <span>Best-Suited Algorithm for This Objective</span>
              </div>
              <div className="text-xs font-mono-tabular text-slate-200">
                Rank #1 · {bestAlgorithm.suitabilityLevel} · Advisory Fit {bestAlgorithm.suitabilityScore}/100
              </div>
            </div>
            <h3 className="text-lg font-bold text-white">{bestAlgorithm.algorithmName}</h3>
            <p className="text-sm text-slate-200 leading-relaxed">{bestAlgorithm.whyRecommended}</p>
            <div className="text-xs text-purple-100 pt-1">
              <span className="font-semibold">Expected Business Outcome: </span>
              {bestAlgorithm.expectedBusinessOutcome}
            </div>
          </div>
        )}
      </section>

      {/* Ranked Algorithm Breakdown Cards */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-[#0F254A]">
          All Ranked Candidates ({sortedAlgorithms.length})
        </h3>
        <div className="space-y-5">
          {sortedAlgorithms.map((alg) => (
            <div
              key={`${activeObj.id}_${alg.rank}_${alg.algorithmName}`}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-[#0F254A]">
                      Rank #{alg.rank}
                    </span>{' '}
                    · <span>{alg.approachCategory}</span> ·{' '}
                    <span className="font-semibold text-[#6D28D9]">{alg.suitabilityLevel}</span>
                    {alg.isBestForObjective ? ' · Top Recommendation' : ''}
                  </div>
                  <h4 className="text-lg font-bold text-[#0F254A]">{alg.algorithmName}</h4>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-[11px] text-slate-500">Advisory Fit Index</div>
                    <div className="text-base font-bold font-mono-tabular text-[#0F254A]">
                      {alg.suitabilityScore}/100
                    </div>
                  </div>
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#6D28D9] rounded-full"
                      style={{ width: `${Math.min(100, Math.max(5, alg.suitabilityScore))}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                <div className="space-y-3">
                  <div>
                    <div className="font-semibold text-[#0F254A] mb-1">Why Recommended</div>
                    <p className="text-slate-700 leading-relaxed">{alg.whyRecommended}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#0F254A] mb-1">
                      Required Input & Target Variables
                    </div>
                    <p className="text-slate-700">
                      <span className="font-medium">Inputs:</span>{' '}
                      {alg.requiredInputVariables.join(', ')}
                    </p>
                    <p className="text-slate-700 mt-0.5">
                      <span className="font-medium">Target:</span> {alg.targetVariable}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#0F254A] mb-1">Expected Business Outcome</div>
                    <p className="text-slate-700 leading-relaxed">{alg.expectedBusinessOutcome}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="font-semibold text-emerald-800">Advantages</div>
                    <ul className="space-y-1 text-slate-700 list-disc pl-4">
                      {alg.advantages.map((adv, idx) => (
                        <li key={idx}>{adv}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="font-semibold text-amber-800">Disadvantages</div>
                    <ul className="space-y-1 text-slate-700 list-disc pl-4">
                      {alg.disadvantages.map((dis, idx) => (
                        <li key={idx}>{dis}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="font-semibold text-[#0F254A]">Data Preparation</div>
                    <ul className="space-y-1 text-slate-700 list-disc pl-4">
                      {alg.dataPreparationRequirements.map((prep, idx) => (
                        <li key={idx}>{prep}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="font-semibold text-slate-700">Limitations</div>
                    <ul className="space-y-1 text-slate-700 list-disc pl-4">
                      {alg.limitations.map((lim, idx) => (
                        <li key={idx}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
