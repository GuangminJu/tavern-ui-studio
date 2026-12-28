import { REGION_NAMES } from '../data/WorldCard.mjs';
import { escapeHtml, RegionView } from '../ui/RegionView.mjs';
import { ThemeCatalog } from '../ui/ThemeCatalog.mjs';
import { UNSEEN_WORLD_SAMPLES, WORLD_PRESETS } from './Presets.mjs';
import { SessionActionTag, StudioSession } from './StudioSession.mjs';

const BILINGUAL_NL_CHIPS = Object.freeze([
  '把状态栏改成双列紧凑布局，对话置顶',
  '把第一个状态栏降到 32，标为危险',
  'Rewrite dialogue to: "Hold still—that signal is coming from inside the sealed vault."',
  '把第二个选项改成「切断主电源潜入通风井」，风险设为「极危」',
  'Restore classic stack layout with comfortable spacing and 1-column meters',
]);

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
    unseenSampleChips: document.getElementById('unseen-sample-chips'),
    synthesizeBtn: document.getElementById('synthesize-world-btn'),
    heritageResetBtn: document.getElementById('restore-heritage-themes-btn'),
    synthesisBanner: document.getElementById('synthesis-report-banner'),
    themeButtonsWrap: document.getElementById('theme-buttons'),
    layoutArrangementSelect: document.getElementById('layout-arrangement-select'),
    layoutDensitySelect: document.getElementById('layout-density-select'),
    layoutMeterColsBtn: document.getElementById('layout-meter-cols-btn'),
    layoutChoiceModeBtn: document.getElementById('layout-choice-mode-btn'),
    viewportMobileBtn: document.getElementById('viewport-mobile-btn'),
    viewportDesktopBtn: document.getElementById('viewport-desktop-btn'),
    undoBtn: document.getElementById('undo-btn'),
    redoBtn: document.getElementById('redo-btn'),
    historyMeta: document.getElementById('history-step-meta'),
    historyList: document.getElementById('history-trail'),
    directiveForm: document.getElementById('directive-form'),
    directiveInput: document.getElementById('directive-input'),
    nlChips: document.getElementById('quick-directive-chips'),
    transcriptList: document.getElementById('conversation-transcript'),
    runEightBtn: document.getElementById('run-eight-proof-btn'),
    stressOverflowBtn: document.getElementById('stress-overflow-btn'),
    auditBody: document.getElementById('region-audit-tbody'),
    proofBanner: document.getElementById('immutability-proof-banner'),
    statusLine: document.getElementById('status-feedback'),
    jsonTextarea: document.getElementById('world-json-editor'),
    applyJsonBtn: document.getElementById('apply-world-json-btn'),
    byokEndpoint: document.getElementById('byok-endpoint-input'),
    byokModel: document.getElementById('byok-model-input'),
    byokKey: document.getElementById('byok-key-input'),
    byokArmBtn: document.getElementById('byok-arm-btn'),
    byokClearBtn: document.getElementById('byok-clear-btn'),
    byokBadge: document.getElementById('byok-status-badge'),
  };

  // Populate heritage presets
  dom.presetSelect.innerHTML = WORLD_PRESETS.map(
    (item) =>
      `<option value="${escapeHtml(item.id)}"${
        item.id === activePreset.id ? ' selected' : ''
      }>${escapeHtml(item.label)}</option>`,
  ).join('');

  // Populate unseen raw SillyTavern / World-JSON paste chips
  dom.unseenSampleChips.innerHTML = UNSEEN_WORLD_SAMPLES.map(
    (sample) =>
      `<button type="button" class="st-chip-btn" data-unseen-id="${escapeHtml(
        sample.id,
      )}">Paste &amp; Synthesize: ${escapeHtml(sample.label)}</button>`,
  ).join('');

  function renderThemeButtons() {
    const activeCode = session.getThemeSpec().getCode();
    dom.themeButtonsWrap.innerHTML = session
      .getAvailableThemes()
      .map((spec, idx) => {
        const p = spec.palette;
        const swatches = [
          p.surface.get(),
          p.inkStrong.get(),
          p.accentPrimary.get(),
          p.fillVital.get(),
        ]
          .map(
            (hex) =>
              `<span class="st-swatch" style="background:${escapeHtml(hex)}" title="${escapeHtml(
                hex,
              )}"></span>`,
          )
          .join('');

        return `<button type="button" class="st-theme-btn" data-theme-target="${escapeHtml(
          spec.getCode(),
        )}" aria-pressed="${String(spec.getCode() === activeCode)}">
          <div class="st-theme-btn-top">
            <span class="st-theme-dir-num">DIR 0${idx + 1}</span>
            <span class="st-swatches">${swatches}</span>
          </div>
          <span class="st-theme-btn-title">${escapeHtml(spec.title.get())}</span>
          <span class="st-theme-btn-sub">${escapeHtml(spec.eraTag.get())} · ${escapeHtml(
            spec.defaultLayout.arrangement,
          )}</span>
        </button>`;
      })
      .join('');
  }

  function renderQuickChips() {
    dom.nlChips.innerHTML = BILINGUAL_NL_CHIPS.map(
      (promptText) =>
        `<button type="button" class="st-chip-btn" data-directive="${escapeHtml(
          promptText,
        )}">${escapeHtml(promptText)}</button>`,
    ).join('');
  }

  function mountFullCard() {
    dom.cardMount.innerHTML = RegionView.renderFullCard(
      session.getCard(),
      session.getThemeSpec(),
      session.getLayoutSpec(),
    );
  }

  // Zero-DOM-swap container layout update: all 6 <section class="pl-region"> nodes remain ===!
  function syncCardLayoutAttributesOnly() {
    const cardEl = dom.cardMount.querySelector('.pl-card');
    if (!cardEl) {
      mountFullCard();
      return;
    }
    const layout = session.getLayoutSpec();
    cardEl.setAttribute('data-arrangement', layout.arrangement);
    cardEl.setAttribute('data-density', layout.density);
    cardEl.setAttribute('data-meter-cols', String(layout.meterColumns));
    cardEl.setAttribute('data-choice-layout', layout.choiceLayout);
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
      session.getThemeSpec(),
    );
    regionSection.setAttribute('data-just-patched', 'true');
  }

  function syncWorkbenchChrome(isRejected = false, preserveJsonEditor = false) {
    const currentViewport = session.getViewportMode().get();
    const layout = session.getLayoutSpec();
    const timeline = session.getTimeline();
    const frames = timeline.getFrames();
    const cursor = timeline.getCursor();
    const canUndo = session.getUndoJudgement();
    const canRedo = session.getRedoJudgement();

    renderThemeButtons();

    const report = session.getSynthesisReport();
    if (report) {
      dom.synthesisBanner.hidden = false;
      dom.synthesisBanner.textContent = `[${report.source.toUpperCase()}] Detected "${
        report.familyLabel
      }" for "${report.worldTitle}" · Generated ${
        report.themeCount
      } bespoke non-slop themes & layouts.`;
    } else {
      dom.synthesisBanner.hidden = true;
    }

    dom.layoutArrangementSelect.value = layout.arrangement;
    dom.layoutDensitySelect.value = layout.density;
    dom.layoutMeterColsBtn.textContent = `Meters: ${layout.meterColumns}-Col`;
    dom.layoutChoiceModeBtn.textContent =
      layout.choiceLayout === 'compact-grid' ? 'Choices: 2-Col Grid' : 'Choices: Stacked';

    dom.stageFrame.setAttribute('data-viewport-mode', currentViewport);
    dom.viewportMobileBtn.setAttribute(
      'aria-pressed',
      String(currentViewport === 'mobile-390x844'),
    );
    dom.viewportDesktopBtn.setAttribute(
      'aria-pressed',
      String(currentViewport === 'desktop-studio'),
    );

    dom.undoBtn.disabled = !canUndo;
    dom.undoBtn.title = canUndo ? `Undo: ${canUndo.targetSummary}` : 'At initial baseline';
    dom.redoBtn.disabled = !canRedo;
    dom.redoBtn.title = canRedo ? `Redo: ${canRedo.targetSummary}` : 'At latest step';
    dom.historyMeta.textContent = `Step ${cursor} / ${frames.length - 1}`;

    dom.historyList.innerHTML = frames
      .map((frame, index) => {
        const stateAttr =
          index === cursor ? 'current' : index < cursor ? 'past' : 'future';
        const tagText = frame.touchedRegion ?? frame.targetKey ?? 'root';
        return `<li class="st-trail-item" data-step-state="${stateAttr}">
          <span class="st-trail-num">#${frame.stepIndex}</span>
          <span class="st-trail-region">[${escapeHtml(tagText)}]</span>
          <span class="st-trail-summary">${escapeHtml(frame.summary)}</span>
        </li>`;
      })
      .reverse()
      .join('');

    const chatLog = session.getConversationLog();
    dom.transcriptList.innerHTML =
      chatLog.length === 0
        ? '<li class="st-chat-empty">Enter any Chinese or English instruction above (layout shift, theme switch, or single-region edit).</li>'
        : chatLog
            .slice(-6)
            .map(
              (turn) => `<li class="st-chat-turn">
                <div class="st-chat-user"><strong>Turn ${turn.turnNumber} (${escapeHtml(
                  turn.engine,
                )}):</strong> ${escapeHtml(turn.userPrompt)}</div>
                <div class="st-chat-agent">${turn.badges
                  .map((b) => `<span class="st-chat-badge">${escapeHtml(b)}</span>`)
                  .join(' ')} <span>${escapeHtml(turn.reply)}</span></div>
              </li>`,
            )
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

    dom.byokBadge.textContent = session.getByokStatusLabel();
    dom.byokClearBtn.disabled = !session.hasByokArmed();

    dom.statusLine.textContent = session.getLastStatusMessage();
    dom.statusLine.setAttribute('data-status-tone', isRejected ? 'error' : 'ok');

    if (!isRejected && !preserveJsonEditor) {
      dom.jsonTextarea.value = JSON.stringify(session.getCard().toPlainObject(), null, 2);
    }
  }

  function reactToOutcome(outcome, preserveJsonEditor = false) {
    switch (outcome.tag) {
      case SessionActionTag.FullMount:
      case SessionActionTag.ThemeChanged:
        mountFullCard();
        syncWorkbenchChrome(false, preserveJsonEditor);
        break;
      case SessionActionTag.LayoutChanged:
        syncCardLayoutAttributesOnly();
        syncWorkbenchChrome(false, preserveJsonEditor);
        break;
      case SessionActionTag.RegionPatched:
        syncCardLayoutAttributesOnly();
        patchSingleDomRegion(outcome.touchedRegion);
        syncWorkbenchChrome(false, preserveJsonEditor);
        break;
      case SessionActionTag.ViewportChanged:
      case SessionActionTag.NoOp:
        syncWorkbenchChrome(false, preserveJsonEditor);
        break;
      case SessionActionTag.Rejected:
        syncWorkbenchChrome(true, true);
        break;
      default:
        throw new Error(`Unhandled SessionActionTag: ${String(outcome.tag)}`);
    }
  }

  // Preset selection
  dom.presetSelect.addEventListener('change', () => {
    const chosen = WORLD_PRESETS.find((item) => item.id === dom.presetSelect.value);
    if (!chosen) return;
    activePreset = chosen;
    dom.proofBanner.hidden = true;
    session.restoreHeritageThemes();
    const outcome = session.loadWorldJson(
      JSON.stringify(chosen.worldJson),
      chosen.id,
      chosen.recommendedTheme,
    );
    reactToOutcome(outcome);
  });

  // Unseen World-JSON paste & 3-direction synthesis chips
  dom.unseenSampleChips.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-unseen-id]');
    if (!btn) return;
    const sample = UNSEEN_WORLD_SAMPLES.find(
      (item) => item.id === btn.getAttribute('data-unseen-id'),
    );
    if (!sample) return;
    const rawText = JSON.stringify(sample.rawJson, null, 2);
    dom.jsonTextarea.value = rawText;
    dom.proofBanner.hidden = true;
    const outcome = await session.synthesizeViaByokIfArmed(rawText);
    reactToOutcome(outcome, true);
  });

  dom.synthesizeBtn.addEventListener('click', async () => {
    dom.proofBanner.hidden = true;
    const outcome = await session.synthesizeViaByokIfArmed(dom.jsonTextarea.value);
    reactToOutcome(outcome, true);
  });

  dom.heritageResetBtn.addEventListener('click', () => {
    reactToOutcome(session.restoreHeritageThemes());
  });

  dom.applyJsonBtn.addEventListener('click', () => {
    dom.proofBanner.hidden = true;
    reactToOutcome(session.loadWorldJson(dom.jsonTextarea.value, 'custom-editor-json'));
  });

  // Theme selection (adopts theme's default layout when user picks a synthesized direction)
  dom.themeButtonsWrap.addEventListener('click', (event) => {
    const target = event.target.closest('[data-theme-target]');
    if (!target) return;
    const code = target.getAttribute('data-theme-target');
    const adoptLayout = Boolean(session.getSynthesisReport());
    reactToOutcome(session.switchTheme(code, adoptLayout));
  });

  // Layout controls (zero DOM region swaps, undoable on timeline)
  dom.layoutArrangementSelect.addEventListener('change', () => {
    reactToOutcome(session.updateLayout({ arrangement: dom.layoutArrangementSelect.value }));
  });

  dom.layoutDensitySelect.addEventListener('change', () => {
    reactToOutcome(session.updateLayout({ density: dom.layoutDensitySelect.value }));
  });

  dom.layoutMeterColsBtn.addEventListener('click', () => {
    const nextCols = session.getLayoutSpec().meterColumns === 1 ? 2 : 1;
    reactToOutcome(session.updateLayout({ meterColumns: nextCols }));
  });

  dom.layoutChoiceModeBtn.addEventListener('click', () => {
    const nextMode =
      session.getLayoutSpec().choiceLayout === 'stacked-ledger'
        ? 'compact-grid'
        : 'stacked-ledger';
    reactToOutcome(session.updateLayout({ choiceLayout: nextMode }));
  });

  // Memory-only BYOK controls
  dom.byokArmBtn.addEventListener('click', () => {
    const outcome = session.armByokInMemory({
      endpointUrl: dom.byokEndpoint.value,
      apiKey: dom.byokKey.value,
      model: dom.byokModel.value,
    });
    // Immediately scrub raw key from DOM input field after arming in private ApiSecret memory
    if (outcome.tag !== SessionActionTag.Rejected) {
      dom.byokKey.value = '';
    }
    reactToOutcome(outcome, true);
  });

  dom.byokClearBtn.addEventListener('click', () => {
    dom.byokKey.value = '';
    reactToOutcome(session.clearByokFromMemory(), true);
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

  // Multi-turn NL conversation & directive submit
  dom.directiveForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = dom.directiveInput.value.trim();
    if (!text) return;
    const outcome = await session.executeConversationTurnAsync(text);
    reactToOutcome(outcome);
    if (outcome.tag !== SessionActionTag.Rejected) {
      dom.directiveInput.value = '';
    }
  });

  dom.nlChips.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-directive]');
    if (!btn) return;
    const promptText = btn.getAttribute('data-directive');
    dom.directiveInput.value = promptText;
    const outcome = await session.executeConversationTurnAsync(promptText);
    reactToOutcome(outcome);
  });

  dom.cardMount.addEventListener('click', (event) => {
    const choiceBtn = event.target.closest('[data-choice-action]');
    if (!choiceBtn) return;
    const slotId = choiceBtn.getAttribute('data-choice-action');
    dom.directiveInput.value = `@choice ${slotId} riskTag="SELECTED"`;
    dom.statusLine.textContent = `Prepared localized patch for choices[${slotId}] — click Send Turn to commit`;
  });

  // 1-Click 8-Consecutive-Edits Live Immutability & DOM Identity Verification
  dom.runEightBtn.addEventListener('click', () => {
    session.loadWorldJson(
      JSON.stringify(activePreset.worldJson),
      activePreset.id,
      session.getThemeSpec().getCode(),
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

  renderQuickChips();
  mountFullCard();
  syncWorkbenchChrome(false);
}

boot();
