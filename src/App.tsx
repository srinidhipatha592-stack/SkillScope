import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { SkillGapView } from './components/SkillGapView';
import { CareerMatchesView } from './components/CareerMatchesView';
import { ClustersView } from './components/ClustersView';
import { DataExplorerView } from './components/DataExplorerView';
import { ProjectGuideView } from './components/ProjectGuideView';
import { JobDetailDrawer } from './components/JobDetailDrawer';
import type {
  GlobalFilters,
  JobPosting,
  ParsedDataset,
  ViewId,
} from './types/skillscope';
import {
  applyGlobalFilters,
  exportDatasetCsv,
  processCsvText,
  runKMeansClustering,
} from './utils/skillscopeEngine';

const DEFAULT_DATASET_URL = '/assets/aistudio/job_postings_11146785.csv';
const DEFAULT_DATASET_NAME = 'job_postings_11146785.csv';

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<GlobalFilters>({
    country: 'All',
    jobLevel: 'All',
    jobType: 'All',
  });

  const [skillInput, setSkillInput] = useState('Python, SQL, Machine Learning');
  const [selectedTrackId, setSelectedTrackId] = useState('data-scientist');
  const [clusterK, setClusterK] = useState(4);
  const [explorerSkillSeed, setExplorerSkillSeed] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadDefaultCsv() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(DEFAULT_DATASET_URL);
        if (!res.ok) {
          throw new Error(`Could not load dataset (HTTP ${res.status}).`);
        }
        const text = await res.text();
        if (cancelled) return;
        const parsed = processCsvText(text, DEFAULT_DATASET_NAME);
        setDataset(parsed);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load the default job postings CSV.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadDefaultCsv();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUploadFile = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const text = await file.text();
      const parsed = processCsvText(text, file.name);
      if (parsed.rows.length === 0) {
        throw new Error('The uploaded CSV contained no valid job posting rows.');
      }
      setDataset(parsed);
      setFilters({ country: 'All', jobLevel: 'All', jobType: 'All' });
      setExplorerSkillSeed('');
      setSelectedJob(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to parse the uploaded CSV.'
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    return applyGlobalFilters(dataset.rows, filters);
  }, [dataset, filters]);

  const clustering = useMemo(() => {
    if (!dataset) {
      return {
        k: clusterK,
        matrixRowCount: 0,
        activeSkills: [],
        inertia: 0,
        iterations: 0,
        clusterById: {},
        clusters: [],
      };
    }
    return runKMeansClustering(dataset.rows, clusterK);
  }, [dataset, clusterK]);

  const handleExportCsv = () => {
    if (!dataset) return;
    exportDatasetCsv(dataset.rows, clustering.clusterById);
  };

  const handleExploreSkill = (skill: string) => {
    setExplorerSkillSeed(skill);
    setActiveView('explorer');
  };

  const selectedClusterId =
    selectedJob && clustering.clusterById[selectedJob.id] !== undefined
      ? clustering.clusterById[selectedJob.id]
      : undefined;

  const selectedClusterLabel =
    selectedClusterId !== undefined
      ? clustering.clusters.find((c) => c.id === selectedClusterId)?.label
      : undefined;

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-[#101828]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        quality={dataset?.quality ?? null}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onUploadFile={handleUploadFile}
          onExportCsv={handleExportCsv}
          hasData={Boolean(dataset)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px] w-full mx-auto">
          {error && (
            <div
              role="alert"
              className="mb-6 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-xs font-medium underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading SkillScope data">
              <div className="space-y-2">
                <div className="h-7 w-72 rounded bg-[#E4E7EC] animate-pulse" />
                <div className="h-4 w-96 max-w-full rounded bg-[#EAECF0] animate-pulse" />
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-lg bg-white border border-[#E4E7EC] p-6 animate-pulse"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="h-[380px] rounded-lg bg-white border border-[#E4E7EC] animate-pulse" />
                <div className="h-[380px] rounded-lg bg-white border border-[#E4E7EC] animate-pulse" />
              </div>
            </div>
          ) : dataset ? (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  dataset={dataset}
                  filteredRows={filteredRows}
                  filters={filters}
                  onChangeFilters={setFilters}
                  onNavigate={setActiveView}
                  onExploreSkill={handleExploreSkill}
                />
              )}

              {activeView === 'skill-gap' && (
                <SkillGapView
                  skillInput={skillInput}
                  onChangeSkillInput={setSkillInput}
                  selectedTrackId={selectedTrackId}
                  onSelectTrackId={setSelectedTrackId}
                  allSkillCounts={dataset.allSkillCounts}
                  onNavigate={setActiveView}
                />
              )}

              {activeView === 'matches' && (
                <CareerMatchesView
                  dataset={dataset}
                  skillInput={skillInput}
                  onChangeSkillInput={setSkillInput}
                  onSelectJob={setSelectedJob}
                />
              )}

              {activeView === 'clusters' && (
                <ClustersView
                  clustering={clustering}
                  clusterK={clusterK}
                  onChangeClusterK={setClusterK}
                  allSkillCounts={dataset.allSkillCounts}
                  onSelectJob={setSelectedJob}
                />
              )}

              {activeView === 'explorer' && (
                <DataExplorerView
                  dataset={dataset}
                  clusterById={clustering.clusterById}
                  initialSkillFilter={explorerSkillSeed}
                  onSelectJob={setSelectedJob}
                />
              )}

              {activeView === 'guide' && (
                <ProjectGuideView
                  dataset={dataset}
                  clustering={clustering}
                />
              )}
            </>
          ) : (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-12 text-center">
              <p className="text-sm font-medium text-[#101828]">
                No dataset loaded
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                Use &ldquo;Upload CSV&rdquo; in the top bar to load a job postings dataset.
              </p>
            </div>
          )}
        </main>
      </div>

      <JobDetailDrawer
        job={selectedJob}
        clusterId={selectedClusterId}
        clusterLabel={selectedClusterLabel}
        onClose={() => setSelectedJob(null)}
      />
    </div>
  );
}
