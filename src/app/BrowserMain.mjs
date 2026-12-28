import { REGION_NAMES } from '../data/WorldCard.mjs';
import { escapeHtml, RegionView } from '../ui/RegionView.mjs';
import { ThemeCatalog } from '../ui/ThemeCatalog.mjs';
import { WORLD_PRESETS } from './Presets.mjs';
import { SessionActionTag, StudioSession } from './StudioSession.mjs';

function injectCardStylesheet() {
  if (document.getElementById('peachland-card-styles')) {
    return;
  }
  const styleEl = document.createElement('style');
  styleEl.id = 'peachland-card-styles';
  styleEl.textContent = ThemeCatalog.buildCardStylesheet();
  document.head.appendChild(styleEl);
}

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const presetParam = params.get('preset');
  const preset =
    WORLD_PRESETS.find((item) => item.id === presetParam) ?? WORLD_PRESETS[0];
  const theme = params.get('theme') ?? preset.recommendedTheme;
  const mode = params.get('mode') === 'card' ? 'card' : 'studio';
  const viewport = params.get('viewport') ?? 'mobile-390x844';
  return { preset, theme, mode, viewport };
}

function boot() {
  injectCardStylesheet();

  const { preset: initialPreset, theme: initialTheme, mode, viewport } = getInitialParams();
  let activePreset = initialPreset;

  if (mode === 'card') {
    document.body.setAttribute('data-display-mode', 'card-only');
  }

  const created = StudioSession.fromRawWorld(
    activePreset.worldJson,
    initialTheme,
    viewport,
    activePreset.id,
  );
  if (!created.ok) {
    throw new Error(`Failed to initialize StudioSession: ${JSON.stringify(created.error)}`);
  }
  const session = created.value;

  const dom = {
    cardMount: document.getElementById('card-stage-mount'),
    stageFrame: document.getElementById('preview-device-frame'),
    presetSelect: document.getElementById('preset-select'),
    themeButtonsWrap: document.getElementById('theme-buttons'),
    viewportMobileBtn: document.getElementById('viewport-mobile-btn'),
    viewportDesktopBtn: document.getElementById('viewport-desktop-btn'),
    undoBtn: document.getElementById('undo-btn'),
    redoBtn: document.getElementById('redo-btn'),
    historyMeta: document.getElementById('history-step-meta'),
    historyList: document.getElementById('history-trail'),
    directiveForm: document.getElementById('directive-form'),
    directiveInput: document.getElementById('directive-input'),
    quickChips: document.getElementById('quick-directive-chips'),
    runEightBtn: document.getElementById('run-eight-proof-btn'),
    stressOverflowBtn: document.getElementById('stress-overflow-btn'),
    auditBody: document.getElementById('region-audit-tbody'),
    proofBanner: document.getElementById('immutability-proof-banner'),
    statusLine: document.getElementById('status-feedback'),
    jsonTextarea: document.getElementById('world-json-editor'),
    applyJsonBtn: document.getElementById('apply-world-json-btn'),
  };

  // Populate preset options
  dom.presetSelect.innerHTML = WORLD_PRESETS.map(
    (item) =>
      `<option value="${escapeHtml(item.id)}"${
        item.id === activePreset.id ? ' selected' : ''
      }>${escapeHtml(item.label)}</option>`,
  ).join('');

  // Populate theme buttons
  dom.themeButtonsWrap.innerHTML = ThemeCatalog.listSpecs()
    .map(
      (spec) => `<button type="button" class="st-theme-btn" data-theme-target="${escapeHtml(spec.id)}">
        <span class="st-theme-btn-title">${escapeHtml(spec.title)}</span>
        <span class="st-theme-btn-sub">${escapeHtml(spec.eraTag)}</span>
      </button>`,
    )
    .join('');

  function renderQuickChips() {
    dom.quickChips.innerHTML = activePreset.guidedEightEdits
      .slice(0, 4)
      .map(
        (cmd, idx) =>
          `<button type="button" class="st-chip-btn" data-directive="${escapeHtml(
            cmd,
          )}">Turn ${idx + 1}: ${escapeHtml(cmd.slice(0, 38))}${
            cmd.length > 38 ? '…' : ''
          }</button>`,
      )
      .join('');
  }

  function mountFullCard() {
    dom.cardMount.innerHTML = RegionView.renderFullCard(
      session.getCard(),
      session.getThemeId(),
    );
  }

  // Surgical single-region DOM replacement: all 5 untouched <section data-region="...">
  // DOM elements remain the exact same live browser nodes!
  function patchSingleDomRegion(regionName) {
    const cardEl = dom.cardMount.querySelector('.pl-card');
    if (!cardEl) {
      mountFullCard();
      return;
    }
    for (const prev of cardEl.querySelectorAll('.pl-region[data-just-patched="true"]')) {
      prev.removeAttribute('data-just-patched');
    }
    const regionSection = cardEl.querySelector(`.pl-region[data-region="${regionName}"]`);
    if (!regionSection) {
      mountFullCard();
      return;
    }
    regionSection.innerHTML = RegionView.renderRegionInner(
      session.getCard(),
      regionName,
      session.getThemeId(),
    );
    regionSection.setAttribute('data-just-patched', 'true');
  }

  function syncWorkbenchChrome(isRejected = false) {
    const currentTheme = session.getThemeId().get();
    const currentViewport = session.getViewportMode().get();
    const timeline = session.getTimeline();
    const frames = timeline.getFrames();
    const cursor = timeline.getCursor();
    const canUndo = session.getUndoJudgement();
    const canRedo = session.getRedoJudgement();

    dom.stageFrame.setAttribute('data-viewport-mode', currentViewport);
    dom.viewportMobileBtn.setAttribute(
      'aria-pressed',
      String(currentViewport === 'mobile-390x844'),
    );
    dom.viewportDesktopBtn.setAttribute(
      'aria-pressed',
      String(currentViewport === 'desktop-studio'),
    );

    for (const btn of dom.themeButtonsWrap.querySelectorAll('[data-theme-target]')) {
      const target = btn.getAttribute('data-theme-target');
      btn.setAttribute('aria-pressed', String(target === currentTheme));
    }

    dom.undoBtn.disabled = !canUndo;
    dom.undoBtn.title = canUndo ? `Undo: ${canUndo.targetSummary}` : 'At initial baseline';
    dom.redoBtn.disabled = !canRedo;
    dom.redoBtn.title = canRedo ? `Redo: ${canRedo.targetSummary}` : 'At latest step';
    dom.historyMeta.textContent = `Step ${cursor} / ${frames.length - 1}`;

    dom.historyList.innerHTML = frames
      .map((frame, index) => {
        const stateAttr =
          index === cursor ? 'current' : index < cursor ? 'past' : 'future';
        const regionBadge = frame.touchedRegion
          ? `<span class="st-trail-region">[${escapeHtml(frame.touchedRegion)}]</span>`
          : '<span class="st-trail-region">[root]</span>';
        return `<li class="st-trail-item" data-step-state="${stateAttr}">
          <span class="st-trail-num">#${frame.stepIndex}</span>
          ${regionBadge}
          <span class="st-trail-summary">${escapeHtml(frame.summary)}</span>
        </li>`;
      })
      .reverse()
      .join('');

    const auditRows = session.getRegionAuditRows();
    dom.auditBody.innerHTML = auditRows
      .map((row) => {
        const statusText = row.sameRefAsOrigin ? 'UNCHANGED (===)' : 'PATCHED';
        const statusClass = row.sameRefAsOrigin ? 'st-badge-intact' : 'st-badge-patched';
        return `<tr data-audit-region="${escapeHtml(row.regionName)}" data-just-touched="${row.justTouched}">
          <td class="st-mono"><strong>${escapeHtml(row.regionName)}</strong></td>
          <td class="st-mono" title="${escapeHtml(row.digest)}">${escapeHtml(
            row.digest.slice(0, 12),
          )}…</td>
          <td><span class="${statusClass}">${statusText}</span></td>
          <td class="st-mono">${row.domPatchCount}</td>
        </tr>`;
      })
      .join('');

    dom.statusLine.textContent = session.getLastStatusMessage();
    dom.statusLine.setAttribute('data-status-tone', isRejected ? 'error' : 'ok');

    if (!isRejected) {
      dom.jsonTextarea.value = JSON.stringify(session.getCard().toPlainObject(), null, 2);
    }
  }

  function reactToOutcome(outcome) {
    switch (outcome.tag) {
      case SessionActionTag.FullMount:
      case SessionActionTag.ThemeChanged:
        mountFullCard();
        syncWorkbenchChrome(false);
        break;
      case SessionActionTag.RegionPatched:
        patchSingleDomRegion(outcome.touchedRegion);
        syncWorkbenchChrome(false);
        break;
      case SessionActionTag.ViewportChanged:
      case SessionActionTag.NoOp:
        syncWorkbenchChrome(false);
        break;
      case SessionActionTag.Rejected:
        syncWorkbenchChrome(true);
        break;
      default:
        throw new Error(`Unhandled SessionActionTag: ${String(outcome.tag)}`);
    }
  }

  // Event bindings at browser boundary
  dom.presetSelect.addEventListener('change', () => {
    const chosen = WORLD_PRESETS.find((item) => item.id === dom.presetSelect.value);
    if (!chosen) return;
    activePreset = chosen;
    renderQuickChips();
    dom.proofBanner.hidden = true;
    const outcome = session.loadWorldJson(
      JSON.stringify(chosen.worldJson),
      chosen.id,
      chosen.recommendedTheme,
    );
    reactToOutcome(outcome);
  });

  dom.themeButtonsWrap.addEventListener('click', (event) => {
    const target = event.target.closest('[data-theme-target]');
    if (!target) return;
    reactToOutcome(session.switchTheme(target.getAttribute('data-theme-target')));
  });

  dom.viewportMobileBtn.addEventListener('click', () => {
    reactToOutcome(session.switchViewport('mobile-390x844'));
  });

  dom.viewportDesktopBtn.addEventListener('click', () => {
    reactToOutcome(session.switchViewport('desktop-studio'));
  });

  dom.undoBtn.addEventListener('click', () => {
    reactToOutcome(session.undo());
  });

  dom.redoBtn.addEventListener('click', () => {
    reactToOutcome(session.redo());
  });

  dom.directiveForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = dom.directiveInput.value.trim();
    if (!text) return;
    const outcome = session.executeDirective(text);
    reactToOutcome(outcome);
    if (outcome.tag === SessionActionTag.RegionPatched) {
      dom.directiveInput.value = '';
    }
  });

  dom.quickChips.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-directive]');
    if (!btn) return;
    const directive = btn.getAttribute('data-directive');
    dom.directiveInput.value = directive;
    reactToOutcome(session.executeDirective(directive));
  });

  // Clicking an interactive choice button inside the rendered RPG card previews editing or selecting it
  dom.cardMount.addEventListener('click', (event) => {
    const choiceBtn = event.target.closest('[data-choice-action]');
    if (!choiceBtn) return;
    const slotId = choiceBtn.getAttribute('data-choice-action');
    dom.directiveInput.value = `@choice ${slotId} riskTag="SELECTED"`;
    dom.statusLine.textContent = `Prepared localized patch directive for choices[${slotId}] — click Apply Patch to commit`;
  });

  // 1-Click 8-Consecutive-Edits Live Immutability & DOM Identity Verification
  dom.runEightBtn.addEventListener('click', () => {
    session.loadWorldJson(
      JSON.stringify(activePreset.worldJson),
      activePreset.id,
      session.getThemeId().get(),
    );
    mountFullCard();

    const baselineNodes = {};
    const baselineHtml = {};
    for (const regionName of REGION_NAMES) {
      const el = dom.cardMount.querySelector(`.pl-region[data-region="${regionName}"]`);
      baselineNodes[regionName] = el;
      baselineHtml[regionName] = el.innerHTML;
    }

    let appliedTurns = 0;
    for (const directive of activePreset.guidedEightEdits) {
      const out = session.executeDirective(directive);
      if (out.tag === SessionActionTag.RegionPatched) {
        patchSingleDomRegion(out.touchedRegion);
        appliedTurns += 1;
      }
    }

    syncWorkbenchChrome(false);

    const untouched = session
      .getRegionAuditRows()
      .filter((row) => {
        const liveNode = dom.cardMount.querySelector(
          `.pl-region[data-region="${row.regionName}"]`,
        );
        return (
          row.sameRefAsOrigin &&
          row.digestUnchangedFromOrigin &&
          row.domPatchCount === 0 &&
          liveNode === baselineNodes[row.regionName] &&
          liveNode.innerHTML === baselineHtml[row.regionName]
        );
      })
      .map((row) => row.regionName);

    dom.proofBanner.hidden = false;
    dom.proofBanner.textContent = `VERIFIED ${appliedTurns} CONSECUTIVE LOCAL EDITS: Untouched regions [${untouched.join(
      ', ',
    )}] kept 100% identical IR references (===), digests, DOM nodes, and innerHTML (0 mutations).`;
  });

  // 1-Click Extreme Status Bar Overflow Stress Test
  dom.stressOverflowBtn.addEventListener('click', () => {
    const firstMeter = session.getCard().meters.items[0];
    const secondMeter = session.getCard().meters.items[1] ?? firstMeter;
    const thirdMeter = session.getCard().meters.items[2] ?? firstMeter;

    const stressDirectives = [
      {
        kind: 'patch-meter',
        slotId: firstMeter.id.get(),
        label:
          '九转玄冥太阴真气逆冲侵蚀度 · Ultra-Long Unbroken_Telemetry_Status_Variable_Label_Overflow_Containment_Check_390x844',
        current: 9876543210,
        max: 9999999999,
      },
      {
        kind: 'patch-meter',
        slotId: secondMeter.id.get(),
        current: 285,
        max: 100,
      },
      {
        kind: 'patch-meter',
        slotId: thirdMeter.id.get(),
        current: -420,
        max: 100,
      },
    ];

    for (const cmdObj of stressDirectives) {
      const outcome = session.executeDirective(JSON.stringify(cmdObj));
      if (outcome.tag === SessionActionTag.RegionPatched) {
        patchSingleDomRegion(outcome.touchedRegion);
      }
    }
    syncWorkbenchChrome(false);
  });

  dom.applyJsonBtn.addEventListener('click', () => {
    dom.proofBanner.hidden = true;
    reactToOutcome(session.loadWorldJson(dom.jsonTextarea.value, 'custom-editor-json'));
  });

  renderQuickChips();
  mountFullCard();
  syncWorkbenchChrome(false);
}

boot();
