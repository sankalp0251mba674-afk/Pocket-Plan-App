import type { DatasetProfile, GeminiAnalysisResult } from '../types/analytics';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildMarkdownReport(
  profile: DatasetProfile,
  analysis: GeminiAnalysisResult | null
): string {
  const analysisDate = analysis?.analyzedAt
    ? new Date(analysis.analyzedAt).toLocaleString()
    : new Date().toLocaleString();

  const lines: string[] = [];
  lines.push(`# PocketPlan AI – Intelligent Data Analytics Report`);
  lines.push(`**Dataset:** ${profile.fileName}${profile.sheetName ? ` (Sheet: ${profile.sheetName})` : ''}`);
  lines.push(`**Analysis Date:** ${analysisDate}`);
  lines.push(`**Model Advisory Engine:** ${analysis?.modelUsed ?? 'Profiling Only'}`);
  lines.push('');

  lines.push(`## 1. Dataset Overview`);
  lines.push(`- **Total Rows:** ${profile.rowCount.toLocaleString()}`);
  lines.push(`- **Total Columns:** ${profile.columnCount}`);
  lines.push(`- **File Size:** ${(profile.fileSizeBytes / 1024).toFixed(1)} KB`);
  if (analysis) {
    lines.push(`- **Domain Summary:** ${analysis.datasetDomainSummary}`);
    lines.push(`- **Dataset Representation:** ${analysis.whatDatasetRepresents}`);
  }
  lines.push('');

  lines.push(`## 2. Data Profiling`);
  lines.push(`| Column | Type | Missing (%) | Unique | Summary Statistics / Top Values |`);
  lines.push(`| --- | --- | --- | --- | --- |`);
  for (const c of profile.columns) {
    const summary =
      c.inferredType === 'numerical'
        ? `Mean: ${c.mean}, Median: ${c.median}, StdDev: ${c.stdDev}, Range: [${c.min}, ${c.max}]`
        : c.inferredType === 'date'
          ? `Span: ${c.minDate ?? 'N/A'} to ${c.maxDate ?? 'N/A'}`
          : c.topValues
              ?.slice(0, 3)
              .map((t) => `${t.value} (${t.count})`)
              .join(', ') ?? 'N/A';
    lines.push(`| ${c.name} | ${c.inferredType} | ${c.missingCount} (${c.missingPercentage}%) | ${c.uniqueCount} | ${summary} |`);
  }
  lines.push('');

  lines.push(`## 3. Data Quality Assessment`);
  lines.push(`- **Overall Data Quality Score:** ${profile.quality.overallScore} / 100 (${profile.quality.grade})`);
  lines.push(`- **Missing Cells:** ${profile.quality.totalMissingCells} / ${profile.quality.totalCells} (${profile.quality.missingCellPercentage}%)`);
  lines.push(`- **Exact Duplicate Rows:** ${profile.quality.duplicateRowCount} (${profile.quality.duplicateRowPercentage}%)`);
  for (const r of profile.quality.rules) {
    lines.push(`- **${r.ruleName}:** ${r.earnedPoints}/${r.maxPoints} pts — ${r.deductionReason}`);
  }
  if (profile.quality.columnsWithPotentialOutliers.length > 0) {
    lines.push(`- **Potential Statistical Outliers (1.5×IQR, review before removing):**`);
    for (const o of profile.quality.columnsWithPotentialOutliers) {
      lines.push(`  - ${o.column}: ${o.count} rows (${o.percentage}%)`);
    }
  }
  lines.push('');

  if (analysis) {
    lines.push(`## 4. Identified Analytical Objectives`);
    for (const obj of analysis.analyticalObjectives) {
      lines.push(`### ${obj.objectiveTitle} (${obj.analyticalApproach})`);
      lines.push(`- **Target Variable:** ${obj.targetVariable}`);
      lines.push(`- **Input Variables:** ${obj.relevantInputVariables.join(', ')}`);
      lines.push(`- **Feasibility:** ${obj.feasibilityStatus} — ${obj.feasibilityNote}`);
      lines.push('');
    }

    lines.push(`## 5. Algorithm Recommendations`);
    for (const obj of analysis.analyticalObjectives) {
      lines.push(`### Objective: ${obj.objectiveTitle}`);
      for (const alg of obj.algorithms) {
        lines.push(`- **Rank #${alg.rank}: ${alg.algorithmName}** (${alg.suitabilityLevel} · Advisory Fit Index: ${alg.suitabilityScore}/100)`);
        lines.push(`  - *Rationale:* ${alg.whyRecommended}`);
        lines.push(`  - *Advantages:* ${alg.advantages.join('; ')}`);
        lines.push(`  - *Disadvantages:* ${alg.disadvantages.join('; ')}`);
        lines.push(`  - *Preparation:* ${alg.dataPreparationRequirements.join('; ')}`);
      }
      lines.push('');
    }

    lines.push(`## 6. Best Algorithm for Each Objective`);
    for (const obj of analysis.analyticalObjectives) {
      lines.push(`- **${obj.objectiveTitle}:** ${obj.bestAlgorithmName}`);
    }
    lines.push('');

    lines.push(`## 7. Recommended Statistical Techniques`);
    for (const stat of analysis.statisticalTechniques) {
      lines.push(`- **${stat.techniqueName}** (${stat.relevanceLevel} · ${stat.category}): ${stat.whyRelevant} *Reveals:* ${stat.whatItReveals}`);
    }
    lines.push('');

    lines.push(`## 8. Business Applications`);
    for (const obj of analysis.analyticalObjectives) {
      lines.push(`### ${obj.objectiveTitle}`);
      lines.push(`- **Business Problem:** ${obj.businessInsight.businessProblem}`);
      lines.push(`- **Observed Data Facts:** ${obj.businessInsight.actualDataObservations.join(' | ')}`);
      lines.push(`- **Potential Model Outcomes (Requires Execution):** ${obj.businessInsight.potentialModelOutcomes.join(' | ')}`);
      lines.push(`- **Management Decisions:** ${obj.businessInsight.managementDecisions.join(' | ')}`);
      lines.push(`- **Expected Benefits:** ${obj.businessInsight.potentialFinancialOrOperationalBenefits.join(' | ')}`);
      lines.push('');
    }

    lines.push(`## 9. Limitations & Data Sufficiency`);
    lines.push(`- **ML Readiness:** ${analysis.dataSufficiencyAssessment.assessmentSummary}`);
    for (const lim of analysis.overallLimitations) {
      lines.push(`- ${lim}`);
    }
    lines.push('');

    lines.push(`## 10. Final AI-Generated Recommendations`);
    for (const rec of analysis.executiveRecommendations) {
      lines.push(`- ${rec}`);
    }
  } else {
    lines.push(`> *Gemini AI analysis has not been executed for this dataset yet. Run AI analysis to populate sections 4–10.*`);
  }

  return lines.join('\n');
}

export function buildHtmlReport(
  profile: DatasetProfile,
  analysis: GeminiAnalysisResult | null
): string {
  const analysisDate = analysis?.analyzedAt
    ? new Date(analysis.analyzedAt).toLocaleString()
    : new Date().toLocaleString();

  const colRows = profile.columns
    .map((c) => {
      const stats =
        c.inferredType === 'numerical'
          ? `Mean ${c.mean}, Median ${c.median}, SD ${c.stdDev}, [${c.min} – ${c.max}]`
          : c.inferredType === 'date'
            ? `${c.minDate ?? 'N/A'} to ${c.maxDate ?? 'N/A'}`
            : c.topValues?.slice(0, 3).map((t) => `${t.value} (${t.count})`).join(', ') ?? '';
      return `<tr>
        <td><strong>${escapeHtml(c.name)}</strong></td>
        <td>${escapeHtml(c.inferredType)}</td>
        <td>${c.missingCount} (${c.missingPercentage}%)</td>
        <td>${c.uniqueCount}</td>
        <td>${escapeHtml(stats)}</td>
      </tr>`;
    })
    .join('');

  const objectivesHtml = analysis
    ? analysis.analyticalObjectives
        .map(
          (obj) => `
      <div class="card">
        <h3>${escapeHtml(obj.objectiveTitle)} <span class="muted">(${escapeHtml(obj.analyticalApproach)})</span></h3>
        <p><strong>Best-Suited Algorithm:</strong> ${escapeHtml(obj.bestAlgorithmName)}</p>
        <p><strong>Target:</strong> ${escapeHtml(obj.targetVariable)} | <strong>Inputs:</strong> ${escapeHtml(obj.relevantInputVariables.join(', '))}</p>
        <p><strong>Feasibility:</strong> ${escapeHtml(obj.feasibilityStatus)} — ${escapeHtml(obj.feasibilityNote)}</p>
        <table>
          <thead><tr><th>Rank</th><th>Algorithm</th><th>Suitability</th><th>Advisory Fit</th><th>Why Recommended</th></tr></thead>
          <tbody>
            ${obj.algorithms
              .map(
                (a) => `<tr>
                <td>#${a.rank}</td>
                <td><strong>${escapeHtml(a.algorithmName)}</strong></td>
                <td>${escapeHtml(a.suitabilityLevel)}</td>
                <td>${a.suitabilityScore}/100</td>
                <td>${escapeHtml(a.whyRecommended)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
        <p><strong>Business Problem:</strong> ${escapeHtml(obj.businessInsight.businessProblem)}</p>
        <p><strong>Observed Facts:</strong> ${escapeHtml(obj.businessInsight.actualDataObservations.join('; '))}</p>
        <p><strong>Potential Outcomes (Pending Model Training):</strong> ${escapeHtml(obj.businessInsight.potentialModelOutcomes.join('; '))}</p>
      </div>`
        )
        .join('')
    : '<p>AI analysis not yet completed.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>PocketPlan AI Report – ${escapeHtml(profile.fileName)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; max-width: 960px; margin: 40px auto; padding: 0 24px; line-height: 1.6; }
  h1 { color: #0f254a; margin-bottom: 4px; }
  h2 { color: #1e3a8a; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-top: 32px; }
  h3 { color: #0f172a; margin-bottom: 6px; }
  .meta { color: #475569; font-size: 14px; margin-bottom: 24px; }
  .muted { color: #64748b; font-weight: 400; font-size: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0; }
  .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #f8fafc; }
  .kpi-label { font-size: 12px; color: #64748b; }
  .kpi-val { font-size: 20px; font-weight: 700; color: #0f254a; }
  .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
  th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; font-weight: 600; }
</style>
</head>
<body>
  <h1>PocketPlan AI – Intelligent Data Analytics Report</h1>
  <div class="meta">
    Dataset: <strong>${escapeHtml(profile.fileName)}</strong>${profile.sheetName ? ` (Sheet: ${escapeHtml(profile.sheetName)})` : ''} ·
    Analysis Date: <strong>${escapeHtml(analysisDate)}</strong>
  </div>

  <h2>1. Dataset Overview</h2>
  <div class="grid">
    <div class="kpi"><div class="kpi-label">Total Rows</div><div class="kpi-val">${profile.rowCount.toLocaleString()}</div></div>
    <div class="kpi"><div class="kpi-label">Total Columns</div><div class="kpi-val">${profile.columnCount}</div></div>
    <div class="kpi"><div class="kpi-label">Quality Score</div><div class="kpi-val">${profile.quality.overallScore}/100</div></div>
    <div class="kpi"><div class="kpi-label">Duplicates</div><div class="kpi-val">${profile.quality.duplicateRowCount}</div></div>
  </div>
  ${analysis ? `<p><strong>Domain:</strong> ${escapeHtml(analysis.datasetDomainSummary)}</p><p>${escapeHtml(analysis.whatDatasetRepresents)}</p>` : ''}

  <h2>2. Data Profiling</h2>
  <table>
    <thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Unique</th><th>Calculated Summary</th></tr></thead>
    <tbody>${colRows}</tbody>
  </table>

  <h2>3. Data Quality Assessment (${profile.quality.grade})</h2>
  <ul>
    ${profile.quality.rules.map((r) => `<li><strong>${escapeHtml(r.ruleName)}:</strong> ${r.earnedPoints}/${r.maxPoints} pts — ${escapeHtml(r.deductionReason)}</li>`).join('')}
  </ul>

  <h2>4–8. Analytical Objectives, Algorithm Recommendations & Business Applications</h2>
  ${objectivesHtml}

  ${
    analysis
      ? `
  <h2>7. Recommended Statistical Techniques</h2>
  <ul>
    ${analysis.statisticalTechniques.map((s) => `<li><strong>${escapeHtml(s.techniqueName)}</strong> (${escapeHtml(s.relevanceLevel)}): ${escapeHtml(s.whyRelevant)}</li>`).join('')}
  </ul>

  <h2>9. Limitations</h2>
  <ul>
    <li>${escapeHtml(analysis.dataSufficiencyAssessment.assessmentSummary)}</li>
    ${analysis.overallLimitations.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
  </ul>

  <h2>10. Final AI-Generated Recommendations</h2>
  <ul>
    ${analysis.executiveRecommendations.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
  </ul>`
      : ''
  }
</body>
</html>`;
}
