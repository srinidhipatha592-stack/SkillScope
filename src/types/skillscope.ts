export type ViewId =
  | 'overview'
  | 'skill-gap'
  | 'matches'
  | 'clusters'
  | 'explorer'
  | 'guide';

export interface JobPosting {
  id: number;
  job_link: string;
  last_processed_time: string;
  last_status: string;
  got_summary: string;
  got_ner: string;
  is_being_worked: string;
  job_title: string;
  company: string;
  job_location: string;
  first_seen: string;
  first_seen_date: string; // YYYY-MM-DD
  first_seen_month: string; // YYYY-MM
  search_city: string;
  search_country: string;
  search_position: string;
  job_level: string;
  job_type: string;
  detected_skills: string[];
  skill_count: number;
}

export interface ColumnAudit {
  column: string;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  inferredType: 'text' | 'date' | 'url' | 'boolean';
  sampleValue: string;
}

export interface DataQualityReport {
  fileName: string;
  rawRowCount: number;
  cleanedRowCount: number;
  duplicateCount: number;
  totalMissingBefore: number;
  totalMissingAfter: number;
  missingLocationsFilled: number;
  uniqueJobTitles: number;
  uniqueCompanies: number;
  uniqueCountries: number;
  skillTaggedCount: number;
  dateMin: string;
  dateMax: string;
  columns: ColumnAudit[];
}

export interface ParsedDataset {
  rows: JobPosting[];
  quality: DataQualityReport;
  countries: string[];
  jobLevels: string[];
  jobTypes: string[];
  monthCount: number;
  allSkillCounts: Record<string, number>;
}

export interface ClusterSummary {
  id: number;
  label: string;
  count: number;
  sharePct: number;
  topSkills: { skill: string; count: number; pctInCluster: number }[];
  topRoles: { title: string; count: number }[];
  sampleJobs: JobPosting[];
  centroidBySkill: Record<string, number>;
}

export interface ClusteringResult {
  k: number;
  matrixRowCount: number;
  activeSkills: string[];
  inertia: number;
  iterations: number;
  clusterById: Record<number, number>;
  clusters: ClusterSummary[];
}

export interface CareerTrack {
  id: string;
  name: string;
  requiredSkills: string[];
  source: 'notebook' | 'extended';
  description: string;
}

export interface CareerRecommendation {
  job: JobPosting;
  matchedSkills: string[];
  missingSkills: string[];
  matchScore: number;
}

export interface GlobalFilters {
  country: string;
  jobLevel: string;
  jobType: string;
}
