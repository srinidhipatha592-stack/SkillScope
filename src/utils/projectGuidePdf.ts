import { jsPDF } from 'jspdf';
import type { ClusteringResult, ParsedDataset } from '../types/skillscope';
import {
  CAREER_TRACKS,
  SKILL_TAXONOMY,
  computeCountryDistribution,
  computeSkillCounts,
  computeTopRoles,
  computeTrendSeries,
} from './skillscopeEngine';

// Palette matched to the SkillScope dashboard
const COLOR_TEAL = [15, 118, 110] as const;
const COLOR_TEAL_LIGHT = [240, 253, 250] as const;
const COLOR_TEAL_BORDER = [153, 246, 228] as const;
const COLOR_INK = [16, 24, 40] as const;
const COLOR_SECONDARY = [71, 84, 103] as const;
const COLOR_MUTED = [102, 112, 133] as const;
const COLOR_BORDER = [228, 231, 236] as const;
const COLOR_SURFACE = [246, 247, 249] as const;
const COLOR_COBALT = [29, 78, 216] as const;
const COLOR_AMBER = [180, 83, 9] as const;
const COLOR_WHITE = [255, 255, 255] as const;

const PAGE_W = 210; // A4 width mm
const PAGE_H = 297; // A4 height mm
const MARGIN_X = 18;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_Y = 20;
const BOTTOM_LIMIT = PAGE_H - 18;

export function generateProjectGuidePdf(
  dataset: ParsedDataset,
  clustering: ClusteringResult
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const { quality } = dataset;
  const topSkills = computeSkillCounts(dataset.rows).slice(0, 10);
  const topRoles = computeTopRoles(dataset.rows, 10);
  const countryDist = computeCountryDistribution(dataset.rows);
  const dailyTrend = computeTrendSeries(dataset.rows, 'daily');
  const taggedPct = quality.cleanedRowCount
    ? ((quality.skillTaggedCount / quality.cleanedRowCount) * 100).toFixed(1)
    : '0.0';

  const levelCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  for (const r of dataset.rows) {
    levelCounts.set(r.job_level, (levelCounts.get(r.job_level) ?? 0) + 1);
    typeCounts.set(r.job_type, (typeCounts.get(r.job_type) ?? 0) + 1);
  }
  const peakDay = dailyTrend.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    dailyTrend[0] ?? { period: '—', label: '—', count: 0 }
  );

  let y = TOP_Y;

  const ensureSpace = (needed: number) => {
    if (y + needed > BOTTOM_LIMIT) {
      doc.addPage();
      y = TOP_Y;
    }
  };

  const drawSectionHeading = (num: string, title: string) => {
    ensureSpace(18);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_TEAL);
    doc.text(`SECTION ${num}`, MARGIN_X, y);
    y += 5.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(...COLOR_INK);
    doc.text(title, MARGIN_X, y);
    y += 3;

    doc.setDrawColor(...COLOR_TEAL);
    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, y, MARGIN_X + 24, y);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X + 24, y, MARGIN_X + CONTENT_W, y);
    y += 6.5;
  };

  const drawSubHeading = (title: string) => {
    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLOR_INK);
    doc.text(title, MARGIN_X, y);
    y += 5;
  };

  const drawParagraph = (text: string, opts?: { muted?: boolean; spaceAfter?: number }) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const textColor: readonly [number, number, number] = opts?.muted
      ? COLOR_MUTED
      : COLOR_SECONDARY;
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    const lines = doc.splitTextToSize(text, CONTENT_W) as string[];
    const lineH = 4.6;
    ensureSpace(lines.length * lineH + 2);
    doc.text(lines, MARGIN_X, y);
    y += lines.length * lineH + (opts?.spaceAfter ?? 3.5);
  };

  const drawBullets = (items: { lead?: string; text: string }[]) => {
    const lineH = 4.4;
    for (const item of items) {
      const fullText = item.lead ? `${item.lead}: ${item.text}` : item.text;
      const lines = doc.splitTextToSize(fullText, CONTENT_W - 6) as string[];
      ensureSpace(lines.length * lineH + 1.5);

      doc.setFillColor(...COLOR_TEAL);
      doc.circle(MARGIN_X + 1.8, y - 1.1, 0.8, 'F');

      if (item.lead) {
        // Render first line with bold lead if it fits cleanly, otherwise uniform clean wrap
        const leadStr = `${item.lead}: `;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.2);
        const leadW = doc.getTextWidth(leadStr);
        if (leadW < CONTENT_W - 35) {
          doc.setTextColor(...COLOR_INK);
          doc.text(leadStr, MARGIN_X + 5, y);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...COLOR_SECONDARY);
          const remainingFirst = doc.splitTextToSize(
            item.text,
            CONTENT_W - 6 - leadW
          ) as string[];
          doc.text(remainingFirst[0] ?? '', MARGIN_X + 5 + leadW, y);
          const restText = item.text.slice((remainingFirst[0] ?? '').length).trim();
          y += lineH;
          if (restText) {
            const restLines = doc.splitTextToSize(restText, CONTENT_W - 6) as string[];
            for (const rl of restLines) {
              ensureSpace(lineH + 1);
              doc.text(rl, MARGIN_X + 5, y);
              y += lineH;
            }
          }
          y += 1.2;
          continue;
        }
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(...COLOR_SECONDARY);
      doc.text(lines, MARGIN_X + 5, y);
      y += lines.length * lineH + 1.2;
    }
    y += 2;
  };

  const drawCallout = (title: string, body: string, tone: 'teal' | 'amber' = 'teal') => {
    const bg: readonly [number, number, number] =
      tone === 'teal' ? COLOR_TEAL_LIGHT : [255, 251, 235];
    const border: readonly [number, number, number] =
      tone === 'teal' ? COLOR_TEAL_BORDER : [253, 230, 138];
    const titleColor: readonly [number, number, number] =
      tone === 'teal' ? COLOR_TEAL : COLOR_AMBER;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const bodyLines = doc.splitTextToSize(body, CONTENT_W - 10) as string[];
    const boxH = 12 + bodyLines.length * 4.3;
    ensureSpace(boxH + 4);

    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(border[0], border[1], border[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(titleColor[0], titleColor[1], titleColor[2]);
    doc.text(title, MARGIN_X + 5, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_INK);
    doc.text(bodyLines, MARGIN_X + 5, y + 11);

    y += boxH + 5;
  };

  const drawTable = (
    headers: string[],
    rows: string[][],
    colWidths: number[],
    alignments?: ('left' | 'right')[]
  ) => {
    const rowH = 6.6;
    const headerH = 7.4;
    ensureSpace(headerH + Math.min(rows.length, 3) * rowH + 4);

    const drawHeaderRow = () => {
      doc.setFillColor(...COLOR_SURFACE);
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.25);
      doc.rect(MARGIN_X, y, CONTENT_W, headerH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLOR_MUTED);
      let x = MARGIN_X;
      headers.forEach((h, i) => {
        const align = alignments?.[i] ?? 'left';
        const tx = align === 'right' ? x + colWidths[i] - 3 : x + 3;
        doc.text(h, tx, y + 4.9, { align });
        x += colWidths[i];
      });
      y += headerH;
    };

    drawHeaderRow();

    rows.forEach((row, rIdx) => {
      if (y + rowH > BOTTOM_LIMIT) {
        doc.addPage();
        y = TOP_Y;
        drawHeaderRow();
      }
      if (rIdx % 2 === 1) {
        doc.setFillColor(252, 252, 253);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      }
      doc.setDrawColor(...COLOR_BORDER);
      doc.setLineWidth(0.15);
      doc.line(MARGIN_X, y + rowH, MARGIN_X + CONTENT_W, y + rowH);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(...COLOR_INK);

      let x = MARGIN_X;
      row.forEach((cell, i) => {
        const align = alignments?.[i] ?? 'left';
        const maxW = colWidths[i] - 5;
        let display = cell;
        while (display.length > 3 && doc.getTextWidth(display) > maxW) {
          display = `${display.slice(0, -2)}…`;
        }
        const tx = align === 'right' ? x + colWidths[i] - 3 : x + 3;
        doc.text(display, tx, y + 4.6, { align });
        x += colWidths[i];
      });
      y += rowH;
    });
    y += 5;
  };

  const drawHorizontalBarChart = (
    title: string,
    items: { label: string; value: number }[],
    color: readonly [number, number, number]
  ) => {
    const barH = 4.2;
    const rowGap = 6.2;
    const needed = 12 + items.length * rowGap;
    ensureSpace(needed);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_INK);
    doc.text(title, MARGIN_X, y);
    y += 5.5;

    const maxVal = Math.max(...items.map((i) => i.value), 1);
    const labelW = 54;
    const valueW = 16;
    const trackW = CONTENT_W - labelW - valueW - 4;

    items.forEach((item) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(...COLOR_SECONDARY);
      let label = item.label;
      while (label.length > 3 && doc.getTextWidth(label) > labelW - 2) {
        label = `${label.slice(0, -2)}…`;
      }
      doc.text(label, MARGIN_X, y + 3.2);

      // Track
      doc.setFillColor(...COLOR_SURFACE);
      doc.roundedRect(MARGIN_X + labelW, y, trackW, barH, 1, 1, 'F');

      // Filled bar
      const fillW = Math.max(1.5, (item.value / maxVal) * trackW);
      doc.setFillColor(...color);
      doc.roundedRect(MARGIN_X + labelW, y, fillW, barH, 1, 1, 'F');

      // Value
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLOR_INK);
      doc.text(item.value.toLocaleString(), MARGIN_X + CONTENT_W, y + 3.2, {
        align: 'right',
      });
      y += rowGap;
    });
    y += 4;
  };

  // =========================================================================
  // COVER PAGE
  // =========================================================================
  doc.setFillColor(...COLOR_TEAL);
  doc.rect(0, 0, PAGE_W, 92, 'F');

  // Subtle decorative horizontal accent bars
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(MARGIN_X, 24, 12, 12, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...COLOR_TEAL);
  doc.text('S', MARGIN_X + 6, 32.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(204, 251, 241);
  doc.text('SKILLSCOPE  ·  COMPLETE PROJECT GUIDE', MARGIN_X + 16, 31.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...COLOR_WHITE);
  doc.text('SkillScope', MARGIN_X, 56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(15);
  doc.setTextColor(230, 255, 250);
  doc.text('Career Intelligence Dashboard', MARGIN_X, 65);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(204, 251, 241);
  doc.text(
    'A plain-English explanation of the dataset, Python analysis pipeline, machine learning\nclustering, skill gap analyzer, career matcher, and interactive web dashboard.',
    MARGIN_X,
    76
  );

  // At-a-glance snapshot cards on cover
  const cardY = 112;
  const cardGap = 5;
  const cardW = (CONTENT_W - cardGap * 2) / 3;
  const cardH = 26;
  const coverStats = [
    { label: 'CLEANED JOB POSTINGS', value: quality.cleanedRowCount.toLocaleString(), sub: `from ${quality.fileName}` },
    { label: 'UNIQUE JOB TITLES', value: quality.uniqueJobTitles.toLocaleString(), sub: `${quality.uniqueCompanies.toLocaleString()} employers` },
    { label: 'SKILL-TAGGED ROLES', value: quality.skillTaggedCount.toLocaleString(), sub: `${taggedPct}% matched 25 skills` },
    { label: 'COUNTRIES COVERED', value: String(quality.uniqueCountries), sub: 'US, UK, Canada, Australia' },
    { label: 'TRACKED TECH SKILLS', value: String(SKILL_TAXONOMY.length), sub: 'Extracted from job titles' },
    { label: 'K-MEANS CLUSTERS', value: String(clustering.k), sub: 'Adjustable from 2 to 6' },
  ];

  coverStats.forEach((stat, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = MARGIN_X + col * (cardW + cardGap);
    const cy = cardY + row * (cardH + cardGap);

    doc.setFillColor(...COLOR_SURFACE);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, cy, cardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(stat.label, cx + 4.5, cy + 7.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...COLOR_INK);
    doc.text(stat.value, cx + 4.5, cy + 16.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(...COLOR_MUTED);
    let sub = stat.sub;
    while (sub.length > 4 && doc.getTextWidth(sub) > cardW - 9) {
      sub = `${sub.slice(0, -2)}…`;
    }
    doc.text(sub, cx + 4.5, cy + 22);
  });

  // Table of Contents box
  let tocY = 182;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLOR_INK);
  doc.text('What You Will Learn in This Guide', MARGIN_X, tocY);
  tocY += 4;
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_X, tocY, MARGIN_X + CONTENT_W, tocY);
  tocY += 7;

  const tocItems = [
    ['01', 'What Is SkillScope?', 'The problem, the idea, and who it helps'],
    ['02', 'How the Project Works', 'End-to-end step-by-step workflow diagram'],
    ['03', 'Understanding the Dataset', 'All 15 columns, countries, job levels, and dates'],
    ['04', 'Data Cleaning & Quality Audit', 'Fixing missing values, spaces, and duplicates'],
    ['05', 'Skill Extraction', 'How 25 tech skills are found inside job titles'],
    ['06', 'Key Findings from the Charts', 'Top skills, roles, markets, and daily trends'],
    ['07', 'K-Means Role Clustering', 'Grouping similar jobs without heavy math'],
    ['08', 'Skill Gap & Career Matching', 'Simple formulas with worked examples'],
    ['09', 'Tour of the Web Dashboard', 'What every screen, filter, and button does'],
    ['10', 'Tech Stack & Limitations', 'Python vs Web app + honest notes on data limits'],
    ['11', 'Quick Glossary', 'Plain-English meanings of key terms'],
  ];

  tocItems.forEach(([num, title, desc]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_TEAL);
    doc.text(num, MARGIN_X, tocY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR_INK);
    doc.text(title, MARGIN_X + 10, tocY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLOR_MUTED);
    doc.text(desc, MARGIN_X + 72, tocY);
    tocY += 7.2;
  });

  // Footer note on cover
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(
    `Generated from live dataset: ${quality.fileName}  ·  Date range: ${quality.dateMin} to ${quality.dateMax}`,
    MARGIN_X,
    PAGE_H - 18
  );

  // =========================================================================
  // PAGE 2 — SECTIONS 01, 02, 03
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  drawSectionHeading('01', 'What Is SkillScope?');
  drawParagraph(
    'SkillScope is a Career Intelligence Dashboard built to help students, job seekers, and educators understand what the real job market is asking for. Instead of guessing which programming languages or tools to learn next, SkillScope reads thousands of real LinkedIn job postings, cleans the data, finds the technical skills hidden inside each posting, groups similar jobs together, and compares the results against a student\'s own skill set.'
  );
  drawParagraph(
    'This project started as a Python data analysis notebook (Google Colab) and was then turned into a full interactive web application. You can explore every chart live, type in your own skills, upload a brand-new CSV file, and download the cleaned results.'
  );
  drawBullets([
    {
      lead: 'The Problem',
      text: 'Students often learn random tools without knowing which skills employers actually hire for, or how close they already are to a real career role.',
    },
    {
      lead: 'The Solution',
      text: 'SkillScope analyzes real job postings to show top skills, popular roles, country demand, role clusters, missing skill gaps, and ranked job matches.',
    },
    {
      lead: 'Who It Helps',
      text: 'College students choosing what to study, career switchers targeting data/tech roles, and mentors guiding placement preparation.',
    },
  ]);

  drawSectionHeading('02', 'How the Project Works (Step-by-Step)');
  drawParagraph(
    'Every time SkillScope loads a CSV file (either the built-in LinkedIn dataset or a custom file you upload), it runs a 6-step pipeline automatically:'
  );

  // Clean 2-row visual flow diagram
  const steps = [
    { n: '1', t: 'Load CSV Data', d: 'Read job postings\n(rows & columns)' },
    { n: '2', t: 'Clean & Audit', d: 'Remove duplicates,\ntrim & fill blanks' },
    { n: '3', t: 'Extract Skills', d: 'Scan titles against\n25 tech keywords' },
    { n: '4', t: 'Build Charts', d: 'Skills, roles, maps\n& time trends' },
    { n: '5', t: 'Cluster Jobs', d: 'Group similar roles\nwith K-Means' },
    { n: '6', t: 'Match & Export', d: 'Gap score, ranking\n& final CSV download' },
  ];

  const boxW = (CONTENT_W - 12) / 3;
  const boxH = 19;
  ensureSpace(boxH * 2 + 16);

  steps.forEach((step, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const bx = MARGIN_X + col * (boxW + 6);
    const by = y + row * (boxH + 7);

    doc.setFillColor(...COLOR_SURFACE);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(bx, by, boxW, boxH, 2, 2, 'FD');

    doc.setFillColor(...COLOR_TEAL);
    doc.circle(bx + 6, by + 6, 3.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_WHITE);
    doc.text(step.n, bx + 6, by + 7, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_INK);
    doc.text(step.t, bx + 11.5, by + 7.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(step.d.split('\n'), bx + 4.5, by + 12.2);

    // Arrow to next box in same row
    if (col < 2) {
      doc.setDrawColor(...COLOR_TEAL);
      doc.setLineWidth(0.45);
      const ax1 = bx + boxW + 1;
      const ax2 = bx + boxW + 5;
      const ay = by + boxH / 2;
      doc.line(ax1, ay, ax2, ay);
      doc.line(ax2 - 1.2, ay - 1.1, ax2, ay);
      doc.line(ax2 - 1.2, ay + 1.1, ax2, ay);
    }
  });
  y += boxH * 2 + 13;

  drawSectionHeading('03', 'Understanding the Dataset');
  drawParagraph(
    `The project uses a real-world LinkedIn job postings file named "${quality.fileName}". It contains ${quality.rawRowCount.toLocaleString()} job postings across ${quality.columns.length} columns. All postings in this dataset were first seen between ${quality.dateMin} and ${quality.dateMax}.`
  );

  drawSubHeading('What Each Column Means');
  const colDescriptions: Record<string, string> = {
    job_link: 'Direct web link to the original LinkedIn job post',
    last_processed_time: 'Exact date and time when the scraper last checked the post',
    last_status: 'Processing stage label (e.g., Finished NER)',
    got_summary: 'Whether a summary description was collected (t / f)',
    got_ner: 'Whether named-entity skill extraction ran (t / f)',
    is_being_worked: 'Whether the record is still being processed (t / f)',
    job_title: 'The role title shown on LinkedIn (e.g., Senior Data Engineer)',
    company: 'The employer or hiring agency name',
    job_location: 'City/state/country shown on the job listing',
    first_seen: 'Date the job posting first appeared in the dataset',
    search_city: 'City used in the search query',
    search_country: 'Country market used in the search query',
    search_position: 'Category/position keyword used to find the listing',
    job_level: 'Seniority level (Mid senior or Associate)',
    job_type: 'Work mode (Onsite, Remote, or Hybrid)',
  };

  drawTable(
    ['Column Name', 'Plain-English Meaning', 'Unique', 'Missing'],
    quality.columns.map((c) => [
      c.column,
      colDescriptions[c.column] ?? 'Dataset attribute',
      c.uniqueCount.toLocaleString(),
      c.missingCount.toLocaleString(),
    ]),
    [39, 98, 19, 18],
    ['left', 'left', 'right', 'right']
  );

  drawSubHeading('Dataset Breakdown at a Glance');
  drawBullets([
    {
      lead: 'Countries',
      text: countryDist
        .map((c) => `${c.country} (${c.count.toLocaleString()} — ${c.pct}%)`)
        .join(', '),
    },
    {
      lead: 'Experience Levels',
      text: [...levelCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} (${v.toLocaleString()})`)
        .join(', '),
    },
    {
      lead: 'Work Modes',
      text: [...typeCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} (${v.toLocaleString()})`)
        .join(', '),
    },
  ]);

  // =========================================================================
  // SECTIONS 04, 05
  // =========================================================================
  drawSectionHeading('04', 'Data Cleaning & Quality Audit');
  drawParagraph(
    'Real-world data is rarely perfect. Before drawing any chart or training a clustering model, SkillScope runs an automated Data Quality Audit and Cleaning pipeline (matching Steps 4–6 of the Python notebook):'
  );
  drawTable(
    ['Cleaning Step', 'What It Does', 'Result on This File'],
    [
      [
        'Remove Duplicates',
        'Checks every row to remove exact repeat records.',
        `${quality.duplicateCount.toLocaleString()} duplicates found`,
      ],
      [
        'Trim Extra Spaces',
        'Removes leading/trailing blank spaces from text.',
        'All text fields cleaned',
      ],
      [
        'Fill Missing Locations',
        'Replaces blank job_location cells with "Unknown".',
        `${quality.missingLocationsFilled.toLocaleString()} blank cell(s) filled`,
      ],
      [
        'Parse Dates',
        'Converts first_seen & timestamps into usable dates.',
        `${quality.dateMin} to ${quality.dateMax}`,
      ],
      [
        'Final Missing Cells',
        'Counts how many blank cells remain after cleaning.',
        `${quality.totalMissingAfter.toLocaleString()} remaining`,
      ],
    ],
    [40, 86, 48]
  );

  drawCallout(
    'Why Data Cleaning Matters',
    'If duplicate postings stay in the dataset, the same job gets counted twice and skews the charts. If locations are blank or dates are plain text, filtering and trend charts break. Cleaning ensures every number on the dashboard is trustworthy.'
  );

  drawSectionHeading('05', 'Skill Extraction (Finding Technologies)');
  drawParagraph(
    `SkillScope scans each posting's job_title and search_position together, converts the text to lowercase so capitalization does not matter (for example, "PYTHON", "Python", and "python" all match), and checks for ${SKILL_TAXONOMY.length} core technology skills:`
  );
  drawCallout('The 25-Skill Taxonomy', SKILL_TAXONOMY.join('  ·  '));

  drawParagraph(
    `Out of ${quality.cleanedRowCount.toLocaleString()} cleaned postings, ${quality.skillTaggedCount.toLocaleString()} postings (${taggedPct}%) contained at least one skill keyword from this list. The remaining rows use general titles like "Senior Data Engineer" or "Data Manager" without naming a specific tool in the title.`
  );

  drawHorizontalBarChart(
    'Top 10 Most Demanded Technologies (Postings Count)',
    topSkills.map((s) => ({ label: s.skill, value: s.count })),
    COLOR_TEAL
  );

  // =========================================================================
  // SECTION 06 — KEY FINDINGS
  // =========================================================================
  drawSectionHeading('06', 'Key Findings from the Charts');
  drawParagraph(
    'Here is what the four main Overview charts tell us in plain English when you look at the full dataset:'
  );

  drawHorizontalBarChart(
    'Top 10 Most Common Job Roles (Exact Title Count)',
    topRoles.map((r) => ({ label: r.title, value: r.count })),
    COLOR_COBALT
  );

  drawTable(
    ['Date (first_seen)', 'Job Postings', 'Share of Total'],
    dailyTrend.map((d) => [
      `${d.label} (${d.period})`,
      d.count.toLocaleString(),
      `${((d.count / (quality.cleanedRowCount || 1)) * 100).toFixed(1)}%`,
    ]),
    [80, 48, 46],
    ['left', 'right', 'right']
  );

  drawBullets([
    {
      lead: 'Data & AI Lead Demand',
      text: `Machine Learning (${topSkills[0]?.count.toLocaleString() ?? 0} mentions), Data Engineering, Data Science, Python, and SQL sit at the very top — showing strong hiring focus on data pipelines and AI roles.`,
    },
    {
      lead: 'Senior Hiring Dominates',
      text: `${(levelCounts.get('Mid senior') ?? 0).toLocaleString()} postings are Mid-senior compared to ${(levelCounts.get('Associate') ?? 0).toLocaleString()} Associate postings, meaning entry-level candidates should build strong portfolios in core skills.`,
    },
    {
      lead: 'United States Is the Largest Market',
      text: countryDist[0]
        ? `${countryDist[0].country} accounts for ${countryDist[0].pct}% of all postings in this file, followed by the UK, Canada, and Australia.`
        : 'United States holds the largest share of postings.',
    },
    {
      lead: 'Why the Trend Shows Daily Bars',
      text: `All ${quality.cleanedRowCount.toLocaleString()} records fall inside a single month (January 2024), peaking on ${peakDay.label} with ${peakDay.count.toLocaleString()} postings. Switching to Monthly view works automatically when you upload multi-month datasets.`,
    },
  ]);

  // =========================================================================
  // SECTION 07 — K-MEANS CLUSTERING
  // =========================================================================
  drawSectionHeading('07', 'How K-Means Role Clustering Works');
  drawParagraph(
    'Imagine sorting hundreds of books onto a few tables without being told the categories in advance. You naturally place similar books on the same table. That is exactly what K-Means Clustering does for job postings — it is an unsupervised machine learning algorithm that groups jobs with similar skill combinations together.'
  );

  drawSubHeading('Step-by-Step (No Heavy Math)');
  drawBullets([
    {
      lead: 'Step 1 — Turn Skills Into 1s and 0s',
      text: `Only the ${clustering.matrixRowCount.toLocaleString()} skill-tagged jobs are used. Using a Multi-Label Binarizer, each job becomes a checklist of ${clustering.activeSkills.length} active skills: "1" if the job mentions the skill, "0" if it does not.`,
    },
    {
      lead: 'Step 2 — Pick Starting Centers (k-means++)',
      text: `The algorithm picks ${clustering.k} well-spaced starting points (default k = 4, adjustable from 2 to 6 in the dashboard) using a fixed random seed so results stay consistent every time you open the app.`,
    },
    {
      lead: 'Step 3 — Group & Recalculate',
      text: 'Each job joins its closest center. Then each center moves to the average of the jobs inside it. This repeats until the groups stop changing.',
    },
    {
      lead: 'What Inertia (SSE) Means',
      text: `Inertia measures how tightly grouped the jobs are around their centers. For k = ${clustering.k}, the model converged in ${clustering.iterations} iterations with inertia ${clustering.inertia.toLocaleString()}. Lower inertia means tighter clusters.`,
    },
  ]);

  drawSubHeading(`Current Cluster Summary (k = ${clustering.k})`);
  drawTable(
    ['Cluster', 'Main Skill Focus', 'Jobs', 'Share', 'Top 3 Skills'],
    clustering.clusters.map((c) => [
      `Cluster ${c.id}`,
      c.label,
      c.count.toLocaleString(),
      `${c.sharePct}%`,
      c.topSkills.slice(0, 3).map((s) => s.skill).join(', '),
    ]),
    [22, 46, 18, 18, 70],
    ['left', 'left', 'right', 'right', 'left']
  );

  // =========================================================================
  // SECTION 08 — SKILL GAP & CAREER MATCHING
  // =========================================================================
  drawSectionHeading('08', 'Skill Gap Analysis & Career Matching');
  drawParagraph(
    'Two features turn raw market data into personal career advice: Skill Gap Analysis (comparing you to a fixed career goal) and Career Matches (comparing you to every individual job posting).'
  );

  drawSubHeading('A. Skill Gap Analysis');
  drawCallout(
    'Skill Gap Formula & Simple Example',
    'Match % = (Matched Skills ÷ Required Skills) × 100     |     Gap % = 100% - Match %\n\nExample: Suppose a student knows Python, SQL, and Machine Learning, and targets "Data Scientist" (which requires Python, SQL, Machine Learning, Deep Learning, TensorFlow). They match 3 of 5 skills -> 60% Match, 40% Gap. Missing skills: Deep Learning and TensorFlow.'
  );

  drawTable(
    ['Career Track', 'Source', 'Required Skills'],
    CAREER_TRACKS.map((t) => [
      t.name,
      t.source === 'notebook' ? 'Original notebook' : 'Extended track',
      t.requiredSkills.join(', '),
    ]),
    [38, 34, 102]
  );

  drawSubHeading('B. Career Recommendation System');
  drawParagraph(
    'Instead of checking one fixed career track, the Career Matches page compares your skills against every skill-tagged job posting in the dataset using this formula:'
  );
  drawCallout(
    'Job Match Score Formula',
    'Match Score % = (Number of Your Skills Found in the Job ÷ Total Skills Detected in the Job) × 100\n\nJobs with the highest match score appear at the top. You can also filter by country, job level, minimum match %, or search keywords, and click "Open" to visit the real LinkedIn posting.'
  );

  // =========================================================================
  // SECTION 09 — WEB UI TOUR
  // =========================================================================
  drawSectionHeading('09', 'Tour of the Interactive Web Dashboard');
  drawParagraph(
    'The sidebar gives you instant access to every part of SkillScope, while the top bar lets you upload your own CSV file or export the enriched dataset (SkillScope_Final_Dataset.csv) with three new columns added: detected_skills, skill_count, and cluster.'
  );

  drawTable(
    ['Page / Feature', 'What You Can Do There'],
    [
      [
        'Overview',
        'View 4 key KPIs and 4 interactive charts (Top Skills, Top Roles, Country Donut, Daily/Monthly Trend). Cross-filter everything by Country, Job Level, or Work Mode. Click a skill bar to inspect those jobs directly.',
      ],
      [
        'Skill Gap Analysis',
        'Type comma-separated skills or click buttons in the 25-skill grid. Pick a target career track to see Match %, Gap %, and missing skills ranked by how many real job postings request them.',
      ],
      [
        'Career Matches',
        'See individual LinkedIn job postings ranked by overlap with your skill profile. Search, sort by score or recency, filter by minimum match %, and open original job links.',
      ],
      [
        'Role Clusters',
        'Change the number of K-Means clusters (k = 2 to 6). Inspect the cluster size chart, the Skill Prevalence Heatmap, top titles per cluster, and sample jobs.',
      ],
      [
        'Data Explorer',
        'Switch between the searchable, sortable, paginated Postings Table and the automated Quality Audit showing missing values, types, and unique counts per column.',
      ],
      [
        'Job Detail Drawer',
        'Click any row anywhere in the app to slide open full posting details, detected skills, assigned cluster, and the direct external link.',
      ],
      [
        'Project Guide (PDF)',
        'Read this complete explanation right inside the app or download it as a formatted PDF document anytime.',
      ],
    ],
    [40, 134]
  );

  // =========================================================================
  // SECTION 10 — TECH STACK & HONEST LIMITATIONS
  // =========================================================================
  drawSectionHeading('10', 'Tech Stack & Honest Limitations');
  drawParagraph(
    'SkillScope exists in two matching versions: the original Python/Colab research notebook and the live browser-based web dashboard. Everything in the web app runs directly in your browser with no external backend required.'
  );
  drawTable(
    ['Task', 'Original Python Notebook', 'SkillScope Web App'],
    [
      ['Read & Export CSV', 'pandas (read_csv / to_csv)', 'PapaParse (browser parsing)'],
      ['Charts & Visuals', 'matplotlib, seaborn, plotly', 'Recharts (interactive SVG)'],
      ['Skill Extraction', 'Python substring matching', 'TypeScript engine (exact parity)'],
      ['K-Means Clustering', 'scikit-learn (KMeans + MLB)', 'Seeded K-Means++ in TypeScript'],
      ['UI & Styling', 'Colab cell outputs & input()', 'React 19, TypeScript, Tailwind CSS'],
      ['PDF Report Export', 'Not included in notebook', 'jsPDF (one-click formatted PDF)'],
    ],
    [40, 66, 68]
  );

  drawSubHeading('Honest Limitations & Future Improvements');
  drawBullets([
    {
      lead: 'Titles Only, Not Full Descriptions',
      text: 'The CSV does not include full job description text, so skills are extracted only from job_title and search_position. Adding full descriptions would uncover many more skills (like TensorFlow, PyTorch, or Spring Boot).',
    },
    {
      lead: 'Simple Keyword Matching',
      text: 'To stay identical to the original notebook, matching checks if a keyword appears inside text. In rare cases, a short word like "java" can match inside "javascript". Word-boundary matching or NLP models would make this even sharper.',
    },
    {
      lead: 'Short Time Window',
      text: `This specific snapshot spans only ${dailyTrend.length} days (${quality.dateMin} to ${quality.dateMax}). Uploading a multi-month dataset unlocks richer monthly hiring trends.`,
    },
    {
      lead: 'No Salary Data',
      text: 'The source file does not include pay ranges, so SkillScope focuses on skill demand, role frequency, and geography rather than salary estimation.',
    },
  ]);

  // =========================================================================
  // SECTION 11 — GLOSSARY
  // =========================================================================
  drawSectionHeading('11', 'Quick Glossary (Simple Meanings)');
  drawTable(
    ['Term', 'Simple Explanation'],
    [
      ['CSV File', 'A plain spreadsheet saved as text, where commas separate columns.'],
      ['Dataset', 'The full collection of rows (job postings) and columns (details) we analyze.'],
      ['Missing Value', 'An empty cell in the table where information was not recorded.'],
      ['Duplicate Record', 'Two identical rows representing the same data entered twice.'],
      ['Taxonomy', 'A fixed, organized list of keywords (here, our 25 tech skills).'],
      ['Multi-Label Binarizer', 'A method that converts a list of skills into a row of 1s (yes) and 0s (no).'],
      ['K-Means Clustering', 'A machine learning method that automatically groups similar items into "k" groups.'],
      ['Inertia (SSE)', 'A score showing how tightly grouped each cluster is (smaller = tighter).'],
      ['Skill Gap', 'The percentage of required skills you do not currently have for a target job.'],
      ['KPI', 'Key Performance Indicator — a main summary number such as Total Postings.'],
    ],
    [46, 128]
  );

  // Add consistent running headers & footers on content pages (skip cover page 1)
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('SkillScope — Complete Project Explanation Guide', MARGIN_X, 11);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, 13.5, MARGIN_X + CONTENT_W, 13.5);

    doc.line(MARGIN_X, PAGE_H - 13, MARGIN_X + CONTENT_W, PAGE_H - 13);
    doc.text(
      `Dataset: ${quality.fileName}`,
      MARGIN_X,
      PAGE_H - 8.5
    );
    doc.text(
      `Page ${p} of ${totalPages}`,
      MARGIN_X + CONTENT_W,
      PAGE_H - 8.5,
      { align: 'right' }
    );
  }

  doc.save('SkillScope_Project_Guide.pdf');
}
