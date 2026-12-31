import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type {
  GlobalFilters,
  JobPosting,
  ParsedDataset,
  ViewId,
} from '../types/skillscope';
import {
  computeCountryDistribution,
  computeSkillCounts,
  computeTopRoles,
  computeTrendSeries,
} from '../utils/skillscopeEngine';

interface OverviewViewProps {
  dataset: ParsedDataset;
  filteredRows: JobPosting[];
  filters: GlobalFilters;
  onChangeFilters: (next: GlobalFilters) => void;
  onNavigate: (view: ViewId) => void;
  onExploreSkill: (skill: string) => void;
}

const CHART_PALETTE = [
  '#0F766E',
  '#1D4ED8',
  '#475467',
  '#B45309',
  '#0369A1',
  '#64748B',
];

function truncateLabel(text: string, maxLen = 28): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function OverviewView({
  dataset,
  filteredRows,
  filters,
  onChangeFilters,
  onNavigate,
  onExploreSkill,
}: OverviewViewProps) {
  const [skillLimit, setSkillLimit] = useState<10 | 15>(10);
  const [trendMode, setTrendMode] = useState<'daily' | 'monthly'>(
    dataset.monthCount > 1 ? 'monthly' : 'daily'
  );

  const hasActiveFilter =
    filters.country !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.jobType !== 'All';

  const kpis = useMemo(() => {
    const titleSet = new Set<string>();
    const companySet = new Set<string>();
    const countrySet = new Set<string>();
    let tagged = 0;

    for (let i = 0; i < filteredRows.length; i++) {
      const r = filteredRows[i];
      titleSet.add(r.job_title);
      companySet.add(r.company);
      countrySet.add(r.search_country);
      if (r.skill_count > 0) tagged++;
    }

    const taggedPct = filteredRows.length
      ? ((tagged / filteredRows.length) * 100).toFixed(1)
      : '0.0';

    return {
      total: filteredRows.length,
      uniqueTitles: titleSet.size,
      uniqueCompanies: companySet.size,
      uniqueCountries: countrySet.size,
      tagged,
      taggedPct,
    };
  }, [filteredRows]);

  const topSkills = useMemo(
    () => computeSkillCounts(filteredRows).slice(0, skillLimit),
    [filteredRows, skillLimit]
  );

  const topRoles = useMemo(
    () =>
      computeTopRoles(filteredRows, 10).map((item) => ({
        ...item,
        shortTitle: truncateLabel(item.title, 26),
      })),
    [filteredRows]
  );

  const countryDist = useMemo(
    () => computeCountryDistribution(filteredRows).slice(0, 6),
    [filteredRows]
  );

  const trendSeries = useMemo(
    () => computeTrendSeries(filteredRows, trendMode),
    [filteredRows, trendMode]
  );

  return (
    <div className="space-y-6">
      {/* Header summary & global cross-filter toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#101828]">
            Career Intelligence Overview
          </h2>
          <p className="mt-1 text-sm text-[#667085]">
            Technology demand, common roles, geographic spread, and posting volume across{' '}
            <span className="font-mono tabular-nums text-[#344054]">
              {filteredRows.length.toLocaleString()}
            </span>{' '}
            cleaned job postings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by country"
            value={filters.country}
            onChange={(e) =>
              onChangeFilters({ ...filters, country: e.target.value })
            }
            className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:border-[#98A2B3] transition-colors cursor-pointer"
          >
            <option value="All">All countries</option>
            {dataset.countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by job level"
            value={filters.jobLevel}
            onChange={(e) =>
              onChangeFilters({ ...filters, jobLevel: e.target.value })
            }
            className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:border-[#98A2B3] transition-colors cursor-pointer"
          >
            <option value="All">All levels</option>
            {dataset.jobLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by work mode"
            value={filters.jobType}
            onChange={(e) =>
              onChangeFilters({ ...filters, jobType: e.target.value })
            }
            className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:border-[#98A2B3] transition-colors cursor-pointer"
          >
            <option value="All">All work modes</option>
            {dataset.jobTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  country: 'All',
                  jobLevel: 'All',
                  jobType: 'All',
                })
              }
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-medium text-[#475467] hover:text-[#101828] hover:bg-[#EAECF0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip — single bordered container divided by hairlines */}
      <section
        aria-label="Key metrics"
        className="bg-white border border-[#E4E7EC] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E7EC]"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#667085]">Job Postings</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold text-[#101828] font-mono tabular-nums tracking-tight">
            {kpis.total.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-[#667085]">
            {dataset.quality.duplicateCount === 0
              ? 'No duplicate records'
              : `${dataset.quality.duplicateCount.toLocaleString()} duplicates removed`}
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E4E7EC] lg:border-l-0">
          <p className="text-xs font-medium text-[#667085]">Unique Job Titles</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold text-[#101828] font-mono tabular-nums tracking-tight">
            {kpis.uniqueTitles.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-[#667085]">
            Across {kpis.uniqueCompanies.toLocaleString()} employers
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#667085]">Skill-Tagged Roles</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold text-[#101828] font-mono tabular-nums tracking-tight">
            {kpis.tagged.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-[#667085] font-mono tabular-nums">
            {kpis.taggedPct}% matched 25-skill list
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E4E7EC] lg:border-l-0">
          <p className="text-xs font-medium text-[#667085]">Markets Covered</p>
          <p className="mt-2 text-2xl sm:text-3xl font-semibold text-[#101828] font-mono tabular-nums tracking-tight">
            {kpis.uniqueCountries.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-[#667085] font-mono tabular-nums">
            {dataset.quality.dateMin || '—'}
            {dataset.quality.dateMax && dataset.quality.dateMax !== dataset.quality.dateMin
              ? ` – ${dataset.quality.dateMax}`
              : ''}
          </p>
        </div>
      </section>

      {filteredRows.length === 0 ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-12 text-center">
          <p className="text-sm font-medium text-[#101828]">
            No postings match the active filters
          </p>
          <p className="mt-1 text-xs text-[#667085]">
            Adjust or reset the country, level, or work mode filters to view analytics.
          </p>
          <button
            type="button"
            onClick={() =>
              onChangeFilters({ country: 'All', jobLevel: 'All', jobType: 'All' })
            }
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* 2x2 Analytical Grid */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Chart 1: Top Demanded Technologies */}
          <section className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#101828]">
                  Top Demanded Technologies
                </h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  Click any bar to inspect matching postings in Data Explorer.
                </p>
              </div>
              <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F6] rounded-md shrink-0">
                {([10, 15] as const).map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => setSkillLimit(limit)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      skillLimit === limit
                        ? 'bg-white text-[#101828] shadow-xs'
                        : 'text-[#667085] hover:text-[#101828]'
                    }`}
                  >
                    Top {limit}
                  </button>
                ))}
              </div>
            </div>

            {topSkills.length === 0 ? (
              <div className="h-[310px] flex items-center justify-center text-sm text-[#667085]">
                No taxonomy skills detected in this filter subset.
              </div>
            ) : (
              <div className="h-[310px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topSkills}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid
                      stroke="#F1F3F6"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#667085', fontFamily: 'IBM Plex Mono' }}
                      axisLine={{ stroke: '#E4E7EC' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="skill"
                      width={118}
                      tick={{ fontSize: 12, fill: '#344054' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F6F7F9' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E4E7EC',
                        borderRadius: '6px',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(16, 24, 40, 0.08)',
                      }}
                      formatter={(value) => [
                        `${Number(value ?? 0).toLocaleString()} postings`,
                        'Demand',
                      ]}
                    />
                    <Bar
                      dataKey="count"
                      fill="#0F766E"
                      radius={[0, 4, 4, 0]}
                      barSize={skillLimit === 15 ? 14 : 20}
                      className="cursor-pointer"
                      onClick={(_, index) => {
                        const target =
                          typeof index === 'number' ? topSkills[index] : undefined;
                        if (target) {
                          onExploreSkill(target.skill);
                        }
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Chart 2: Top Job Roles */}
          <section className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col">
            <div className="mb-5">
              <h3 className="text-base font-semibold text-[#101828]">
                Most Common Job Roles
              </h3>
              <p className="text-xs text-[#667085] mt-0.5">
                Top 10 exact job titles by posting frequency.
              </p>
            </div>
            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topRoles}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                >
                  <CartesianGrid stroke="#F1F3F6" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#667085', fontFamily: 'IBM Plex Mono' }}
                    axisLine={{ stroke: '#E4E7EC' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortTitle"
                    width={168}
                    tick={{ fontSize: 11.5, fill: '#344054' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F6F7F9' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E4E7EC',
                      borderRadius: '6px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(16, 24, 40, 0.08)',
                    }}
                    labelFormatter={(_, payload) => {
                      const entry = payload?.[0]?.payload as
                        | { title?: string }
                        | undefined;
                      return entry?.title ?? '';
                    }}
                    formatter={(value) => [
                      `${Number(value ?? 0).toLocaleString()} postings`,
                      'Count',
                    ]}
                  />
                  <Bar
                    dataKey="count"
                    fill="#1D4ED8"
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Chart 3: Country Distribution */}
          <section className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col">
            <div className="mb-5">
              <h3 className="text-base font-semibold text-[#101828]">
                Country Distribution
              </h3>
              <p className="text-xs text-[#667085] mt-0.5">
                Share of job postings by search country. Click a market to filter.
              </p>
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center min-h-[260px]">
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={countryDist}
                      dataKey="count"
                      nameKey="country"
                      innerRadius={62}
                      outerRadius={94}
                      paddingAngle={2}
                      stroke="none"
                      className="cursor-pointer"
                      onClick={(_, index) => {
                        const target =
                          typeof index === 'number' ? countryDist[index] : undefined;
                        if (target) {
                          onChangeFilters({
                            ...filters,
                            country:
                              filters.country === target.country
                                ? 'All'
                                : target.country,
                          });
                        }
                      }}
                    >
                      {countryDist.map((entry, idx) => (
                        <Cell
                          key={entry.country}
                          fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E4E7EC',
                        borderRadius: '6px',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(16, 24, 40, 0.08)',
                      }}
                      formatter={(value, name) => [
                        `${Number(value ?? 0).toLocaleString()} postings`,
                        String(name),
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {countryDist.map((item, idx) => {
                  const active = filters.country === item.country;
                  return (
                    <button
                      key={item.country}
                      type="button"
                      onClick={() =>
                        onChangeFilters({
                          ...filters,
                          country: active ? 'All' : item.country,
                        })
                      }
                      className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#F0FDFA]' : 'hover:bg-[#F6F7F9]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{
                            backgroundColor:
                              CHART_PALETTE[idx % CHART_PALETTE.length],
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-sm text-[#101828] truncate">
                          {item.country}
                        </span>
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#475467] whitespace-nowrap shrink-0">
                        {item.count.toLocaleString()} · {item.pct}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Chart 4: Posting Demand Trend */}
          <section className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#101828]">
                  Posting Demand Over Time
                </h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  {trendMode === 'daily' && dataset.monthCount === 1
                    ? 'Daily view shown because all records fall within a single month.'
                    : `Volume grouped by ${trendMode === 'daily' ? 'first seen date' : 'month'}.`}
                </p>
              </div>

              <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F6] rounded-md shrink-0">
                {(['daily', 'monthly'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTrendMode(mode)}
                    className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      trendMode === mode
                        ? 'bg-white text-[#101828] shadow-xs'
                        : 'text-[#667085] hover:text-[#101828]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trendSeries}
                  margin={{ top: 10, right: 20, left: 0, bottom: 4 }}
                >
                  <CartesianGrid stroke="#F1F3F6" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11.5, fill: '#667085', fontFamily: 'IBM Plex Mono' }}
                    axisLine={{ stroke: '#E4E7EC' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#667085', fontFamily: 'IBM Plex Mono' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E4E7EC',
                      borderRadius: '6px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(16, 24, 40, 0.08)',
                    }}
                    formatter={(value) => [
                      `${Number(value ?? 0).toLocaleString()} postings`,
                      'Volume',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#0F766E"
                    strokeWidth={2.25}
                    dot={{ r: 4, fill: '#FFFFFF', stroke: '#0F766E', strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: '#0F766E', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Quiet workflow handoff strip */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#101828]">
            Ready to benchmark your personal skill set?
          </p>
          <p className="text-xs text-[#667085] mt-0.5">
            Compare your technical skills against target careers or rank matching job postings.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('clusters')}
            className="px-3.5 py-2 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] rounded-md hover:bg-[#F6F7F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inspect Clusters
          </button>
          <button
            type="button"
            onClick={() => onNavigate('skill-gap')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Run Skill Gap Analysis</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
