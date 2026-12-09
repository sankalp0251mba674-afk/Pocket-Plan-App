export type ColumnType = 'numerical' | 'categorical' | 'date' | 'text' | 'boolean';

export interface HistogramBin {
  range: string;
  count: number;
  min: number;
  max: number;
}

export interface ValueCount {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: ColumnType;
  secondaryTypesDetected: string[];
  totalCount: number;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  isConstant: boolean;
  isPotentiallyIrrelevant: boolean;
  irrelevantReason?: string;
  inconsistentFormattingCount: number;
  inconsistentFormattingExamples: string[];
  invalidTypeCount: number;
  invalidTypeExamples: string[];
  sampleValues: string[];
  // Numerical stats
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  q1?: number;
  q3?: number;
  iqr?: number;
  skewness?: number;
  outlierCount?: number;
  outlierPercentage?: number;
  outlierExamples?: number[];
  histogram?: HistogramBin[];
  // Categorical / text / boolean stats
  topValues?: ValueCount[];
  // Date stats
  minDate?: string;
  maxDate?: string;
  dateSpanDays?: number;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  pearsonR: number;
}

export interface QualityRuleBreakdown {
  ruleName: string;
  maxPoints: number;
  earnedPoints: number;
  deductionReason: string;
  severity: 'good' | 'warning' | 'issue';
}

export interface ProblematicVariable {
  column: string;
  issueType: 'confirmed_quality' | 'potential_outlier' | 'structural';
  detail: string;
}

export interface DataQualityReport {
  overallScore: number;
  grade: 'Excellent' | 'Good' | 'Fair' | 'Needs Cleaning';
  rules: QualityRuleBreakdown[];
  duplicateRowCount: number;
  duplicateRowPercentage: number;
  totalMissingCells: number;
  totalCells: number;
  missingCellPercentage: number;
  columnsWithMissing: string[];
  columnsWithInvalidTypes: string[];
  columnsWithInconsistentFormatting: string[];
  columnsWithPotentialOutliers: {
    column: string;
    count: number;
    percentage: number;
    note: string;
  }[];
  constantOrIrrelevantColumns: {
    column: string;
    reason: string;
  }[];
  problematicVariables: ProblematicVariable[];
}

export interface DatasetProfile {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: 'csv' | 'xlsx' | 'xls';
  sheetName?: string;
  availableSheets?: string[];
  uploadedAt: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnProfile[];
  previewRows: Record<string, string>[];
  rawRows: Record<string, string>[];
  correlations: CorrelationPair[];
  correlationMatrix: {
    columns: string[];
    matrix: number[][];
  };
  quality: DataQualityReport;
}

export interface AlgorithmRecommendationItem {
  rank: number;
  algorithmName: string;
  approachCategory: string;
  suitabilityLevel: 'Optimal' | 'High' | 'Moderate' | 'Exploratory';
  suitabilityScore: number;
  isBestForObjective: boolean;
  whyRecommended: string;
  requiredInputVariables: string[];
  targetVariable: string;
  advantages: string[];
  disadvantages: string[];
  dataPreparationRequirements: string[];
  expectedBusinessOutcome: string;
  limitations: string[];
}

export interface BusinessInsightDetail {
  businessProblem: string;
  patternsToDiscover: string[];
  managementDecisions: string[];
  potentialFinancialOrOperationalBenefits: string[];
  actualDataObservations: string[];
  potentialModelOutcomes: string[];
  limitations: string[];
}

export interface AnalyticalObjective {
  id: string;
  objectiveTitle: string;
  analyticalApproach: string;
  targetVariable: string;
  relevantInputVariables: string[];
  feasibilityStatus: 'Directly Feasible' | 'Ready with Cleaning' | 'Requires Additional Data' | 'Exploratory Only';
  feasibilityNote: string;
  bestAlgorithmName: string;
  algorithms: AlgorithmRecommendationItem[];
  businessInsight: BusinessInsightDetail;
}

export interface StatisticalTechniqueRecommendation {
  techniqueName: string;
  category: string;
  relevanceLevel: 'Essential' | 'Recommended' | 'Optional';
  whyRelevant: string;
  applicableColumns: string[];
  whatItReveals: string;
  assumptionsOrCaveats: string;
}

export interface PreprocessingRecommendation {
  stepOrder: number;
  stepName: string;
  category: string;
  affectedColumns: string[];
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  whyNecessary: string;
  recommendedMethod: string;
  previewEffect: string;
}

export interface RecommendedVisualization {
  chartType: 'bar' | 'pie' | 'histogram' | 'line' | 'scatter' | 'missing' | 'correlation';
  title: string;
  description: string;
  xColumn?: string;
  yColumn?: string;
}

export interface GeminiAnalysisResult {
  datasetDomainSummary: string;
  whatDatasetRepresents: string;
  dataSufficiencyAssessment: {
    isSufficientForML: boolean;
    assessmentSummary: string;
    warnings: string[];
    additionalDataSuggestions: string[];
  };
  identifiedBusinessProblems: string[];
  analyticalObjectives: AnalyticalObjective[];
  statisticalTechniques: StatisticalTechniqueRecommendation[];
  preprocessingRecommendations: PreprocessingRecommendation[];
  recommendedVisualizations: RecommendedVisualization[];
  executiveRecommendations: string[];
  overallLimitations: string[];
  analyzedAt: string;
  modelUsed: string;
}

export interface AnalyzedDatasetRecord {
  id: string;
  profile: DatasetProfile;
  aiAnalysis: GeminiAnalysisResult | null;
  aiStatus: 'idle' | 'analyzing' | 'completed' | 'error';
  aiError?: string;
}

export type NavSection =
  | 'dashboard'
  | 'upload'
  | 'profiling'
  | 'insights'
  | 'algorithms'
  | 'statistics'
  | 'business'
  | 'reports';
