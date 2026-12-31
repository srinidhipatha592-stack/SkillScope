import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Search } from 'lucide-react';
import type { JobPosting, ParsedDataset } from '../types/skillscope';
import { parseSkillInput, recommendCareers } from '../utils/skillscopeEngine';

interface CareerMatchesViewProps {
  dataset: ParsedDataset;
  skillInput: string;
  onChangeSkillInput: (val: string) => void;
  onSelectJob: (job: JobPosting) => void;
}

const PAGE_SIZE = 20;

export function CareerMatchesView({
  dataset,
  skillInput,
  onChangeSkillInput,
  onSelectJob,
}: CareerMatchesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [country, setCountry] = useState('All');
  const [jobLevel, setJobLevel] = useState('All');
  const [minScore, setMinScore] = useState(0);
  const [sortBy, setSortBy] = useState<'score' | 'matched' | 'recent'>('score');
  const [page, setPage] = useState(1);

  const studentSkills = useMemo(() => parseSkillInput(skillInput), [skillInput]);

  const allRecommendations = useMemo(
    () => recommendCareers(studentSkills, dataset.rows),
    [studentSkills, dataset.rows]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allRecommendations.filter((rec) => {
      if (rec.matchScore < minScore) return false;
      if (country !== 'All' && rec.job.search_country !== country) return false;
      if (jobLevel !== 'All' && rec.job.job_level !== jobLevel) return false;
      if (q) {
        const hay =
          `${rec.job.job_title} ${rec.job.company} ${rec.job.job_location} ${rec.matchedSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'matched') {
      list.sort(
        (a, b) =>
          b.matchedSkills.length - a.matchedSkills.length ||
          b.matchScore - a.matchScore
      );
    } else if (sortBy === 'recent') {
      list.sort((a, b) =>
        b.job.first_seen_date.localeCompare(a.job.first_seen_date)
      );
    }
    return list;
  }, [allRecommendations, searchQuery, country, jobLevel, minScore, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const exactMatches = useMemo(
    () => allRecommendations.filter((r) => r.matchScore === 100).length,
    [allRecommendations]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#101828]">
          Career Matches
        </h2>
        <p className="mt-1 text-sm text-[#667085]">
          Job postings ranked by overlap with your skill profile using{' '}
          <span className="font-mono text-xs text-[#344054]">
            matched / required_detected × 100
          </span>
          .
        </p>
      </div>

      {/* Controls */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <div className="flex-1">
            <label
              htmlFor="match-skills-input"
              className="block text-xs font-medium text-[#667085] mb-1"
            >
              Active Skill Profile (comma-separated)
            </label>
            <input
              id="match-skills-input"
              type="text"
              value={skillInput}
              onChange={(e) => {
                onChangeSkillInput(e.target.value);
                setPage(1);
              }}
              placeholder="Python, SQL, Machine Learning, AWS"
              className="w-full h-9 px-3 rounded-md border border-[#D0D5DD] text-sm text-[#101828] placeholder:text-[#98A2B3]"
            />
          </div>
          <div className="flex items-end gap-6 pt-1 md:pt-5 shrink-0">
            <div>
              <p className="text-xs text-[#667085]">Matched Roles</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-[#101828]">
                {filtered.length.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#667085]">100% Skill Fit</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-[#0F766E]">
                {exactMatches.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F1F3F6] flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search matching roles"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by title, company, or location…"
              className="w-full h-9 pl-8 pr-3 rounded-md border border-[#D0D5DD] text-xs text-[#101828] placeholder:text-[#98A2B3]"
            />
          </div>

          <select
            aria-label="Country"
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
            aria-label="Level"
            value={jobLevel}
            onChange={(e) => {
              setJobLevel(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] cursor-pointer"
          >
            <option value="All">All levels</option>
            {dataset.jobLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          <select
            aria-label="Minimum match score"
            value={minScore}
            onChange={(e) => {
              setMinScore(Number(e.target.value));
              setPage(1);
            }}
            className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] cursor-pointer"
          >
            <option value={0}>Any score</option>
            <option value={50}>50%+ match</option>
            <option value={75}>75%+ match</option>
            <option value={100}>100% match</option>
          </select>

          <select
            aria-label="Sort recommendations"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'score' | 'matched' | 'recent')
            }
            className="h-9 px-3 rounded-md text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] cursor-pointer"
          >
            <option value="score">Sort: Match Score</option>
            <option value="matched">Sort: Skills Matched</option>
            <option value="recent">Sort: Most Recent</option>
          </select>
        </div>
      </section>

      {/* Recommendations Table */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        {studentSkills.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#101828]">
              Enter at least one skill to generate role recommendations
            </p>
            <p className="mt-1 text-xs text-[#667085]">
              Try adding Python, SQL, Machine Learning, or AWS above.
            </p>
            <button
              type="button"
              onClick={() => onChangeSkillInput('Python, SQL, Machine Learning')}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer"
            >
              Load Sample Profile
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#101828]">
              No matching postings found
            </p>
            <p className="mt-1 text-xs text-[#667085]">
              Lower the minimum match score or broaden your skill profile.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E7EC] bg-[#FCFCFD] text-xs font-medium text-[#667085]">
                    <th className="py-3 px-5">Job Role & Company</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Matched Skills</th>
                    <th className="py-3 px-4">Missing Skills</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      Match Score
                    </th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">
                      Posting
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F6] text-sm">
                  {pageItems.map((rec) => (
                    <tr
                      key={rec.job.id}
                      onClick={() => onSelectJob(rec.job)}
                      className="hover:bg-[#F6F7F9] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5 max-w-[300px]">
                        <p className="font-medium text-[#101828] truncate">
                          {rec.job.job_title}
                        </p>
                        <p className="text-xs text-[#667085] truncate mt-0.5">
                          {rec.job.company} · {rec.job.job_level}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475467] whitespace-nowrap">
                        {rec.job.job_location}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#0F766E] max-w-[200px]">
                        {rec.matchedSkills.join(', ')}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#667085] max-w-[200px]">
                        {rec.missingSkills.length > 0
                          ? rec.missingSkills.join(', ')
                          : 'None'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <div className="hidden sm:block w-14 h-1.5 rounded-full bg-[#F1F3F6] overflow-hidden">
                            <div
                              className="h-full bg-[#0F766E]"
                              style={{ width: `${rec.matchScore}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-[#101828] w-11 text-right">
                            {rec.matchScore.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td
                        className="py-3 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {rec.job.job_link ? (
                          <a
                            href={rec.job.job_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-[#98A2B3]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E4E7EC] flex items-center justify-between text-xs text-[#667085]">
              <span className="font-mono tabular-nums">
                Showing {((safePage - 1) * PAGE_SIZE + 1).toLocaleString()}–
                {Math.min(safePage * PAGE_SIZE, filtered.length).toLocaleString()}{' '}
                of {filtered.length.toLocaleString()}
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
    </div>
  );
}
