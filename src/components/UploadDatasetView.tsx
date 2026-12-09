import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Layers,
} from 'lucide-react';
import type { AnalyzedDatasetRecord, NavSection } from '../types/analytics';
import type { ParsedWorkbookHandle } from '../utils/dataProcessor';
import { SAMPLE_DATASETS } from '../utils/sampleDatasets';

interface UploadDatasetViewProps {
  activeRecord: AnalyzedDatasetRecord | null;
  activeWorkbook: ParsedWorkbookHandle | null;
  isParsing: boolean;
  uploadError: string | null;
  onFileSelected: (file: File) => void;
  onSelectSheet: (sheetName: string) => void;
  onLoadSampleDataset: (sampleId: string) => void;
  onRunAiAnalysis: (record: AnalyzedDatasetRecord) => void;
  onNavigate: (section: NavSection) => void;
}

export const UploadDatasetView: React.FC<UploadDatasetViewProps> = ({
  activeRecord,
  activeWorkbook,
  isParsing,
  uploadError,
  onFileSelected,
  onSelectSheet,
  onLoadSampleDataset,
  onRunAiAnalysis,
  onNavigate,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  const profile = activeRecord?.profile ?? null;

  const groupedTypes = profile
    ? {
        numerical: profile.columns.filter((c) => c.inferredType === 'numerical').map((c) => c.name),
        categorical: profile.columns.filter((c) => c.inferredType === 'categorical').map((c) => c.name),
        date: profile.columns.filter((c) => c.inferredType === 'date').map((c) => c.name),
        text: profile.columns
          .filter((c) => c.inferredType === 'text' || c.inferredType === 'boolean')
          .map((c) => c.name),
      }
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F254A]">Upload Dataset</h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a CSV (.csv) or Excel (.xlsx, .xls) file up to 25 MB. All rows are processed locally
            for complete data profiling before AI advisory.
          </p>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`bg-white border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-colors ${
          isDragging
            ? 'border-[#6D28D9] bg-purple-50/40'
            : 'border-slate-300 hover:border-[#1E3A8A]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onChange={handleFileInputChange}
          className="hidden"
        />
        <div className="max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0F254A] flex items-center justify-center mx-auto">
            {isParsing ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9]" />
            ) : (
              <UploadCloud className="w-6 h-6" />
            )}
          </div>
          <div>
            <p className="text-base font-semibold text-[#0F254A]">
              {isParsing ? 'Reading and profiling complete dataset...' : 'Drop your CSV or Excel file here'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports CSV, XLSX, and XLS · Multi-sheet Excel workbooks supported
            </p>
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              disabled={isParsing}
              onClick={() => inputRef.current?.click()}
              className="px-5 py-2.5 rounded-lg bg-[#0F254A] text-white text-sm font-semibold hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Files
            </button>
          </div>
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
          <div>
            <div className="font-semibold">Upload Validation Error</div>
            <p className="text-xs text-red-700 mt-0.5">{uploadError}</p>
          </div>
        </div>
      )}

      {/* Benchmark Test Datasets */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F254A]">
            Load Benchmark Datasets for Verification
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Test PocketPlan AI across three distinct domains (student budgeting, retail customer
            sales, and workforce operations) or upload your own file above.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_DATASETS.map((sample) => (
            <div
              key={sample.id}
              className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/50"
            >
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#0F254A]">{sample.label}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{sample.subtitle}</p>
              </div>
              <button
                type="button"
                disabled={isParsing}
                onClick={() => onLoadSampleDataset(sample.id)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F254A] hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                Load & Analyse Dataset
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Uploaded Dataset Summary & Preview */}
      {profile && activeRecord && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-start gap-3">
                <FileSpreadsheet className="w-6 h-6 text-[#6D28D9] shrink-0 mt-0.5" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[#0F254A]">{profile.fileName}</h2>
                    {profile.sheetName && (
                      <span className="text-xs text-slate-500 font-medium">
                        · Sheet: {profile.sheetName}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                    {profile.rowCount.toLocaleString()} rows · {profile.columnCount} columns ·{' '}
                    {(profile.fileSizeBytes / 1024).toFixed(1)} KB · Quality Score{' '}
                    {profile.quality.overallScore}/100
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {activeRecord.aiStatus === 'analyzing' ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-50 text-[#6D28D9] text-xs font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gemini AI Analyzing...</span>
                  </div>
                ) : activeRecord.aiStatus === 'completed' ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('insights')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F254A] text-white text-xs font-semibold hover:bg-[#1E3A8A] whitespace-nowrap cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>View AI Insights</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRunAiAnalysis(activeRecord)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-purple-800 whitespace-nowrap cursor-pointer"
                  >
                    <span>Run Gemini AI Analysis</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('profiling')}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  Open Data Profiling
                </button>
              </div>
            </div>

            {/* Excel Multi-sheet Selector */}
            {activeWorkbook && activeWorkbook.sheetNames.length > 1 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F254A]">
                  <Layers className="w-4 h-4 text-[#6D28D9]" />
                  <span>
                    Workbook contains {activeWorkbook.sheetNames.length} worksheets. Select sheet to
                    profile:
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeWorkbook.sheetNames.map((sheet) => (
                    <button
                      key={sheet}
                      type="button"
                      onClick={() => onSelectSheet(sheet)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        profile.sheetName === sheet
                          ? 'bg-[#0F254A] text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {sheet}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Detected Column Types Breakdown */}
            {groupedTypes && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-semibold text-[#0F254A]">
                    Numerical ({groupedTypes.numerical.length})
                  </div>
                  <p className="text-xs text-slate-600 mt-1 break-words">
                    {groupedTypes.numerical.length > 0 ? groupedTypes.numerical.join(', ') : 'None detected'}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-semibold text-[#0F254A]">
                    Categorical ({groupedTypes.categorical.length})
                  </div>
                  <p className="text-xs text-slate-600 mt-1 break-words">
                    {groupedTypes.categorical.length > 0
                      ? groupedTypes.categorical.join(', ')
                      : 'None detected'}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-semibold text-[#0F254A]">
                    Date / Temporal ({groupedTypes.date.length})
                  </div>
                  <p className="text-xs text-slate-600 mt-1 break-words">
                    {groupedTypes.date.length > 0 ? groupedTypes.date.join(', ') : 'None detected'}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-semibold text-[#0F254A]">
                    Text & Boolean ({groupedTypes.text.length})
                  </div>
                  <p className="text-xs text-slate-600 mt-1 break-words">
                    {groupedTypes.text.length > 0 ? groupedTypes.text.join(', ') : 'None detected'}
                  </p>
                </div>
              </div>
            )}

            {/* First 10 Records Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F254A]">
                  First {Math.min(10, profile.previewRows.length)} Records Preview
                </h3>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  Showing rows 1–{Math.min(10, profile.previewRows.length)} of{' '}
                  {profile.rowCount.toLocaleString()}
                </span>
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2.5 text-left font-semibold text-slate-500 font-mono-tabular">
                        #
                      </th>
                      {profile.columns.map((col) => (
                        <th
                          key={col.name}
                          className="px-3 py-2.5 text-left font-semibold text-[#0F254A] whitespace-nowrap"
                        >
                          <div>{col.name}</div>
                          <div className="text-[10px] font-normal text-slate-500">
                            {col.inferredType}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {profile.previewRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 text-slate-400 font-mono-tabular">{idx + 1}</td>
                        {profile.columns.map((col) => {
                          const val = row[col.name] ?? '';
                          const isEmpty = val.trim() === '';
                          return (
                            <td
                              key={col.name}
                              className={`px-3 py-2 whitespace-nowrap max-w-[220px] truncate ${
                                col.inferredType === 'numerical' ? 'font-mono-tabular' : ''
                              } ${isEmpty ? 'text-amber-700 italic' : 'text-slate-700'}`}
                              title={val}
                            >
                              {isEmpty ? 'missing' : val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
