/**
 * Kiro Crew Presentation Visuals Module (Classic Browser Script)
 * Pure Tactile Soft UI Neumorphism (#E8EEF5) & Animated SVG Edition
 * Strictly adheres to BRI + Danantara Neumorphic Palette (ZERO gradients, ZERO hard wireframes, ZERO dark solid blocks):
 *   - Nusantara Blue : #0857C3
 *   - Cakrawala Blue : #307FE2
 *   - Mentari Blue   : #71C5E8
 *   - Deep Slate Ink : #0F172A
 *   - Pure White     : #FFFFFF
 *   - Soft Surface   : #E2ECF9
 *   - Neu Base       : #E8EEF5
 *   - Neu Card Light : #F4F8FD
 *   - Neu Shadow     : #C5D1E0
 *
 * Exposes window.KiroVisuals = {
 *   renderFrontDeskDiagram,
 *   renderPipelineDiagram,
 *   initCharts,
 *   replayCharts,
 *   selectPipelineStep,
 *   renderModelTieringChart,
 *   renderParallelComparisonChart,
 *   PALETTE,
 *   PIPELINE_STEPS
 * }
 */
(function (global) {
  'use strict';

  var PALETTE = {
    nusantara: '#0857C3',
    cakrawala: '#307FE2',
    mentari: '#71C5E8',
    navy: '#0F172A',
    white: '#FFFFFF',
    surface: '#E2ECF9',
    neuBase: '#E8EEF5',
    neuLight: '#F4F8FD',
    neuShadow: '#C5D1E0'
  };

  var PIPELINE_STEPS = [
    {
      step: 1,
      shortLabel: '1. Tech Lead Contract',
      stageCode: 'STAGE 01 / 06',
      title: 'Tech Lead Contract & Strict File Ownership Gate',
      agent: 'tech-lead (Phase A)',
      model: 'gpt-6.2-astra[high]',
      summary:
        'Membaca tiket dari Discord #delivery / Issue Triage Bot, lalu mengunci kontrak TypeScript bersama di lib/contracts/ (atau lib/dashboard-data.ts) sebelum ada satu baris kode FE/BE yang ditulis.',
      guardrail:
        'Strict File Ownership: be-worker dikunci hanya di app/api/** & lib/supabase/**; fe-worker dikunci hanya di components/** & app/page.tsx. Mencegah tabrakan merge 100%.',
      artifacts: 'lib/contracts/orders.ts • Proposal Card • Acceptance Criteria'
    },
    {
      step: 2,
      shortLabel: '2. Human Approval Gate',
      stageCode: 'STAGE 02 / 06',
      title: 'Human-in-the-Loop Proposal Card & Sandbox Gate',
      agent: 'Orchestrator Bot (Conductor Mode)',
      model: 'Developer = Final Approver',
      summary:
        'Orchestrator Bot mengirim Proposal Card ke Discord #delivery berisi ringkasan API contract, pembagian file ownership, serta command-denied list, lalu WAJIB BERHENTI menunggu keputusan manusia.',
      guardrail:
        'Tidak ada worker paralel yang di-spawn sebelum developer membalas "Approve" dari HP/Discord. Command destruktif (git push origin main, rm -rf) diblokir di sandbox.',
      artifacts: 'Discord #delivery Proposal Card • Balasan "Approve" dari Developer'
    },
    {
      step: 3,
      shortLabel: '3. Parallel BE + FE Worktrees',
      stageCode: 'STAGE 03 / 06',
      title: 'Parallel Fan-Out Execution di Isolated Git Worktrees',
      agent: 'be-worker + fe-worker (Paralel)',
      model: 'gpt-6-luna[low] (Fast & Economical)',
      summary:
        'Begitu di-Approve, Orchestrator Bot men-spawn be-worker (validasi amount > 0 & summary Flagged di app/api/orders) dan fe-worker (Filter Flagged & Alert Badge di UI) secara bersamaan.',
      guardrail:
        'Masing-masing worker bekerja di Git worktree & branch terpisah dengan konteks bersih. Keduanya mengimpor tipe yang sama dari kontrak Tech Lead sehingga API & UI selalu sinkron.',
      artifacts: 'worktree/be-orders-flagged • worktree/fe-orders-flagged • bun test'
    },
    {
      step: 4,
      shortLabel: '4. Integrator Build Gate',
      stageCode: 'STAGE 04 / 06',
      title: 'Integrator Branch Merge & Static Build Gate',
      agent: 'integrator',
      model: 'gpt-6.2-sol[medium] (Balanced Tier)',
      summary:
        'Menggabungkan branch hasil kerja be-worker dan fe-worker ke satu branch transisi integration/<feature-slug> tanpa menyentuh branch main, lalu memverifikasi kompilasi proyek.',
      guardrail:
        'Wajib lulus tiga gerbang statis Bun: bunx tsc --noEmit (TypeScript), bun run lint (ESLint), dan bun run build (Next.js 16 production build) sebelum QA dimulai.',
      artifacts: 'Branch integration/orders-flagged-filter • BUILD_GATE: PASS'
    },
    {
      step: 5,
      shortLabel: '5. Isolated QA + Review (Max 2x Retry)',
      stageCode: 'STAGE 05 / 06',
      title: 'Judge-and-Verify (Isolated Context) & Max 2x Retry Circuit Breaker',
      agent: 'qa-agent + tech-lead (Phase B)',
      model: 'gpt-6.2-astra[high] (Isolated Sessions)',
      summary:
        'qa-agent menjalankan tes regresi & kontrak API sementara tech-lead (Phase B) mengaudit git diff secara read-only. Keduanya berjalan di sesi terisolasi tanpa mewarisi bias chat FE/BE.',
      guardrail:
        'Bounded Circuit Breaker: Jika FAIL, Orchestrator hanya me-redispatch worker yang salah maksimal 2x retry. Jika gagal ke-2 kalinya, bot wajib STOP dan eskalasi ke manusia.',
      artifacts: 'bun test Evidence • Security & Diff Verdict: PASS (Retry 0/2)'
    },
    {
      step: 6,
      shortLabel: '6. Auto-Docs & Report Card',
      stageCode: 'STAGE 06 / 06',
      title: 'Automated Documentation, Living Dashboard & Report Card',
      agent: 'docs-agent -> Orchestrator Bot',
      model: 'gpt-6-luna[low] + Persistent Memory',
      summary:
        'Setelah QA & Review PASS, docs-agent otomatis memperbarui docs/API.md, CHANGELOG.md, dan ringkasan PR. Orchestrator Bot memperbarui Living Dashboard serta memori pelajaran repo.',
      guardrail:
        'Zero Auto-Push ke main: Semua perubahan berhenti dengan aman di branch integration/<feature-slug> siap di-review dan di-merge oleh engineer melalui Report Card di Discord.',
      artifacts: 'docs/API.md • CHANGELOG.md • Living Dashboard • Discord Report Card'
    }
  ];

  var chartInstances = {
    doughnut: null,
    barLine: null,
    lastOptions: null
  };

  function injectVisualStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    var existing = document.getElementById('kiro-visuals-neu-styles');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    var style = document.createElement('style');
    style.id = 'kiro-visuals-neu-styles';
    style.textContent = [
      '@keyframes kiroDashFlow {',
      '  from { stroke-dashoffset: 28; }',
      '  to { stroke-dashoffset: 0; }',
      '}',
      '@keyframes kiroRetryFlow {',
      '  from { stroke-dashoffset: 36; }',
      '  to { stroke-dashoffset: 0; }',
      '}',
      '@keyframes kiroOrchPulse {',
      '  0%, 100% { stroke-width: 1.5px; opacity: 0.96; }',
      '  50% { stroke-width: 3px; opacity: 1; }',
      '}',
      '@keyframes kiroDotPulse {',
      '  0%, 100% { transform: scale(1); opacity: 1; }',
      '  50% { transform: scale(1.28); opacity: 0.72; }',
      '}',
      '@keyframes kiroDetailTransition {',
      '  from { opacity: 0.6; transform: translateY(3px); }',
      '  to { opacity: 1; transform: translateY(0); }',
      '}',
      '.kiro-flow-edge {',
      '  stroke-dasharray: 8 6;',
      '  animation: kiroDashFlow 1.15s linear infinite;',
      '}',
      '.kiro-retry-edge {',
      '  stroke-dasharray: 8 5;',
      '  animation: kiroRetryFlow 1.35s linear infinite;',
      '}',
      '.kiro-orch-hub {',
      '  animation: kiroOrchPulse 2.4s ease-in-out infinite;',
      '}',
      '.kiro-live-dot {',
      '  transform-box: fill-box;',
      '  transform-origin: center;',
      '  animation: kiroDotPulse 2s ease-in-out infinite;',
      '}',
      '.kiro-svg-card > rect:first-of-type {',
      '  transition: stroke 0.18s ease;',
      '}',
      '.kiro-svg-card:hover > rect:first-of-type {',
      '  stroke: #71C5E8;',
      '}',
      '.pipeline-step-pill {',
      '  appearance: none;',
      '  border: 1px solid rgba(255, 255, 255, 0.8);',
      '  background: #E8EEF5;',
      '  color: #0857C3;',
      '  box-shadow: 5px 5px 11px #C5D1E0, -5px -5px 11px #FFFFFF;',
      '  font-family: "Inter", -apple-system, sans-serif;',
      '  font-size: 12px;',
      '  font-weight: 700;',
      '  padding: 7px 14px;',
      '  border-radius: 999px;',
      '  cursor: pointer;',
      '  transition: box-shadow 0.18s ease, background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;',
      '  white-space: nowrap;',
      '  line-height: 1.2;',
      '}',
      '.pipeline-step-pill:hover {',
      '  border-color: rgba(8, 87, 195, 0.35);',
      '  box-shadow: 6px 6px 13px #C5D1E0, -6px -6px 13px #FFFFFF;',
      '}',
      '.pipeline-step-pill.active {',
      '  background: #0857C3;',
      '  color: #FFFFFF;',
      '  border-color: rgba(255, 255, 255, 0.4);',
      '  box-shadow: 6px 6px 14px #C5D1E0, -4px -4px 10px #FFFFFF;',
      '}',
      '.pipeline-step-detail.is-switching {',
      '  animation: kiroDetailTransition 0.24s ease-out;',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .kiro-flow-edge, .kiro-retry-edge, .kiro-orch-hub, .kiro-live-dot, .pipeline-step-detail.is-switching {',
      '    animation: none !important;',
      '  }',
      '  .kiro-svg-card, .pipeline-step-pill {',
      '    transition: none !important;',
      '  }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function resolveElement(target, fallbackIds) {
    if (!target && typeof document === 'undefined') return null;
    if (target && typeof target === 'object' && target.nodeType === 1) {
      return target;
    }
    if (typeof target === 'string' && typeof document !== 'undefined') {
      var byId = document.getElementById(target.replace(/^#/, ''));
      if (byId) return byId;
      try {
        var queried = document.querySelector(target);
        if (queried) return queried;
      } catch (e) {
        // Ignore invalid selector
      }
    }
    if (Array.isArray(fallbackIds) && typeof document !== 'undefined') {
      for (var i = 0; i < fallbackIds.length; i++) {
        var el = document.getElementById(fallbackIds[i]);
        if (el) return el;
      }
    }
    return null;
  }

  /**
   * 1. renderFrontDeskDiagram(containerId)
   * Pure Tactile Soft UI Neumorphism SVG (Slide 7):
   * - Soft #E2ECF9 recessed column wells (NO flat solid dark/blue header bands, NO hard wireframe strokes)
   * - Extruded #E8EEF5 neumorphic SVG cards with dual-shadow filter (#neu-raised-svg)
   * - Solid #0857C3 Nusantara Blue reserved ONLY for the focal Orchestrator Bot hub, crisp text accents, & animated connectors
   */
  function renderFrontDeskDiagram(containerId) {
    injectVisualStyles();
    var container = resolveElement(containerId || 'front-desk-diagram', [
      'front-desk-diagram',
      'front-desk-svg-container',
      'architecture-diagram',
      'slide-6-diagram',
      'slide-7-diagram'
    ]);
    if (!container) return null;

    var svgHtml = [
      '<div class="kiro-visual-wrapper kiro-frontdesk-wrapper" style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;font-family:\'Inter\',-apple-system,BlinkMacSystemFont,sans-serif;">',
      '<svg viewBox="0 0 1200 460" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Arsitektur Kiro Crew: Discord Channels ke 3 Persistent Kiro Bots ke 6 Ephemeral Worker Agents" style="width:100%;height:auto;max-height:100%;display:block;overflow:visible;">',
      '  <defs>',
      '    <!-- True Dual-Shadow Neumorphic Extruded Filter -->',
      '    <filter id="neu-raised-svg" x="-12%" y="-12%" width="126%" height="128%">',
      '      <feDropShadow dx="-4" dy="-4" stdDeviation="4" flood-color="#FFFFFF" flood-opacity="0.95" result="lightShadow"/>',
      '      <feDropShadow dx="5" dy="5" stdDeviation="5" flood-color="#C5D1E0" flood-opacity="0.88" in="SourceGraphic" result="darkShadow"/>',
      '      <feMerge>',
      '        <feMergeNode in="lightShadow"/>',
      '        <feMergeNode in="darkShadow"/>',
      '        <feMergeNode in="SourceGraphic"/>',
      '      </feMerge>',
      '    </filter>',
      '    <!-- Focal Nusantara Blue Hub Filter -->',
      '    <filter id="neu-raised-blue" x="-14%" y="-14%" width="130%" height="132%">',
      '      <feDropShadow dx="-3" dy="-3" stdDeviation="4" flood-color="#FFFFFF" flood-opacity="0.9" result="lightRim"/>',
      '      <feDropShadow dx="6" dy="7" stdDeviation="6" flood-color="#C5D1E0" flood-opacity="0.95" in="SourceGraphic" result="blueDrop"/>',
      '      <feMerge>',
      '        <feMergeNode in="lightRim"/>',
      '        <feMergeNode in="blueDrop"/>',
      '        <feMergeNode in="SourceGraphic"/>',
      '      </feMerge>',
      '    </filter>',
      '    <marker id="kiro-arrow-nusantara" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '      <path d="M 0 1 L 8 5 L 0 9 z" fill="#0857C3"/>',
      '    </marker>',
      '    <marker id="kiro-arrow-cakrawala" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '      <path d="M 0 1 L 8 5 L 0 9 z" fill="#307FE2"/>',
      '    </marker>',
      '  </defs>',

      '  <!-- ================= COLUMN 1: DISCORD CHANNELS (RECESSED NEUMORPHIC WELL) ================= -->',
      '  <g transform="translate(12, 8)">',
      '    <rect x="0" y="0" width="272" height="444" rx="22" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1.5"/>',
      '    <!-- Extruded Neumorphic Column Header Card -->',
      '    <g filter="url(#neu-raised-svg)">',
      '      <rect x="14" y="12" width="244" height="48" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2"/>',
      '    </g>',
      '    <circle cx="30" cy="27" r="4" fill="#0857C3"/>',
      '    <text x="40" y="30" fill="#0857C3" font-size="10" font-weight="800" letter-spacing="0.9">1. CHANNELS (REMOTE)</text>',
      '    <text x="30" y="48" fill="#0F172A" font-size="12.5" font-weight="800">Discord Server &amp; Approver</text>',

      '    <!-- Developer Approver Neumorphic Pill Card -->',
      '    <g class="kiro-svg-card" transform="translate(16, 72)">',
      '      <rect x="0" y="0" width="240" height="46" rx="13" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <circle cx="24" cy="23" r="13" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1"/>',
      '      <text x="24" y="27" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">DEV</text>',
      '      <text x="46" y="20" fill="#0F172A" font-size="11.5" font-weight="800">Engineer / Final Approver</text>',
      '      <text x="46" y="35" fill="#0857C3" font-size="10" font-weight="600">Kirim Brief • Balas &quot;Approve&quot;</text>',
      '    </g>',

      '    <!-- Channel 1: #delivery -->',
      '    <g class="kiro-svg-card" transform="translate(16, 132)">',
      '      <rect x="0" y="0" width="240" height="86" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="14" y="14" width="90" height="22" rx="8" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1"/>',
      '      <text x="59" y="29" text-anchor="middle" fill="#0857C3" font-size="11.5" font-weight="800">#delivery</text>',
      '      <rect x="112" y="14" width="114" height="22" rx="8" fill="#E2ECF9"/>',
      '      <text x="169" y="29" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="700">On-Demand</text>',
      '      <text x="14" y="53" fill="#0F172A" font-size="11.5" font-weight="800">Trigger Fitur &amp; Approval Gate</text>',
      '      <text x="14" y="70" fill="#0857C3" font-size="10" font-weight="600">Proposal Card • Report Card PR</text>',
      '    </g>',

      '    <!-- Channel 2: #issue-triage -->',
      '    <g class="kiro-svg-card" transform="translate(16, 232)">',
      '      <rect x="0" y="0" width="240" height="86" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="14" y="14" width="110" height="22" rx="8" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1"/>',
      '      <text x="69" y="29" text-anchor="middle" fill="#0857C3" font-size="11.5" font-weight="800">#issue-triage</text>',
      '      <rect x="132" y="14" width="94" height="22" rx="8" fill="#E2ECF9"/>',
      '      <text x="179" y="29" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="700">Heartbeat</text>',
      '      <text x="14" y="53" fill="#0F172A" font-size="11.5" font-weight="800">Intake Bug &amp; Investigasi Isu</text>',
      '      <text x="14" y="70" fill="#0857C3" font-size="10" font-weight="600">Cek Duplikat • Skoring P0–P3</text>',
      '    </g>',

      '    <!-- Channel 3: #ci-health -->',
      '    <g class="kiro-svg-card" transform="translate(16, 332)">',
      '      <rect x="0" y="0" width="240" height="86" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="14" y="14" width="98" height="22" rx="8" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1"/>',
      '      <text x="63" y="29" text-anchor="middle" fill="#0857C3" font-size="11.5" font-weight="800">#ci-health</text>',
      '      <rect x="120" y="14" width="106" height="22" rx="8" fill="#E2ECF9"/>',
      '      <text x="173" y="29" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="700">Cron 08:00</text>',
      '      <text x="14" y="53" fill="#0F172A" font-size="11.5" font-weight="800">Proactive Build &amp; CVE Alert</text>',
      '      <text x="14" y="70" fill="#0857C3" font-size="10" font-weight="600">Morning Digest • Zero Spam</text>',
      '    </g>',
      '  </g>',

      '  <!-- ================= ANIMATED CONNECTORS: CHANNELS -> FRONT DESK BOTS ================= -->',
      '  <g>',
      '    <line class="kiro-flow-edge" x1="284" y1="178" x2="358" y2="152" stroke="#0857C3" stroke-width="2.5" marker-end="url(#kiro-arrow-nusantara)"/>',
      '    <rect x="290" y="138" width="64" height="20" rx="8" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="322" y="152" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">Approve</text>',

      '    <line class="kiro-flow-edge" x1="284" y1="278" x2="358" y2="278" stroke="#307FE2" stroke-width="2.2" marker-end="url(#kiro-arrow-cakrawala)"/>',
      '    <rect x="290" y="253" width="64" height="20" rx="8" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="322" y="267" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="700">Laporan</text>',

      '    <line class="kiro-flow-edge" x1="284" y1="378" x2="358" y2="386" stroke="#307FE2" stroke-width="2.2" marker-end="url(#kiro-arrow-cakrawala)"/>',
      '    <rect x="290" y="388" width="64" height="20" rx="8" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="322" y="402" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="700">Audit</text>',
      '  </g>',

      '  <!-- ================= COLUMN 2: FRONT DESK (3 PERSISTENT KIRO BOTS) ================= -->',
      '  <g transform="translate(364, 8)">',
      '    <rect x="0" y="0" width="376" height="444" rx="22" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1.5"/>',
      '    <!-- Extruded Neumorphic Column Header Card -->',
      '    <g filter="url(#neu-raised-svg)">',
      '      <rect x="14" y="12" width="348" height="48" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2"/>',
      '    </g>',
      '    <circle cx="30" cy="27" r="4" fill="#0857C3"/>',
      '    <text x="40" y="30" fill="#0857C3" font-size="10" font-weight="800" letter-spacing="0.9">2. FRONT DESK — 3 PERSISTENT KIRO BOTS</text>',
      '    <text x="30" y="48" fill="#0F172A" font-size="12.5" font-weight="800">Ongoing Ownership • Memory • Living Dashboard</text>',

      '    <!-- Bot 1: Orchestrator Bot (Single Active Nusantara Blue Focal Hub) -->',
      '    <g class="kiro-svg-card" transform="translate(16, 72)">',
      '      <rect class="kiro-orch-hub" x="0" y="0" width="344" height="114" rx="16" fill="#0857C3" stroke="#71C5E8" stroke-width="1.5" filter="url(#neu-raised-blue)"/>',
      '      <circle class="kiro-live-dot" cx="326" cy="23" r="5" fill="#71C5E8"/>',
      '      <rect x="14" y="12" width="144" height="22" rx="7" fill="#FFFFFF"/>',
      '      <text x="86" y="27" text-anchor="middle" fill="#0857C3" font-size="11.5" font-weight="800">Orchestrator Bot</text>',
      '      <rect x="166" y="12" width="146" height="22" rx="7" fill="#307FE2"/>',
      '      <text x="239" y="27" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">Conductor • Astra High</text>',
      '      <text x="14" y="52" fill="#FFFFFF" font-size="11.5" font-weight="700">Memimpin Delivery Paralel &amp; Approval Gate</text>',
      '      <text x="14" y="69" fill="#E2ECF9" font-size="10.5" font-weight="500">Memori Arsitektur • Circuit Breaker Max 2x Retry</text>',
      '      <rect x="14" y="82" width="154" height="22" rx="7" fill="#307FE2"/>',
      '      <text x="91" y="97" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">Delivery Dashboard</text>',
      '      <rect x="176" y="82" width="154" height="22" rx="7" fill="#307FE2"/>',
      '      <text x="253" y="97" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">No Auto-Push to main</text>',
      '    </g>',

      '    <!-- Internal Animated Handoff Arrow: Issue Triage -> Orchestrator -->',
      '    <line class="kiro-flow-edge" x1="188" y1="214" x2="188" y2="188" stroke="#0857C3" stroke-width="2.2" marker-end="url(#kiro-arrow-nusantara)"/>',
      '    <rect x="104" y="191" width="168" height="18" rx="6" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="188" y="203" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">session_send (Tiket Matang)</text>',

      '    <!-- Bot 2: Issue Triage Bot (Extruded Neumorphic Card) -->',
      '    <g class="kiro-svg-card" transform="translate(16, 216)">',
      '      <rect x="0" y="0" width="344" height="94" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="14" y="11" width="140" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="84" y="26" text-anchor="middle" fill="#0857C3" font-size="11.5" font-weight="800">Issue Triage Bot</text>',
      '      <rect x="162" y="11" width="168" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="246" y="26" text-anchor="middle" fill="#307FE2" font-size="10" font-weight="700">Permission: Strictly Read-Only</text>',
      '      <text x="14" y="48" fill="#0F172A" font-size="11" font-weight="700">Investigasi Root-Cause, File Kandidat &amp; Dedup Memori</text>',
      '      <rect x="14" y="61" width="154" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="91" y="76" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="700">Issue Triage Dashboard</text>',
      '      <rect x="176" y="61" width="154" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="253" y="76" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="700">Skoring Prioritas P0–P3</text>',
      '    </g>',

      '    <!-- Internal Animated Handoff Arrow: CI Bot -> Issue/Orchestrator -->',
      '    <line class="kiro-flow-edge" x1="188" y1="336" x2="188" y2="312" stroke="#307FE2" stroke-width="2" marker-end="url(#kiro-arrow-cakrawala)"/>',
      '    <rect x="112" y="315" width="152" height="17" rx="6" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="188" y="327" text-anchor="middle" fill="#0857C3" font-size="9" font-weight="700">Alert CVE / Fix Ticket</text>',

      '    <!-- Bot 3: CI & Dependency Bot (Extruded Neumorphic Card) -->',
      '    <g class="kiro-svg-card" transform="translate(16, 338)">',
      '      <rect x="0" y="0" width="344" height="92" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="14" y="10" width="154" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="91" y="25" text-anchor="middle" fill="#0857C3" font-size="11.5" font-weight="800">CI &amp; Dependency Bot</text>',
      '      <rect x="176" y="10" width="154" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="253" y="25" text-anchor="middle" fill="#307FE2" font-size="10" font-weight="700">Cron Harian • Audit Mode</text>',
      '      <text x="14" y="47" fill="#0F172A" font-size="11" font-weight="700">Cek tsc / lint / build &amp; Deteksi Unused Packages / CVE</text>',
      '      <rect x="14" y="59" width="154" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="91" y="74" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="700">Repo Health Dashboard</text>',
      '      <rect x="176" y="59" width="154" height="22" rx="7" fill="#E2ECF9"/>',
      '      <text x="253" y="74" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="700">Morning Health Digest</text>',
      '    </g>',
      '  </g>',

      '  <!-- ================= ANIMATED CONNECTOR: ORCHESTRATOR -> WORKSHOP ================= -->',
      '  <g>',
      '    <path class="kiro-flow-edge" d="M 740 135 L 810 135" stroke="#0857C3" stroke-width="2.8" marker-end="url(#kiro-arrow-nusantara)"/>',
      '    <path class="kiro-flow-edge" d="M 768 135 L 768 255 L 810 255" fill="none" stroke="#307FE2" stroke-width="2.2" marker-end="url(#kiro-arrow-cakrawala)"/>',
      '    <path class="kiro-flow-edge" d="M 768 255 L 768 370 L 810 370" fill="none" stroke="#307FE2" stroke-width="2.2" marker-end="url(#kiro-arrow-cakrawala)"/>',
      '    <rect x="744" y="92" width="66" height="32" rx="9" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="777" y="106" text-anchor="middle" fill="#0857C3" font-size="9" font-weight="800">SPAWN</text>',
      '    <text x="777" y="118" text-anchor="middle" fill="#307FE2" font-size="8.5" font-weight="700">PARALEL</text>',
      '  </g>',

      '  <!-- ================= COLUMN 3: WORKSHOP (6 EPHEMERAL WORKER AGENTS) ================= -->',
      '  <g transform="translate(816, 8)">',
      '    <rect x="0" y="0" width="372" height="444" rx="22" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1.5"/>',
      '    <!-- Extruded Neumorphic Column Header Card -->',
      '    <g filter="url(#neu-raised-svg)">',
      '      <rect x="14" y="12" width="344" height="48" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2"/>',
      '    </g>',
      '    <circle cx="30" cy="27" r="4" fill="#307FE2"/>',
      '    <text x="40" y="30" fill="#0857C3" font-size="10" font-weight="800" letter-spacing="0.9">3. WORKSHOP — 6 EPHEMERAL WORKER AGENTS</text>',
      '    <text x="30" y="48" fill="#0F172A" font-size="12.5" font-weight="800">Task-Scoped • Fresh Context • Least Privilege</text>',

      '    <!-- Row 1: tech-lead & integrator -->',
      '    <g class="kiro-svg-card" transform="translate(14, 72)">',
      '      <rect x="0" y="0" width="166" height="100" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="10" y="10" width="84" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="52" y="24" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">tech-lead</text>',
      '      <rect x="100" y="10" width="56" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="128" y="24" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="800">Astra High</text>',
      '      <text x="12" y="48" fill="#0F172A" font-size="10.5" font-weight="700">Phase A: API Contract</text>',
      '      <text x="12" y="64" fill="#0F172A" font-size="10.5" font-weight="700">Phase B: Diff Audit</text>',
      '      <text x="12" y="84" fill="#0857C3" font-size="9.5" font-weight="700">Lock lib/contracts/*</text>',
      '    </g>',

      '    <g class="kiro-svg-card" transform="translate(192, 72)">',
      '      <rect x="0" y="0" width="166" height="100" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="10" y="10" width="84" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="52" y="24" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">integrator</text>',
      '      <rect x="100" y="10" width="56" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="128" y="24" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="800">Sol Med</text>',
      '      <text x="12" y="48" fill="#0F172A" font-size="10.5" font-weight="700">Merge Worktrees</text>',
      '      <text x="12" y="64" fill="#0F172A" font-size="10.5" font-weight="700">Static Build Gate</text>',
      '      <text x="12" y="84" fill="#0857C3" font-size="9.5" font-weight="700">tsc + lint + next build</text>',
      '    </g>',

      '    <!-- Row 2: Parallel Worktrees (be-worker & fe-worker) -->',
      '    <g class="kiro-svg-card" transform="translate(14, 186)">',
      '      <rect x="0" y="0" width="166" height="102" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="10" y="12" width="84" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="52" y="26" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">be-worker</text>',
      '      <rect x="100" y="12" width="56" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="128" y="26" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="800">Luna Low</text>',
      '      <text x="12" y="50" fill="#0F172A" font-size="10.5" font-weight="700">Git Worktree A (BE)</text>',
      '      <text x="12" y="66" fill="#0857C3" font-size="10" font-weight="600">Own: app/api/**</text>',
      '      <text x="12" y="82" fill="#0857C3" font-size="10" font-weight="600">&amp; lib/supabase/**</text>',
      '    </g>',

      '    <g class="kiro-svg-card" transform="translate(192, 186)">',
      '      <rect x="0" y="0" width="166" height="102" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="10" y="12" width="84" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="52" y="26" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">fe-worker</text>',
      '      <rect x="100" y="12" width="56" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="128" y="26" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="800">Luna Low</text>',
      '      <text x="12" y="50" fill="#0F172A" font-size="10.5" font-weight="700">Git Worktree B (FE)</text>',
      '      <text x="12" y="66" fill="#0857C3" font-size="10" font-weight="600">Own: components/**</text>',
      '      <text x="12" y="82" fill="#0857C3" font-size="10" font-weight="600">&amp; app/page.tsx</text>',
      '    </g>',

      '    <!-- Row 3: qa-agent & docs-agent -->',
      '    <g class="kiro-svg-card" transform="translate(14, 302)">',
      '      <rect x="0" y="0" width="166" height="94" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="10" y="10" width="84" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="52" y="24" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">qa-agent</text>',
      '      <rect x="100" y="10" width="56" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="128" y="24" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="800">Astra High</text>',
      '      <text x="12" y="48" fill="#0F172A" font-size="10.5" font-weight="700">Isolated Context QA</text>',
      '      <text x="12" y="64" fill="#0F172A" font-size="10" font-weight="600">Read-Only App Code</text>',
      '      <text x="12" y="80" fill="#0857C3" font-size="9.5" font-weight="700">bun test &amp; Contract Check</text>',
      '    </g>',

      '    <g class="kiro-svg-card" transform="translate(192, 302)">',
      '      <rect x="0" y="0" width="166" height="94" rx="14" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#neu-raised-svg)"/>',
      '      <rect x="10" y="10" width="84" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="52" y="24" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">docs-agent</text>',
      '      <rect x="100" y="10" width="56" height="20" rx="6" fill="#E2ECF9"/>',
      '      <text x="128" y="24" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="800">Luna Low</text>',
      '      <text x="12" y="48" fill="#0F172A" font-size="10.5" font-weight="700">Auto-Docs &amp; Release</text>',
      '      <text x="12" y="64" fill="#0F172A" font-size="10" font-weight="600">docs/API.md &amp; CHANGELOG</text>',
      '      <text x="12" y="80" fill="#0857C3" font-size="9.5" font-weight="700">Draft PR Report Card</text>',
      '    </g>',

      '    <!-- Soft Neumorphic Workshop Footer Pill -->',
      '    <rect x="14" y="408" width="344" height="24" rx="8" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#neu-raised-svg)"/>',
      '    <text x="186" y="424" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">Selesai Tugas = Sesi Ditutup (0% Context Pollution Antar Agent)</text>',
      '  </g>',
      '</svg>',
      '</div>'
    ].join('\n');

    container.innerHTML = svgHtml;
    return container;
  }

  /**
   * 2. renderPipelineDiagram(containerId)
   * Pure Tactile Soft UI Neumorphism Interactive Pipeline (Slide 10):
   * - Soft recessed stage rail (#E2ECF9)
   * - Extruded #E8EEF5 neumorphic stage cards (#pipe-neu-raised-svg) with ZERO hard blue wireframes and ZERO dark solid boxes
   * - Only the active selected stage (1..6) switches to raised #0857C3 Nusantara Blue with white text
   * - Pure Neumorphic pills and detail caption card (no border-left stripe)
   */
  function renderPipelineDiagram(containerId) {
    injectVisualStyles();
    var container = resolveElement(containerId || 'pipeline-diagram', [
      'pipeline-diagram',
      'pipeline-svg-container',
      'workflow-diagram',
      'slide-9-diagram',
      'slide-10-diagram'
    ]);
    if (!container) return null;

    var pillsHtml = PIPELINE_STEPS.map(function (item, idx) {
      var isActive = idx === 0;
      return (
        '<button type="button" class="pipeline-step-pill' +
        (isActive ? ' active' : '') +
        '" data-pipeline-step="' +
        item.step +
        '" aria-pressed="' +
        (isActive ? 'true' : 'false') +
        '">' +
        item.shortLabel +
        '</button>'
      );
    }).join('');

    var first = PIPELINE_STEPS[0];

    var html = [
      '<div class="kiro-visual-wrapper kiro-pipeline-wrapper" style="width:100%;height:100%;display:flex;flex-direction:column;gap:10px;justify-content:space-between;font-family:\'Inter\',-apple-system,BlinkMacSystemFont,sans-serif;box-sizing:border-box;">',

      '  <!-- Clickable Neumorphic Step Pills Bar -->',
      '  <div class="pipeline-pills-bar" role="tablist" aria-label="Tahapan Parallel Engineering Workflow" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:2px 4px;">',
      pillsHtml,
      '  </div>',

      '  <!-- Interactive Inline SVG Pipeline (True Soft UI Neumorphism) -->',
      '  <div class="pipeline-svg-stage" style="width:100%;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;">',
      '    <svg viewBox="0 0 1200 265" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Interactive End-to-End Parallel Workflow Diagram" style="width:100%;height:auto;max-height:100%;display:block;overflow:visible;">',
      '      <defs>',
      '        <filter id="pipe-neu-raised-svg" x="-12%" y="-12%" width="126%" height="128%">',
      '          <feDropShadow dx="-4" dy="-4" stdDeviation="4" flood-color="#FFFFFF" flood-opacity="0.95" result="lightShadow"/>',
      '          <feDropShadow dx="5" dy="5" stdDeviation="5" flood-color="#C5D1E0" flood-opacity="0.88" in="SourceGraphic" result="darkShadow"/>',
      '          <feMerge>',
      '            <feMergeNode in="lightShadow"/>',
      '            <feMergeNode in="darkShadow"/>',
      '            <feMergeNode in="SourceGraphic"/>',
      '          </feMerge>',
      '        </filter>',
      '        <filter id="pipe-neu-raised-blue" x="-14%" y="-14%" width="130%" height="132%">',
      '          <feDropShadow dx="-3" dy="-3" stdDeviation="4" flood-color="#FFFFFF" flood-opacity="0.9" result="lightRim"/>',
      '          <feDropShadow dx="6" dy="7" stdDeviation="6" flood-color="#C5D1E0" flood-opacity="0.95" in="SourceGraphic" result="blueDrop"/>',
      '          <feMerge>',
      '            <feMergeNode in="lightRim"/>',
      '            <feMergeNode in="blueDrop"/>',
      '            <feMergeNode in="SourceGraphic"/>',
      '          </feMerge>',
      '        </filter>',
      '        <marker id="pipe-arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '          <path d="M 0 1 L 8 5 L 0 9 z" fill="#0857C3"/>',
      '        </marker>',
      '        <marker id="pipe-arrow-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '          <path d="M 0 1 L 8 5 L 0 9 z" fill="#307FE2"/>',
      '        </marker>',
      '      </defs>',

      '      <!-- Soft Recessed Neumorphic Track Rail -->',
      '      <rect x="10" y="12" width="1180" height="242" rx="22" fill="#E2ECF9" stroke="#FFFFFF" stroke-width="1.5"/>',

      '      <!-- STEP 1: Tech Lead Contract (Default Active = Raised Nusantara Blue) -->',
      '      <g class="pipeline-svg-node kiro-svg-card" data-pipeline-node="1" transform="translate(24, 34)" style="cursor:pointer;">',
      '        <rect class="node-box" x="0" y="0" width="166" height="162" rx="16" fill="#0857C3" stroke="#71C5E8" stroke-width="1.5" filter="url(#pipe-neu-raised-blue)"/>',
      '        <rect class="node-badge" x="12" y="12" width="66" height="20" rx="6" fill="#FFFFFF"/>',
      '        <text class="node-badge-text" x="45" y="26" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">STEP 01</text>',
      '        <text class="node-tier" x="154" y="26" text-anchor="end" fill="#E2ECF9" font-size="9.5" font-weight="700">Astra High</text>',
      '        <text class="node-title" x="12" y="54" fill="#FFFFFF" font-size="13" font-weight="800">Tech Lead</text>',
      '        <text class="node-subtitle" x="12" y="72" fill="#E2ECF9" font-size="12" font-weight="700">Contract Gate</text>',
      '        <rect class="node-pill" x="12" y="86" width="142" height="24" rx="7" fill="#307FE2"/>',
      '        <text class="node-pill-text" x="83" y="102" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">lib/contracts/*.ts</text>',
      '        <text class="node-meta" x="12" y="128" fill="#E2ECF9" font-size="10" font-weight="600">• Strict File Ownership</text>',
      '        <text class="node-meta2" x="12" y="144" fill="#E2ECF9" font-size="10" font-weight="600">• Acceptance Criteria</text>',
      '      </g>',

      '      <line class="kiro-flow-edge" x1="190" y1="115" x2="214" y2="115" stroke="#0857C3" stroke-width="2.5" marker-end="url(#pipe-arrow-blue)"/>',

      '      <!-- STEP 2: Human Approval Gate -->',
      '      <g class="pipeline-svg-node kiro-svg-card" data-pipeline-node="2" transform="translate(218, 34)" style="cursor:pointer;">',
      '        <rect class="node-box" x="0" y="0" width="166" height="162" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#pipe-neu-raised-svg)"/>',
      '        <rect class="node-badge" x="12" y="12" width="66" height="20" rx="6" fill="#E2ECF9"/>',
      '        <text class="node-badge-text" x="45" y="26" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">STEP 02</text>',
      '        <text class="node-tier" x="154" y="26" text-anchor="end" fill="#307FE2" font-size="9.5" font-weight="700">Human Gate</text>',
      '        <text class="node-title" x="12" y="54" fill="#0F172A" font-size="13" font-weight="800">Human Approval</text>',
      '        <text class="node-subtitle" x="12" y="72" fill="#0857C3" font-size="12" font-weight="700">Proposal Card</text>',
      '        <rect class="node-pill" x="12" y="86" width="142" height="24" rx="7" fill="#E2ECF9"/>',
      '        <text class="node-pill-text" x="83" y="102" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">Discord #delivery</text>',
      '        <text class="node-meta" x="12" y="128" fill="#0F172A" font-size="10" font-weight="600">• Bot WAJIB PAUSE</text>',
      '        <text class="node-meta2" x="12" y="144" fill="#0F172A" font-size="10" font-weight="600">• Sandbox &amp; Deny-List</text>',
      '      </g>',

      '      <!-- Animated Fork Arrows from Step 2 to Step 3 Parallel Worktrees -->',
      '      <path class="kiro-flow-edge" d="M 384 115 L 400 115 L 400 72 L 416 72" fill="none" stroke="#0857C3" stroke-width="2.5" marker-end="url(#pipe-arrow-blue)"/>',
      '      <path class="kiro-flow-edge" d="M 384 115 L 400 115 L 400 156 L 416 156" fill="none" stroke="#0857C3" stroke-width="2.5" marker-end="url(#pipe-arrow-blue)"/>',

      '      <!-- STEP 3: Parallel BE + FE Worktrees -->',
      '      <g class="pipeline-svg-node kiro-svg-card" data-pipeline-node="3" transform="translate(420, 26)" style="cursor:pointer;">',
      '        <rect class="node-box" x="0" y="0" width="196" height="176" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#pipe-neu-raised-svg)"/>',
      '        <rect class="node-badge" x="12" y="10" width="66" height="18" rx="6" fill="#E2ECF9"/>',
      '        <text class="node-badge-text" x="45" y="23" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">STEP 03</text>',
      '        <text class="node-tier" x="184" y="23" text-anchor="end" fill="#307FE2" font-size="9.5" font-weight="800">2x Git Worktrees</text>',

      '        <!-- Parallel Track A: be-worker (Soft Recessed Track Card) -->',
      '        <rect class="node-subcard-1" x="12" y="34" width="172" height="62" rx="10" fill="#E2ECF9"/>',
      '        <text class="node-sub1-title" x="22" y="52" fill="#0857C3" font-size="11.5" font-weight="800">be-worker (Worktree A)</text>',
      '        <text class="node-sub1-body" x="22" y="68" fill="#0F172A" font-size="10" font-weight="600">app/api/** • lib/supabase/**</text>',
      '        <text class="node-sub1-meta" x="22" y="84" fill="#307FE2" font-size="9.5" font-weight="700">Tier: Luna Low • bun test</text>',

      '        <!-- Parallel Track B: fe-worker (Soft Recessed Track Card) -->',
      '        <rect class="node-subcard-2" x="12" y="104" width="172" height="62" rx="10" fill="#E2ECF9"/>',
      '        <text class="node-sub2-title" x="22" y="122" fill="#0857C3" font-size="11.5" font-weight="800">fe-worker (Worktree B)</text>',
      '        <text class="node-sub2-body" x="22" y="138" fill="#0F172A" font-size="10" font-weight="600">components/** • app/page.tsx</text>',
      '        <text class="node-sub2-meta" x="22" y="154" fill="#307FE2" font-size="9.5" font-weight="700">Tier: Luna Low • tsc + lint</text>',
      '      </g>',

      '      <!-- Animated Join Arrows from Step 3 to Step 4 -->',
      '      <path class="kiro-flow-edge" d="M 616 72 L 630 72 L 630 115 L 644 115" fill="none" stroke="#0857C3" stroke-width="2.5" marker-end="url(#pipe-arrow-blue)"/>',
      '      <path class="kiro-flow-edge" d="M 616 156 L 630 156 L 630 115 L 644 115" fill="none" stroke="#0857C3" stroke-width="2.5"/>',

      '      <!-- STEP 4: Integrator Build Gate -->',
      '      <g class="pipeline-svg-node kiro-svg-card" data-pipeline-node="4" transform="translate(648, 34)" style="cursor:pointer;">',
      '        <rect class="node-box" x="0" y="0" width="162" height="162" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#pipe-neu-raised-svg)"/>',
      '        <rect class="node-badge" x="12" y="12" width="66" height="20" rx="6" fill="#E2ECF9"/>',
      '        <text class="node-badge-text" x="45" y="26" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">STEP 04</text>',
      '        <text class="node-tier" x="150" y="26" text-anchor="end" fill="#307FE2" font-size="9.5" font-weight="700">Sol Med</text>',
      '        <text class="node-title" x="12" y="54" fill="#0F172A" font-size="13" font-weight="800">Integrator</text>',
      '        <text class="node-subtitle" x="12" y="72" fill="#0857C3" font-size="12" font-weight="700">Build Gate</text>',
      '        <rect class="node-pill" x="12" y="86" width="138" height="24" rx="7" fill="#E2ECF9"/>',
      '        <text class="node-pill-text" x="81" y="102" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">integration/&lt;slug&gt;</text>',
      '        <text class="node-meta" x="12" y="128" fill="#0F172A" font-size="10" font-weight="600">• bunx tsc --noEmit</text>',
      '        <text class="node-meta2" x="12" y="144" fill="#0F172A" font-size="10" font-weight="600">• bun run lint &amp; build</text>',
      '      </g>',

      '      <line class="kiro-flow-edge" x1="810" y1="115" x2="834" y2="115" stroke="#0857C3" stroke-width="2.5" marker-end="url(#pipe-arrow-blue)"/>',

      '      <!-- STEP 5: Isolated QA + Review (Max 2x Retry) -->',
      '      <g class="pipeline-svg-node kiro-svg-card" data-pipeline-node="5" transform="translate(838, 26)" style="cursor:pointer;">',
      '        <rect class="node-box" x="0" y="0" width="176" height="176" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#pipe-neu-raised-svg)"/>',
      '        <rect class="node-badge" x="12" y="10" width="66" height="18" rx="6" fill="#E2ECF9"/>',
      '        <text class="node-badge-text" x="45" y="23" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">STEP 05</text>',
      '        <text class="node-tier" x="164" y="23" text-anchor="end" fill="#307FE2" font-size="9.5" font-weight="800">Isolated QA</text>',

      '        <rect class="node-subcard-1" x="12" y="34" width="152" height="52" rx="10" fill="#E2ECF9"/>',
      '        <text class="node-sub1-title" x="20" y="52" fill="#0F172A" font-size="11" font-weight="800">qa-agent (Fresh Session)</text>',
      '        <text class="node-sub1-meta" x="20" y="68" fill="#0857C3" font-size="9.5" font-weight="700">bun test + Contract Verify</text>',

      '        <rect class="node-subcard-2" x="12" y="92" width="152" height="52" rx="10" fill="#E2ECF9"/>',
      '        <text class="node-sub2-title" x="20" y="110" fill="#0F172A" font-size="11" font-weight="800">tech-lead (Phase B)</text>',
      '        <text class="node-sub2-meta" x="20" y="126" fill="#0857C3" font-size="9.5" font-weight="700">Read-Only Diff &amp; Security</text>',

      '        <rect class="node-pill" x="12" y="150" width="152" height="18" rx="6" fill="#E2ECF9"/>',
      '        <text class="node-pill-text" x="88" y="163" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">Circuit Breaker: Max 2x Retry</text>',
      '      </g>',

      '      <!-- Animated Bounded Retry Feedback Loop (Step 5 -> Step 3) -->',
      '      <path class="kiro-retry-edge" d="M 926 202 L 926 234 L 518 234 L 518 206" fill="none" stroke="#307FE2" stroke-width="2.2" marker-end="url(#pipe-arrow-sky)"/>',
      '      <rect x="602" y="220" width="248" height="24" rx="8" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1" filter="url(#pipe-neu-raised-svg)"/>',
      '      <text x="726" y="236" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">Jika FAIL: Targeted Re-Dispatch (Max 2x Retry)</text>',

      '      <line class="kiro-flow-edge" x1="1014" y1="115" x2="1036" y2="115" stroke="#0857C3" stroke-width="2.5" marker-end="url(#pipe-arrow-blue)"/>',

      '      <!-- STEP 6: Auto-Docs & Report Card -->',
      '      <g class="pipeline-svg-node kiro-svg-card" data-pipeline-node="6" transform="translate(1040, 34)" style="cursor:pointer;">',
      '        <rect class="node-box" x="0" y="0" width="138" height="162" rx="16" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2" filter="url(#pipe-neu-raised-svg)"/>',
      '        <rect class="node-badge" x="10" y="12" width="62" height="20" rx="6" fill="#E2ECF9"/>',
      '        <text class="node-badge-text" x="41" y="26" text-anchor="middle" fill="#0857C3" font-size="10" font-weight="800">STEP 06</text>',
      '        <text class="node-tier" x="128" y="26" text-anchor="end" fill="#307FE2" font-size="9" font-weight="700">Luna Low</text>',
      '        <text class="node-title" x="10" y="54" fill="#0F172A" font-size="12.5" font-weight="800">Auto-Docs &amp;</text>',
      '        <text class="node-subtitle" x="10" y="72" fill="#0857C3" font-size="12" font-weight="700">Report Card</text>',
      '        <rect class="node-pill" x="10" y="86" width="118" height="24" rx="7" fill="#E2ECF9"/>',
      '        <text class="node-pill-text" x="69" y="102" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">docs/API.md + PR</text>',
      '        <text class="node-meta" x="10" y="128" fill="#0F172A" font-size="9.5" font-weight="600">• Living Dashboard</text>',
      '        <text class="node-meta2" x="10" y="144" fill="#0F172A" font-size="9.5" font-weight="600">• 0 Auto-Push main</text>',
      '      </g>',
      '    </svg>',
      '  </div>',

      '  <!-- Pure Soft UI Neumorphic Step-Detail Caption Panel below SVG -->',
      '  <div id="pipeline-step-detail" class="pipeline-step-detail" aria-live="polite" style="background:#E8EEF5;border:1px solid rgba(255,255,255,0.82);box-shadow:8px 8px 18px #C5D1E0, -8px -8px 18px #FFFFFF;border-radius:18px;padding:12px 18px;color:#0F172A;box-sizing:border-box;">',
      '    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">',
      '      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">',
      '        <span id="pipeline-detail-stage" style="background:#0857C3;color:#FFFFFF;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;letter-spacing:0.6px;box-shadow:3px 3px 7px #C5D1E0, -2px -2px 6px #FFFFFF;">' +
        first.stageCode +
        '</span>',
      '        <strong id="pipeline-detail-title" style="font-size:15px;font-weight:800;color:#0F172A;">' +
        first.title +
        '</strong>',
      '      </div>',
      '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
      '        <span id="pipeline-detail-agent" style="background:#E8EEF5;color:#0857C3;box-shadow:inset 3px 3px 6px #C5D1E0, inset -3px -3px 6px #FFFFFF;font-size:11.5px;font-weight:700;padding:4px 11px;border-radius:999px;">Agent: ' +
        first.agent +
        '</span>',
      '        <span id="pipeline-detail-model" style="background:#E8EEF5;color:#307FE2;box-shadow:inset 3px 3px 6px #C5D1E0, inset -3px -3px 6px #FFFFFF;font-size:11.5px;font-weight:700;padding:4px 11px;border-radius:999px;">' +
        first.model +
        '</span>',
      '      </div>',
      '    </div>',
      '    <p id="pipeline-detail-summary" style="margin:0 0 6px 0;font-size:13px;line-height:1.45;color:#0F172A;font-weight:500;">' +
        first.summary +
        '</p>',
      '    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12px;">',
      '      <span id="pipeline-detail-guardrail" style="color:#0857C3;font-weight:700;">Guardrail: ' +
        first.guardrail +
        '</span>',
      '      <span id="pipeline-detail-artifacts" style="background:#E8EEF5;color:#0F172A;box-shadow:inset 3px 3px 6px #C5D1E0, inset -3px -3px 6px #FFFFFF;padding:3px 11px;border-radius:999px;font-weight:700;">Output: ' +
        first.artifacts +
        '</span>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    container.innerHTML = html;

    // Bind click listeners on pills & SVG nodes
    var pills = container.querySelectorAll('[data-pipeline-step]');
    for (var i = 0; i < pills.length; i++) {
      (function (pill) {
        pill.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var stepNum = parseInt(pill.getAttribute('data-pipeline-step'), 10);
          selectPipelineStep(stepNum, container);
        });
      })(pills[i]);
    }

    var nodes = container.querySelectorAll('[data-pipeline-node]');
    for (var j = 0; j < nodes.length; j++) {
      (function (node) {
        node.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var stepNum = parseInt(node.getAttribute('data-pipeline-node'), 10);
          selectPipelineStep(stepNum, container);
        });
      })(nodes[j]);
    }

    return container;
  }

  /**
   * Programmatically or interactively switch active pipeline step (1..6)
   * Updates extruded neumorphic SVG cards so ONLY the selected stage is raised Nusantara Blue (#0857C3)
   */
  function selectPipelineStep(stepNumber, rootContainer) {
    var stepData = null;
    for (var i = 0; i < PIPELINE_STEPS.length; i++) {
      if (PIPELINE_STEPS[i].step === Number(stepNumber)) {
        stepData = PIPELINE_STEPS[i];
        break;
      }
    }
    if (!stepData) return null;

    var scope = rootContainer || (typeof document !== 'undefined' ? document : null);
    if (!scope) return stepData;

    // Update pills
    var pills = scope.querySelectorAll('[data-pipeline-step]');
    for (var p = 0; p < pills.length; p++) {
      var pill = pills[p];
      var isCurrent = Number(pill.getAttribute('data-pipeline-step')) === stepData.step;
      pill.classList.toggle('active', isCurrent);
      pill.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    }

    // Update SVG node boxes highlight (Active = Raised #0857C3 Blue, Inactive = Extruded #E8EEF5 Neumorphic)
    var nodes = scope.querySelectorAll('[data-pipeline-node]');
    for (var n = 0; n < nodes.length; n++) {
      var node = nodes[n];
      var nodeStep = Number(node.getAttribute('data-pipeline-node'));
      var isNodeActive = nodeStep === stepData.step;
      var box = node.querySelector('.node-box');
      var badge = node.querySelector('.node-badge');
      var badgeText = node.querySelector('.node-badge-text');
      var tier = node.querySelector('.node-tier');
      var pillBox = node.querySelector('.node-pill');
      var pillText = node.querySelector('.node-pill-text');

      if (box) {
        box.setAttribute('fill', isNodeActive ? '#0857C3' : '#E8EEF5');
        box.setAttribute('stroke', isNodeActive ? '#71C5E8' : '#FFFFFF');
        box.setAttribute('stroke-width', isNodeActive ? '1.5' : '1.2');
        box.setAttribute(
          'filter',
          isNodeActive ? 'url(#pipe-neu-raised-blue)' : 'url(#pipe-neu-raised-svg)'
        );
      }
      if (badge) badge.setAttribute('fill', isNodeActive ? '#FFFFFF' : '#E2ECF9');
      if (badgeText) badgeText.setAttribute('fill', '#0857C3');
      if (tier) tier.setAttribute('fill', isNodeActive ? '#E2ECF9' : '#307FE2');
      if (pillBox) pillBox.setAttribute('fill', isNodeActive ? '#307FE2' : '#E2ECF9');
      if (pillText) pillText.setAttribute('fill', isNodeActive ? '#FFFFFF' : '#0857C3');

      if (nodeStep === 3 || nodeStep === 5) {
        var sub1 = node.querySelector('.node-subcard-1');
        var sub2 = node.querySelector('.node-subcard-2');
        var sub1Title = node.querySelector('.node-sub1-title');
        var sub1Body = node.querySelector('.node-sub1-body');
        var sub1Meta = node.querySelector('.node-sub1-meta');
        var sub2Title = node.querySelector('.node-sub2-title');
        var sub2Body = node.querySelector('.node-sub2-body');
        var sub2Meta = node.querySelector('.node-sub2-meta');

        if (sub1) sub1.setAttribute('fill', isNodeActive ? '#307FE2' : '#E2ECF9');
        if (sub2) sub2.setAttribute('fill', isNodeActive ? '#307FE2' : '#E2ECF9');
        if (sub1Title) sub1Title.setAttribute('fill', isNodeActive ? '#FFFFFF' : '#0857C3');
        if (sub1Body) sub1Body.setAttribute('fill', isNodeActive ? '#E2ECF9' : '#0F172A');
        if (sub1Meta) sub1Meta.setAttribute('fill', isNodeActive ? '#71C5E8' : '#307FE2');
        if (sub2Title) sub2Title.setAttribute('fill', isNodeActive ? '#FFFFFF' : '#0857C3');
        if (sub2Body) sub2Body.setAttribute('fill', isNodeActive ? '#E2ECF9' : '#0F172A');
        if (sub2Meta) sub2Meta.setAttribute('fill', isNodeActive ? '#71C5E8' : '#307FE2');
      } else {
        var title = node.querySelector('.node-title');
        var subtitle = node.querySelector('.node-subtitle');
        var meta1 = node.querySelector('.node-meta');
        var meta2 = node.querySelector('.node-meta2');
        if (title) title.setAttribute('fill', isNodeActive ? '#FFFFFF' : '#0F172A');
        if (subtitle) subtitle.setAttribute('fill', isNodeActive ? '#E2ECF9' : '#0857C3');
        if (meta1) meta1.setAttribute('fill', isNodeActive ? '#E2ECF9' : '#0F172A');
        if (meta2) meta2.setAttribute('fill', isNodeActive ? '#E2ECF9' : '#0F172A');
      }
    }

    // Update caption panel fields + trigger transition animation
    var detailPanel =
      scope.querySelector('#pipeline-step-detail') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-step-detail'));
    var stageEl =
      scope.querySelector('#pipeline-detail-stage') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-stage'));
    var titleEl =
      scope.querySelector('#pipeline-detail-title') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-title'));
    var agentEl =
      scope.querySelector('#pipeline-detail-agent') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-agent'));
    var modelEl =
      scope.querySelector('#pipeline-detail-model') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-model'));
    var summaryEl =
      scope.querySelector('#pipeline-detail-summary') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-summary'));
    var guardrailEl =
      scope.querySelector('#pipeline-detail-guardrail') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-guardrail'));
    var artifactsEl =
      scope.querySelector('#pipeline-detail-artifacts') ||
      (typeof document !== 'undefined' && document.getElementById('pipeline-detail-artifacts'));

    if (stageEl) stageEl.textContent = stepData.stageCode;
    if (titleEl) titleEl.textContent = stepData.title;
    if (agentEl) agentEl.textContent = 'Agent: ' + stepData.agent;
    if (modelEl) modelEl.textContent = stepData.model;
    if (summaryEl) summaryEl.textContent = stepData.summary;
    if (guardrailEl) guardrailEl.textContent = 'Guardrail: ' + stepData.guardrail;
    if (artifactsEl) artifactsEl.textContent = 'Output: ' + stepData.artifacts;

    if (detailPanel && detailPanel.classList) {
      detailPanel.classList.remove('is-switching');
      void detailPanel.offsetWidth;
      detailPanel.classList.add('is-switching');
    }

    return stepData;
  }

  /**
   * Helper: Build clean SVG fallback for Chart A (Doughnut — Model Tiering / Token Cost Optimization)
   * Pure Soft UI Neumorphism (#E8EEF5)
   */
  function getDoughnutFallbackSvg() {
    return [
      '<div class="kiro-chart-svg-fallback" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-family:\'Inter\',-apple-system,sans-serif;">',
      '  <svg viewBox="0 0 520 270" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Doughnut Chart: Optimasi Biaya Token via Model Tiering" style="width:100%;height:auto;max-height:100%;display:block;">',
      '    <!-- Doughnut Ring on Left (cx=135, cy=135, r=74) -->',
      '    <g transform="translate(135, 135) rotate(-90)">',
      '      <circle r="74" cx="0" cy="0" fill="none" stroke="#E2ECF9" stroke-width="34"/>',
      '      <circle r="74" cx="0" cy="0" fill="none" stroke="#71C5E8" stroke-width="34" stroke-dasharray="278.97 464.95" stroke-dashoffset="0"/>',
      '      <circle r="74" cx="0" cy="0" fill="none" stroke="#307FE2" stroke-width="34" stroke-dasharray="102.29 464.95" stroke-dashoffset="-278.97"/>',
      '      <circle r="74" cx="0" cy="0" fill="none" stroke="#0857C3" stroke-width="34" stroke-dasharray="83.69 464.95" stroke-dashoffset="-381.26"/>',
      '    </g>',
      '    <!-- Center Hole Callout -->',
      '    <circle cx="135" cy="135" r="50" fill="#E8EEF5"/>',
      '    <text x="135" y="128" text-anchor="middle" fill="#0857C3" font-size="22" font-weight="800">-62%</text>',
      '    <text x="135" y="146" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="700">Biaya Token</text>',
      '    <text x="135" y="160" text-anchor="middle" fill="#307FE2" font-size="9.5" font-weight="600">vs All-High Model</text>',

      '    <!-- Legend & Breakdown Cards on Right (Illustrative Simulation) -->',
      '    <g transform="translate(245, 20)">',
      '      <text x="0" y="10" fill="#0857C3" font-size="10" font-weight="700">SIMULASI DISTRIBUSI TUGAS (ILLUSTRATIVE)</text>',
      '      <rect x="0" y="18" width="262" height="62" rx="12" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2"/>',
      '      <rect x="12" y="30" width="14" height="38" rx="4" fill="#71C5E8"/>',
      '      <text x="34" y="45" fill="#0F172A" font-size="12" font-weight="800">Luna Low (60% — FE/BE/Docs)</text>',
      '      <text x="34" y="61" fill="#0857C3" font-size="10" font-weight="700">be-worker, fe-worker, docs-agent</text>',
      '      <text x="34" y="74" fill="#0F172A" font-size="9.5" font-weight="500">Eksekusi slice paralel &amp; auto-docs</text>',

      '      <rect x="0" y="88" width="262" height="62" rx="12" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2"/>',
      '      <rect x="12" y="100" width="14" height="38" rx="4" fill="#307FE2"/>',
      '      <text x="34" y="115" fill="#0F172A" font-size="12" font-weight="800">Sol Medium (22% — Integrator/Triage)</text>',
      '      <text x="34" y="131" fill="#0857C3" font-size="10" font-weight="700">integrator, Triage &amp; CI Bots</text>',
      '      <text x="34" y="144" fill="#0F172A" font-size="9.5" font-weight="500">Merge worktree, build gate &amp; triage</text>',

      '      <rect x="0" y="158" width="262" height="62" rx="12" fill="#E8EEF5" stroke="#FFFFFF" stroke-width="1.2"/>',
      '      <rect x="12" y="170" width="14" height="38" rx="4" fill="#0857C3"/>',
      '      <text x="34" y="185" fill="#0F172A" font-size="12" font-weight="800">Astra High (18% — Lead/QA)</text>',
      '      <text x="34" y="201" fill="#0857C3" font-size="10" font-weight="700">Orchestrator, tech-lead, qa-agent</text>',
      '      <text x="34" y="214" fill="#0F172A" font-size="9.5" font-weight="500">API contract, diff audit &amp; QA judge</text>',
      '    </g>',
      '  </svg>',
      '</div>'
    ].join('\n');
  }

  /**
   * Helper: Build clean SVG fallback for Chart B (Grouped Bar + Line — Single-Session vs Kiro Crew Parallel Squad)
   * Pure Soft UI Neumorphism (#E8EEF5)
   */
  function getBarLineFallbackSvg() {
    return [
      '<div class="kiro-chart-svg-fallback" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-family:\'Inter\',-apple-system,sans-serif;">',
      '  <svg viewBox="0 0 560 270" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Grouped Bar and Line Chart: Single-Session Sequential AI vs Kiro Crew Parallel Squad" style="width:100%;height:auto;max-height:100%;display:block;">',
      '    <!-- Legend Header -->',
      '    <g transform="translate(24, 12)">',
      '      <rect x="0" y="2" width="12" height="12" rx="3" fill="#71C5E8"/>',
      '      <text x="17" y="12" fill="#0F172A" font-size="10.5" font-weight="700">Single-Session (Menit)</text>',
      '      <rect x="150" y="2" width="12" height="12" rx="3" fill="#0857C3"/>',
      '      <text x="167" y="12" fill="#0857C3" font-size="10.5" font-weight="800">Kiro Crew Paralel (Menit)</text>',
      '      <line x1="322" y1="8" x2="342" y2="8" stroke="#0F172A" stroke-width="2.5" stroke-dasharray="4 2"/>',
      '      <circle cx="332" cy="8" r="3.5" fill="#0F172A"/>',
      '      <text x="348" y="12" fill="#0F172A" font-size="10.5" font-weight="700">Context Pollution (%)</text>',
      '    </g>',

      '    <!-- Plot Area Grid (x=48..512, y=38..210) -->',
      '    <g stroke="#C5D1E0" stroke-width="1.2">',
      '      <line x1="48" y1="38" x2="512" y2="38"/>',
      '      <line x1="48" y1="81" x2="512" y2="81"/>',
      '      <line x1="48" y1="124" x2="512" y2="124"/>',
      '      <line x1="48" y1="167" x2="512" y2="167"/>',
      '      <line x1="48" y1="210" x2="512" y2="210" stroke="#307FE2" stroke-width="1.5"/>',
      '    </g>',

      '    <!-- Left Y-Axis Labels (Minutes 0..16m) -->',
      '    <g fill="#0F172A" font-size="10" font-weight="600" text-anchor="end">',
      '      <text x="42" y="42">16m</text>',
      '      <text x="42" y="85">12m</text>',
      '      <text x="42" y="128">8m</text>',
      '      <text x="42" y="171">4m</text>',
      '      <text x="42" y="214">0m</text>',
      '    </g>',

      '    <!-- Right Y-Axis Labels (Context Pollution 0%..100%) -->',
      '    <g fill="#0857C3" font-size="10" font-weight="700" text-anchor="start">',
      '      <text x="518" y="42">100%</text>',
      '      <text x="518" y="85">75%</text>',
      '      <text x="518" y="128">50%</text>',
      '      <text x="518" y="171">25%</text>',
      '      <text x="518" y="214">0%</text>',
      '    </g>',

      '    <!-- Category 1: Design & Contract -->',
      '    <g transform="translate(74, 0)">',
      '      <rect x="0" y="167" width="30" height="43" rx="4" fill="#71C5E8"/>',
      '      <text x="15" y="162" text-anchor="middle" fill="#0F172A" font-size="9.5" font-weight="700">4.0m</text>',
      '      <rect x="34" y="199" width="30" height="11" rx="4" fill="#0857C3"/>',
      '      <text x="49" y="194" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">1.0m</text>',
      '      <text x="32" y="228" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="700">1. Contract</text>',
      '    </g>',

      '    <!-- Category 2: FE + BE Coding -->',
      '    <g transform="translate(188, 0)">',
      '      <rect x="0" y="60" width="30" height="150" rx="4" fill="#71C5E8"/>',
      '      <text x="15" y="55" text-anchor="middle" fill="#0F172A" font-size="9.5" font-weight="700">14.0m</text>',
      '      <rect x="34" y="162" width="30" height="48" rx="4" fill="#0857C3"/>',
      '      <text x="49" y="157" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">4.5m</text>',
      '      <text x="32" y="228" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="700">2. FE + BE</text>',
      '    </g>',

      '    <!-- Category 3: Merge, QA & Fix -->',
      '    <g transform="translate(302, 0)">',
      '      <rect x="0" y="108" width="30" height="102" rx="4" fill="#71C5E8"/>',
      '      <text x="15" y="103" text-anchor="middle" fill="#0F172A" font-size="9.5" font-weight="700">9.5m</text>',
      '      <rect x="34" y="183" width="30" height="27" rx="4" fill="#0857C3"/>',
      '      <text x="49" y="178" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">2.5m</text>',
      '      <text x="32" y="228" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="700">3. QA &amp; Fix</text>',
      '    </g>',

      '    <!-- Category 4: Docs & Handover -->',
      '    <g transform="translate(416, 0)">',
      '      <rect x="0" y="162" width="30" height="48" rx="4" fill="#71C5E8"/>',
      '      <text x="15" y="157" text-anchor="middle" fill="#0F172A" font-size="9.5" font-weight="700">4.5m</text>',
      '      <rect x="34" y="199" width="30" height="11" rx="4" fill="#0857C3"/>',
      '      <text x="49" y="194" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">1.0m</text>',
      '      <text x="32" y="228" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="700">4. Auto-Docs</text>',
      '    </g>',

      '    <!-- Line Overlay 1: Single-Session Context Pollution (22% -> 58% -> 84% -> 92%) -->',
      '    <polyline fill="none" stroke="#0F172A" stroke-width="2.5" stroke-dasharray="5 3" points="106,172 220,110 334,66 448,52"/>',
      '    <circle cx="106" cy="172" r="4" fill="#0F172A"/>',
      '    <circle cx="220" cy="110" r="4" fill="#0F172A"/>',
      '    <circle cx="334" cy="66" r="4" fill="#0F172A"/>',
      '    <circle cx="448" cy="52" r="4" fill="#0F172A"/>',
      '    <rect x="454" y="42" width="48" height="16" rx="5" fill="#E2ECF9"/>',
      '    <text x="478" y="53" text-anchor="middle" fill="#0857C3" font-size="9.5" font-weight="800">92% Drift</text>',

      '    <!-- Line Overlay 2: Kiro Crew Isolated Context Pollution (12% -> 15% -> 14% -> 10%) -->',
      '    <polyline fill="none" stroke="#307FE2" stroke-width="2.5" points="106,189 220,184 334,186 448,193"/>',
      '    <circle cx="106" cy="189" r="4" fill="#307FE2"/>',
      '    <circle cx="220" cy="184" r="4" fill="#307FE2"/>',
      '    <circle cx="334" cy="186" r="4" fill="#307FE2"/>',
      '    <circle cx="448" cy="193" r="4" fill="#307FE2"/>',

      '    <!-- Bottom Summary Banner -->',
      '    <rect x="48" y="240" width="464" height="24" rx="8" fill="#E2ECF9"/>',
      '    <text x="280" y="256" text-anchor="middle" fill="#0857C3" font-size="11" font-weight="800">Total Turnaround: 32.0 Menit (Single Chat) → 9.0 Menit (Kiro Crew Paralel = 3.5x Lebih Cepat)</text>',
      '  </svg>',
      '</div>'
    ].join('\n');
  }

  /**
   * Prepare a <canvas> inside target (if target is a div) or return target canvas
   */
  function ensureCanvasOrFallback(targetEl, fallbackHtml, chartKey) {
    if (!targetEl) return null;
    var hasChartJs = typeof global.Chart !== 'undefined';

    if (!hasChartJs) {
      if (targetEl.tagName && targetEl.tagName.toLowerCase() === 'canvas') {
        var parent = targetEl.parentNode;
        if (parent) {
          targetEl.style.display = 'none';
          var fallbackWrap = parent.querySelector('.kiro-fallback-' + chartKey);
          if (!fallbackWrap) {
            fallbackWrap = document.createElement('div');
            fallbackWrap.className = 'kiro-fallback-' + chartKey;
            fallbackWrap.style.width = '100%';
            fallbackWrap.style.height = '100%';
            parent.appendChild(fallbackWrap);
          }
          fallbackWrap.innerHTML = fallbackHtml;
        }
      } else {
        targetEl.innerHTML = fallbackHtml;
      }
      return null;
    }

    if (targetEl.tagName && targetEl.tagName.toLowerCase() === 'canvas') {
      targetEl.style.display = 'block';
      targetEl.style.backgroundColor = 'transparent';
      return targetEl;
    }

    var existingCanvas = targetEl.querySelector('canvas');
    if (!existingCanvas) {
      targetEl.innerHTML = '';
      existingCanvas = document.createElement('canvas');
      existingCanvas.style.width = '100%';
      existingCanvas.style.height = '100%';
      existingCanvas.style.backgroundColor = 'transparent';
      targetEl.appendChild(existingCanvas);
    }
    return existingCanvas;
  }

  /**
   * 3(a). Doughnut chart (styled for BRI Light Neumorphism #E8EEF5)
   * Token Cost Optimization via Model Tiering (Luna Low vs Sol Medium vs Astra High)
   */
  function renderModelTieringChart(targetIdOrEl) {
    var targetEl = resolveElement(targetIdOrEl || 'chart-model-tiering', [
      'chart-model-tiering',
      'model-tiering-chart',
      'chart-token-cost',
      'token-cost-chart',
      'doughnut-chart'
    ]);
    if (!targetEl) return null;

    var fallbackHtml = getDoughnutFallbackSvg();
    var canvas = ensureCanvasOrFallback(targetEl, fallbackHtml, 'doughnut');
    if (!canvas) return targetEl;

    try {
      if (chartInstances.doughnut && typeof chartInstances.doughnut.destroy === 'function') {
        chartInstances.doughnut.destroy();
      }

      var centerTextPlugin = {
        id: 'kiroCenterText',
        afterDraw: function (chart) {
          var ctx = chart.ctx;
          var meta = chart.getDatasetMeta(0);
          if (!meta || !meta.data || !meta.data[0]) return;
          var centerX = meta.data[0].x;
          var centerY = meta.data[0].y;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = PALETTE.nusantara;
          ctx.font = "800 22px 'Inter', -apple-system, sans-serif";
          ctx.fillText('-62%', centerX, centerY - 10);
          ctx.fillStyle = PALETTE.navy;
          ctx.font = "700 11px 'Inter', -apple-system, sans-serif";
          ctx.fillText('Biaya Token', centerX, centerY + 10);
          ctx.restore();
        }
      };

      chartInstances.doughnut = new global.Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: [
            'Luna Low (60% — FE/BE/Docs)',
            'Sol Medium (22% — Integrator/Triage)',
            'Astra High (18% — Lead/QA)'
          ],
          datasets: [
            {
              label: 'Simulasi Volume Tugas (%)',
              data: [60, 22, 18],
              backgroundColor: [PALETTE.mentari, PALETTE.cakrawala, PALETTE.nusantara],
              borderColor: PALETTE.neuBase,
              borderWidth: 4,
              hoverOffset: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          animation: {
            duration: 750,
            easing: 'easeOutQuart'
          },
          layout: {
            padding: {
              top: 6,
              right: 12,
              bottom: 6,
              left: 12
            }
          },
          plugins: {
            subtitle: {
              display: true,
              text: 'Simulasi Distribusi Tugas & Efisiensi Token (Illustrative)',
              color: PALETTE.nusantara,
              font: {
                family: "'Inter', -apple-system, sans-serif",
                size: 11,
                weight: '700'
              },
              padding: {
                bottom: 8
              }
            },
            legend: {
              position: 'bottom',
              align: 'center',
              labels: {
                color: PALETTE.navy,
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 11.5,
                  weight: '700'
                },
                padding: 12,
                boxWidth: 12,
                boxHeight: 12
              }
            },
            tooltip: {
              backgroundColor: PALETTE.navy,
              titleColor: PALETTE.white,
              bodyColor: PALETTE.surface,
              borderColor: PALETTE.cakrawala,
              borderWidth: 1,
              padding: 10
            }
          }
        },
        plugins: [centerTextPlugin]
      });
      return chartInstances.doughnut;
    } catch (err) {
      if (canvas.parentNode) {
        canvas.parentNode.innerHTML = fallbackHtml;
      }
      return null;
    }
  }

  /**
   * 3(b). Grouped Bar/Line chart (styled for BRI Light Neumorphism #E8EEF5)
   * Comparing Single-Session Sequential AI vs Kiro Crew Parallel Squad turnaround & context pollution
   */
  function renderParallelComparisonChart(targetIdOrEl) {
    var targetEl = resolveElement(targetIdOrEl || 'chart-parallel-speedup', [
      'chart-parallel-speedup',
      'parallel-speedup-chart',
      'chart-turnaround',
      'turnaround-chart',
      'bar-line-chart'
    ]);
    if (!targetEl) return null;

    var fallbackHtml = getBarLineFallbackSvg();
    var canvas = ensureCanvasOrFallback(targetEl, fallbackHtml, 'barline');
    if (!canvas) return targetEl;

    try {
      if (chartInstances.barLine && typeof chartInstances.barLine.destroy === 'function') {
        chartInstances.barLine.destroy();
      }

      chartInstances.barLine = new global.Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: [
            '1. Design & Contract',
            '2. FE + BE Coding',
            '3. Merge, QA & Fix',
            '4. Auto-Docs & PR'
          ],
          datasets: [
            {
              type: 'bar',
              label: 'Single-Session (Menit)',
              data: [4.0, 14.0, 9.5, 4.5],
              backgroundColor: PALETTE.mentari,
              borderColor: PALETTE.cakrawala,
              borderWidth: 1.5,
              borderRadius: 6,
              yAxisID: 'yMinutes',
              order: 2
            },
            {
              type: 'bar',
              label: 'Kiro Crew Paralel (Menit)',
              data: [1.0, 4.5, 2.5, 1.0],
              backgroundColor: PALETTE.nusantara,
              borderColor: PALETTE.nusantara,
              borderWidth: 1.5,
              borderRadius: 6,
              yAxisID: 'yMinutes',
              order: 2
            },
            {
              type: 'line',
              label: 'Single-Session Drift (%)',
              data: [22, 58, 84, 92],
              borderColor: PALETTE.navy,
              backgroundColor: PALETTE.navy,
              borderWidth: 2.5,
              borderDash: [6, 4],
              pointRadius: 4,
              pointBackgroundColor: PALETTE.navy,
              tension: 0.25,
              yAxisID: 'yPollution',
              order: 1
            },
            {
              type: 'line',
              label: 'Kiro Crew Isolated (%)',
              data: [12, 15, 14, 10],
              borderColor: PALETTE.cakrawala,
              backgroundColor: PALETTE.cakrawala,
              borderWidth: 2.5,
              pointRadius: 4,
              pointBackgroundColor: PALETTE.cakrawala,
              tension: 0.2,
              yAxisID: 'yPollution',
              order: 1
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: {
            duration: 750,
            easing: 'easeOutQuart'
          },
          interaction: {
            mode: 'index',
            intersect: false
          },
          layout: {
            padding: {
              top: 4,
              right: 8,
              bottom: 4,
              left: 8
            }
          },
          plugins: {
            subtitle: {
              display: true,
              text: 'Simulasi Turnaround & Context Pollution per Tahap (Illustrative)',
              color: PALETTE.nusantara,
              font: {
                family: "'Inter', -apple-system, sans-serif",
                size: 11,
                weight: '700'
              },
              padding: {
                bottom: 6
              }
            },
            legend: {
              position: 'bottom',
              align: 'center',
              labels: {
                color: PALETTE.navy,
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 11,
                  weight: '700'
                },
                boxWidth: 12,
                boxHeight: 12,
                padding: 10
              }
            },
            tooltip: {
              backgroundColor: PALETTE.navy,
              titleColor: PALETTE.white,
              bodyColor: PALETTE.surface,
              borderColor: PALETTE.cakrawala,
              borderWidth: 1
            }
          },
          scales: {
            x: {
              grid: {
                display: false
              },
              ticks: {
                color: PALETTE.navy,
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 11,
                  weight: '700'
                }
              }
            },
            yMinutes: {
              type: 'linear',
              position: 'left',
              min: 0,
              max: 16,
              title: {
                display: true,
                text: 'Durasi Tahap (Menit)',
                color: PALETTE.navy,
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 11,
                  weight: '700'
                }
              },
              grid: {
                color: PALETTE.neuShadow
              },
              ticks: {
                color: PALETTE.navy,
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 10.5,
                  weight: '600'
                }
              }
            },
            yPollution: {
              type: 'linear',
              position: 'right',
              min: 0,
              max: 100,
              title: {
                display: true,
                text: 'Context Pollution / Drift (%)',
                color: PALETTE.nusantara,
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 11,
                  weight: '700'
                }
              },
              grid: {
                drawOnChartArea: false
              },
              ticks: {
                color: PALETTE.nusantara,
                callback: function (value) {
                  return value + '%';
                },
                font: {
                  family: "'Inter', -apple-system, sans-serif",
                  size: 10.5,
                  weight: '700'
                }
              }
            }
          }
        }
      });
      return chartInstances.barLine;
    } catch (err) {
      if (canvas.parentNode) {
        canvas.parentNode.innerHTML = fallbackHtml;
      }
      return null;
    }
  }

  /**
   * 3. initCharts(options)
   * Initializes both Chart.js v4 charts with automatic offline SVG fallback.
   */
  function initCharts(options) {
    var opts = options || chartInstances.lastOptions || {};
    chartInstances.lastOptions = opts;
    var doughnutResult = renderModelTieringChart(opts.doughnutId || 'chart-model-tiering');
    var barLineResult = renderParallelComparisonChart(opts.barLineId || 'chart-parallel-speedup');
    return {
      doughnut: doughnutResult,
      barLine: barLineResult
    };
  }

  /**
   * 4. replayCharts(options)
   * Safely re-triggers Chart.js entrance animations (or initializes if needed)
   * when Slide 12 becomes active without throwing errors if called repeatedly.
   */
  function replayCharts(options) {
    try {
      if (!chartInstances.doughnut && !chartInstances.barLine) {
        return initCharts(options);
      }
      if (chartInstances.doughnut && typeof chartInstances.doughnut.reset === 'function') {
        chartInstances.doughnut.resize();
        chartInstances.doughnut.reset();
        chartInstances.doughnut.update();
      }
      if (chartInstances.barLine && typeof chartInstances.barLine.reset === 'function') {
        chartInstances.barLine.resize();
        chartInstances.barLine.reset();
        chartInstances.barLine.update();
      }
      return {
        doughnut: chartInstances.doughnut,
        barLine: chartInstances.barLine
      };
    } catch (e) {
      return initCharts(options);
    }
  }

  global.KiroVisuals = {
    renderFrontDeskDiagram: renderFrontDeskDiagram,
    renderPipelineDiagram: renderPipelineDiagram,
    initCharts: initCharts,
    replayCharts: replayCharts,
    selectPipelineStep: selectPipelineStep,
    renderModelTieringChart: renderModelTieringChart,
    renderParallelComparisonChart: renderParallelComparisonChart,
    PALETTE: PALETTE,
    PIPELINE_STEPS: PIPELINE_STEPS
  };
})(typeof window !== 'undefined' ? window : this);
