import { ApiSecret, EndpointUrl } from '../data/ApiSecret.mjs';
import { LayoutSpec } from '../data/LayoutSpec.mjs';
import { fail, ok, ShortLabel } from '../data/TextValue.mjs';
import { WorldCard } from '../data/WorldCard.mjs';
import { CommandReader } from './CommandReader.mjs';
import { ThemeSpecReader } from './ThemeSpecReader.mjs';

export const ByokError = Object.freeze({
  InvalidConfig: 'InvalidConfig',
  NetworkFailure: 'NetworkFailure',
  HttpStatusError: 'HttpStatusError',
  EmptyCompletionContent: 'EmptyCompletionContent',
  MalformedAssistantJson: 'MalformedAssistantJson',
  BoundaryValidationFailed: 'BoundaryValidationFailed',
});

function byokFail(code, detail) {
  return fail(Object.freeze({ code, detail }));
}

function stripMarkdownFence(rawText) {
  return String(rawText)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
}

const SYNTHESIS_SYSTEM_PROMPT = `You are a high-craft game UI art director for Tavern-AI RPG cards.
Return STRICT JSON ONLY with shape {"themes":[ThemeSpec,ThemeSpec,ThemeSpec]} containing exactly 3 distinct, non-AI-slop art directions tailored to the provided World-JSON.
FORBIDDEN: dark slate (#0f172a) paired with neon purple/indigo (#8b5cf6, #6366f1, #a855f7). Text contrast between inkStrong and surface/dialogueBg MUST be >= 4.5:1.
Allowed enums:
- fontProfile: "editorial-serif" | "songti-scroll" | "industrial-mono" | "humanist-sans" | "crt-phosphor" | "typewriter-casefile"
- crestMotif: "wax-seal" | "cinnabar-chop" | "telemetry-plate" | "phosphor-reticle" | "editorial-monogram" | "occult-astrolabe"
- choiceNumeral: "roman" | "chinese" | "bracket-digits" | "editorial-dash" | "hex-bus"
- surfacePattern: "vellum-grain" | "xuan-laid-lines" | "technical-grid" | "linen-weave" | "crt-scanlines" | "clean-matte"
- trackStyle: "copperplate-hatch" | "ink-stroke" | "segmented-ticks" | "hairline-bar"
- defaultLayout: { "arrangement": "chronicle-stack"|"dialogue-first"|"split-hud"|"tactical-grid", "density": "compact"|"comfortable"|"airy", "meterColumns": 1|2, "choiceLayout": "stacked-ledger"|"compact-grid" } (use at least 2 distinct arrangements across the 3 themes)
- palette (all #RRGGBB): surface, plateBg, dialogueBg, inkStrong, ink, inkMuted, rule, ruleStrong, accentPrimary, accentAlert, fillVital, fillSpirit, fillHazard, badgeBg, badgeFg
- sectionLabels: { "meters": string, "inventory": string }
- id (slug), title, subtitle, eraTag.`;

const TURN_SYSTEM_PROMPT = `You are a surgical partial-patch Tavern UI agent. Return STRICT JSON ONLY:
{
  "explanation": "short 1-sentence summary",
  "themeId": null | "existing-theme-id",
  "layoutPatch": null | { "arrangement"?: "chronicle-stack"|"dialogue-first"|"split-hud"|"tactical-grid", "density"?: "compact"|"comfortable"|"airy", "meterColumns"?: 1|2, "choiceLayout"?: "stacked-ledger"|"compact-grid" },
  "regionPatch": null | (
    { "kind": "patch-chronicle-field", "field": "worldTitle"|"chapterCode"|"location"|"timestamp"|"weatherOrMood", "value": string } |
    { "kind": "patch-actor-field", "field": "name"|"epithet"|"allegiance"|"monogram"|"disposition", "value": string } |
    { "kind": "patch-dialogue-field", "field": "speaker"|"stageDirection"|"utterance"|"innerMonologue", "value": string } |
    { "kind": "patch-meter", "slotId": string, "label"?: string, "current"?: number, "max"?: number, "unit"?: string, "tone"?: "vital"|"spirit"|"hazard"|"neutral" } |
    { "kind": "patch-inventory", "slotId": string, "name"?: string, "detail"?: string, "quantity"?: integer } |
    { "kind": "patch-choice", "slotId": string, "label"?: string, "cue"?: string, "riskTag"?: string }
  )
}
Never regenerate the whole World-JSON; emit only the requested layoutPatch, themeId, and/or single localized regionPatch.`;

export class ByokConfig {
  constructor(endpoint, secret, model) {
    if (!(endpoint instanceof EndpointUrl)) throw new TypeError('Expected EndpointUrl');
    if (!(secret instanceof ApiSecret)) throw new TypeError('Expected ApiSecret');
    if (!(model instanceof ShortLabel)) throw new TypeError('Expected ShortLabel model');
    this.endpoint = endpoint;
    this.secret = secret;
    this.model = model;
    Object.freeze(this);
  }

  static parse({ endpointUrl, apiKey, model }) {
    const ep = EndpointUrl.parse(endpointUrl);
    if (!ep.ok) return byokFail(ByokError.InvalidConfig, ep.error);

    const sec = ApiSecret.parse(apiKey);
    if (!sec.ok) return byokFail(ByokError.InvalidConfig, sec.error);

    const mdl = ShortLabel.parse(model);
    if (!mdl.ok) return byokFail(ByokError.InvalidConfig, `Model:${mdl.error}`);

    return ok(new ByokConfig(ep.value, sec.value, mdl.value));
  }
}

export class ByokClient {
  constructor() {
    throw new TypeError('ByokClient is a stateless boundary gateway');
  }

  static async #callChatCompletion(config, systemPrompt, userContent, fetchImpl) {
    let response;
    try {
      response = await fetchImpl(config.endpoint.getChatCompletionsUrl(), {
        method: 'POST',
        headers: config.secret.buildJsonRequestHeaders(),
        body: JSON.stringify({
          model: config.model.get(),
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      });
    } catch (err) {
      return byokFail(
        ByokError.NetworkFailure,
        err instanceof Error ? err.message : 'NetworkRequestFailed',
      );
    }

    if (!response.ok) {
      return byokFail(ByokError.HttpStatusError, `HTTP ${response.status}`);
    }

    let bodyJson;
    try {
      bodyJson = await response.json();
    } catch {
      return byokFail(ByokError.MalformedAssistantJson, 'ResponseNotValidJson');
    }

    const content = bodyJson?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim().length === 0) {
      return byokFail(ByokError.EmptyCompletionContent, 'MissingAssistantContent');
    }

    return ok(stripMarkdownFence(content));
  }

  static async synthesizeThemes({ config, card, fetchImpl = globalThis.fetch }) {
    if (!(config instanceof ByokConfig)) throw new TypeError('Expected ByokConfig');
    if (!(card instanceof WorldCard)) throw new TypeError('Expected WorldCard');

    const rawContent = await ByokClient.#callChatCompletion(
      config,
      SYNTHESIS_SYSTEM_PROMPT,
      JSON.stringify(card.toPlainObject()),
      fetchImpl,
    );
    if (!rawContent.ok) return rawContent;

    const parsedBatch = ThemeSpecReader.parseSynthesisJson(
      rawContent.value,
      'synthesized-byok',
    );
    if (!parsedBatch.ok) {
      return byokFail(
        ByokError.BoundaryValidationFailed,
        `${parsedBatch.error.code} at ${parsedBatch.error.field}: ${parsedBatch.error.detail}`,
      );
    }
    return ok(parsedBatch.value);
  }

  static async resolveConversationTurn({
    config,
    promptText,
    card,
    currentLayout,
    availableThemes,
    fetchImpl = globalThis.fetch,
  }) {
    if (!(config instanceof ByokConfig)) throw new TypeError('Expected ByokConfig');
    if (!(card instanceof WorldCard)) throw new TypeError('Expected WorldCard');
    if (!(currentLayout instanceof LayoutSpec)) throw new TypeError('Expected LayoutSpec');

    const contextPayload = {
      userRequest: promptText,
      currentLayout: currentLayout.toPlainObject(),
      availableThemes: availableThemes.map((t) => ({ id: t.getCode(), title: t.title.get() })),
      currentCardSchema: card.toPlainObject(),
    };

    const rawContent = await ByokClient.#callChatCompletion(
      config,
      TURN_SYSTEM_PROMPT,
      JSON.stringify(contextPayload),
      fetchImpl,
    );
    if (!rawContent.ok) return rawContent;

    let planObj;
    try {
      planObj = JSON.parse(rawContent.value);
    } catch {
      return byokFail(ByokError.MalformedAssistantJson, 'TurnJsonSyntaxError');
    }

    const steps = [];
    if (typeof planObj.themeId === 'string' && planObj.themeId.trim().length > 0) {
      const targetTheme = availableThemes.find((t) => t.getCode() === planObj.themeId.trim());
      if (!targetTheme) {
        return byokFail(
          ByokError.BoundaryValidationFailed,
          `Unknown themeId "${planObj.themeId}"`,
        );
      }
      steps.push(
        Object.freeze({
          stepKind: 'switch-theme',
          nextTheme: targetTheme,
          nextLayout: targetTheme.defaultLayout,
          summary: `BYOK Theme -> ${targetTheme.title.get()}`,
        }),
      );
    }

    if (planObj.layoutPatch && typeof planObj.layoutPatch === 'object') {
      const nextLayout = currentLayout.withPatch(planObj.layoutPatch);
      if (!nextLayout.ok) {
        return byokFail(ByokError.BoundaryValidationFailed, nextLayout.error);
      }
      steps.push(
        Object.freeze({
          stepKind: 'update-layout',
          nextLayout: nextLayout.value,
          summary: `BYOK Layout -> ${nextLayout.value.describe()}`,
        }),
      );
    }

    if (planObj.regionPatch && typeof planObj.regionPatch === 'object') {
      const cmd = CommandReader.parseObject(planObj.regionPatch);
      if (!cmd.ok) {
        return byokFail(
          ByokError.BoundaryValidationFailed,
          `${cmd.error.code}: ${cmd.error.detail}`,
        );
      }
      steps.push(
        Object.freeze({
          stepKind: 'apply-patch',
          command: cmd.value,
        }),
      );
    }

    if (steps.length === 0) {
      return byokFail(ByokError.BoundaryValidationFailed, 'BYOK response produced zero valid steps');
    }

    return ok(
      Object.freeze({
        steps: Object.freeze(steps),
        explanation:
          typeof planObj.explanation === 'string' && planObj.explanation.trim().length > 0
            ? planObj.explanation.trim()
            : 'Applied BYOK structured turn',
      }),
    );
  }
}
