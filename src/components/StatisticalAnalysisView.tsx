import React from 'react';
import { AlertCircle, Loader2, RefreshCw, Upload } from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';

interface StatisticalAnalysisViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  onRetryAnalysis: (record: AnalyzedDatasetRecord) => void;
  onNavigate: (section: NavSection) => void;
}

export const StatisticalAnalysisView: React.FC<StatisticalAnalysisViewProps> = ({
  activeRecord,
  onRetryAnalysis,
  onNavigate,
}) => {
  if (!activeRecord) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0F254A]">Statistical Analysis</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Upload a dataset to review calculated descriptive statistics, pairwise correlations, and
          AI-recommended statistical hypothesis tests.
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

  const profile = activeRecord.profile;
  const numericCols = profile.columns.filter((c) => c.inferredType === 'numerical');
  const aiStats = activeRecord.aiAnalysis?.statisticalTechniques ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0F254A]">Statistical & Analytical Techniques</h1>
        <p className="text-sm text-slate-600 mt-1">
          Calculated summary statistics and Gemini-recommended statistical methods for{' '}
          <span className="font-semibold text-[#0F254A]">{profile.fileName}</span>.
        </p>
      </div>

      {/* Gemini-Recommended Statistical Techniques */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[#0F254A]">
          Recommended Statistical Methods
        </h2>

        {activeRecord.aiStatus === 'analyzing' && (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9] mx-auto" />
            <p className="text-sm text-slate-600">
              Gemini AI is selecting statistical techniques relevant to your column types...
            </p>
          </div>
        )}

        {activeRecord.aiStatus === 'error' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activeRecord.aiError}</span>
            </div>
            <button
              type="button"
              onClick={() => onRetryAnalysis(activeRecord)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {aiStats.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {aiStats.map((tech, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500">
                      <span className="font-semibold text-[#6D28D9]">{tech.relevanceLevel}</span> ·{' '}
                      <span>{tech.category}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#0F254A] mt-0.5">
                      {tech.techniqueName}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{tech.whyRelevant}</p>
                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="font-semibold text-[#0F254A]">Applicable Columns: </span>
                    <span className="text-slate-600">{tech.applicableColumns.join(', ')}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#0F254A]">What It Reveals: </span>
                    <span className="text-slate-700">{tech.whatItReveals}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-600">Assumptions & Caveats: </span>
                    <span className="text-slate-600">{tech.assumptionsOrCaveats}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Calculated Descriptive Statistics Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F254A]">
            Calculated Numerical Descriptive Statistics
          </h2>
          <p className="text-xs text-slate-500">
            Exact moments and quartiles computed across all non-missing records
          </p>
        </div>
        {numericCols.length === 0 ? (
          <p className="text-xs text-slate-500">
            No numerical columns were detected in this dataset.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-[#0F254A]">Column</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Count</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Mean</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Std Dev</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Min</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Q1 (25%)</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Median</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Q3 (75%)</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Max</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Skew</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono-tabular">
                {numericCols.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 font-sans font-semibold text-[#0F254A] whitespace-nowrap">
                      {col.name}
                    </td>
                    <td className="px-3 py-2 text-right">{col.nonNullCount}</td>
                    <td className="px-3 py-2 text-right">{col.mean}</td>
                    <td className="px-3 py-2 text-right">{col.stdDev}</td>
                    <td className="px-3 py-2 text-right">{col.min}</td>
                    <td className="px-3 py-2 text-right">{col.q1}</td>
                    <td className="px-3 py-2 text-right">{col.median}</td>
                    <td className="px-3 py-2 text-right">{col.q3}</td>
                    <td className="px-3 py-2 text-right">{col.max}</td>
                    <td className="px-3 py-2 text-right">{col.skewness}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Top Pairwise Correlations */}
      {profile.correlations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F254A]">
              Strongest Pairwise Linear Correlations (Pearson r)
            </h2>
            <p className="text-xs text-slate-500">
              Ranked by absolute correlation strength across numerical columns
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {profile.correlations.slice(0, 9).map((pair, idx) => {
              const abs = Math.abs(pair.pearsonR);
              const strength =
                abs >= 0.7 ? 'Strong' : abs >= 0.4 ? 'Moderate' : 'Weak';
              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F254A] truncate">
                      {pair.colA} × {pair.colB}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {strength} {pair.pearsonR >= 0 ? 'positive' : 'negative'} association
                    </div>
                  </div>
                  <div
                    className={`text-sm font-bold font-mono-tabular shrink-0 ${
                      abs >= 0.6 ? 'text-[#6D28D9]' : 'text-[#0F254A]'
                    }`}
                  >
                    {pair.pearsonR >= 0 ? '+' : ''}
                    {pair.pearsonR.toFixed(3)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
