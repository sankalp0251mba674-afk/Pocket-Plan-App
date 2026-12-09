import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnProfile,
  ColumnType,
  CorrelationPair,
  DataQualityReport,
  DatasetProfile,
  HistogramBin,
  ProblematicVariable,
  QualityRuleBreakdown,
} from '../types/analytics';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'none',
  'nan',
  'undefined',
  '-',
  '--',
  '?',
]);

export function isMissingValue(raw: unknown): boolean {
  if (raw === null || raw === undefined) return true;
  const trimmed = String(raw).trim().toLowerCase();
  return MISSING_TOKENS.has(trimmed);
}

interface ParsedNumberInfo {
  valid: boolean;
  value: number;
  hadFormatting: boolean;
}

export function parseFlexibleNumber(raw: string): ParsedNumberInfo {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, value: NaN, hadFormatting: false };

  // Pure standard number
  if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      return { valid: true, value: num, hadFormatting: false };
    }
  }

  // Currency / commas / percentage formatting (e.g. "$1,240.50", "1,200", "15%", "(450.00)")
  let cleaned = trimmed;
  let isNegativeParen = false;
  if (/^\(.*\)$/.test(cleaned)) {
    isNegativeParen = true;
    cleaned = cleaned.slice(1, -1).trim();
  }
  const stripped = cleaned.replace(/[$€£¥₹,\s%]/g, '');
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(stripped)) {
    const num = Number(stripped) * (isNegativeParen ? -1 : 1);
    if (Number.isFinite(num)) {
      return { valid: true, value: num, hadFormatting: true };
    }
  }

  return { valid: false, value: NaN, hadFormatting: false };
}

interface ParsedDateInfo {
  valid: boolean;
  timestamp: number;
  pattern: string;
}

export function parseFlexibleDate(raw: string): ParsedDateInfo {
  const trimmed = raw.trim();
  if (!trimmed || /^\d+(\.\d+)?$/.test(trimmed)) {
    return { valid: false, timestamp: NaN, pattern: '' };
  }

  let pattern = '';
  if (/^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}(:\d{2})?.*)?$/.test(trimmed)) {
    pattern = 'ISO-YYYY-MM-DD';
  } else if (/^\d{4}\/\d{2}\/\d{2}$/.test(trimmed)) {
    pattern = 'YYYY/MM/DD';
  } else if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(trimmed)) {
    pattern = 'SLASH-DMY/MDY';
  } else if (/^\d{1,2}-\d{1,2}-\d{2,4}$/.test(trimmed)) {
    pattern = 'DASH-DMY/MDY';
  } else if (
    /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\b/i.test(
      trimmed
    ) &&
    /\d/.test(trimmed) &&
    trimmed.length <= 32
  ) {
    pattern = 'TEXT-DATE';
  } else {
    return { valid: false, timestamp: NaN, pattern: '' };
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY cleanly
  const sepMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (sepMatch) {
    const first = Number(sepMatch[1]);
    const second = Number(sepMatch[2]);
    let year = Number(sepMatch[3]);
    if (year < 100) year += 2000;
    const month = first > 12 ? second : first;
    const day = first > 12 ? first : second;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
      const dt = Date.UTC(year, month - 1, day);
      if (Number.isFinite(dt)) {
        return { valid: true, timestamp: dt, pattern };
      }
    }
    return { valid: false, timestamp: NaN, pattern: '' };
  }

  const parsed = Date.parse(trimmed);
  if (Number.isFinite(parsed)) {
    return { valid: true, timestamp: parsed, pattern };
  }

  return { valid: false, timestamp: NaN, pattern: '' };
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function buildHistogram(values: number[]): HistogramBin[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return [{ range: `${min.toFixed(2)}`, count: values.length, min, max }];
  }
  const binCount = Math.min(10, Math.max(5, Math.ceil(Math.log2(values.length) + 1)));
  const step = (max - min) / binCount;
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, idx) => {
    const bMin = min + idx * step;
    const bMax = idx === binCount - 1 ? max : min + (idx + 1) * step;
    const formatNum = (n: number) =>
      Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}k` : Number.isInteger(n) ? String(n) : n.toFixed(1);
    return {
      range: `${formatNum(bMin)}–${formatNum(bMax)}`,
      count: 0,
      min: bMin,
      max: bMax,
    };
  });

  for (const v of values) {
    const idx = Math.min(binCount - 1, Math.floor((v - min) / step));
    bins[idx].count += 1;
  }
  return bins;
}

const BOOLEAN_TOKENS = new Set(['true', 'false', 'yes', 'no', 'y', 'n']);

function profileColumn(name: string, rows: Record<string, string>[]): ColumnProfile {
  const totalCount = rows.length;
  const rawValues = rows.map((r) => (r[name] !== undefined && r[name] !== null ? String(r[name]) : ''));

  const nonNullStrings: string[] = [];
  let missingCount = 0;
  for (const val of rawValues) {
    if (isMissingValue(val)) {
      missingCount += 1;
    } else {
      nonNullStrings.push(val);
    }
  }

  const nonNullCount = nonNullStrings.length;
  const missingPercentage = totalCount > 0 ? Number(((missingCount / totalCount) * 100).toFixed(2)) : 0;

  if (nonNullCount === 0) {
    return {
      name,
      inferredType: 'text',
      secondaryTypesDetected: [],
      totalCount,
      nonNullCount: 0,
      missingCount,
      missingPercentage,
      uniqueCount: 0,
      isConstant: true,
      isPotentiallyIrrelevant: true,
      irrelevantReason: 'Column contains 100% missing values.',
      inconsistentFormattingCount: 0,
      inconsistentFormattingExamples: [],
      invalidTypeCount: 0,
      invalidTypeExamples: [],
      sampleValues: [],
      topValues: [],
    };
  }

  // Evaluate candidate type match ratios
  let numericValid = 0;
  let numericFormatted = 0;
  let numericPlain = 0;
  let dateValid = 0;
  const datePatterns = new Set<string>();
  let boolValid = 0;

  for (const val of nonNullStrings) {
    const numInfo = parseFlexibleNumber(val);
    if (numInfo.valid) {
      numericValid += 1;
      if (numInfo.hadFormatting) numericFormatted += 1;
      else numericPlain += 1;
    }
    const dateInfo = parseFlexibleDate(val);
    if (dateInfo.valid) {
      dateValid += 1;
      datePatterns.add(dateInfo.pattern);
    }
    if (BOOLEAN_TOKENS.has(val.trim().toLowerCase())) {
      boolValid += 1;
    }
  }

  const numRatio = numericValid / nonNullCount;
  const dateRatio = dateValid / nonNullCount;
  const boolRatio = boolValid / nonNullCount;

  const trimmedLowerValues = nonNullStrings.map((v) => v.trim());
  const uniqueNormalized = new Set(trimmedLowerValues);
  const uniqueCount = uniqueNormalized.size;
  const avgLen = nonNullStrings.reduce((sum, s) => sum + s.trim().length, 0) / nonNullCount;

  let inferredType: ColumnType = 'text';
  const secondaryTypesDetected: string[] = [];

  if (boolRatio >= 0.85) {
    inferredType = 'boolean';
  } else if (numRatio >= 0.75) {
    inferredType = 'numerical';
    if (numRatio < 1) secondaryTypesDetected.push('non-numeric text entries');
  } else if (dateRatio >= 0.75) {
    inferredType = 'date';
    if (dateRatio < 1) secondaryTypesDetected.push('unparseable date entries');
  } else if (
    uniqueCount <= Math.max(20, Math.floor(nonNullCount * 0.45)) &&
    uniqueCount <= 60 &&
    avgLen < 45
  ) {
    inferredType = 'categorical';
  } else {
    inferredType = 'text';
  }

  // Check invalid types & inconsistent formatting
  let invalidTypeCount = 0;
  const invalidTypeExamples: string[] = [];
  let inconsistentFormattingCount = 0;
  const inconsistentFormattingExamples: string[] = [];

  const parsedNumbers: number[] = [];
  const parsedTimestamps: number[] = [];

  if (inferredType === 'numerical') {
    const mixedFormat = numericFormatted > 0 && numericPlain > 0;
    for (const val of nonNullStrings) {
      const info = parseFlexibleNumber(val);
      if (!info.valid) {
        invalidTypeCount += 1;
        if (invalidTypeExamples.length < 4 && !invalidTypeExamples.includes(val)) {
          invalidTypeExamples.push(val);
        }
      } else {
        parsedNumbers.push(info.value);
        if (mixedFormat && info.hadFormatting) {
          inconsistentFormattingCount += 1;
          if (inconsistentFormattingExamples.length < 4) {
            inconsistentFormattingExamples.push(val);
          }
        }
      }
    }
  } else if (inferredType === 'date') {
    const dominantPattern = Array.from(datePatterns)[0];
    const hasMixedDateFormats = datePatterns.size > 1;
    for (const val of nonNullStrings) {
      const info = parseFlexibleDate(val);
      if (!info.valid) {
        invalidTypeCount += 1;
        if (invalidTypeExamples.length < 4 && !invalidTypeExamples.includes(val)) {
          invalidTypeExamples.push(val);
        }
      } else {
        parsedTimestamps.push(info.timestamp);
        if (hasMixedDateFormats && info.pattern !== dominantPattern) {
          inconsistentFormattingCount += 1;
          if (inconsistentFormattingExamples.length < 4) {
            inconsistentFormattingExamples.push(val);
          }
        }
      }
    }
  } else if (inferredType === 'boolean') {
    for (const val of nonNullStrings) {
      if (!BOOLEAN_TOKENS.has(val.trim().toLowerCase())) {
        invalidTypeCount += 1;
        if (invalidTypeExamples.length < 4) invalidTypeExamples.push(val);
      }
    }
  } else if (inferredType === 'categorical') {
    // Check whitespace & casing inconsistencies across canonical lowercase form
    const canonicalVariants = new Map<string, Set<string>>();
    for (const val of nonNullStrings) {
      const canon = val.trim().toLowerCase();
      if (!canonicalVariants.has(canon)) canonicalVariants.set(canon, new Set());
      canonicalVariants.get(canon)!.add(val);
    }
    for (const val of nonNullStrings) {
      const canon = val.trim().toLowerCase();
      const variants = canonicalVariants.get(canon)!;
      if (val !== val.trim() || variants.size > 1) {
        inconsistentFormattingCount += 1;
        if (inconsistentFormattingExamples.length < 4 && !inconsistentFormattingExamples.includes(val)) {
          inconsistentFormattingExamples.push(val);
        }
      }
    }
  }

  // Constant or irrelevant column checks
  const isConstant = uniqueCount <= 1;
  let isPotentiallyIrrelevant = isConstant;
  let irrelevantReason = isConstant
    ? 'Constant value across all non-missing rows (zero variance).'
    : undefined;

  if (!isConstant && uniqueCount === nonNullCount && nonNullCount >= 10) {
    const lowerName = name.toLowerCase();
    if (/^(id|.*_id|row_?id|record_?id|index|serial|sno|sr_?no|uuid)$/.test(lowerName)) {
      isPotentiallyIrrelevant = true;
      irrelevantReason = 'Unique identifier column; useful for tracking/joins, not directly predictive as an ML feature.';
    }
  }

  // Top value frequency distribution
  const freqMap = new Map<string, number>();
  for (const val of nonNullStrings) {
    const key = val.trim();
    freqMap.set(key, (freqMap.get(key) ?? 0) + 1);
  }
  const topValues = Array.from(freqMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([value, count]) => ({
      value,
      count,
      percentage: Number(((count / nonNullCount) * 100).toFixed(1)),
    }));

  const sampleValues = Array.from(new Set(nonNullStrings.map((s) => s.trim()))).slice(0, 5);

  const baseProfile: ColumnProfile = {
    name,
    inferredType,
    secondaryTypesDetected,
    totalCount,
    nonNullCount,
    missingCount,
    missingPercentage,
    uniqueCount,
    isConstant,
    isPotentiallyIrrelevant,
    irrelevantReason,
    inconsistentFormattingCount,
    inconsistentFormattingExamples,
    invalidTypeCount,
    invalidTypeExamples,
    sampleValues,
    topValues,
  };

  if (inferredType === 'numerical' && parsedNumbers.length > 0) {
    const sorted = [...parsedNumbers].sort((a, b) => a - b);
    const n = sorted.length;
    const min = sorted[0];
    const max = sorted[n - 1];
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;
    const median = quantile(sorted, 0.5);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;

    const variance =
      n > 1 ? sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1) : 0;
    const stdDev = Math.sqrt(variance);

    let skewness = 0;
    if (n > 2 && stdDev > 0) {
      const m3 = sorted.reduce((acc, v) => acc + Math.pow((v - mean) / stdDev, 3), 0) / n;
      skewness = Number(m3.toFixed(3));
    }

    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    const outliers = iqr > 0 ? sorted.filter((v) => v < lowerFence || v > upperFence) : [];

    return {
      ...baseProfile,
      min: Number(min.toFixed(4)),
      max: Number(max.toFixed(4)),
      mean: Number(mean.toFixed(4)),
      median: Number(median.toFixed(4)),
      stdDev: Number(stdDev.toFixed(4)),
      q1: Number(q1.toFixed(4)),
      q3: Number(q3.toFixed(4)),
      iqr: Number(iqr.toFixed(4)),
      skewness,
      outlierCount: outliers.length,
      outlierPercentage: Number(((outliers.length / n) * 100).toFixed(2)),
      outlierExamples: outliers.slice(0, 6).map((v) => Number(v.toFixed(2))),
      histogram: buildHistogram(sorted),
    };
  }

  if (inferredType === 'date' && parsedTimestamps.length > 0) {
    const minTs = Math.min(...parsedTimestamps);
    const maxTs = Math.max(...parsedTimestamps);
    const spanDays = Math.round((maxTs - minTs) / (1000 * 60 * 60 * 24));
    return {
      ...baseProfile,
      minDate: new Date(minTs).toISOString().slice(0, 10),
      maxDate: new Date(maxTs).toISOString().slice(0, 10),
      dateSpanDays: spanDays,
    };
  }

  return baseProfile;
}

function computeCorrelations(
  columns: ColumnProfile[],
  rows: Record<string, string>[]
): { pairs: CorrelationPair[]; matrixCols: string[]; matrix: number[][] } {
  const numericCols = columns
    .filter((c) => c.inferredType === 'numerical' && !c.isConstant && !c.isPotentiallyIrrelevant)
    .map((c) => c.name)
    .slice(0, 14);

  const nCols = numericCols.length;
  const matrix: number[][] = Array.from({ length: nCols }, (_, i) =>
    Array.from({ length: nCols }, (_, j) => (i === j ? 1 : 0))
  );
  const pairs: CorrelationPair[] = [];

  const colVectors = numericCols.map((col) =>
    rows.map((r) => {
      const val = r[col] ?? '';
      if (isMissingValue(val)) return NaN;
      const parsed = parseFlexibleNumber(val);
      return parsed.valid ? parsed.value : NaN;
    })
  );

  for (let i = 0; i < nCols; i++) {
    for (let j = i + 1; j < nCols; j++) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (let r = 0; r < rows.length; r++) {
        const xv = colVectors[i][r];
        const yv = colVectors[j][r];
        if (Number.isFinite(xv) && Number.isFinite(yv)) {
          xs.push(xv);
          ys.push(yv);
        }
      }
      if (xs.length >= 3) {
        const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
        const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
        let num = 0;
        let denX = 0;
        let denY = 0;
        for (let k = 0; k < xs.length; k++) {
          const dx = xs[k] - meanX;
          const dy = ys[k] - meanY;
          num += dx * dy;
          denX += dx * dx;
          denY += dy * dy;
        }
        const denom = Math.sqrt(denX * denY);
        const rVal = denom > 0 ? Number((num / denom).toFixed(3)) : 0;
        matrix[i][j] = rVal;
        matrix[j][i] = rVal;
        pairs.push({ colA: numericCols[i], colB: numericCols[j], pearsonR: rVal });
      }
    }
  }

  pairs.sort((a, b) => Math.abs(b.pearsonR) - Math.abs(a.pearsonR));
  return { pairs, matrixCols: numericCols, matrix };
}

function buildQualityReport(
  columns: ColumnProfile[],
  rows: Record<string, string>[]
): DataQualityReport {
  const rowCount = rows.length;
  const colCount = columns.length;
  const totalCells = rowCount * colCount;

  // Duplicate row detection across entire dataset
  const seen = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rows) {
    const key = columns.map((c) => String(row[c.name] ?? '').trim()).join('\u0001');
    if (seen.has(key)) {
      duplicateRowCount += 1;
    } else {
      seen.add(key);
    }
  }
  const duplicateRowPercentage =
    rowCount > 0 ? Number(((duplicateRowCount / rowCount) * 100).toFixed(2)) : 0;

  const totalMissingCells = columns.reduce((sum, c) => sum + c.missingCount, 0);
  const missingCellPercentage =
    totalCells > 0 ? Number(((totalMissingCells / totalCells) * 100).toFixed(2)) : 0;

  const totalInvalidCells = columns.reduce((sum, c) => sum + c.invalidTypeCount, 0);
  const totalInconsistentCells = columns.reduce((sum, c) => sum + c.inconsistentFormattingCount, 0);
  const constantCols = columns.filter((c) => c.isConstant);

  // Transparent rule-based scoring (100 points total)
  const missingRatio = totalCells > 0 ? totalMissingCells / totalCells : 0;
  const completenessPts = Math.max(0, Math.round((35 * (1 - Math.min(1, missingRatio * 2))) * 10) / 10);

  const dupRatio = rowCount > 0 ? duplicateRowCount / rowCount : 0;
  const uniquenessPts = Math.max(0, Math.round((20 * (1 - Math.min(1, dupRatio * 2.5))) * 10) / 10);

  const invalidRatio = totalCells > 0 ? totalInvalidCells / totalCells : 0;
  const typePts = Math.max(0, Math.round((20 * (1 - Math.min(1, invalidRatio * 5))) * 10) / 10);

  const formatRatio = totalCells > 0 ? totalInconsistentCells / totalCells : 0;
  const formatPts = Math.max(0, Math.round((15 * (1 - Math.min(1, formatRatio * 3))) * 10) / 10);

  const constRatio = colCount > 0 ? constantCols.length / colCount : 0;
  const structuralPts = Math.max(0, Math.round((10 * (1 - Math.min(1, constRatio * 2.5))) * 10) / 10);

  const overallScore = Math.min(
    100,
    Math.max(0, Math.round(completenessPts + uniquenessPts + typePts + formatPts + structuralPts))
  );

  const grade: DataQualityReport['grade'] =
    overallScore >= 88
      ? 'Excellent'
      : overallScore >= 72
        ? 'Good'
        : overallScore >= 52
          ? 'Fair'
          : 'Needs Cleaning';

  const rules: QualityRuleBreakdown[] = [
    {
      ruleName: 'Completeness (Missing Values)',
      maxPoints: 35,
      earnedPoints: completenessPts,
      deductionReason:
        totalMissingCells === 0
          ? 'No missing cells detected across the dataset.'
          : `${totalMissingCells} missing cell(s) (${missingCellPercentage}% of all cells).`,
      severity: missingCellPercentage === 0 ? 'good' : missingCellPercentage < 5 ? 'warning' : 'issue',
    },
    {
      ruleName: 'Record Uniqueness (Duplicates)',
      maxPoints: 20,
      earnedPoints: uniquenessPts,
      deductionReason:
        duplicateRowCount === 0
          ? 'All records are unique.'
          : `${duplicateRowCount} exact duplicate row(s) (${duplicateRowPercentage}% of rows).`,
      severity: duplicateRowCount === 0 ? 'good' : duplicateRowPercentage < 5 ? 'warning' : 'issue',
    },
    {
      ruleName: 'Data Type Integrity',
      maxPoints: 20,
      earnedPoints: typePts,
      deductionReason:
        totalInvalidCells === 0
          ? 'All non-missing values conform to inferred column types.'
          : `${totalInvalidCells} value(s) violate their column's primary data type.`,
      severity: totalInvalidCells === 0 ? 'good' : 'issue',
    },
    {
      ruleName: 'Formatting Consistency',
      maxPoints: 15,
      earnedPoints: formatPts,
      deductionReason:
        totalInconsistentCells === 0
          ? 'Consistent formatting, casing, and whitespace across columns.'
          : `${totalInconsistentCells} value(s) show mixed currency, date, casing, or whitespace formatting.`,
      severity: totalInconsistentCells === 0 ? 'good' : 'warning',
    },
    {
      ruleName: 'Structural Variance',
      maxPoints: 10,
      earnedPoints: structuralPts,
      deductionReason:
        constantCols.length === 0
          ? 'All columns carry informative variance.'
          : `${constantCols.length} constant or empty column(s) detected.`,
      severity: constantCols.length === 0 ? 'good' : 'warning',
    },
  ];

  const columnsWithMissing = columns.filter((c) => c.missingCount > 0).map((c) => c.name);
  const columnsWithInvalidTypes = columns.filter((c) => c.invalidTypeCount > 0).map((c) => c.name);
  const columnsWithInconsistentFormatting = columns
    .filter((c) => c.inconsistentFormattingCount > 0)
    .map((c) => c.name);

  const columnsWithPotentialOutliers = columns
    .filter((c) => (c.outlierCount ?? 0) > 0)
    .map((c) => ({
      column: c.name,
      count: c.outlierCount ?? 0,
      percentage: c.outlierPercentage ?? 0,
      note: `Values outside Tukey 1.5×IQR fence (Q1=${c.q1}, Q3=${c.q3}). Review domain context before removing—unusual values may represent valid high-value transactions or events.`,
    }));

  const constantOrIrrelevantColumns = columns
    .filter((c) => c.isPotentiallyIrrelevant && c.irrelevantReason)
    .map((c) => ({
      column: c.name,
      reason: c.irrelevantReason!,
    }));

  const problematicVariables: ProblematicVariable[] = [];
  for (const col of columns) {
    if (col.missingPercentage >= 15) {
      problematicVariables.push({
        column: col.name,
        issueType: 'confirmed_quality',
        detail: `High missingness (${col.missingPercentage}%, ${col.missingCount} rows) may bias models or require careful imputation.`,
      });
    }
    if (col.invalidTypeCount > 0) {
      problematicVariables.push({
        column: col.name,
        issueType: 'confirmed_quality',
        detail: `${col.invalidTypeCount} invalid-type value(s) (e.g., ${col.invalidTypeExamples.join(', ')}) in ${col.inferredType} column.`,
      });
    }
    if (col.inconsistentFormattingCount > 0) {
      problematicVariables.push({
        column: col.name,
        issueType: 'confirmed_quality',
        detail: `${col.inconsistentFormattingCount} inconsistently formatted value(s) (e.g., ${col.inconsistentFormattingExamples.join(', ')}).`,
      });
    }
    if ((col.outlierCount ?? 0) > 0) {
      problematicVariables.push({
        column: col.name,
        issueType: 'potential_outlier',
        detail: `${col.outlierCount} statistical outlier(s) via 1.5×IQR (e.g., ${col.outlierExamples?.join(', ')}). Verify before treating as errors.`,
      });
    }
    if (col.isPotentiallyIrrelevant && col.irrelevantReason) {
      problematicVariables.push({
        column: col.name,
        issueType: 'structural',
        detail: col.irrelevantReason,
      });
    }
  }

  return {
    overallScore,
    grade,
    rules,
    duplicateRowCount,
    duplicateRowPercentage,
    totalMissingCells,
    totalCells,
    missingCellPercentage,
    columnsWithMissing,
    columnsWithInvalidTypes,
    columnsWithInconsistentFormatting,
    columnsWithPotentialOutliers,
    constantOrIrrelevantColumns,
    problematicVariables,
  };
}

export function profileRawRecords(params: {
  fileName: string;
  fileSizeBytes: number;
  fileType: 'csv' | 'xlsx' | 'xls';
  rows: Record<string, string>[];
  headers: string[];
  sheetName?: string;
  availableSheets?: string[];
}): DatasetProfile {
  const cleanHeaders = params.headers.filter((h) => h.trim() !== '');
  if (cleanHeaders.length === 0) {
    throw new Error('No valid column headers were found in this file.');
  }
  if (params.rows.length === 0) {
    throw new Error('The uploaded file contains headers but zero data rows.');
  }

  const columns = cleanHeaders.map((h) => profileColumn(h, params.rows));
  const { pairs, matrixCols, matrix } = computeCorrelations(columns, params.rows);
  const quality = buildQualityReport(columns, params.rows);

  return {
    id: `ds_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    fileName: params.fileName,
    fileSizeBytes: params.fileSizeBytes,
    fileType: params.fileType,
    sheetName: params.sheetName,
    availableSheets: params.availableSheets,
    uploadedAt: new Date().toISOString(),
    rowCount: params.rows.length,
    columnCount: columns.length,
    columns,
    previewRows: params.rows.slice(0, 10),
    rawRows: params.rows,
    correlations: pairs,
    correlationMatrix: {
      columns: matrixCols,
      matrix,
    },
    quality,
  };
}

function normalizeHeadersAndRows(
  rawRows: Record<string, unknown>[]
): { headers: string[]; rows: Record<string, string>[] } {
  if (!rawRows || rawRows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headerSet = new Set<string>();
  for (const r of rawRows) {
    Object.keys(r).forEach((k) => {
      if (k !== '__parsed_extra') headerSet.add(k);
    });
  }
  const headers = Array.from(headerSet).filter((h) => h.trim() !== '');

  const rows = rawRows
    .map((r) => {
      const normalized: Record<string, string> = {};
      for (const h of headers) {
        const val = r[h];
        normalized[h] = val === null || val === undefined ? '' : String(val);
      }
      return normalized;
    })
    .filter((r) => headers.some((h) => r[h].trim() !== ''));

  return { headers, rows };
}

export interface ParsedWorkbookHandle {
  fileName: string;
  fileSizeBytes: number;
  fileType: 'xlsx' | 'xls';
  sheetNames: string[];
  extractSheet: (sheetName: string) => DatasetProfile;
}

export async function parseUploadedFile(file: File): Promise<{
  profile: DatasetProfile;
  workbookHandle?: ParsedWorkbookHandle;
}> {
  if (!file) {
    throw new Error('No file was provided.');
  }
  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty (0 bytes). Please upload a valid CSV or Excel file.`);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `"${file.name}" exceeds the 25 MB browser processing limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['csv', 'xlsx', 'xls'].includes(ext)) {
    throw new Error(
      `Unsupported file format ".${ext || 'unknown'}". PocketPlan AI accepts CSV (.csv) and Excel (.xlsx, .xls) files.`
    );
  }

  if (ext === 'csv') {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(`Could not parse CSV file: ${parsed.errors[0].message}`);
    }

    const { headers, rows } = normalizeHeadersAndRows(parsed.data);
    const profile = profileRawRecords({
      fileName: file.name,
      fileSizeBytes: file.size,
      fileType: 'csv',
      headers,
      rows,
    });
    return { profile };
  }

  // Excel (.xlsx / .xls)
  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  } catch {
    throw new Error(
      `Unable to read "${file.name}". The workbook appears corrupted or password-protected.`
    );
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error(`No worksheets were found inside "${file.name}".`);
  }

  const fileType = ext === 'xls' ? 'xls' : 'xlsx';
  const sheetNames = workbook.SheetNames;

  const extractSheet = (sheetName: string): DatasetProfile => {
    const ws = workbook.Sheets[sheetName];
    if (!ws) {
      throw new Error(`Worksheet "${sheetName}" could not be read.`);
    }
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
      defval: '',
      raw: false,
    });
    const { headers, rows } = normalizeHeadersAndRows(jsonRows);
    return profileRawRecords({
      fileName: file.name,
      fileSizeBytes: file.size,
      fileType,
      headers,
      rows,
      sheetName,
      availableSheets: sheetNames,
    });
  };

  // Pick first non-empty worksheet by default
  let initialProfile: DatasetProfile | null = null;
  let lastErr: Error | null = null;
  for (const sName of sheetNames) {
    try {
      initialProfile = extractSheet(sName);
      break;
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    }
  }

  if (!initialProfile) {
    throw lastErr ?? new Error(`All worksheets in "${file.name}" are empty.`);
  }

  return {
    profile: initialProfile,
    workbookHandle: {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileType,
      sheetNames,
      extractSheet,
    },
  };
}

export function parseCsvStringToProfile(fileName: string, csvText: string): DatasetProfile {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });
  const { headers, rows } = normalizeHeadersAndRows(parsed.data);
  return profileRawRecords({
    fileName,
    fileSizeBytes: new Blob([csvText]).size,
    fileType: 'csv',
    headers,
    rows,
  });
}

export interface PreprocessingOptions {
  trimAndNormalizeFormatting: boolean;
  removeDuplicates: boolean;
  imputeNumericMedian: boolean;
  dropConstantColumns: boolean;
}

export interface PreprocessingPreviewResult {
  beforeRows: number;
  afterRows: number;
  beforeCols: number;
  afterCols: number;
  beforeMissing: number;
  afterMissing: number;
  removedDuplicates: number;
  droppedColumns: string[];
  columns: string[];
  previewRows: Record<string, string>[];
  allCleanedRows: Record<string, string>[];
}

export function generatePreprocessingPreview(
  profile: DatasetProfile,
  options: PreprocessingOptions
): PreprocessingPreviewResult {
  const droppedColumns = options.dropConstantColumns
    ? profile.columns.filter((c) => c.isConstant).map((c) => c.name)
    : [];

  const activeColumns = profile.columns.filter((c) => !droppedColumns.includes(c.name));
  const activeColNames = activeColumns.map((c) => c.name);

  let workingRows = profile.rawRows.map((row) => {
    const next: Record<string, string> = {};
    for (const col of activeColumns) {
      let val = row[col.name] ?? '';
      if (options.trimAndNormalizeFormatting && !isMissingValue(val)) {
        val = val.trim();
        if (col.inferredType === 'numerical') {
          const parsed = parseFlexibleNumber(val);
          if (parsed.valid) val = String(parsed.value);
        } else if (col.inferredType === 'categorical') {
          val = val
            .toLowerCase()
            .replace(/\b\w/g, (ch) => ch.toUpperCase());
        }
      }
      if (options.imputeNumericMedian && col.inferredType === 'numerical' && isMissingValue(val)) {
        if (col.median !== undefined) {
          val = String(col.median);
        }
      }
      next[col.name] = val;
    }
    return next;
  });

  let removedDuplicates = 0;
  if (options.removeDuplicates) {
    const seen = new Set<string>();
    const deduped: Record<string, string>[] = [];
    for (const row of workingRows) {
      const key = activeColNames.map((c) => String(row[c] ?? '').trim()).join('\u0001');
      if (seen.has(key)) {
        removedDuplicates += 1;
      } else {
        seen.add(key);
        deduped.push(row);
      }
    }
    workingRows = deduped;
  }

  let afterMissing = 0;
  for (const row of workingRows) {
    for (const col of activeColNames) {
      if (isMissingValue(row[col])) afterMissing += 1;
    }
  }

  return {
    beforeRows: profile.rowCount,
    afterRows: workingRows.length,
    beforeCols: profile.columnCount,
    afterCols: activeColNames.length,
    beforeMissing: profile.quality.totalMissingCells,
    afterMissing,
    removedDuplicates,
    droppedColumns,
    columns: activeColNames,
    previewRows: workingRows.slice(0, 12),
    allCleanedRows: workingRows,
  };
}

export function buildCompactAnalysisPayload(profile: DatasetProfile) {
  return {
    fileName: profile.fileName,
    sheetName: profile.sheetName,
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    columns: profile.columns.map((c) => ({
      name: c.name,
      inferredType: c.inferredType,
      missingCount: c.missingCount,
      missingPercentage: c.missingPercentage,
      uniqueCount: c.uniqueCount,
      isConstant: c.isConstant,
      isPotentiallyIrrelevant: c.isPotentiallyIrrelevant,
      invalidTypeCount: c.invalidTypeCount,
      inconsistentFormattingCount: c.inconsistentFormattingCount,
      sampleValues: c.sampleValues,
      min: c.min,
      max: c.max,
      mean: c.mean,
      median: c.median,
      stdDev: c.stdDev,
      outlierCount: c.outlierCount,
      topValues: c.topValues?.slice(0, 5),
      minDate: c.minDate,
      maxDate: c.maxDate,
    })),
    quality: {
      overallScore: profile.quality.overallScore,
      grade: profile.quality.grade,
      duplicateRowCount: profile.quality.duplicateRowCount,
      missingCellPercentage: profile.quality.missingCellPercentage,
      columnsWithMissing: profile.quality.columnsWithMissing,
      columnsWithInvalidTypes: profile.quality.columnsWithInvalidTypes,
      columnsWithInconsistentFormatting: profile.quality.columnsWithInconsistentFormatting,
      columnsWithPotentialOutliers: profile.quality.columnsWithPotentialOutliers,
      constantOrIrrelevantColumns: profile.quality.constantOrIrrelevantColumns,
    },
    correlations: profile.correlations.slice(0, 20),
    sampleRows: profile.previewRows.slice(0, 10),
  };
}
