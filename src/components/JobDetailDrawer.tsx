import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { JobPosting } from '../types/skillscope';

interface JobDetailDrawerProps {
  job: JobPosting | null;
  clusterLabel?: string;
  clusterId?: number;
  onClose: () => void;
}

export function JobDetailDrawer({
  job,
  clusterLabel,
  clusterId,
  onClose,
}: JobDetailDrawerProps) {
  useEffect(() => {
    if (!job) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [job, onClose]);

  if (!job) return null;

  const metadataRows = [
    { label: 'Company', value: job.company },
    { label: 'Job Location', value: job.job_location },
    { label: 'Search City', value: job.search_city || '—' },
    { label: 'Search Country', value: job.search_country },
    { label: 'Search Position', value: job.search_position || '—' },
    { label: 'Job Level', value: job.job_level },
    { label: 'Work Mode', value: job.job_type },
    { label: 'First Seen', value: job.first_seen || '—', mono: true },
    {
      label: 'Last Processed',
      value: job.last_processed_time ? job.last_processed_time.slice(0, 19) : '—',
      mono: true,
    },
    { label: 'Pipeline Status', value: job.last_status || '—' },
    {
      label: 'NER / Summary',
      value: `${job.got_ner === 't' ? 'NER extracted' : 'No NER'} · ${
        job.got_summary === 't' ? 'Summary present' : 'No summary'
      }`,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#101828]/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Job posting details"
        className="relative z-10 w-full max-w-lg bg-white h-full border-l border-[#E4E7EC] flex flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E4E7EC]">
          <div className="min-w-0">
            <p className="text-xs text-[#667085] mb-1">
              {job.company} · {job.search_country}
            </p>
            <h2 className="text-lg font-semibold text-[#101828] leading-snug">
              {job.job_title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="p-1.5 text-[#667085] hover:text-[#101828] rounded-md shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <section>
            <h3 className="text-xs font-medium text-[#667085] mb-2">
              Detected Skills ({job.skill_count})
            </h3>
            {job.detected_skills.length > 0 ? (
              <p className="text-sm font-medium text-[#101828] leading-relaxed">
                {job.detected_skills.join('  ·  ')}
              </p>
            ) : (
              <p className="text-sm text-[#667085]">
                No taxonomy skills matched in the job title or search position.
              </p>
            )}
          </section>

          {clusterId !== undefined && (
            <section className="pt-5 border-t border-[#E4E7EC]">
              <h3 className="text-xs font-medium text-[#667085] mb-1">
                Assigned Role Cluster
              </h3>
              <p className="text-sm text-[#101828]">
                <span className="font-mono font-medium">Cluster {clusterId}</span>
                {clusterLabel ? ` · ${clusterLabel}` : ''}
              </p>
            </section>
          )}

          <section className="pt-5 border-t border-[#E4E7EC]">
            <h3 className="text-xs font-medium text-[#667085] mb-3">
              Posting Attributes
            </h3>
            <dl className="divide-y divide-[#F1F3F6]">
              {metadataRows.map((row) => (
                <div
                  key={row.label}
                  className="py-2.5 flex items-baseline justify-between gap-4 text-sm"
                >
                  <dt className="text-[#667085] shrink-0">{row.label}</dt>
                  <dd
                    className={`text-[#101828] text-right break-words min-w-0 ${
                      row.mono ? 'font-mono text-xs tabular-nums' : ''
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-[#E4E7EC] bg-[#FCFCFD] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] rounded-md hover:bg-[#F6F7F9] cursor-pointer"
          >
            Close
          </button>
          {job.job_link && (
            <a
              href={job.job_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap"
            >
              <span>View Original Posting</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
