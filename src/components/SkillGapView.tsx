import { useMemo } from 'react';
import { ArrowRight, Check, Minus } from 'lucide-react';
import type { ViewId } from '../types/skillscope';
import {
  CAREER_TRACKS,
  SKILL_TAXONOMY,
  parseSkillInput,
} from '../utils/skillscopeEngine';

interface SkillGapViewProps {
  skillInput: string;
  onChangeSkillInput: (val: string) => void;
  selectedTrackId: string;
  onSelectTrackId: (id: string) => void;
  allSkillCounts: Record<string, number>;
  onNavigate: (view: ViewId) => void;
}

export function SkillGapView({
  skillInput,
  onChangeSkillInput,
  selectedTrackId,
  onSelectTrackId,
  allSkillCounts,
  onNavigate,
}: SkillGapViewProps) {
  const userSkills = useMemo(() => parseSkillInput(skillInput), [skillInput]);
  const userSkillLower = useMemo(
    () => new Set(userSkills.map((s) => s.toLowerCase())),
    [userSkills]
  );

  const activeTrack =
    CAREER_TRACKS.find((t) => t.id === selectedTrackId) ?? CAREER_TRACKS[0];

  const analysis = useMemo(() => {
    const matched = activeTrack.requiredSkills.filter((s) =>
      userSkillLower.has(s.toLowerCase())
    );
    const missing = activeTrack.requiredSkills
      .filter((s) => !userSkillLower.has(s.toLowerCase()))
      .map((skill) => ({
        skill,
        demand: allSkillCounts[skill] ?? 0,
      }))
      .sort((a, b) => b.demand - a.demand);

    const total = activeTrack.requiredSkills.length || 1;
    const matchPct = Number(((matched.length / total) * 100).toFixed(1));
    const gapPct = Number((100 - matchPct).toFixed(1));

    return { matched, missing, matchPct, gapPct };
  }, [activeTrack, userSkillLower, allSkillCounts]);

  const toggleSkill = (skill: string) => {
    const exists = userSkillLower.has(skill.toLowerCase());
    let next: string[];
    if (exists) {
      next = userSkills.filter((s) => s.toLowerCase() !== skill.toLowerCase());
    } else {
      next = [...userSkills, skill];
    }
    onChangeSkillInput(next.join(', '));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#101828]">
          Skill Gap Analysis
        </h2>
        <p className="mt-1 text-sm text-[#667085]">
          Compare your current skills against target career tracks and prioritize missing competencies by real market demand.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Profile & Career Track Selector */}
        <section className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-6">
          <div>
            <label
              htmlFor="skill-input"
              className="block text-sm font-semibold text-[#101828] mb-1"
            >
              Your Technical Skills
            </label>
            <p className="text-xs text-[#667085] mb-3">
              Enter comma-separated skills or toggle from the 25-skill taxonomy below.
            </p>
            <textarea
              id="skill-input"
              rows={2}
              value={skillInput}
              onChange={(e) => onChangeSkillInput(e.target.value)}
              placeholder="e.g. Python, SQL, Machine Learning, Tableau"
              className="w-full rounded-md border border-[#D0D5DD] px-3 py-2 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] resize-none"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-[#667085]">
              <span className="font-mono tabular-nums">
                {userSkills.length} {userSkills.length === 1 ? 'skill' : 'skills'} selected
              </span>
              {userSkills.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeSkillInput('')}
                  className="text-[#475467] hover:text-[#101828] underline underline-offset-2 cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-[#E4E7EC]">
            <p className="text-xs font-medium text-[#667085] mb-3">
              Quick Toggle Taxonomy
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SKILL_TAXONOMY.map((skill) => {
                const selected = userSkillLower.has(skill.toLowerCase());
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#98A2B3] hover:bg-[#F6F7F9]'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 border-t border-[#E4E7EC]">
            <p className="text-sm font-semibold text-[#101828] mb-3">
              Target Career Track
            </p>
            <div className="divide-y divide-[#F1F3F6] border border-[#E4E7EC] rounded-md overflow-hidden">
              {CAREER_TRACKS.map((track) => {
                const active = track.id === activeTrack.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectTrackId(track.id)}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#F0FDFA]' : 'bg-white hover:bg-[#F6F7F9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          active ? 'text-[#0F766E]' : 'text-[#101828]'
                        }`}
                      >
                        {track.name}
                      </span>
                      <span className="text-xs text-[#667085] whitespace-nowrap">
                        {track.requiredSkills.length} required
                        {track.source === 'extended' ? ' · Extended' : ''}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#667085] line-clamp-1">
                      {track.requiredSkills.join(', ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Gap Breakdown */}
        <section className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#667085]">
                Target Role Benchmark
              </p>
              <h3 className="text-xl font-semibold text-[#101828] mt-0.5">
                {activeTrack.name}
              </h3>
              <p className="text-sm text-[#667085] mt-1">
                {activeTrack.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Matching Roles</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Match vs Gap summary */}
          <div className="pt-5 border-t border-[#E4E7EC]">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <p className="text-xs text-[#667085]">Skill Match</p>
                <p className="mt-1 text-3xl font-semibold text-[#0F766E] font-mono tabular-nums">
                  {analysis.matchPct}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#667085]">Skill Gap</p>
                <p className="mt-1 text-3xl font-semibold text-[#B45309] font-mono tabular-nums">
                  {analysis.gapPct}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#667085]">Covered</p>
                <p className="mt-1 text-3xl font-semibold text-[#101828] font-mono tabular-nums">
                  {analysis.matched.length}/{activeTrack.requiredSkills.length}
                </p>
              </div>
            </div>

            <div
              className="h-2.5 w-full rounded-full bg-[#F1F3F6] overflow-hidden"
              role="progressbar"
              aria-valuenow={analysis.matchPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Skill match percentage"
            >
              <div
                className="h-full bg-[#0F766E] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${analysis.matchPct / 100})` }}
              />
            </div>
          </div>

          {/* Matched & Missing Tables */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#E4E7EC]">
            <div>
              <h4 className="text-sm font-semibold text-[#101828] mb-3">
                Matched Skills ({analysis.matched.length})
              </h4>
              {analysis.matched.length === 0 ? (
                <p className="text-xs text-[#667085] leading-relaxed">
                  None of the required skills are currently selected. Add skills on the left to update your match score.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F3F6]">
                  {analysis.matched.map((skill) => (
                    <li
                      key={skill}
                      className="py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="flex items-center gap-2 text-[#101828]">
                        <Check className="h-4 w-4 text-[#0F766E] shrink-0" />
                        <span>{skill}</span>
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#667085]">
                        {(allSkillCounts[skill] ?? 0).toLocaleString()} jobs
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#101828] mb-3">
                Missing Skills ({analysis.missing.length})
              </h4>
              {analysis.missing.length === 0 ? (
                <p className="text-xs text-[#0F766E] font-medium leading-relaxed">
                  You cover every required skill in the {activeTrack.name} benchmark.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F3F6]">
                  {analysis.missing.map((item) => (
                    <li
                      key={item.skill}
                      className="py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="flex items-center gap-2 text-[#344054]">
                        <Minus className="h-4 w-4 text-[#B45309] shrink-0" />
                        <span>{item.skill}</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono tabular-nums text-[#667085]">
                          {item.demand.toLocaleString()} jobs
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSkill(item.skill)}
                          className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-[#E4E7EC]">
            <p className="text-xs text-[#667085] leading-relaxed">
              Match formula:{' '}
              <span className="font-mono text-[#344054]">
                matched / required × 100
              </span>
              . Job counts beside each skill reflect exact mentions detected across job titles and search positions in the active dataset.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
