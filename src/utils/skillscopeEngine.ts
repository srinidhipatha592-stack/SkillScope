import Papa from 'papaparse';
import type {
  CareerRecommendation,
  CareerTrack,
  ClusterSummary,
  ClusteringResult,
  ColumnAudit,
  GlobalFilters,
  JobPosting,
  ParsedDataset,
} from '../types/skillscope';

export const SKILL_TAXONOMY: readonly string[] = [
  'Python',
  'Java',
  'SQL',
  'JavaScript',
  'React',
  'Machine Learning',
  'Deep Learning',
  'AWS',
  'Azure',
  'Docker',
  'Kubernetes',
  'HTML',
  'CSS',
  'Excel',
  'Power BI',
  'Tableau',
  'TensorFlow',
  'PyTorch',
  'C++',
  'Cybersecurity',
  'Data Science',
  'Data Analysis',
  'Data Engineering',
  'Spring Boot',
  'Linux',
] as const;

export const CAREER_TRACKS: CareerTrack[] = [
  {
    id: 'data-scientist',
    name: 'Data Scientist',
    requiredSkills: [
      'Python',
      'SQL',
      'Machine Learning',
      'Deep Learning',
      'TensorFlow',
    ],
    source: 'notebook',
    description: 'Statistical modeling, machine learning pipelines, and deep learning systems.',
  },
  {
    id: 'data-analyst',
    name: 'Data Analyst',
    requiredSkills: ['Python', 'SQL', 'Excel', 'Power BI', 'Tableau'],
    source: 'notebook',
    description: 'Business intelligence reporting, dashboarding, and exploratory analysis.',
  },
  {
    id: 'software-developer',
    name: 'Software Developer',
    requiredSkills: ['Java', 'Python', 'JavaScript', 'React', 'SQL'],
    source: 'notebook',
    description: 'Full-stack application engineering, backend APIs, and relational databases.',
  },
  {
    id: 'data-engineer',
    name: 'Data Engineer',
    requiredSkills: ['Python', 'SQL', 'Data Engineering', 'AWS', 'Azure'],
    source: 'extended',
    description: 'Cloud ETL orchestration, warehousing, and scalable data infrastructure.',
  },
  {
    id: 'ml-engineer',
    name: 'ML Engineer',
    requiredSkills: [
      'Python',
      'Machine Learning',
      'Deep Learning',
      'Docker',
      'Kubernetes',
    ],
    source: 'extended',
    description: 'Production model deployment, containerization, and MLOps orchestration.',
  },
];

const LOWER_SKILLS = SKILL_TAXONOMY.map((skill) => ({
  name: skill,
  lower: skill.toLowerCase(),
}));

export function extractSkills(text: string): string[] {
  const normalized = text.toLowerCase();
  const found: string[] = [];
  for (let i = 0; i < LOWER_SKILLS.length; i++) {
    if (normalized.includes(LOWER_SKILLS[i].lower)) {
      found.push(LOWER_SKILLS[i].name);
    }
  }
  return found;
}

function inferColumnType(column: string, sample: string): ColumnAudit['inferredType'] {
  const lower = column.toLowerCase();
  if (lower.includes('link') || lower.includes('url') || sample.startsWith('http')) {
    return 'url';
  }
  if (
    lower.includes('time') ||
    lower.includes('date') ||
    lower === 'first_seen' ||
    /^\d{4}-\d{2}-\d{2}/.test(sample)
  ) {
    return 'date';
  }
  if (sample === 't' || sample === 'f' || sample === 'true' || sample === 'false') {
    return 'boolean';
  }
  return 'text';
}

function normalizeDateParts(raw: string): { date: string; month: string } {
  const trimmed = raw.trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (match) {
    return { date: match[1], month: match[1].slice(0, 7) };
  }
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    const iso = new Date(parsed).toISOString();
    return { date: iso.slice(0, 10), month: iso.slice(0, 7) };
  }
  return { date: '', month: '' };
}

export function processCsvText(csvText: string, fileName: string): ParsedDataset {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const rawRows = result.data;
  const fieldNames = result.meta.fields ?? Object.keys(rawRows[0] ?? {});

  // Raw quality audit before cleaning
  const missingByCol: Record<string, number> = {};
  const uniqueByCol: Record<string, Set<string>> = {};
  const sampleByCol: Record<string, string> = {};

  for (const col of fieldNames) {
    missingByCol[col] = 0;
    uniqueByCol[col] = new Set<string>();
    sampleByCol[col] = '';
  }

  const seenSignatures = new Set<string>();
  let duplicateCount = 0;
  let totalMissingBefore = 0;
  let missingLocationsFilled = 0;

  const cleanedRows: JobPosting[] = [];
  const countrySet = new Set<string>();
  const levelSet = new Set<string>();
  const typeSet = new Set<string>();
  const monthSet = new Set<string>();
  const titleSet = new Set<string>();
  const companySet = new Set<string>();
  const allSkillCounts: Record<string, number> = {};

  let dateMin = '';
  let dateMax = '';
  let skillTaggedCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const raw = rawRows[i];

    // Audit raw values
    const sigParts: string[] = [];
    for (let c = 0; c < fieldNames.length; c++) {
      const col = fieldNames[c];
      const val = raw[col] ?? '';
      sigParts.push(val);
      if (val === '' || val.trim() === '') {
        missingByCol[col]++;
        totalMissingBefore++;
      } else {
        const trimmed = val.trim();
        uniqueByCol[col].add(trimmed);
        if (!sampleByCol[col]) {
          sampleByCol[col] = trimmed;
        }
      }
    }

    const signature = sigParts.join('\u0001');
    if (seenSignatures.has(signature)) {
      duplicateCount++;
      continue;
    }
    seenSignatures.add(signature);

    const jobLocationRaw = (raw.job_location ?? '').trim();
    const jobLocation = jobLocationRaw || 'Unknown';
    if (!jobLocationRaw) {
      missingLocationsFilled++;
    }

    const jobTitle = (raw.job_title ?? '').trim() || 'Untitled Role';
    const searchPosition = (raw.search_position ?? '').trim();
    const firstSeen = (raw.first_seen ?? '').trim();
    const { date: firstSeenDate, month: firstSeenMonth } = normalizeDateParts(firstSeen);

    const country = (raw.search_country ?? '').trim() || 'Unknown';
    const jobLevel = (raw.job_level ?? '').trim() || 'Unspecified';
    const jobType = (raw.job_type ?? '').trim() || 'Unspecified';
    const company = (raw.company ?? '').trim() || 'Unknown Company';

    const detectedSkills = extractSkills(`${jobTitle} ${searchPosition}`);
    if (detectedSkills.length > 0) {
      skillTaggedCount++;
      for (const s of detectedSkills) {
        allSkillCounts[s] = (allSkillCounts[s] ?? 0) + 1;
      }
    }

    if (firstSeenDate) {
      if (!dateMin || firstSeenDate < dateMin) dateMin = firstSeenDate;
      if (!dateMax || firstSeenDate > dateMax) dateMax = firstSeenDate;
    }
    if (firstSeenMonth) monthSet.add(firstSeenMonth);

    countrySet.add(country);
    levelSet.add(jobLevel);
    typeSet.add(jobType);
    titleSet.add(jobTitle);
    companySet.add(company);

    cleanedRows.push({
      id: cleanedRows.length,
      job_link: (raw.job_link ?? '').trim(),
      last_processed_time: (raw.last_processed_time ?? '').trim(),
      last_status: (raw.last_status ?? '').trim(),
      got_summary: (raw.got_summary ?? '').trim(),
      got_ner: (raw.got_ner ?? '').trim(),
      is_being_worked: (raw.is_being_worked ?? '').trim(),
      job_title: jobTitle,
      company,
      job_location: jobLocation,
      first_seen: firstSeen,
      first_seen_date: firstSeenDate,
      first_seen_month: firstSeenMonth,
      search_city: (raw.search_city ?? '').trim(),
      search_country: country,
      search_position: searchPosition,
      job_level: jobLevel,
      job_type: jobType,
      detected_skills: detectedSkills,
      skill_count: detectedSkills.length,
    });
  }

  const columns: ColumnAudit[] = fieldNames.map((col) => ({
    column: col,
    missingCount: missingByCol[col],
    missingPct: rawRows.length
      ? Number(((missingByCol[col] / rawRows.length) * 100).toFixed(2))
      : 0,
    uniqueCount: uniqueByCol[col].size,
    inferredType: inferColumnType(col, sampleByCol[col]),
    sampleValue: sampleByCol[col].slice(0, 64),
  }));

  const remainingMissing = Math.max(0, totalMissingBefore - missingLocationsFilled);

  const countMap = (values: JobPosting[], getter: (j: JobPosting) => string) => {
    const counts = new Map<string, number>();
    for (const v of values) {
      const k = getter(v);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  };

  return {
    rows: cleanedRows,
    quality: {
      fileName,
      rawRowCount: rawRows.length,
      cleanedRowCount: cleanedRows.length,
      duplicateCount,
      totalMissingBefore,
      totalMissingAfter: remainingMissing,
      missingLocationsFilled,
      uniqueJobTitles: titleSet.size,
      uniqueCompanies: companySet.size,
      uniqueCountries: countrySet.size,
      skillTaggedCount,
      dateMin,
      dateMax,
      columns,
    },
    countries: countMap(cleanedRows, (j) => j.search_country),
    jobLevels: countMap(cleanedRows, (j) => j.job_level),
    jobTypes: countMap(cleanedRows, (j) => j.job_type),
    monthCount: monthSet.size,
    allSkillCounts,
  };
}

export function applyGlobalFilters(
  rows: JobPosting[],
  filters: GlobalFilters
): JobPosting[] {
  return rows.filter((row) => {
    if (filters.country !== 'All' && row.search_country !== filters.country) {
      return false;
    }
    if (filters.jobLevel !== 'All' && row.job_level !== filters.jobLevel) {
      return false;
    }
    if (filters.jobType !== 'All' && row.job_type !== filters.jobType) {
      return false;
    }
    return true;
  });
}

export function computeSkillCounts(rows: JobPosting[]): { skill: string; count: number }[] {
  const counts = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    const skills = rows[i].detected_skills;
    for (let j = 0; j < skills.length; j++) {
      const s = skills[j];
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count);
}

export function computeTopRoles(
  rows: JobPosting[],
  limit = 10
): { title: string; count: number }[] {
  const counts = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    const title = rows[i].job_title;
    counts.set(title, (counts.get(title) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function computeCountryDistribution(
  rows: JobPosting[]
): { country: string; count: number; pct: number }[] {
  const counts = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    const country = rows[i].search_country;
    counts.set(country, (counts.get(country) ?? 0) + 1);
  }
  const total = rows.length || 1;
  return [...counts.entries()]
    .map(([country, count]) => ({
      country,
      count,
      pct: Number(((count / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);
}

export function computeTrendSeries(
  rows: JobPosting[],
  granularity: 'daily' | 'monthly'
): { period: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    const key =
      granularity === 'daily' ? rows[i].first_seen_date : rows[i].first_seen_month;
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([period, count]) => {
      let label = period;
      if (granularity === 'daily' && /^\d{4}-\d{2}-\d{2}$/.test(period)) {
        const dt = new Date(`${period}T00:00:00Z`);
        label = dt.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        });
      } else if (granularity === 'monthly' && /^\d{4}-\d{2}$/.test(period)) {
        const dt = new Date(`${period}-01T00:00:00Z`);
        label = dt.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        });
      }
      return { period, label, count };
    });
}

// Deterministic PRNG matching random_state=42 reproducibility
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function squaredDistance(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return sum;
}

export function runKMeansClustering(
  rows: JobPosting[],
  requestedK: number
): ClusteringResult {
  const clusterRows = rows.filter((r) => r.skill_count > 0);
  if (clusterRows.length === 0) {
    return {
      k: 0,
      matrixRowCount: 0,
      activeSkills: [],
      inertia: 0,
      iterations: 0,
      clusterById: {},
      clusters: [],
    };
  }

  // MultiLabelBinarizer active classes
  const skillSet = new Set<string>();
  for (const r of clusterRows) {
    for (const s of r.detected_skills) skillSet.add(s);
  }
  const activeSkills = [...skillSet].sort();
  const skillIndex = new Map<string, number>();
  activeSkills.forEach((s, idx) => skillIndex.set(s, idx));

  const n = clusterRows.length;
  const d = activeSkills.length;
  const k = Math.max(1, Math.min(requestedK, n));

  const vectors: Float64Array[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const vec = new Float64Array(d);
    for (const s of clusterRows[i].detected_skills) {
      const idx = skillIndex.get(s);
      if (idx !== undefined) vec[idx] = 1;
    }
    vectors[i] = vec;
  }

  const rng = mulberry32(42);

  // K-Means++ initialization for stable, meaningful clusters
  const centroids: Float64Array[] = [];
  const firstIdx = Math.floor(rng() * n);
  centroids.push(Float64Array.from(vectors[firstIdx]));

  const minDistSq = new Float64Array(n);
  for (let c = 1; c < k; c++) {
    let total = 0;
    for (let i = 0; i < n; i++) {
      let best = Infinity;
      for (let j = 0; j < centroids.length; j++) {
        const dist = squaredDistance(vectors[i], centroids[j]);
        if (dist < best) best = dist;
      }
      minDistSq[i] = best;
      total += best;
    }

    if (total === 0) {
      centroids.push(Float64Array.from(vectors[Math.floor(rng() * n)]));
    } else {
      let target = rng() * total;
      let chosen = n - 1;
      for (let i = 0; i < n; i++) {
        target -= minDistSq[i];
        if (target <= 0) {
          chosen = i;
          break;
        }
      }
      centroids.push(Float64Array.from(vectors[chosen]));
    }
  }

  const assignments = new Int32Array(n).fill(-1);
  const maxIter = 40;
  let iterations = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations++;
    let changed = false;

    for (let i = 0; i < n; i++) {
      let bestCluster = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const dist = squaredDistance(vectors[i], centroids[c]);
        if (dist < bestDist) {
          bestDist = dist;
          bestCluster = c;
        }
      }
      if (assignments[i] !== bestCluster) {
        assignments[i] = bestCluster;
        changed = true;
      }
    }

    if (!changed && iter > 0) break;

    const sums: Float64Array[] = Array.from({ length: k }, () => new Float64Array(d));
    const counts = new Int32Array(k);

    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c]++;
      const vec = vectors[i];
      for (let j = 0; j < d; j++) {
        sums[c][j] += vec[j];
      }
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        for (let j = 0; j < d; j++) {
          centroids[c][j] = sums[c][j] / counts[c];
        }
      }
    }
  }

  let inertia = 0;
  for (let i = 0; i < n; i++) {
    inertia += squaredDistance(vectors[i], centroids[assignments[i]]);
  }

  // Group and order clusters by size descending for stable presentation
  const rawBuckets: JobPosting[][] = Array.from({ length: k }, () => []);
  for (let i = 0; i < n; i++) {
    rawBuckets[assignments[i]].push(clusterRows[i]);
  }

  const order = rawBuckets
    .map((bucket, idx) => ({ idx, size: bucket.length }))
    .sort((a, b) => b.size - a.size);

  const remap = new Int32Array(k);
  order.forEach((item, newIdx) => {
    remap[item.idx] = newIdx;
  });

  const clusterById: Record<number, number> = {};
  for (let i = 0; i < n; i++) {
    clusterById[clusterRows[i].id] = remap[assignments[i]];
  }

  const clusters: ClusterSummary[] = order.map((item, newIdx) => {
    const bucket = rawBuckets[item.idx];
    const centroid = centroids[item.idx];
    const skillCounts = new Map<string, number>();
    const roleCounts = new Map<string, number>();

    for (const job of bucket) {
      for (const s of job.detected_skills) {
        skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1);
      }
      roleCounts.set(job.job_title, (roleCounts.get(job.job_title) ?? 0) + 1);
    }

    const topSkills = [...skillCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([skill, count]) => ({
        skill,
        count,
        pctInCluster: Number(((count / (bucket.length || 1)) * 100).toFixed(1)),
      }));

    const topRoles = [...roleCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([title, count]) => ({ title, count }));

    const centroidBySkill: Record<string, number> = {};
    for (let j = 0; j < activeSkills.length; j++) {
      centroidBySkill[activeSkills[j]] = Number((centroid[j] * 100).toFixed(1));
    }

    const labelSkills = topSkills.slice(0, 2).map((s) => s.skill);
    const label =
      labelSkills.length > 0 ? labelSkills.join(' & ') : `Cluster ${newIdx}`;

    return {
      id: newIdx,
      label,
      count: bucket.length,
      sharePct: Number(((bucket.length / n) * 100).toFixed(1)),
      topSkills,
      topRoles,
      sampleJobs: bucket.slice(0, 8),
      centroidBySkill,
    };
  });

  return {
    k,
    matrixRowCount: n,
    activeSkills,
    inertia: Number(inertia.toFixed(1)),
    iterations,
    clusterById,
    clusters,
  };
}

export function parseSkillInput(input: string): string[] {
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const part of input.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      // Match canonical casing from taxonomy if present
      const canonical = SKILL_TAXONOMY.find((s) => s.toLowerCase() === key);
      skills.push(canonical ?? trimmed);
    }
  }
  return skills;
}

export function recommendCareers(
  studentSkills: string[],
  rows: JobPosting[]
): CareerRecommendation[] {
  const normalizedStudent = new Set(studentSkills.map((s) => s.toLowerCase()));
  if (normalizedStudent.size === 0) return [];

  const recs: CareerRecommendation[] = [];
  for (let i = 0; i < rows.length; i++) {
    const job = rows[i];
    if (job.detected_skills.length === 0) continue;

    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];
    for (const s of job.detected_skills) {
      if (normalizedStudent.has(s.toLowerCase())) {
        matchedSkills.push(s);
      } else {
        missingSkills.push(s);
      }
    }

    if (matchedSkills.length === 0) continue;

    const matchScore = Number(
      ((matchedSkills.length / job.detected_skills.length) * 100).toFixed(1)
    );

    recs.push({
      job,
      matchedSkills,
      missingSkills,
      matchScore,
    });
  }

  recs.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (b.matchedSkills.length !== a.matchedSkills.length) {
      return b.matchedSkills.length - a.matchedSkills.length;
    }
    return a.missingSkills.length - b.missingSkills.length;
  });

  return recs;
}

export function exportDatasetCsv(
  rows: JobPosting[],
  clusterById: Record<number, number>
): void {
  const exportRows = rows.map((r) => ({
    job_link: r.job_link,
    last_processed_time: r.last_processed_time,
    last_status: r.last_status,
    got_summary: r.got_summary,
    got_ner: r.got_ner,
    is_being_worked: r.is_being_worked,
    job_title: r.job_title,
    company: r.company,
    job_location: r.job_location,
    first_seen: r.first_seen,
    search_city: r.search_city,
    search_country: r.search_country,
    search_position: r.search_position,
    job_level: r.job_level,
    job_type: r.job_type,
    detected_skills: r.detected_skills.join(', '),
    skill_count: r.skill_count,
    cluster: clusterById[r.id] !== undefined ? clusterById[r.id] : '',
  }));

  const csv = Papa.unparse(exportRows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'SkillScope_Final_Dataset.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
