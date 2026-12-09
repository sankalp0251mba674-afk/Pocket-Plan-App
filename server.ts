import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetDomainSummary: {
      type: Type.STRING,
      description: 'Concise 1-sentence domain classification of the dataset (e.g., Personal Student Finance Ledger, Retail Customer Transaction Log).',
    },
    whatDatasetRepresents: {
      type: Type.STRING,
      description: 'Clear 2-3 sentence explanation of what the uploaded dataset represents, the unit of observation (what one row represents), and key measured dimensions.',
    },
    dataSufficiencyAssessment: {
      type: Type.OBJECT,
      properties: {
        isSufficientForML: { type: Type.BOOLEAN },
        assessmentSummary: {
          type: Type.STRING,
          description: 'Honest evaluation of whether row count, feature richness, and data quality support machine learning vs exploratory/statistical analysis.',
        },
        warnings: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        additionalDataSuggestions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['isSufficientForML', 'assessmentSummary', 'warnings', 'additionalDataSuggestions'],
    },
    identifiedBusinessProblems: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 specific business or decision-making problems addressable with this exact dataset.',
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      description: '2 to 4 distinct analytical objectives discovered from the dataset schema and statistics.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          objectiveTitle: { type: Type.STRING },
          analyticalApproach: {
            type: Type.STRING,
            description: 'Analytical paradigm such as Regression, Classification, Clustering, Time-Series Forecasting, Anomaly Detection, Association Rule Mining, Dimensionality Reduction, or Inferential Statistics.',
          },
          targetVariable: {
            type: Type.STRING,
            description: 'Exact column name if supervised, or "None (Unsupervised)" if unsupervised or descriptive.',
          },
          relevantInputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          feasibilityStatus: {
            type: Type.STRING,
            description: 'Must be one of: Directly Feasible, Ready with Cleaning, Requires Additional Data, Exploratory Only',
          },
          feasibilityNote: { type: Type.STRING },
          bestAlgorithmName: { type: Type.STRING },
          algorithms: {
            type: Type.ARRAY,
            description: '2 to 4 ranked algorithms or statistical models dynamically selected for this specific objective and dataset.',
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                approachCategory: { type: Type.STRING },
                suitabilityLevel: {
                  type: Type.STRING,
                  description: 'Must be one of: Optimal, High, Moderate, Exploratory',
                },
                suitabilityScore: {
                  type: Type.INTEGER,
                  description: 'Qualitative advisory fit score from 1 to 100 based on dataset fit (NOT experimental model accuracy).',
                },
                isBestForObjective: { type: Type.BOOLEAN },
                whyRecommended: { type: Type.STRING },
                requiredInputVariables: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                targetVariable: { type: Type.STRING },
                advantages: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                disadvantages: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                dataPreparationRequirements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                expectedBusinessOutcome: { type: Type.STRING },
                limitations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'rank',
                'algorithmName',
                'approachCategory',
                'suitabilityLevel',
                'suitabilityScore',
                'isBestForObjective',
                'whyRecommended',
                'requiredInputVariables',
                'targetVariable',
                'advantages',
                'disadvantages',
                'dataPreparationRequirements',
                'expectedBusinessOutcome',
                'limitations',
              ],
            },
          },
          businessInsight: {
            type: Type.OBJECT,
            properties: {
              businessProblem: { type: Type.STRING },
              patternsToDiscover: { type: Type.ARRAY, items: { type: Type.STRING } },
              managementDecisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              potentialFinancialOrOperationalBenefits: { type: Type.ARRAY, items: { type: Type.STRING } },
              actualDataObservations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Facts directly observed in the calculated dataset profiling/statistics (never fabricated).',
              },
              potentialModelOutcomes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Hypothesized outcomes that require training and validating the model to confirm.',
              },
              limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'businessProblem',
              'patternsToDiscover',
              'managementDecisions',
              'potentialFinancialOrOperationalBenefits',
              'actualDataObservations',
              'potentialModelOutcomes',
              'limitations',
            ],
          },
        },
        required: [
          'id',
          'objectiveTitle',
          'analyticalApproach',
          'targetVariable',
          'relevantInputVariables',
          'feasibilityStatus',
          'feasibilityNote',
          'bestAlgorithmName',
          'algorithms',
          'businessInsight',
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      description: '3 to 6 statistical and analytical techniques relevant specifically to the uploaded dataset.',
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          category: { type: Type.STRING },
          relevanceLevel: {
            type: Type.STRING,
            description: 'Must be one of: Essential, Recommended, Optional',
          },
          whyRelevant: { type: Type.STRING },
          applicableColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          whatItReveals: { type: Type.STRING },
          assumptionsOrCaveats: { type: Type.STRING },
        },
        required: [
          'techniqueName',
          'category',
          'relevanceLevel',
          'whyRelevant',
          'applicableColumns',
          'whatItReveals',
          'assumptionsOrCaveats',
        ],
      },
    },
    preprocessingRecommendations: {
      type: Type.ARRAY,
      description: 'Ordered preprocessing steps strictly grounded in the detected data quality findings and column types.',
      items: {
        type: Type.OBJECT,
        properties: {
          stepOrder: { type: Type.INTEGER },
          stepName: { type: Type.STRING },
          category: { type: Type.STRING },
          affectedColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          priority: {
            type: Type.STRING,
            description: 'Must be one of: Critical, High, Medium, Low',
          },
          whyNecessary: { type: Type.STRING },
          recommendedMethod: { type: Type.STRING },
          previewEffect: { type: Type.STRING },
        },
        required: [
          'stepOrder',
          'stepName',
          'category',
          'affectedColumns',
          'priority',
          'whyNecessary',
          'recommendedMethod',
          'previewEffect',
        ],
      },
    },
    recommendedVisualizations: {
      type: Type.ARRAY,
      description: '3 to 5 charts strictly referencing actual column names from the dataset.',
      items: {
        type: Type.OBJECT,
        properties: {
          chartType: {
            type: Type.STRING,
            description: 'Must be one of: bar, pie, histogram, line, scatter, missing, correlation',
          },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          xColumn: { type: Type.STRING },
          yColumn: { type: Type.STRING },
        },
        required: ['chartType', 'title', 'description'],
      },
    },
    executiveRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    overallLimitations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'datasetDomainSummary',
    'whatDatasetRepresents',
    'dataSufficiencyAssessment',
    'identifiedBusinessProblems',
    'analyticalObjectives',
    'statisticalTechniques',
    'preprocessingRecommendations',
    'recommendedVisualizations',
    'executiveRecommendations',
    'overallLimitations',
  ],
};

interface AnalyzeRequestBody {
  fileName: string;
  sheetName?: string;
  rowCount: number;
  columnCount: number;
  columns: unknown[];
  quality: unknown;
  correlations: unknown[];
  sampleRows: Record<string, unknown>[];
}

async function generateAnalysisWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  maxRetries = 1
): Promise<{ text: string; modelUsed: string }> {
  const systemInstruction = `You are PocketPlan AI, a senior Data Scientist, Quantitative Financial Analyst, and Machine Learning Architect.
Your role is to analyze the provided dataset profile (exact schema, calculated summary statistics, data quality audit, pairwise correlations, and sample rows) and deliver deeply tailored, intellectually honest analytical guidance.

CRITICAL RULES:
1. Ground every observation in the EXACT column names, row count, data types, and calculated statistics provided. Never invent statistics or reference columns that do not exist in the dataset.
2. Dynamically select machine learning algorithms and statistical methods tailored to this specific dataset's size, feature types (numerical, categorical, date, text), missingness, and structure. Never limit yourself to a fixed canned list—consider appropriate models across regression, classification, clustering, time-series forecasting, anomaly detection, association rules, survival/panel/GLM/Bayesian/NLP methods, or classical inferential statistics.
3. If the dataset has very few rows (e.g., < 50 rows), mixed/noisy variables, or lacks a clear supervised target variable, explicitly state that limitation! Prefer simpler statistical techniques or unsupervised clustering/anomaly detection rather than forcing complex ML models.
4. Clearly distinguish between:
   - actualDataObservations: verifiable facts directly observed in the profiling summary & statistics.
   - potentialModelOutcomes: hypothesized outcomes that require model training, validation, and testing (never claim a model has already been trained or achieved a measured accuracy).
5. The suitabilityScore (1-100) represents qualitative methodological suitability based on dataset characteristics—never present it as measured predictive accuracy.
6. Only recommend visualizations whose chartType matches the actual column types present (e.g., only recommend "line" if a date/temporal column exists; only recommend "scatter" or "correlation" if >= 2 numerical columns exist).
7. Keep responses concise and well-structured: 2–3 objectives, 2–3 ranked algorithms per objective, 3–4 statistical techniques, and 3–4 preprocessing steps.`;

  const attempts: { model: string; level: ThinkingLevel }[] = [
    { model: MODEL_NAME, level: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite', level: ThinkingLevel.MINIMAL },
  ];

  let lastError: unknown;
  for (const cfg of attempts) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: cfg.model,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
            thinkingConfig: {
              thinkingLevel: cfg.level,
            },
          },
        });

        const text = response.text?.trim();
        if (!text) {
          throw new Error('Gemini returned an empty analysis response.');
        }
        return { text, modelUsed: cfg.model };
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('ETIMEDOUT');
        if (!isTransient) {
          throw err;
        }
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
        }
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const ai = getGeminiClient();
    res.json({
      ok: true,
      aiConfigured: ai !== null,
      model: MODEL_NAME,
    });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
        code: 'API_KEY_MISSING',
        details:
          'Configure GEMINI_API_KEY in the AI Studio Settings > Secrets panel (or local .env) and restart the server.',
      });
      return;
    }

    const body = req.body as Partial<AnalyzeRequestBody> | undefined;
    if (
      !body ||
      typeof body.fileName !== 'string' ||
      typeof body.rowCount !== 'number' ||
      typeof body.columnCount !== 'number' ||
      !Array.isArray(body.columns) ||
      body.columns.length === 0
    ) {
      res.status(400).json({
        error: 'Invalid dataset summary payload.',
        code: 'INVALID_PAYLOAD',
        details: 'Dataset profile must include fileName, rowCount, columnCount, and non-empty columns metadata.',
      });
      return;
    }

    if (body.rowCount <= 0) {
      res.status(400).json({
        error: 'Cannot analyze an empty dataset (0 rows).',
        code: 'EMPTY_DATASET',
      });
      return;
    }

    const sanitizedPayload = {
      fileName: body.fileName.slice(0, 180),
      sheetName: typeof body.sheetName === 'string' ? body.sheetName.slice(0, 100) : undefined,
      rowCount: body.rowCount,
      columnCount: body.columnCount,
      columns: body.columns.slice(0, 80),
      quality: body.quality,
      correlations: Array.isArray(body.correlations) ? body.correlations.slice(0, 40) : [],
      sampleRows: Array.isArray(body.sampleRows) ? body.sampleRows.slice(0, 12) : [],
    };

    const prompt = `Analyze the following profiled dataset and produce a comprehensive analytical advisory JSON response.

DATASET METADATA & PROFILING SUMMARY:
${JSON.stringify(sanitizedPayload, null, 2)}

Remember:
- Tailor every objective, algorithm recommendation, statistical technique, preprocessing step, and business insight strictly to this dataset's exact columns, data types, quality findings, and row count (${sanitizedPayload.rowCount} rows).
- Highlight the single best-suited algorithm for each objective (setting isBestForObjective: true on rank 1 and matching bestAlgorithmName).
- Separate confirmed data observations from hypothetical outcomes requiring future model training.`;

    try {
      const { text: rawJson, modelUsed } = await generateAnalysisWithRetry(ai, prompt);
      const parsed = JSON.parse(rawJson);

      res.json({
        ...parsed,
        analyzedAt: new Date().toISOString(),
        modelUsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error calling Gemini API';
      console.error('Gemini analysis error:', message);

      let status = 500;
      let code = 'GEMINI_ANALYSIS_FAILED';
      let userMessage = 'Failed to complete Gemini AI dataset analysis.';

      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        status = 403;
        code = 'API_KEY_INVALID';
        userMessage =
          'Gemini API key was rejected. Please verify your GEMINI_API_KEY in the Settings > Secrets panel.';
      } else if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        status = 429;
        code = 'RATE_LIMITED';
        userMessage =
          'Gemini API rate or quota limit reached. Please wait a moment and try again or check your billing quota in Settings > Secrets.';
      } else if (message.includes('503') || message.includes('UNAVAILABLE')) {
        status = 503;
        code = 'SERVICE_UNAVAILABLE';
        userMessage =
          'Gemini AI service is experiencing temporary high demand. Please retry in a few seconds.';
      } else if (message.includes('NOT_FOUND') || message.includes('404')) {
        status = 502;
        code = 'MODEL_NOT_FOUND';
        userMessage = `Configured Gemini model (${MODEL_NAME}) was not found by the API.`;
      }

      res.status(status).json({
        error: userMessage,
        code,
        details: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PocketPlan AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
