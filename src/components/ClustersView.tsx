import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ClusteringResult, JobPosting } from '../types/skillscope';

interface ClustersViewProps {
  clustering: ClusteringResult;
  clusterK: number;
  onChangeClusterK: (k: number) => void;
  allSkillCounts: Record<string, number>;
  onSelectJob: (job: JobPosting) => void;
}

const CLUSTER_COLORS = [
  '#0F766E',
  '#1D4ED8',
  '#B45309',
  '#475467',
  '#0369A1',
  '#64748B',
];

function getHeatOpacity(pct: number): string {
  if (pct <= 0) return 'transparent';
  if (pct < 15) return 'rgba(15, 118, 110, 0.12)';
  if (pct < 35) return 'rgba(15, 118, 110, 0.25)';
  if (pct < 60) return 'rgba(15, 118, 110, 0.45)';
  if (pct < 85) return 'rgba(15, 118, 110, 0.68)';
  return 'rgba(15, 118, 110, 0.88)';
}

export function ClustersView({
  clustering,
  clusterK,
  onChangeClusterK,
  allSkillCounts,
  onSelectJob,
}: ClustersViewProps) {
  const [selectedClusterId, setSelectedClusterId] = useState(0);

  const safeCluster =
    clustering.clusters.find((c) => c.id === selectedClusterId) ??
    clustering.clusters[0] ??
    null;

  const chartData = useMemo(
    () =>
      clustering.clusters.map((c) => ({
        name: `Cluster ${c.id}`,
        label: c.label,
        count: c.count,
        sharePct: c.sharePct,
      })),
    [clustering.clusters]
  );

  const heatmapSkills = useMemo(() => {
    return Object.entries(allSkillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([skill]) => skill);
  }, [allSkillCounts]);

  if (clustering.matrixRowCount === 0) {
    return (
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-12 text-center">
        <p className="text-sm font-medium text-[#101828]">
          No skill-tagged postings available for clustering
        </p>
        <p className="mt-1 text-xs text-[#667085]">
          Upload a dataset whose titles or positions match at least one taxonomy skill.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#101828]">
            K-Means Role Clusters
          </h2>
          <p className="mt-1 text-sm text-[#667085]">
            Deterministic K-Means clustering over the binary multi-label skill matrix (seeded with k-means++).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-[#667085]">Clusters (k)</span>
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F1F3F6] rounded-md">
            {[2, 3, 4, 5, 6].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  onChangeClusterK(k);
                  setSelectedClusterId(0);
                }}
                className={`w-8 py-1 text-xs font-mono font-medium rounded transition-colors cursor-pointer ${
                  clusterK === k
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Model summary strip */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7EC]">
        <div className="p-5">
          <p className="text-xs text-[#667085]">Clustered Postings</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#101828]">
            {clustering.matrixRowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#667085]">Rows with at least 1 detected skill</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#667085]">Skill Matrix Dimensions</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#101828]">
            {clustering.matrixRowCount.toLocaleString()} × {clustering.activeSkills.length}
          </p>
          <p className="mt-1 text-xs text-[#667085]">
            Active binary skill features
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#667085]">Inertia (SSE)</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#101828]">
            {clustering.inertia.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#667085] font-mono tabular-nums">
            Converged in {clustering.iterations} {clustering.iterations === 1 ? 'iteration' : 'iterations'}
          </p>
        </div>
      </section>

      {/* Size chart & Centroid Intensity Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6">
          <h3 className="text-base font-semibold text-[#101828]">
            Cluster Distribution
          </h3>
          <p className="text-xs text-[#667085] mt-0.5 mb-5">
            Click a bar to inspect its top skills and sample job titles.
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid stroke="#F1F3F6" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11.5, fill: '#344054', fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#E4E7EC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#667085', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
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
                      | { name?: string; label?: string }
                      | undefined;
                    return entry ? `${entry.name} · ${entry.label}` : '';
                  }}
                  formatter={(value) => [
                    `${Number(value ?? 0).toLocaleString()} postings`,
                    'Size',
                  ]}
                />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  barSize={40}
                  className="cursor-pointer"
                  onClick={(_, index) => {
                    if (typeof index === 'number') {
                      setSelectedClusterId(index);
                    }
                  }}
                >
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CLUSTER_COLORS[idx % CLUSTER_COLORS.length]}
                      opacity={
                        safeCluster && safeCluster.id === idx ? 1 : 0.45
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 overflow-hidden">
          <h3 className="text-base font-semibold text-[#101828]">
            Skill Prevalence by Cluster
          </h3>
          <p className="text-xs text-[#667085] mt-0.5 mb-4">
            Percentage of postings within each cluster containing the top 10 technologies.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4E7EC] text-[#667085]">
                  <th className="py-2 pr-3 font-medium whitespace-nowrap">Skill</th>
                  {clustering.clusters.map((cluster) => (
                    <th
                      key={cluster.id}
                      className="py-2 px-2 text-center font-medium whitespace-nowrap"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedClusterId(cluster.id)}
                        className={`font-mono cursor-pointer hover:underline ${
                          safeCluster?.id === cluster.id
                            ? 'text-[#0F766E] font-semibold'
                            : 'text-[#475467]'
                        }`}
                      >
                        C{cluster.id}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F6]">
                {heatmapSkills.map((skill) => (
                  <tr key={skill}>
                    <td className="py-2 pr-3 text-[#344054] font-medium whitespace-nowrap">
                      {skill}
                    </td>
                    {clustering.clusters.map((cluster) => {
                      const pct = cluster.centroidBySkill[skill] ?? 0;
                      const isDark = pct >= 60;
                      return (
                        <td
                          key={cluster.id}
                          className="py-1.5 px-1.5 text-center"
                        >
                          <div
                            className={`py-1 px-1.5 rounded font-mono tabular-nums ${
                              isDark ? 'text-white font-medium' : 'text-[#344054]'
                            }`}
                            style={{ backgroundColor: getHeatOpacity(pct) }}
                          >
                            {pct > 0 ? `${pct.toFixed(0)}%` : '—'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Selected Cluster Inspector */}
      {safeCluster && (
        <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-0.5 bg-[#F1F3F6] rounded-md overflow-x-auto">
              {clustering.clusters.map((cluster) => (
                <button
                  key={cluster.id}
                  type="button"
                  onClick={() => setSelectedClusterId(cluster.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    safeCluster.id === cluster.id
                      ? 'bg-white text-[#101828] shadow-xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  Cluster {cluster.id}{' '}
                  <span className="font-mono tabular-nums text-[#667085] ml-1">
                    ({cluster.count})
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-[#667085] font-mono tabular-nums">
              {safeCluster.sharePct}% of clustered postings
            </p>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#667085]">
                  Cluster {safeCluster.id} Focus
                </p>
                <h3 className="text-lg font-semibold text-[#101828] mt-0.5">
                  {safeCluster.label}
                </h3>
              </div>

              <div>
                <h4 className="text-xs font-medium text-[#667085] mb-3">
                  Top Skills in Cluster
                </h4>
                <div className="space-y-2.5">
                  {safeCluster.topSkills.slice(0, 6).map((s) => (
                    <div key={s.skill} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#101828]">
                          {s.skill}
                        </span>
                        <span className="font-mono tabular-nums text-[#667085]">
                          {s.count.toLocaleString()} · {s.pctInCluster}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#F1F3F6] overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E]"
                          style={{ width: `${Math.min(100, s.pctInCluster)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#F1F3F6]">
                <h4 className="text-xs font-medium text-[#667085] mb-2.5">
                  Most Common Titles
                </h4>
                <ul className="divide-y divide-[#F1F3F6] text-xs">
                  {safeCluster.topRoles.map((role) => (
                    <li
                      key={role.title}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <span className="text-[#344054] truncate">{role.title}</span>
                      <span className="font-mono tabular-nums text-[#667085] shrink-0">
                        {role.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-6 lg:border-l lg:border-[#E4E7EC]">
              <h4 className="text-sm font-semibold text-[#101828] mb-3">
                Sample Job Postings in Cluster {safeCluster.id}
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] text-xs font-medium text-[#667085]">
                      <th className="py-2.5 pr-4">Role & Company</th>
                      <th className="py-2.5 px-3">Detected Skills</th>
                      <th className="py-2.5 pl-3 text-right">Country</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F3F6]">
                    {safeCluster.sampleJobs.map((job) => (
                      <tr
                        key={job.id}
                        onClick={() => onSelectJob(job)}
                        className="hover:bg-[#F6F7F9] transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 pr-4 max-w-[260px]">
                          <p className="font-medium text-[#101828] truncate">
                            {job.job_title}
                          </p>
                          <p className="text-xs text-[#667085] truncate">
                            {job.company}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#0F766E]">
                          {job.detected_skills.join(', ')}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-xs text-[#667085] whitespace-nowrap">
                          {job.search_country}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
