import { useMemo, useState } from 'react';
import { FileDown, Check } from 'lucide-react';
import type { ClusteringResult, ParsedDataset } from '../types/skillscope';
import {
  CAREER_TRACKS,
  SKILL_TAXONOMY,
  computeCountryDistribution,
  computeSkillCounts,
  computeTopRoles,
  computeTrendSeries,
} from '../utils/skillscopeEngine';
import { generateProjectGuidePdf } from '../utils/projectGuidePdf';

interface ProjectGuideViewProps {
  dataset: ParsedDataset;
  clustering: ClusteringResult;
}

export function ProjectGuideView({
  dataset,
  clustering,
}: ProjectGuideViewProps) {
  const [downloaded, setDownloaded] = useState(false);

  const { quality } = dataset;
  const topSkills = useMemo(
    () => computeSkillCounts(dataset.rows).slice(0, 6),
    [dataset.rows]
  );
  const topRoles = useMemo(
    () => computeTopRoles(dataset.rows, 5),
    [dataset.rows]
  );
  const countryDist = useMemo(
    () => computeCountryDistribution(dataset.rows),
    [dataset.rows]
  );
  const dailyTrend = useMemo(
    () => computeTrendSeries(dataset.rows, 'daily'),
    [dataset.rows]
  );
  const peakDay = useMemo(
    () =>
      dailyTrend.reduce(
        (best, cur) => (cur.count > best.count ? cur : best),
        dailyTrend[0] ?? { period: '—', label: '—', count: 0 }
      ),
    [dailyTrend]
  );

  const taggedPct = quality.cleanedRowCount
    ? ((quality.skillTaggedCount / quality.cleanedRowCount) * 100).toFixed(1)
    : '0.0';

  const handleDownloadPdf = () => {
    generateProjectGuidePdf(dataset, clustering);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header & Download CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#101828]">
            Project Guide
          </h2>
          <p className="mt-1 text-sm text-[#667085]">
            A complete, plain-English explanation of how SkillScope works from raw CSV to interactive dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {downloaded ? (
            <>
              <Check className="h-4 w-4" />
              <span>PDF Downloaded</span>
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4" />
              <span>Download PDF Guide</span>
            </>
          )}
        </button>
      </div>

      {/* Document container */}
      <article className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
        {/* Section 1 */}
        <section className="p-6 sm:p-8 space-y-3">
          <p className="text-xs font-semibold text-[#0F766E]">01. Overview</p>
          <h3 className="text-lg font-semibold text-[#101828]">
            What Is SkillScope?
          </h3>
          <p className="text-sm text-[#475467] leading-relaxed">
            SkillScope is a Career Intelligence Dashboard built to help students, job seekers, and mentors understand what the real job market is asking for. Instead of guessing which tools to learn next, SkillScope reads thousands of LinkedIn job postings, cleans the data, detects technical skills inside each posting, groups similar jobs together, and compares those results against your own skills.
          </p>
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-[#F6F7F9] rounded-md p-4">
              <p className="font-semibold text-[#101828] mb-1">The Problem</p>
              <p className="text-[#475467] leading-relaxed">
                Students often study tools without knowing which skills employers actually hire for or how close they are to a target job.
              </p>
            </div>
            <div className="bg-[#F6F7F9] rounded-md p-4">
              <p className="font-semibold text-[#101828] mb-1">The Solution</p>
              <p className="text-[#475467] leading-relaxed">
                Analyze real postings to show skill demand, top roles, clusters, missing skill gaps, and ranked job matches.
              </p>
            </div>
            <div className="bg-[#F6F7F9] rounded-md p-4">
              <p className="font-semibold text-[#101828] mb-1">Who It Helps</p>
              <p className="text-[#475467] leading-relaxed">
                Students preparing for placements, career switchers targeting data/tech roles, and educators guiding curricula.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section className="p-6 sm:p-8 space-y-4">
          <p className="text-xs font-semibold text-[#0F766E]">02. Workflow</p>
          <h3 className="text-lg font-semibold text-[#101828]">
            How the Project Works (6 Steps)
          </h3>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {[
              ['1', 'Load CSV Data', 'Read job postings into structured rows and columns.'],
              ['2', 'Clean & Audit', 'Remove exact duplicates, trim extra spaces, fill blank locations, and parse dates.'],
              ['3', 'Extract Skills', 'Scan each job title and search position against 25 core tech keywords.'],
              ['4', 'Build Charts', 'Summarize top skills, popular roles, country share, and posting trends.'],
              ['5', 'Cluster Jobs', 'Group similar skill profiles automatically using K-Means clustering.'],
              ['6', 'Match & Export', 'Score skill gaps, rank matching roles, and export SkillScope_Final_Dataset.csv.'],
            ].map(([n, title, desc]) => (
              <li
                key={n}
                className="border border-[#E4E7EC] rounded-md p-4 space-y-1"
              >
                <p className="font-mono text-[#0F766E] font-semibold">Step {n}</p>
                <p className="text-sm font-semibold text-[#101828]">{title}</p>
                <p className="text-[#475467] leading-relaxed">{desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 3 */}
        <section className="p-6 sm:p-8 space-y-3">
          <p className="text-xs font-semibold text-[#0F766E]">03. Dataset & Cleaning</p>
          <h3 className="text-lg font-semibold text-[#101828]">
            What Data Is Inside & How It Is Cleaned
          </h3>
          <p className="text-sm text-[#475467] leading-relaxed">
            The active file{' '}
            <span className="font-mono text-xs text-[#101828]">
              {quality.fileName}
            </span>{' '}
            contains{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.cleanedRowCount.toLocaleString()}
            </span>{' '}
            cleaned job postings across{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.columns.length}
            </span>{' '}
            columns, covering{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.uniqueJobTitles.toLocaleString()}
            </span>{' '}
            unique job titles and{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.uniqueCompanies.toLocaleString()}
            </span>{' '}
            employers from{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.dateMin}
            </span>{' '}
            to{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.dateMax}
            </span>
            .
          </p>
          <ul className="space-y-2 text-sm text-[#475467] list-disc pl-5">
            <li>
              <strong className="text-[#101828]">Duplicates checked:</strong>{' '}
              {quality.duplicateCount.toLocaleString()} exact duplicates found and removed.
            </li>
            <li>
              <strong className="text-[#101828]">Missing values fixed:</strong>{' '}
              {quality.missingLocationsFilled.toLocaleString()} blank{' '}
              <span className="font-mono text-xs">job_location</span> cells filled with &ldquo;Unknown&rdquo; ({quality.totalMissingAfter.toLocaleString()} blank cells remaining).
            </li>
            <li>
              <strong className="text-[#101828]">Countries:</strong>{' '}
              {countryDist
                .map((c) => `${c.country} (${c.pct}%)`)
                .join(', ')}
              .
            </li>
          </ul>
        </section>

        {/* Section 4 */}
        <section className="p-6 sm:p-8 space-y-3">
          <p className="text-xs font-semibold text-[#0F766E]">04. Skills & Key Insights</p>
          <h3 className="text-lg font-semibold text-[#101828]">
            Skill Extraction & What the Charts Show
          </h3>
          <p className="text-sm text-[#475467] leading-relaxed">
            SkillScope scans each posting&apos;s title and search position (ignoring upper/lower case) for{' '}
            <strong className="text-[#101828]">{SKILL_TAXONOMY.length} core skills</strong>. Overall,{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {quality.skillTaggedCount.toLocaleString()}
            </span>{' '}
            postings ({taggedPct}%) matched at least one skill.
          </p>
          <p className="text-xs text-[#667085] bg-[#F6F7F9] rounded-md p-3.5 leading-relaxed">
            {SKILL_TAXONOMY.join(' · ')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-sm">
            <div>
              <h4 className="font-semibold text-[#101828] mb-2">Top Technologies</h4>
              <ul className="divide-y divide-[#F1F3F6] text-xs">
                {topSkills.map((s) => (
                  <li key={s.skill} className="py-1.5 flex justify-between">
                    <span className="text-[#344054]">{s.skill}</span>
                    <span className="font-mono tabular-nums text-[#101828]">
                      {s.count.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-[#101828] mb-2">Top Job Roles</h4>
              <ul className="divide-y divide-[#F1F3F6] text-xs">
                {topRoles.map((r) => (
                  <li key={r.title} className="py-1.5 flex justify-between gap-3">
                    <span className="text-[#344054] truncate">{r.title}</span>
                    <span className="font-mono tabular-nums text-[#101828] shrink-0">
                      {r.count.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-xs text-[#667085] pt-1">
            Because all records in this file fall within January 2024, the Overview defaults to a Daily trend curve (peaking on {peakDay.label} with {peakDay.count.toLocaleString()} postings). Uploading a multi-month file enables multi-month comparisons automatically.
          </p>
        </section>

        {/* Section 5 */}
        <section className="p-6 sm:p-8 space-y-3">
          <p className="text-xs font-semibold text-[#0F766E]">05. Machine Learning</p>
          <h3 className="text-lg font-semibold text-[#101828]">
            How K-Means Clustering Works (In Simple English)
          </h3>
          <p className="text-sm text-[#475467] leading-relaxed">
            Think of K-Means like sorting books onto a few tables without labels — similar books end up together. SkillScope turns each job&apos;s detected skills into a checklist of 1s (present) and 0s (absent), then automatically groups the{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {clustering.matrixRowCount.toLocaleString()}
            </span>{' '}
            skill-tagged jobs into{' '}
            <span className="font-mono tabular-nums text-[#101828]">
              {clustering.k}
            </span>{' '}
            clusters (adjustable from 2 to 6).
          </p>
          <p className="text-xs text-[#667085]">
            Active run: <span className="font-mono text-[#344054]">{clustering.matrixRowCount.toLocaleString()} × {clustering.activeSkills.length}</span> skill matrix · converged in{' '}
            <span className="font-mono text-[#344054]">{clustering.iterations}</span> iterations · inertia{' '}
            <span className="font-mono text-[#344054]">{clustering.inertia.toLocaleString()}</span>.
          </p>
        </section>

        {/* Section 6 */}
        <section className="p-6 sm:p-8 space-y-3">
          <p className="text-xs font-semibold text-[#0F766E]">06. Personal Career Tools</p>
          <h3 className="text-lg font-semibold text-[#101828]">
            Skill Gap Analysis & Career Matching Formulas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-md p-4 space-y-1.5">
              <p className="font-semibold text-[#0F766E]">Skill Gap Analysis</p>
              <p className="font-mono text-[#101828]">
                Match % = (Matched ÷ Required) × 100
              </p>
              <p className="text-[#344054] leading-relaxed">
                Example: knowing Python, SQL, and Machine Learning for Data Scientist (5 skills) gives a 60% match and 40% gap (missing Deep Learning &amp; TensorFlow).
              </p>
            </div>
            <div className="bg-[#F6F7F9] border border-[#E4E7EC] rounded-md p-4 space-y-1.5">
              <p className="font-semibold text-[#101828]">Career Matches</p>
              <p className="font-mono text-[#101828]">
                Score % = (Matched ÷ Job Skills) × 100
              </p>
              <p className="text-[#475467] leading-relaxed">
                Compares your skills against every individual job posting and ranks the best fits at the top with direct LinkedIn links.
              </p>
            </div>
          </div>
          <p className="text-xs text-[#667085] pt-1">
            Tracks covered: {CAREER_TRACKS.map((t) => t.name).join(', ')}. Download the PDF above for the full 11-section guide including charts, column dictionary, tech stack table, honest limitations, and glossary.
          </p>
        </section>
      </article>
    </div>
  );
}
