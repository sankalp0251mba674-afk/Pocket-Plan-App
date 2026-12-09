import React from 'react';
import { Download, FileText, Printer, Upload } from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';
import { buildHtmlReport, buildMarkdownReport } from '../utils/reportGenerator';

interface ReportsViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  onNavigate: (section: NavSection) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ activeRecord, onNavigate }) => {
  if (!activeRecord) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0F254A]">Analytics Reports</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Upload and analyze a dataset to generate a comprehensive 10-section executive report
          available in HTML, Markdown, and PDF print formats.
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
  const ai = activeRecord.aiAnalysis;
  const baseName = profile.fileName.replace(/\.(csv|xlsx|xls)$/i, '');
  const analysisDate = ai?.analyzedAt
    ? new Date(ai.analyzedAt).toLocaleString()
    : new Date(profile.uploadedAt).toLocaleString();

  const handleDownloadHtml = () => {
    const html = buildHtmlReport(profile, ai);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}_PocketPlan_Report.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(profile, ai);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}_PocketPlan_Report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#0F254A]">Executive Analytics Report</h1>
          <p className="text-sm text-slate-600 mt-1">
            Complete 10-section analytical advisory dossier for{' '}
            <span className="font-semibold text-[#0F254A]">{profile.fileName}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download HTML Report</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#0F254A] text-xs font-semibold hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Markdown</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Printable 10-Section Report Document */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8">
        <header className="pb-6 border-b border-slate-200 space-y-2">
          <div className="text-xs font-semibold text-[#6D28D9]">
            PocketPlan AI · Intelligent Data Analytics Advisor
          </div>
          <h2 className="text-2xl font-bold text-[#0F254A]">
            Analytics Advisory Report: {profile.fileName}
          </h2>
          <div className="text-xs text-slate-500 font-mono-tabular">
            Analysis Date: {analysisDate} · Rows: {profile.rowCount.toLocaleString()} · Columns:{' '}
            {profile.columnCount}
            {profile.sheetName ? ` · Sheet: ${profile.sheetName}` : ''}
          </div>
        </header>

        {/* 1. Dataset Overview */}
        <section className="space-y-2">
          <h3 className="text-base font-bold text-[#0F254A]">1. Dataset Overview</h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            {ai?.whatDatasetRepresents ??
              `Uploaded dataset contains ${profile.rowCount.toLocaleString()} records across ${profile.columnCount} columns (${(profile.fileSizeBytes / 1024).toFixed(1)} KB).`}
          </p>
        </section>

        {/* 2. Data Profiling */}
        <section className="space-y-3">
          <h3 className="text-base font-bold text-[#0F254A]">2. Data Profiling Summary</h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F254A]">Column</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F254A]">Type</th>
                  <th className="px-3 py-2 text-right font-semibold text-[#0F254A]">Missing</th>
                  <th className="px-3 py-2 text-right font-semibold text-[#0F254A]">Unique</th>
                  <th className="px-3 py-2 text-left font-semibold text-[#0F254A]">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profile.columns.map((c) => (
                  <tr key={c.name}>
                    <td className="px-3 py-2 font-semibold text-[#0F254A]">{c.name}</td>
                    <td className="px-3 py-2 capitalize">{c.inferredType}</td>
                    <td className="px-3 py-2 text-right font-mono-tabular">
                      {c.missingCount} ({c.missingPercentage}%)
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular">{c.uniqueCount}</td>
                    <td className="px-3 py-2 text-slate-600">
                      {c.inferredType === 'numerical'
                        ? `Mean ${c.mean}, Median ${c.median}, SD ${c.stdDev}, [${c.min}–${c.max}]`
                        : c.inferredType === 'date'
                          ? `${c.minDate} to ${c.maxDate}`
                          : c.topValues
                              ?.slice(0, 3)
                              .map((t) => `${t.value} (${t.count})`)
                              .join(', ') ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Data Quality Assessment */}
        <section className="space-y-2">
          <h3 className="text-base font-bold text-[#0F254A]">
            3. Data Quality Assessment — {profile.quality.overallScore}/100 ({profile.quality.grade})
          </h3>
          <ul className="space-y-1 text-xs text-slate-700 list-disc pl-5">
            {profile.quality.rules.map((r) => (
              <li key={r.ruleName}>
                <strong>{r.ruleName}:</strong> {r.earnedPoints}/{r.maxPoints} pts —{' '}
                {r.deductionReason}
              </li>
            ))}
            {profile.quality.columnsWithPotentialOutliers.map((o) => (
              <li key={o.column}>
                <strong>Potential Outliers ({o.column}):</strong> {o.count} rows ({o.percentage}%).{' '}
                {o.note}
              </li>
            ))}
          </ul>
        </section>

        {ai ? (
          <>
            {/* 4. Identified Analytical Objectives */}
            <section className="space-y-3">
              <h3 className="text-base font-bold text-[#0F254A]">
                4. Identified Analytical Objectives
              </h3>
              <div className="space-y-2.5 text-xs">
                {ai.analyticalObjectives.map((obj, idx) => (
                  <div key={obj.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="font-bold text-[#0F254A]">
                      0{idx + 1}. {obj.objectiveTitle} ({obj.analyticalApproach})
                    </div>
                    <div className="text-slate-600 mt-1">
                      <strong>Target:</strong> {obj.targetVariable} · <strong>Inputs:</strong>{' '}
                      {obj.relevantInputVariables.join(', ')} · <strong>Feasibility:</strong>{' '}
                      {obj.feasibilityStatus}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Algorithm Recommendations */}
            <section className="space-y-3">
              <h3 className="text-base font-bold text-[#0F254A]">5. Algorithm Recommendations</h3>
              <div className="space-y-3 text-xs">
                {ai.analyticalObjectives.map((obj) => (
                  <div key={obj.id} className="space-y-1.5">
                    <div className="font-semibold text-[#0F254A]">{obj.objectiveTitle}</div>
                    <ul className="list-disc pl-5 space-y-1 text-slate-700">
                      {obj.algorithms.map((a) => (
                        <li key={a.algorithmName}>
                          <strong>
                            Rank #{a.rank} — {a.algorithmName}
                          </strong>{' '}
                          ({a.suitabilityLevel}, Advisory Fit {a.suitabilityScore}/100):{' '}
                          {a.whyRecommended}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 6. Best Algorithm for Each Objective */}
            <section className="space-y-2">
              <h3 className="text-base font-bold text-[#0F254A]">
                6. Best Algorithm for Each Objective
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                {ai.analyticalObjectives.map((obj) => (
                  <li key={obj.id}>
                    <strong>{obj.objectiveTitle}:</strong> {obj.bestAlgorithmName}
                  </li>
                ))}
              </ul>
            </section>

            {/* 7. Statistical Techniques */}
            <section className="space-y-2">
              <h3 className="text-base font-bold text-[#0F254A]">7. Statistical Techniques</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                {ai.statisticalTechniques.map((s, i) => (
                  <li key={i}>
                    <strong>{s.techniqueName}</strong> ({s.relevanceLevel}): {s.whyRelevant}{' '}
                    <em>Reveals:</em> {s.whatItReveals}
                  </li>
                ))}
              </ul>
            </section>

            {/* 8. Business Applications */}
            <section className="space-y-3">
              <h3 className="text-base font-bold text-[#0F254A]">8. Business Applications</h3>
              <div className="space-y-2.5 text-xs text-slate-700">
                {ai.analyticalObjectives.map((obj) => (
                  <div key={obj.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="font-semibold text-[#0F254A]">{obj.objectiveTitle}</div>
                    <p>{obj.businessInsight.businessProblem}</p>
                    <p>
                      <strong>Management Decisions:</strong>{' '}
                      {obj.businessInsight.managementDecisions.join('; ')}
                    </p>
                    <p>
                      <strong>Expected Benefits:</strong>{' '}
                      {obj.businessInsight.potentialFinancialOrOperationalBenefits.join('; ')}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 9. Limitations */}
            <section className="space-y-2">
              <h3 className="text-base font-bold text-[#0F254A]">9. Limitations</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                <li>{ai.dataSufficiencyAssessment.assessmentSummary}</li>
                {ai.overallLimitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </section>

            {/* 10. Final AI-Generated Recommendations */}
            <section className="space-y-2">
              <h3 className="text-base font-bold text-[#0F254A]">
                10. Final AI-Generated Recommendations
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                {ai.executiveRecommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </section>
          </>
        ) : (
          <section className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Sections 4–10 will populate automatically once Gemini AI analysis completes for this
            dataset.
          </section>
        )}
      </article>
    </div>
  );
};
