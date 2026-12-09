import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
} from 'recharts';
import type { DatasetProfile } from '../types/analytics';
import { isMissingValue, parseFlexibleDate, parseFlexibleNumber } from '../utils/dataProcessor';

interface DynamicChartsProps {
  profile: DatasetProfile;
  preferredX?: string;
  preferredY?: string;
}

const CHART_COLORS = ['#0F254A', '#6D28D9', '#1E3A8A', '#0D9488', '#D97706', '#475569', '#7C3AED', '#2563EB'];

export const DynamicCharts: React.FC<DynamicChartsProps> = ({
  profile,
  preferredX,
  preferredY,
}) => {
  const numericCols = useMemo(
    () =>
      profile.columns.filter(
        (c) => c.inferredType === 'numerical' && !c.isConstant && !c.isPotentiallyIrrelevant
      ),
    [profile.columns]
  );

  const categoricalCols = useMemo(
    () =>
      profile.columns.filter(
        (c) =>
          (c.inferredType === 'categorical' || c.inferredType === 'boolean') &&
          !c.isConstant &&
          (c.topValues?.length ?? 0) > 0
      ),
    [profile.columns]
  );

  const dateCols = useMemo(
    () => profile.columns.filter((c) => c.inferredType === 'date'),
    [profile.columns]
  );

  const [selectedHistCol, setSelectedHistCol] = useState<string>(
    () => (preferredY && numericCols.some((c) => c.name === preferredY) ? preferredY : numericCols[0]?.name ?? '')
  );
  const [selectedCatCol, setSelectedCatCol] = useState<string>(
    () =>
      preferredX && categoricalCols.some((c) => c.name === preferredX)
        ? preferredX
        : categoricalCols[0]?.name ?? ''
  );
  const [catChartMode, setCatChartMode] = useState<'bar' | 'pie'>('bar');
  const [scatterX, setScatterX] = useState<string>(numericCols[0]?.name ?? '');
  const [scatterY, setScatterY] = useState<string>(numericCols[1]?.name ?? numericCols[0]?.name ?? '');
  const [lineDateCol, setLineDateCol] = useState<string>(dateCols[0]?.name ?? '');
  const [lineValueCol, setLineValueCol] = useState<string>(numericCols[0]?.name ?? '');

  // Missing values chart data
  const missingData = useMemo(
    () =>
      profile.columns
        .filter((c) => c.missingCount > 0)
        .map((c) => ({
          column: c.name.length > 18 ? `${c.name.slice(0, 16)}…` : c.name,
          fullName: c.name,
          missingCount: c.missingCount,
          missingPct: c.missingPercentage,
        }))
        .sort((a, b) => b.missingCount - a.missingCount),
    [profile.columns]
  );

  const activeHistCol =
    numericCols.find((c) => c.name === selectedHistCol) ?? numericCols[0] ?? null;

  const activeCatCol =
    categoricalCols.find((c) => c.name === selectedCatCol) ?? categoricalCols[0] ?? null;

  const scatterData = useMemo(() => {
    if (!scatterX || !scatterY) return [];
    const pts: { x: number; y: number }[] = [];
    for (const row of profile.rawRows) {
      const rx = row[scatterX] ?? '';
      const ry = row[scatterY] ?? '';
      if (isMissingValue(rx) || isMissingValue(ry)) continue;
      const px = parseFlexibleNumber(rx);
      const py = parseFlexibleNumber(ry);
      if (px.valid && py.valid) {
        pts.push({ x: px.value, y: py.value });
      }
      if (pts.length >= 400) break;
    }
    return pts;
  }, [profile.rawRows, scatterX, scatterY]);

  const timeSeriesData = useMemo(() => {
    if (!lineDateCol || !lineValueCol) return [];
    const grouped = new Map<string, { ts: number; sum: number; count: number }>();
    for (const row of profile.rawRows) {
      const rd = row[lineDateCol] ?? '';
      const rv = row[lineValueCol] ?? '';
      if (isMissingValue(rd) || isMissingValue(rv)) continue;
      const pd = parseFlexibleDate(rd);
      const pv = parseFlexibleNumber(rv);
      if (pd.valid && pv.valid) {
        const key = new Date(pd.timestamp).toISOString().slice(0, 10);
        const cur = grouped.get(key) ?? { ts: pd.timestamp, sum: 0, count: 0 };
        cur.sum += pv.value;
        cur.count += 1;
        grouped.set(key, cur);
      }
    }
    return Array.from(grouped.entries())
      .sort((a, b) => a[1].ts - b[1].ts)
      .slice(0, 60)
      .map(([date, info]) => ({
        date,
        average: Number((info.sum / info.count).toFixed(2)),
        total: Number(info.sum.toFixed(2)),
      }));
  }, [profile.rawRows, lineDateCol, lineValueCol]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Histogram for Numerical Column */}
      {activeHistCol && activeHistCol.histogram && activeHistCol.histogram.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F254A]">Value Distribution Histogram</h3>
              <p className="text-xs text-slate-500">
                Frequency distribution across {activeHistCol.nonNullCount.toLocaleString()} non-missing records
              </p>
            </div>
            <select
              aria-label="Select numerical column for histogram"
              value={activeHistCol.name}
              onChange={(e) => setSelectedHistCol(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
            >
              {numericCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeHistCol.histogram} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-25}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                />
                <Bar dataKey="count" name="Records" fill="#0F254A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 2. Categorical Breakdown (Bar / Pie) */}
      {activeCatCol && activeCatCol.topValues && activeCatCol.topValues.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F254A]">Category Composition</h3>
              <p className="text-xs text-slate-500">
                Top {Math.min(8, activeCatCol.topValues.length)} categories in {activeCatCol.name}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Select categorical column"
                value={activeCatCol.name}
                onChange={(e) => setSelectedCatCol(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 max-w-[150px]"
              >
                {categoricalCols.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setCatChartMode('bar')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    catChartMode === 'bar' ? 'bg-white text-[#0F254A] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => setCatChartMode('pie')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    catChartMode === 'pie' ? 'bg-white text-[#0F254A] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Pie
                </button>
              </div>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {catChartMode === 'bar' ? (
                <BarChart
                  data={activeCatCol.topValues.slice(0, 8)}
                  margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="value"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-20}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                  />
                  <Bar dataKey="count" name="Records" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <PieChart>
                  <Pie
                    data={activeCatCol.topValues.slice(0, 8)}
                    dataKey="count"
                    nameKey="value"
                    cx="50%"
                    cy="50%"
                    outerRadius={82}
                    innerRadius={42}
                    paddingAngle={2}
                    label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {activeCatCol.topValues.slice(0, 8).map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                  />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. Time-Series Trend Chart (only when date + numerical columns exist) */}
      {dateCols.length > 0 && numericCols.length > 0 && timeSeriesData.length > 1 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F254A]">Chronological Trend</h3>
              <p className="text-xs text-slate-500">
                Average {lineValueCol} grouped by {lineDateCol}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Select date column"
                value={lineDateCol}
                onChange={(e) => setLineDateCol(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 max-w-[120px]"
              >
                {dateCols.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Select metric column for trend"
                value={lineValueCol}
                onChange={(e) => setLineValueCol(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 max-w-[140px]"
              >
                {numericCols.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeriesData} margin={{ top: 8, right: 16, left: -8, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                />
                <Line
                  type="monotone"
                  dataKey="average"
                  name={`Mean ${lineValueCol}`}
                  stroke="#1E3A8A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 4. Scatter Plot (only when >= 2 numerical columns exist) */}
      {numericCols.length >= 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F254A]">Pairwise Relationship Scatter</h3>
              <p className="text-xs text-slate-500">
                Inspect linear or nonlinear associations between numeric variables
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Scatter X axis"
                value={scatterX}
                onChange={(e) => setScatterX(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 max-w-[130px]"
              >
                {numericCols.map((c) => (
                  <option key={c.name} value={c.name}>
                    X: {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Scatter Y axis"
                value={scatterY}
                onChange={(e) => setScatterY(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 max-w-[130px]"
              >
                {numericCols.map((c) => (
                  <option key={c.name} value={c.name}>
                    Y: {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 16, left: -8, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={scatterX}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={scatterY}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                />
                <Scatter name={`${scatterX} vs ${scatterY}`} data={scatterData} fill="#6D28D9" fillOpacity={0.75} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. Missing Values Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#0F254A]">Missing Values by Column</h3>
          <p className="text-xs text-slate-500">
            {missingData.length === 0
              ? 'Zero missing cells detected across any column in the complete dataset.'
              : `${missingData.length} column(s) contain missing observations`}
          </p>
        </div>
        {missingData.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={missingData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="column"
                  width={120}
                  tick={{ fontSize: 11, fill: '#0F254A' }}
                />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, props: { payload?: { missingPct?: number; fullName?: string } }) => [
                    `${value} missing (${props.payload?.missingPct ?? 0}%)`,
                    props.payload?.fullName ?? 'Column',
                  ]}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                />
                <Bar dataKey="missingCount" name="Missing Rows" fill="#D97706" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-44 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 px-4 text-center">
            100% completeness across all {profile.columnCount} columns ({profile.rowCount.toLocaleString()} rows).
          </div>
        )}
      </div>

      {/* 6. Correlation Heatmap (when >= 2 numerical columns exist) */}
      {profile.correlationMatrix.columns.length >= 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 lg:col-span-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F254A]">
              Pearson Correlation Matrix (Numerical Variables)
            </h3>
            <p className="text-xs text-slate-500">
              Calculated across pairwise complete observations (−1.0 inverse to +1.0 direct linear association)
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left font-semibold text-slate-500" />
                  {profile.correlationMatrix.columns.map((col) => (
                    <th
                      key={col}
                      className="p-2 font-semibold text-[#0F254A] text-center max-w-[110px] truncate"
                      title={col}
                    >
                      {col.length > 13 ? `${col.slice(0, 11)}…` : col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {profile.correlationMatrix.columns.map((rowCol, i) => (
                  <tr key={rowCol}>
                    <th
                      className="p-2 text-left font-semibold text-[#0F254A] whitespace-nowrap pr-3"
                      title={rowCol}
                    >
                      {rowCol.length > 18 ? `${rowCol.slice(0, 16)}…` : rowCol}
                    </th>
                    {profile.correlationMatrix.matrix[i].map((val, j) => {
                      const abs = Math.abs(val);
                      const bg =
                        i === j
                          ? 'bg-slate-100 text-slate-600'
                          : val >= 0.6
                            ? 'bg-indigo-900 text-white'
                            : val >= 0.3
                              ? 'bg-indigo-100 text-[#0F254A]'
                              : val <= -0.6
                                ? 'bg-purple-800 text-white'
                                : val <= -0.3
                                  ? 'bg-purple-100 text-purple-900'
                                  : 'bg-slate-50 text-slate-600';
                      return (
                        <td
                          key={j}
                          className={`p-2 text-center font-mono-tabular border border-white rounded-xs ${bg} ${
                            abs >= 0.6 && i !== j ? 'font-semibold' : ''
                          }`}
                          title={`${rowCol} × ${profile.correlationMatrix.columns[j]}: r = ${val}`}
                        >
                          {val.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
