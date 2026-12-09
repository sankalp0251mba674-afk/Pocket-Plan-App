import React, { useMemo, useState } from 'react';
import Papa from 'papaparse';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Upload,
} from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';
import {
  generatePreprocessingPreview,
  type PreprocessingOptions,
} from '../utils/dataProcessor';
import { DynamicCharts } from './DynamicCharts';

interface DataProfilingViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  onNavigate: (section: NavSection) => void;
}

export const DataProfilingView: React.FC<DataProfilingViewProps> = ({
  activeRecord,
  onNavigate,
}) => {
  const [searchCol, setSearchCol] = useState('');
  const [prepOptions, setPrepOptions] = useState<PreprocessingOptions>({
    trimAndNormalizeFormatting: true,
    removeDuplicates: true,
    imputeNumericMedian: false,
    dropConstantColumns: true,
  });

  const profile = activeRecord?.profile ?? null;

  const filteredColumns = useMemo(() => {
    if (!profile) return [];
    const q = searchCol.trim().toLowerCase();
    return q
      ? profile.columns.filter((c) => c.name.toLowerCase().includes(q))
      : profile.columns;
  }, [profile, searchCol]);

  const prepPreview = useMemo(() => {
    if (!profile) return null;
    return generatePreprocessingPreview(profile, prepOptions);
  }, [profile, prepOptions]);

  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0F254A]">Data Profiling</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Upload a CSV or Excel dataset to inspect column distributions, data quality scores,
          missingness, duplicates, and non-destructive preprocessing previews.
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

  const confirmedIssues = profile.quality.problematicVariables.filter(
    (p) => p.issueType === 'confirmed_quality'
  );
  const potentialOutliers = profile.quality.problematicVariables.filter(
    (p) => p.issueType === 'potential_outlier'
  );
  const structuralNotes = profile.quality.problematicVariables.filter(
    (p) => p.issueType === 'structural'
  );

  const handleDownloadCleanedCsv = () => {
    if (!prepPreview) return;
    const csv = Papa.unparse(prepPreview.allCleanedRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = profile.fileName.replace(/\.(csv|xlsx|xls)$/i, '') + '_cleaned_preview.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F254A]">Automatic Data Profiling</h1>
          <p className="text-sm text-slate-600 mt-1">
            Complete-dataset audit for <span className="font-semibold text-[#0F254A]">{profile.fileName}</span>{' '}
            ({profile.rowCount.toLocaleString()} rows × {profile.columnCount} columns)
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono-tabular">
          Size: {(profile.fileSizeBytes / 1024).toFixed(1)} KB · Quality Score:{' '}
          <span className="font-bold text-[#0F254A]">{profile.quality.overallScore}/100</span>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Rows</div>
          <div className="text-xl font-bold text-[#0F254A] font-mono-tabular mt-1">
            {profile.rowCount.toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Columns</div>
          <div className="text-xl font-bold text-[#0F254A] font-mono-tabular mt-1">
            {profile.columnCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Missing Cells</div>
          <div className="text-xl font-bold text-[#0F254A] font-mono-tabular mt-1">
            {profile.quality.totalMissingCells.toLocaleString()}{' '}
            <span className="text-xs font-normal text-slate-500">
              ({profile.quality.missingCellPercentage}%)
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Duplicate Records</div>
          <div className="text-xl font-bold text-[#0F254A] font-mono-tabular mt-1">
            {profile.quality.duplicateRowCount.toLocaleString()}{' '}
            <span className="text-xs font-normal text-slate-500">
              ({profile.quality.duplicateRowPercentage}%)
            </span>
          </div>
        </div>
      </div>

      {/* Transparent Rule-Based Quality Score */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-[#0F254A]">
              Explainable Data Quality Score: {profile.quality.overallScore}/100 ({profile.quality.grade})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated deterministically from completeness, uniqueness, type validity, formatting consistency, and structural variance.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {profile.quality.rules.map((rule) => {
            const pct = Math.round((rule.earnedPoints / rule.maxPoints) * 100);
            const barColor =
              rule.severity === 'good'
                ? 'bg-emerald-600'
                : rule.severity === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-red-600';
            return (
              <div key={rule.ruleName} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F254A]">{rule.ruleName}</span>
                  <span className="font-mono-tabular text-slate-700">
                    {rule.earnedPoints} / {rule.maxPoints} pts
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500">{rule.deductionReason}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Confirmed Quality Issues vs Potential Outliers Separation */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-base font-semibold text-[#0F254A]">
              Confirmed Data Quality & Structural Findings
            </h2>
          </div>
          {confirmedIssues.length === 0 && structuralNotes.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>No invalid data types, formatting inconsistencies, or constant columns found.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {[...confirmedIssues, ...structuralNotes].map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                  <div className="font-semibold text-[#0F254A]">
                    {item.column}{' '}
                    <span className="font-normal text-slate-500">
                      · {item.issueType === 'confirmed_quality' ? 'Quality issue' : 'Structural variable'}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{item.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#6D28D9] shrink-0" />
            <h2 className="text-base font-semibold text-[#0F254A]">
              Potential Statistical Outliers (Verify Before Treating as Errors)
            </h2>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Statistical extremes outside Tukey&apos;s 1.5×IQR fence are surfaced here without reducing
            your confirmed quality score, because unusual entries (such as high-value sales or
            one-time tuition purchases) are often genuine domain events.
          </p>
          {potentialOutliers.length === 0 ? (
            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg p-3">
              No extreme numerical outliers detected via the 1.5×IQR rule.
            </div>
          ) : (
            <div className="space-y-2.5">
              {potentialOutliers.map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-purple-50/50 border border-purple-200/70 text-xs">
                  <div className="font-semibold text-[#0F254A]">{item.column}</div>
                  <p className="text-slate-700 mt-0.5">{item.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Column-by-Column Profiling Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F254A]">Column-Level Statistical Profile</h2>
            <p className="text-xs text-slate-500">
              Calculated across all {profile.rowCount.toLocaleString()} rows
            </p>
          </div>
          <input
            type="search"
            value={searchCol}
            onChange={(e) => setSearchCol(e.target.value)}
            placeholder="Filter columns..."
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-full sm:w-56"
          />
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-[#0F254A]">Column</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#0F254A]">Type</th>
                <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Missing</th>
                <th className="px-3 py-2.5 text-right font-semibold text-[#0F254A]">Unique</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#0F254A]">
                  Statistics / Top Values
                </th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#0F254A]">Quality Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredColumns.map((col) => (
                <tr key={col.name} className="hover:bg-slate-50/70 align-top">
                  <td className="px-3 py-2.5 font-semibold text-[#0F254A] whitespace-nowrap">
                    {col.name}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 capitalize whitespace-nowrap">
                    {col.inferredType}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    {col.missingCount} ({col.missingPercentage}%)
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    {col.uniqueCount}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700 min-w-[240px]">
                    {col.inferredType === 'numerical' ? (
                      <div className="font-mono-tabular text-[11px] space-y-0.5">
                        <div>
                          Mean {col.mean} · Median {col.median} · SD {col.stdDev}
                        </div>
                        <div className="text-slate-500">
                          Min {col.min} · Max {col.max} · IQR {col.iqr}
                        </div>
                      </div>
                    ) : col.inferredType === 'date' ? (
                      <div className="font-mono-tabular text-[11px]">
                        {col.minDate} to {col.maxDate} ({col.dateSpanDays} days)
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-600">
                        {col.topValues
                          ?.slice(0, 3)
                          .map((t) => `${t.value} (${t.percentage}%)`)
                          .join(' · ') || '—'}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-slate-600 min-w-[180px]">
                    {[
                      col.invalidTypeCount > 0 ? `${col.invalidTypeCount} invalid type` : '',
                      col.inconsistentFormattingCount > 0
                        ? `${col.inconsistentFormattingCount} mixed format`
                        : '',
                      (col.outlierCount ?? 0) > 0 ? `${col.outlierCount} outlier(s)` : '',
                      col.isConstant ? 'Constant' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Clean'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Dataset Visualisations */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F254A]">Interactive Dataset Visualisations</h2>
          <p className="text-xs text-slate-500">
            Dynamically generated from your uploaded dataset&apos;s available columns and types
          </p>
        </div>
        <DynamicCharts profile={profile} />
      </section>

      {/* Non-Destructive Preprocessing Preview */}
      {prepPreview && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0F254A]">
                Non-Destructive Data Preprocessing Preview
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Preview proposed cleaning transformations without altering your original uploaded dataset.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCleanedCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F254A] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Cleaned CSV Preview</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={prepOptions.trimAndNormalizeFormatting}
                onChange={(e) =>
                  setPrepOptions((p) => ({ ...p, trimAndNormalizeFormatting: e.target.checked }))
                }
                className="mt-0.5"
              />
              <span className="text-xs">
                <span className="font-semibold text-[#0F254A] block">Normalize Formatting</span>
                <span className="text-slate-500">Strip currency/commas & standardize casing</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={prepOptions.removeDuplicates}
                onChange={(e) =>
                  setPrepOptions((p) => ({ ...p, removeDuplicates: e.target.checked }))
                }
                className="mt-0.5"
              />
              <span className="text-xs">
                <span className="font-semibold text-[#0F254A] block">Remove Duplicates</span>
                <span className="text-slate-500">Drop exact repeated rows</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={prepOptions.imputeNumericMedian}
                onChange={(e) =>
                  setPrepOptions((p) => ({ ...p, imputeNumericMedian: e.target.checked }))
                }
                className="mt-0.5"
              />
              <span className="text-xs">
                <span className="font-semibold text-[#0F254A] block">Median Imputation</span>
                <span className="text-slate-500">Fill missing numeric cells with median</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={prepOptions.dropConstantColumns}
                onChange={(e) =>
                  setPrepOptions((p) => ({ ...p, dropConstantColumns: e.target.checked }))
                }
                className="mt-0.5"
              />
              <span className="text-xs">
                <span className="font-semibold text-[#0F254A] block">Drop Constant Columns</span>
                <span className="text-slate-500">Exclude zero-variance fields</span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-600 font-mono-tabular bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
            <span>
              Rows: {prepPreview.beforeRows} → <strong className="text-[#0F254A]">{prepPreview.afterRows}</strong>{' '}
              ({prepPreview.removedDuplicates} duplicates removed)
            </span>
            <span>
              Columns: {prepPreview.beforeCols} → <strong className="text-[#0F254A]">{prepPreview.afterCols}</strong>
            </span>
            <span>
              Missing Cells: {prepPreview.beforeMissing} →{' '}
              <strong className="text-[#0F254A]">{prepPreview.afterMissing}</strong>
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  {prepPreview.columns.map((col) => (
                    <th key={col} className="px-3 py-2 text-left font-semibold text-[#0F254A] whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {prepPreview.previewRows.slice(0, 6).map((row, idx) => (
                  <tr key={idx}>
                    {prepPreview.columns.map((col) => (
                      <td key={col} className="px-3 py-2 whitespace-nowrap text-slate-700 max-w-[180px] truncate">
                        {row[col] || <span className="italic text-amber-700">missing</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
