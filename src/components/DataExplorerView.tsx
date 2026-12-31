import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import type { JobPosting, ParsedDataset } from '../types/skillscope';
import { SKILL_TAXONOMY } from '../utils/skillscopeEngine';

interface DataExplorerViewProps {
  dataset: ParsedDataset;
  clusterById: Record<number, number>;
  initialSkillFilter: string;
  onSelectJob: (job: JobPosting) => void;
}

type SortKey = 'job_title' | 'company' | 'search_country' | 'first_seen_date' | 'skill_count';
const PAGE_SIZE = 25;

export function DataExplorerView({
  dataset,
  clusterById,
  initialSkillFilter,
  onSelectJob,
}: DataExplorerViewProps) {
  const [subTab, setSubTab] = useState<'table' | 'quality'>('table');
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('All');
  const [jobLevel, setJobLevel] = useState('All');
  const [skillFilter, setSkillFilter] = useState(initialSkillFilter || 'All');
  const [sortKey, setSortKey] = useState<SortKey>('skill_count');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  // Sync external skill drill-down clicks cleanly
  const [lastInitial, setLastInitial] = useState(initialSkillFilter);
  if (initialSkillFilter !== lastInitial) {
    setLastInitial(initialSkillFilter);
    if (initialSkillFilter) {
      setSkillFilter(initialSkillFilter);
      setSubTab('table');
      setPage(1);
    }
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'skill_count' || key === 'first_seen_date' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = dataset.rows.filter((row) => {
      if (country !== 'All' && row.search_country !== country) return false;
      if (jobLevel !== 'All' && row.job_level !== jobLevel) return false;
      if (skillFilter === 'Tagged' && row.skill_count === 0) return false;
      if (skillFilter === 'Untagged' && row.skill_count > 0) return false;
      if (
        skillFilter !== 'All' &&
        skillFilter !== 'Tagged' &&
        skillFilter !== 'Untagged'
      ) {
        if (!row.detected_skills.includes(skillFilter)) return false;
      }
      if (q) {
        const hay =
          `${row.job_title} ${row.company} ${row.job_location} ${row.search_position} ${row.detected_skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'skill_count') {
        cmp = a.skill_count - b.skill_count;
      } else {
        cmp = a[sortKey].localeCompare(b[sortKey]);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [dataset.rows, search, country, jobLevel, skillFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="inline h-3 w-3 ml-1" />
    ) : (
      <ArrowDown className="inline h-3 w-3 ml-1" />
    );
  };

  const { quality } = dataset;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#101828]">
            Data Explorer
          </h2>
          <p className="mt-1 text-sm text-[#667085]">
            Browse cleaned job postings with detected skills or review the automated quality and cleaning audit.
          </p>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F6] rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('table')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'table'
                ? 'bg-white text-[#101828] shadow-xs'
                : 'text-[#667085] hover:text-[#101828]'
            }`}
          >
            Postings Table
          </button>
          <button
            type="button"
            onClick={() => setSubTab('quality')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'quality'
                ? 'bg-white text-[#101828] shadow-xs'
                : 'text-[#667085] hover:text-[#101828]'
            }`}
          >
            Quality Audit
          </button>
        </div>
      </div>

      {subTab === 'table' ? (
        <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#E4E7EC] flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-3.5 w-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search postings"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, company, location, or position…"
                className="w-full h-9 pl-8 pr-3 rounded-md border border-[#D0D5DD] text-xs text-[#101828] placeholder:text-[#98A2B3]"
              />
            </div>

            <select
              aria-label="Filter by skill"
              value={skillFilter}
              onChange={(e) => {
                setSkillFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] cursor-pointer"
            >
              <option value="All">All skills</option>
              <option value="Tagged">Skill-tagged only</option>
              <option value="Untagged">No skill detected</option>
              <optgroup label="Taxonomy">
                {SKILL_TAXONOMY.map((s) => (
                  <option key={s} value={s}>
                    {s} ({(dataset.allSkillCounts[s] ?? 0).toLocaleString()})
                  </option>
                ))}
              </optgroup>
            </select>

            <select
              aria-label="Filter by country"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] cursor-pointer"
            >
              <option value="All">All countries</option>
              {dataset.countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by level"
              value={jobLevel}
              onChange={(e) => {
                setJobLevel(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] cursor-pointer"
            >
              <option value="All">All levels</option>
              {dataset.jobLevels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {filteredRows.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#101828]">
                No postings match your search
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCountry('All');
                  setJobLevel('All');
                  setSkillFilter('All');
                  setPage(1);
                }}
                className="mt-3 text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] bg-[#FCFCFD] text-xs font-medium text-[#667085]">
                      <th className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => handleSort('job_title')}
                          className="hover:text-[#101828] cursor-pointer whitespace-nowrap"
                        >
                          Job Title{renderSortIcon('job_title')}
                        </button>
                      </th>
                      <th className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleSort('company')}
                          className="hover:text-[#101828] cursor-pointer whitespace-nowrap"
                        >
                          Company{renderSortIcon('company')}
                        </button>
                      </th>
                      <th className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleSort('search_country')}
                          className="hover:text-[#101828] cursor-pointer whitespace-nowrap"
                        >
                          Location{renderSortIcon('search_country')}
                        </button>
                      </th>
                      <th className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleSort('skill_count')}
                          className="hover:text-[#101828] cursor-pointer whitespace-nowrap"
                        >
                          Detected Skills{renderSortIcon('skill_count')}
                        </button>
                      </th>
                      <th className="py-3 px-4 text-right">Cluster</th>
                      <th className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('first_seen_date')}
                          className="hover:text-[#101828] cursor-pointer whitespace-nowrap"
                        >
                          First Seen{renderSortIcon('first_seen_date')}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F3F6] text-sm">
                    {pageItems.map((row) => {
                      const clusterId = clusterById[row.id];
                      return (
                        <tr
                          key={row.id}
                          onClick={() => onSelectJob(row)}
                          className="hover:bg-[#F6F7F9] transition-colors cursor-pointer"
                        >
                          <td className="py-2.5 px-5 max-w-[290px]">
                            <p className="font-medium text-[#101828] truncate">
                              {row.job_title}
                            </p>
                            <p className="text-xs text-[#667085] truncate">
                              {row.job_level} · {row.job_type}
                            </p>
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#344054] max-w-[180px] truncate">
                            {row.company}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#475467] whitespace-nowrap">
                            {row.job_location}
                          </td>
                          <td className="py-2.5 px-4 text-xs max-w-[240px]">
                            {row.detected_skills.length > 0 ? (
                              <span className="text-[#0F766E] font-medium">
                                {row.detected_skills.join(', ')}
                              </span>
                            ) : (
                              <span className="text-[#98A2B3]">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right text-xs font-mono tabular-nums text-[#475467] whitespace-nowrap">
                            {clusterId !== undefined ? `C${clusterId}` : '—'}
                          </td>
                          <td className="py-2.5 px-5 text-right text-xs font-mono tabular-nums text-[#667085] whitespace-nowrap">
                            {row.first_seen_date || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3.5 border-t border-[#E4E7EC] flex items-center justify-between text-xs text-[#667085]">
                <span className="font-mono tabular-nums">
                  Showing {((safePage - 1) * PAGE_SIZE + 1).toLocaleString()}–
                  {Math.min(
                    safePage * PAGE_SIZE,
                    filteredRows.length
                  ).toLocaleString()}{' '}
                  of {filteredRows.length.toLocaleString()} rows
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#344054] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F6F7F9] cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono tabular-nums px-1 text-[#344054]">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#344054] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F6F7F9] cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
        <div className="space-y-6">
          {/* Cleaning Pipeline Summary */}
          <section className="bg-white border border-[#E4E7EC] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E7EC]">
            <div className="p-5">
              <p className="text-xs text-[#667085]">Raw Rows → Cleaned</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#101828]">
                {quality.rawRowCount.toLocaleString()} →{' '}
                {quality.cleanedRowCount.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                {quality.duplicateCount.toLocaleString()} exact duplicates removed
              </p>
            </div>
            <div className="p-5 border-l border-[#E4E7EC] lg:border-l-0">
              <p className="text-xs text-[#667085]">Missing Cells Fixed</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#101828]">
                {quality.totalMissingBefore.toLocaleString()} →{' '}
                {quality.totalMissingAfter.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                {quality.missingLocationsFilled.toLocaleString()} blank locations filled as &ldquo;Unknown&rdquo;
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#667085]">Unique Titles / Companies</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#101828]">
                {quality.uniqueJobTitles.toLocaleString()} /{' '}
                {quality.uniqueCompanies.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                Across {quality.uniqueCountries} countries
              </p>
            </div>
            <div className="p-5 border-l border-[#E4E7EC] lg:border-l-0">
              <p className="text-xs text-[#667085]">Schema Width</p>
              <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#101828]">
                {quality.columns.length} cols
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                +3 exported (skills, count, cluster)
              </p>
            </div>
          </section>

          {/* Column Schema & Missing Value Table */}
          <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC]">
              <h3 className="text-base font-semibold text-[#101828]">
                Column Quality & Cardinality Audit
              </h3>
              <p className="text-xs text-[#667085] mt-0.5">
                Computed directly from <span className="font-mono">{quality.fileName}</span> prior to imputation.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E7EC] bg-[#FCFCFD] text-xs font-medium text-[#667085]">
                    <th className="py-3 px-6">Column Name</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Missing</th>
                    <th className="py-3 px-4 text-right">Missing %</th>
                    <th className="py-3 px-4 text-right">Unique Values</th>
                    <th className="py-3 px-6">Sample Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F6]">
                  {quality.columns.map((col) => (
                    <tr key={col.column} className="hover:bg-[#F6F7F9]">
                      <td className="py-2.5 px-6 font-mono text-xs font-medium text-[#101828] whitespace-nowrap">
                        {col.column}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#667085] capitalize whitespace-nowrap">
                        {col.inferredType}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-[#344054]">
                        {col.missingCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-[#344054]">
                        {col.missingPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-[#344054]">
                        {col.uniqueCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-6 text-xs text-[#667085] max-w-[260px] truncate">
                        {col.sampleValue || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
