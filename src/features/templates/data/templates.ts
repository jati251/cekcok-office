import type { DocumentTemplate } from "@/types/document";

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: "blank",
    name: "Blank Document",
    category: "general",
    description: "Start fresh with a clean, unformatted page ready for your ideas.",
    contentHtml: "<p></p>",
  },
  {
    id: "modern-resume",
    name: "Modern Resume / CV",
    category: "personal",
    description: "Crisp, ATS-friendly single-column resume with experience, skills, and education.",
    pageSettings: {
      margins: { top: 18, right: 18, bottom: 18, left: 18 },
      lineSpacing: 1.35,
    },
    contentHtml: `<h1>Alex Morgan</h1>
<p><strong>Senior Product Engineer</strong> · San Francisco, CA · alex.morgan@example.com · github.com/alexmorgan</p>
<hr />
<h2>Summary</h2>
<p>Full-stack product engineer with 7+ years of experience building fast, accessible desktop and web applications. Passionate about clean architecture, design systems, and developer experience.</p>
<h2>Experience</h2>
<h3>Staff Frontend Engineer — Horizon Labs</h3>
<p><em>Jan 2023 – Present · Remote</em></p>
<ul>
  <li><p>Led the migration of the flagship collaborative editor to a modular TypeScript architecture, reducing bundle size by 38% and cold start latency by 420ms.</p></li>
  <li><p>Designed and shipped a cross-platform component library adopted by 6 product squads.</p></li>
  <li><p>Mentored 4 engineers through architecture reviews, pairing sessions, and technical RFCs.</p></li>
</ul>
<h3>Software Engineer — Northwind Systems</h3>
<p><em>Jun 2019 – Dec 2022 · Seattle, WA</em></p>
<ul>
  <li><p>Built real-time document export pipelines supporting DOCX, Markdown, and PDF with 99.95% reliability.</p></li>
  <li><p>Collaborated directly with product designers to launch offline-first sync for 120k+ monthly active users.</p></li>
</ul>
<h2>Skills</h2>
<p><strong>Languages:</strong> TypeScript, Rust, SQL, HTML/CSS &nbsp;|&nbsp; <strong>Frameworks:</strong> React, Tauri, Node.js, Tailwind CSS &nbsp;|&nbsp; <strong>Tools:</strong> Git, Vitest, Playwright, Docker</p>
<h2>Education</h2>
<p><strong>B.S. in Computer Science</strong> — University of Washington (2015 – 2019)</p>`,
  },
  {
    id: "business-letter",
    name: "Business Letter",
    category: "business",
    description: "Formal correspondence layout with sender block, recipient details, and signature.",
    pageSettings: {
      margins: { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 },
      lineSpacing: 1.5,
    },
    contentHtml: `<p><strong>Cekcok Studio</strong><br />120 Market Street, Suite 400<br />Jakarta 10220, Indonesia<br />hello@cekcok.my.id</p>
<p>October 24, 2026</p>
<p><strong>Ms. Clara Wijaya</strong><br />Director of Operations<br />Nusantara Creative Group<br />45 Sudirman Avenue, Jakarta 12190</p>
<p>Dear Ms. Wijaya,</p>
<p>Thank you for taking the time to meet with our team earlier this week regarding the upcoming Q4 workspace modernization initiative. We are excited about the opportunity to collaborate with Nusantara Creative Group.</p>
<p>Following our discussion, we have prepared an implementation roadmap that prioritizes a smooth rollout across your editorial and operations teams:</p>
<ul>
  <li><p><strong>Phase 1 (Weeks 1–2):</strong> Pilot deployment with 15 team members and template standardization.</p></li>
  <li><p><strong>Phase 2 (Weeks 3–4):</strong> Document migration support and tailored onboarding workshops.</p></li>
  <li><p><strong>Phase 3 (Week 5):</strong> Full organization rollout with dedicated support channel.</p></li>
</ul>
<p>Please let us know if you would like to review any adjustments before our kickoff call next Tuesday. We look forward to building something remarkable together.</p>
<p>Sincerely,</p>
<p><strong>Jati Suryo</strong><br />Head of Product, Cekcok Studio</p>`,
  },
  {
    id: "meeting-notes",
    name: "Meeting Notes",
    category: "business",
    description: "Structured agenda, key decisions, and actionable checklist for productive syncs.",
    contentHtml: `<h1>Weekly Product Sync — Meeting Notes</h1>
<p><strong>Date:</strong> October 24, 2026 &nbsp;|&nbsp; <strong>Facilitator:</strong> Dana Kim &nbsp;|&nbsp; <strong>Attendees:</strong> Dana, Sam, Priya, Marco</p>
<hr />
<h2>Agenda</h2>
<ol>
  <li><p>Review v0.2 release readiness and open QA items</p></li>
  <li><p>Finalize DOCX export formatting edge cases</p></li>
  <li><p>Align on Q1 roadmap priorities</p></li>
</ol>
<h2>Discussion Highlights</h2>
<ul>
  <li><p><strong>Performance:</strong> Editor startup is averaging under 180ms on both Apple Silicon and Windows 11.</p></li>
  <li><p><strong>Templates:</strong> Beta testers requested a Technical RFC and Academic Essay starter template.</p></li>
  <li><p><strong>Auto-Updater:</strong> MinIO release channel verified with signed manifests and GitHub fallback.</p></li>
</ul>
<h2>Key Decisions</h2>
<blockquote><p>Ship v0.2.0 on Friday after completing cross-platform smoke tests for .docx import/export and print pagination.</p></blockquote>
<h2>Action Items</h2>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="true"><p><strong>@Sam:</strong> Verify signed updater manifest on staging bucket</p></li>
  <li data-type="taskItem" data-checked="false"><p><strong>@Priya:</strong> Run print-to-PDF visual checks across A4 and Letter layouts</p></li>
  <li data-type="taskItem" data-checked="false"><p><strong>@Marco:</strong> Publish release notes and onboarding guide</p></li>
</ul>`,
  },
  {
    id: "project-proposal",
    name: "Project Proposal",
    category: "business",
    description: "Executive-ready proposal with goals, scope, timeline table, and budget summary.",
    contentHtml: `<h1>Project Proposal: Next-Gen Knowledge Workspace</h1>
<p><strong>Prepared by:</strong> Product &amp; Engineering Team &nbsp;|&nbsp; <strong>Status:</strong> Draft for Review</p>
<h2>1. Executive Summary</h2>
<p>Our organization currently creates and reviews over 1,200 documents per quarter across fragmented tools. This proposal outlines a unified, local-first writing and review workflow that cuts document turnaround time by 35% while maintaining full Microsoft Word (.docx) and Markdown compatibility.</p>
<h2>2. Objectives &amp; Success Metrics</h2>
<ul>
  <li><p>Reduce average document formatting and export friction by 50%.</p></li>
  <li><p>Enable offline editing with zero data loss and built-in version snapshots.</p></li>
  <li><p>Achieve 90%+ team adoption within 60 days of rollout.</p></li>
</ul>
<h2>3. Proposed Timeline</h2>
<table>
  <tbody>
    <tr>
      <th><p>Milestone</p></th>
      <th><p>Deliverable</p></th>
      <th><p>Target Date</p></th>
      <th><p>Owner</p></th>
    </tr>
    <tr>
      <td><p>M1: Discovery</p></td>
      <td><p>Template audit &amp; workflow requirements</p></td>
      <td><p>Nov 7</p></td>
      <td><p>Product</p></td>
    </tr>
    <tr>
      <td><p>M2: Pilot</p></td>
      <td><p>25-seat rollout &amp; feedback synthesis</p></td>
      <td><p>Nov 21</p></td>
      <td><p>Engineering</p></td>
    </tr>
    <tr>
      <td><p>M3: Launch</p></td>
      <td><p>Company-wide release &amp; training</p></td>
      <td><p>Dec 5</p></td>
      <td><p>Operations</p></td>
    </tr>
  </tbody>
</table>
<h2>4. Risks &amp; Mitigations</h2>
<p><strong>Legacy file compatibility:</strong> We will validate 50 representative legacy <code>.docx</code> files during M1 to ensure fidelity before broad rollout.</p>`,
  },
  {
    id: "technical-rfc",
    name: "Technical RFC / Spec",
    category: "technical",
    description: "Engineering design document with context, architecture, API contract, and trade-offs.",
    contentHtml: `<h1>RFC-014: Local-First Document Container (.ckdoc)</h1>
<p><strong>Author:</strong> Core Platform Team &nbsp;|&nbsp; <strong>Status:</strong> Proposed &nbsp;|&nbsp; <strong>Updated:</strong> October 2026</p>
<hr />
<h2>1. Context &amp; Motivation</h2>
<p>Users need a fast, inspectable document format that preserves rich formatting, page layout metadata, inline comment threads, and version snapshots without requiring a cloud backend.</p>
<h2>2. Proposed Schema</h2>
<p>The <code>.ckdoc</code> format is a versioned UTF-8 JSON envelope with explicit schema versioning for forward compatibility:</p>
<pre><code>{
  "schemaVersion": 1,
  "app": "cekcok-office-writer",
  "title": "Architecture Overview",
  "contentHtml": "&lt;h1&gt;Overview&lt;/h1&gt;...",
  "pageSettings": { "size": "a4", "orientation": "portrait" },
  "comments": [],
  "snapshots": []
}</code></pre>
<h2>3. Alternatives Considered</h2>
<ul>
  <li><p><strong>ZIP-based XML archive:</strong> Smaller on disk for embedded media, but adds compression overhead and complicates diffing.</p></li>
  <li><p><strong>Pure Markdown with YAML frontmatter:</strong> Human-friendly, but loses structured comments, snapshots, and granular styling.</p></li>
</ul>
<h2>4. Rollout &amp; Compatibility</h2>
<p>All readers must gracefully default missing optional fields using <code>DEFAULT_PAGE_SETTINGS</code>. Export bridges to <code>.docx</code>, <code>.md</code>, and <code>.html</code> remain first-class citizens.</p>`,
  },
  {
    id: "academic-essay",
    name: "Academic Essay",
    category: "academic",
    description: "Clean scholarly essay format with abstract, thesis, structured body, and references.",
    pageSettings: {
      size: "letter",
      lineSpacing: 2.0,
      margins: { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 },
    },
    contentHtml: `<h1>Calm Software: Cognitive Load in Modern Writing Tools</h1>
<p><em>By Jordan Ellis · Department of Human-Computer Interaction · October 2026</em></p>
<h2>Abstract</h2>
<p>Digital writing environments increasingly combine rich layout controls with collaborative features, often at the expense of sustained authorial focus. This paper examines how progressive disclosure and typographic clarity reduce extraneous cognitive load during long-form composition.</p>
<h2>1. Introduction</h2>
<p>The relationship between writing instruments and thought has been documented since the transition from manuscript to print. In contemporary desktop applications, visual clutter—such as persistent multi-row toolbars and modal interruptions—fragments working memory during drafting phases.</p>
<h2>2. Progressive Disclosure in Interface Design</h2>
<p>By separating drafting modes (e.g., focus canvases and inline slash commands) from layout refinement modes (e.g., page margins, headers, and tabular formatting), modern word processors allow writers to align tool complexity with their immediate cognitive task.</p>
<blockquote><p>&ldquo;Simplicity is about subtracting the obvious and adding the meaningful.&rdquo; — John Maeda</p></blockquote>
<h2>3. Conclusion</h2>
<p>Minimalist, responsive writing interfaces demonstrate that high functional power—including full document interoperability and structured review—need not conflict with calm, distraction-free composition.</p>
<h2>References</h2>
<ol>
  <li><p>Norman, D. A. (2013). <em>The Design of Everyday Things</em> (Revised ed.). Basic Books.</p></li>
  <li><p>Sweller, J. (2011). Cognitive load theory. <em>Psychology of Learning and Motivation</em>, 55, 37–76.</p></li>
</ol>`,
  },
];
