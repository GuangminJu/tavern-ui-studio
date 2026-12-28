import { LayoutSpec } from '../data/LayoutSpec.mjs';
import { fail, ok } from '../data/TextValue.mjs';
import { WorldCard } from '../data/WorldCard.mjs';
import { CommandReader } from './CommandReader.mjs';

export const NaturalPromptError = Object.freeze({
  EmptyNaturalPrompt: 'EmptyNaturalPrompt',
  UnrecognizedNaturalIntent: 'UnrecognizedNaturalIntent',
  InvalidResolvedCommand: 'InvalidResolvedCommand',
});

function extractQuotedSegments(text) {
  const results = [];
  const patterns = [
    /「([^」]+)」/g,
    /『([^』]+)』/g,
    /“([^”]+)”/g,
    /"([^"]+)"/g,
    /'([^']+)'/g,
  ];
  for (const regex of patterns) {
    for (const match of text.matchAll(regex)) {
      if (match[1].trim().length > 0) {
        results.push(match[1].trim());
      }
    }
  }
  return results;
}

function extractTrailingColonText(text) {
  const colonMatch = text.match(/(?:改为|改成|设为|修改为|重写为|变成|to|as|into)\s*[:：]\s*(.+)$/i);
  if (colonMatch && colonMatch[1].trim().length > 0) {
    return colonMatch[1].trim().replace(/^[「『"“']|[」』"”']$/g, '');
  }
  const verbTail = text.match(/(?:把|将)?.*?(?:台词|对白|对话|独白|动作|标题|地点|天气|氛围|称号|态度|选项).*?(?:改为|改成|设为|换成)\s*([^，,。]+)$/i);
  if (verbTail && verbTail[1].trim().length > 0) {
    return verbTail[1].trim().replace(/^[「『"“']|[」』"”']$/g, '');
  }
  return null;
}

function parseOrdinalIndex(text) {
  if (/第\s*[1一壹]|首个|第一个|1st|\bfirst\b|(?:choice|option|meter|gauge|item|bar)\s*#?1\b/i.test(text)) {
    return 0;
  }
  if (/第\s*[2二贰两]|第二个|2nd|\bsecond\b|(?:choice|option|meter|gauge|item|bar)\s*#?2\b/i.test(text)) {
    return 1;
  }
  if (/第\s*[3三叁]|第三个|3rd|\bthird\b|(?:choice|option|meter|gauge|item|bar)\s*#?3\b/i.test(text)) {
    return 2;
  }
  if (/第\s*[4四肆]|第四个|4th|\bfourth\b|(?:choice|option|meter|gauge|item|bar)\s*#?4\b/i.test(text)) {
    return 3;
  }
  return -1;
}

function detectLayoutDelta(prompt) {
  const delta = {};
  let matched = false;

  // Arrangement
  if (
    /对话置顶|台词置顶|突出对话|对话优先|把(?:对话|台词)放(?:到|在)?最?(?:上面|前|顶)|dialogue\s*-?\s*first|prioritize\s+dialogue|(?:move|put)\s+dialogue\s+(?:to\s+)?(?:the\s+)?top/i.test(
      prompt,
    )
  ) {
    delta.arrangement = 'dialogue-first';
    matched = true;
  } else if (/战术网格|面板网格|网格布局|tactical\s*-?\s*grid/i.test(prompt)) {
    delta.arrangement = 'tactical-grid';
    matched = true;
  } else if (/分栏布局|分栏仪表|仪表盘布局|split\s*-?\s*hud/i.test(prompt)) {
    delta.arrangement = 'split-hud';
    matched = true;
  } else if (
    /默认布局|经典布局|编年史布局|恢复默认顺序|chronicle\s*-?\s*stack|classic\s+(?:stack|layout)|default\s+layout/i.test(
      prompt,
    )
  ) {
    delta.arrangement = 'chronicle-stack';
    matched = true;
  }

  // Meter columns vs Choice columns
  const mentionsChoices = /选项|抉择|choices?|options?/i.test(prompt);
  const mentionsMeters = /状态栏|属性|数值条|仪表|气机|meters?|gauges?|status\s*bars?|stats?/i.test(prompt);

  if (
    /双列|两列|二列|并排|2\s*-?\s*col(?:umn)?s?|two\s*-?\s*col(?:umn)?s?|side\s*-?\s*by\s*-?\s*side/i.test(
      prompt,
    )
  ) {
    if (mentionsChoices && !mentionsMeters) {
      delta.choiceLayout = 'compact-grid';
    } else {
      delta.meterColumns = 2;
      if (mentionsChoices) {
        delta.choiceLayout = 'compact-grid';
      }
    }
    matched = true;
  } else if (/单列|一列|竖排|1\s*-?\s*col(?:umn)?|single\s*-?\s*col(?:umn)?|stacked/i.test(prompt)) {
    if (mentionsChoices && !mentionsMeters) {
      delta.choiceLayout = 'stacked-ledger';
    } else {
      delta.meterColumns = 1;
      if (mentionsChoices) {
        delta.choiceLayout = 'stacked-ledger';
      }
    }
    matched = true;
  }

  if (/选项胶囊|紧凑选项|compact\s+choices|choice\s+grid/i.test(prompt)) {
    delta.choiceLayout = 'compact-grid';
    matched = true;
  }

  // Spacing / density (strip "compact choices" / "紧凑选项" first so choice-grid phrasing does not shadow density)
  const strippedForDensity = prompt.replace(/紧凑选项|compact\s+choices/gi, ' ');
  if (/宽松|舒展|留白|呼吸感|拉大间距|airy|spacious|breathing\s+room/i.test(strippedForDensity)) {
    delta.density = 'airy';
    matched = true;
  } else if (/紧凑|缩小间距|收紧间距|密集|compact|tight(?:er|en)?(?:\s+spacing|\s+layout)?/i.test(strippedForDensity)) {
    delta.density = 'compact';
    matched = true;
  } else if (/适中间距|标准间距|正常间距|comfortable\s+spacing|normal\s+spacing/i.test(strippedForDensity)) {
    delta.density = 'comfortable';
    matched = true;
  }

  return matched ? delta : null;
}

function detectThemeSwitch(prompt, availableThemes) {
  if (!Array.isArray(availableThemes) || availableThemes.length === 0) {
    return null;
  }
  const hasThemeIntent =
    /切换.*?(?:主题|风格|方向)|换(?:成|到|一个)?.*?(?:主题|风格|方向)|使用.*?(?:主题|风格|方向)|switch\s+(?:to\s+)?(?:theme|direction|style)|use\s+(?:the\s+)?.*?theme|apply\s+theme/i.test(
      prompt,
    );
  if (!hasThemeIntent) {
    return null;
  }

  if (/方向\s*[1一壹]|第\s*[1一壹]\s*个?(?:主题|方向|风格)|(?:theme|direction)\s*#?1\b|\bfirst\s+theme\b/i.test(prompt)) {
    return availableThemes[0] ?? null;
  }
  if (/方向\s*[2二贰两]|第\s*[2二贰两]\s*个?(?:主题|方向|风格)|(?:theme|direction)\s*#?2\b|\bsecond\s+theme\b/i.test(prompt)) {
    return availableThemes[1] ?? null;
  }
  if (/方向\s*[3三叁]|第\s*[3三叁]\s*个?(?:主题|方向|风格)|(?:theme|direction)\s*#?3\b|\bthird\s+theme\b/i.test(prompt)) {
    return availableThemes[2] ?? null;
  }

  const lower = prompt.toLowerCase();
  for (const spec of availableThemes) {
    const code = spec.getCode().toLowerCase();
    const title = spec.title.get().toLowerCase();
    if (lower.includes(code) || lower.includes(title)) {
      return spec;
    }
    for (const token of title.split(/[\s·&-]+/).filter((t) => t.length >= 2)) {
      if (lower.includes(token)) {
        return spec;
      }
    }
  }
  return null;
}

function matchMeterSlot(prompt, meters) {
  const lower = prompt.toLowerCase();

  // 1. Exact slot ID match
  for (const slot of meters) {
    const id = slot.id.get().toLowerCase();
    if (new RegExp(`(?:^|[^a-z0-9])${id}(?:$|[^a-z0-9])`, 'i').test(lower)) {
      return slot;
    }
  }

  // 2. Substring match on meter label words or 2+ char CJK phrases
  for (const slot of meters) {
    const label = slot.label.get();
    const words = label
      .toLowerCase()
      .split(/[^a-z0-9\u4e00-\u9fff]+/)
      .filter((w) => w.length >= 2);
    for (const word of words) {
      if (lower.includes(word)) {
        return slot;
      }
      if (/[\u4e00-\u9fff]{2,}/.test(word)) {
        for (let len = Math.min(4, word.length); len >= 2; len -= 1) {
          for (let start = 0; start + len <= word.length; start += 1) {
            const sub = word.slice(start, start + len);
            if (prompt.includes(sub)) {
              return slot;
            }
          }
        }
      }
    }
  }

  // 3. Ordinal match ("第一个状态栏", "second meter")
  if (/状态栏|属性|指标|数值|meter|gauge|bar|stat/i.test(prompt)) {
    const idx = parseOrdinalIndex(prompt);
    if (idx >= 0 && idx < meters.length) {
      return meters[idx];
    }
  }

  // 4. Semantic alias fallback
  if (/理智|清明|精神|心神|sanity|lucidity|composure|spirit/i.test(prompt)) {
    return meters.find((m) => m.tone.get() === 'spirit') ?? meters[0];
  }
  if (/心魔|污染|侵蚀|感染|热负荷|过载|危险|contagion|miasma|thermal|hazard|dread|taint/i.test(prompt)) {
    return meters.find((m) => m.tone.get() === 'hazard') ?? meters[0];
  }
  if (/灵力|生命|体力|氧气|灯油|好感|默契|vital|health|hp|qi|o2|lantern|rapport/i.test(prompt)) {
    return meters.find((m) => m.tone.get() === 'vital') ?? meters[0];
  }

  return null;
}

function detectMeterTone(prompt) {
  if (/标为危险|设为危险|改为危险|警告色|红色|危险状态|\bhazard\b|\bdanger\b|\bcritical\s+tone\b/i.test(prompt)) {
    return 'hazard';
  }
  if (/标为生命|设为生命|绿色|青色|恢复态|\bvital\b/i.test(prompt)) {
    return 'vital';
  }
  if (/标为精神|设为精神|灵识|金色|\bspirit\b/i.test(prompt)) {
    return 'spirit';
  }
  if (/标为中性|默认色|\bneutral\b/i.test(prompt)) {
    return 'neutral';
  }
  return undefined;
}

function resolveRegionPatchPayload(prompt, card) {
  const quotes = extractQuotedSegments(prompt);
  const trailingText = extractTrailingColonText(prompt);
  const primaryText = quotes[0] ?? trailingText;

  // 1. Choice region edit
  if (
    /选项|抉择|分支|\bchoice\b|\boption\b/i.test(prompt) &&
    !/选项(?:双列|单列|并排|竖排|网格|胶囊)|compact\s+choices|stacked\s+choices|choice\s+grid/i.test(
      prompt,
    )
  ) {
    const items = card.choices.items;
    let target = null;
    const ordinal = parseOrdinalIndex(prompt);
    if (ordinal >= 0 && ordinal < items.length) {
      target = items[ordinal];
    } else {
      for (const slot of items) {
        if (prompt.toLowerCase().includes(slot.id.get().toLowerCase())) {
          target = slot;
          break;
        }
      }
    }
    target = target ?? items[0];

    const payload = { kind: 'patch-choice', slotId: target.id.get() };
    let changed = false;

    const riskMatch = prompt.match(
      /(?:风险(?:标签|等级)?|risk(?:\s*tag)?)\s*(?:设为|改为|改成|to|=|:|：)\s*[「『"“']?([^」』"”'，,。]+)[」』"”']?/i,
    );
    if (riskMatch) {
      payload.riskTag = riskMatch[1].trim();
      changed = true;
    }

    const cueMatch = prompt.match(
      /(?:提示|副标题|说明|\bcue\b|\bhint\b)\s*(?:设为|改为|改成|to|=|:|：)\s*[「『"“']?([^」』"”'，,。]+)[」』"”']?/i,
    );
    if (cueMatch) {
      payload.cue = cueMatch[1].trim();
      changed = true;
    }

    if (quotes.length >= 1) {
      // If quote #0 was NOT purely the riskTag/cue value, use it as the choice label
      if (
        (!payload.riskTag || quotes[0] !== payload.riskTag) &&
        (!payload.cue || quotes[0] !== payload.cue)
      ) {
        payload.label = quotes[0];
        changed = true;
      }
    } else if (!changed && primaryText) {
      payload.label = primaryText;
      changed = true;
    }

    if (changed) {
      return payload;
    }
  }

  // 2. Dialogue region edit
  if (
    /(?:台词|对白|对话(?:内容)?|说话内容|动作描写|舞台指示|神态描写|内心独白|心理活动|说话人|\butterance\b|\bdialogue\b|\bstage\s+direction\b|\binner\s+monologue\b|\bspeaker\b)/i.test(
      prompt,
    ) &&
    primaryText &&
    !/对话置顶|台词置顶|dialogue\s*-?\s*first/i.test(prompt)
  ) {
    let field = 'utterance';
    if (/动作描写|舞台指示|神态|\bstage\s+direction\b/i.test(prompt)) {
      field = 'stageDirection';
    } else if (/内心独白|心理活动|识海感应|\binner\s+monologue\b/i.test(prompt)) {
      field = 'innerMonologue';
    } else if (/说话人|发言者|\bspeaker\b/i.test(prompt)) {
      field = 'speaker';
    }
    return {
      kind: 'patch-dialogue-field',
      field,
      value: primaryText,
    };
  }

  // 3. Actor region edit
  if (
    /(?:角色态度|态度|神情|状态标签|头衔|称号|身份|阵营|门派|所属|角色名|人物名字|\bdisposition\b|\bepithet\b|\ballegiance\b|\bactor\s+name\b|\bmonogram\b)/i.test(
      prompt,
    ) &&
    primaryText
  ) {
    let field = 'disposition';
    if (/头衔|称号|身份|\bepithet\b/i.test(prompt)) {
      field = 'epithet';
    } else if (/阵营|门派|所属|\ballegiance\b/i.test(prompt)) {
      field = 'allegiance';
    } else if (/角色名|人物名字|\bactor\s+name\b/i.test(prompt)) {
      field = 'name';
    } else if (/印章|徽记|\bmonogram\b/i.test(prompt)) {
      field = 'monogram';
    }
    return {
      kind: 'patch-actor-field',
      field,
      value: primaryText,
    };
  }

  // 4. Chronicle region edit
  if (
    /(?:天气|氛围|环境气氛|场景地点|地点|位置|时间|纪年|章节|卷号|世界标题|卡片标题|\bweather\b|\bmood\b|\blocation\b|\btimestamp\b|\bchapter\b|\bworld\s*title\b)/i.test(
      prompt,
    ) &&
    primaryText
  ) {
    let field = 'weatherOrMood';
    if (/地点|位置|\blocation\b/i.test(prompt)) {
      field = 'location';
    } else if (/时间|纪年|\btimestamp\b/i.test(prompt)) {
      field = 'timestamp';
    } else if (/章节|卷号|\bchapter\b/i.test(prompt)) {
      field = 'chapterCode';
    } else if (/标题|\btitle\b/i.test(prompt)) {
      field = 'worldTitle';
    }
    return {
      kind: 'patch-chronicle-field',
      field,
      value: primaryText,
    };
  }

  // 5. Inventory region edit
  const matchedInv = card.inventory.items.find(
    (slot) =>
      prompt.toLowerCase().includes(slot.id.get().toLowerCase()) ||
      prompt.toLowerCase().includes(slot.name.get().toLowerCase()),
  );
  if (matchedInv || /物品|道具|行囊|装备|\binventory\b|\bitem\b/i.test(prompt)) {
    const invItems = card.inventory.items;
    const ord = parseOrdinalIndex(prompt);
    const targetInv = matchedInv ?? (ord >= 0 && ord < invItems.length ? invItems[ord] : invItems[0]);
    if (targetInv) {
      const payload = { kind: 'patch-inventory', slotId: targetInv.id.get() };
      let changed = false;
      const qtyMatch = prompt.match(
        /(?:数量|个数|quantity|qty|count)\s*(?:设为|改为|改成|to|=|:|：)?\s*(\d+)|\b(\d+)\s*(?:个|枚|瓶|张|件)\b/i,
      );
      if (qtyMatch) {
        payload.quantity = Number(qtyMatch[1] ?? qtyMatch[2]);
        changed = true;
      }
      if (primaryText && (/改名|名称|名字|rename|name/i.test(prompt) || !changed)) {
        payload.name = primaryText;
        changed = true;
      }
      if (changed) {
        return payload;
      }
    }
  }

  // 6. Meter region edit
  const targetMeter = matchMeterSlot(prompt, card.meters.items);
  if (targetMeter) {
    const payload = { kind: 'patch-meter', slotId: targetMeter.id.get() };
    let changed = false;

    const maxMatch = prompt.match(/(?:上限|最大值|\bmax\b)\s*(?:设为|改为|改成|to|=|:|：)?\s*(-?\d+(?:\.\d+)?)/i);
    if (maxMatch) {
      payload.max = Number(maxMatch[1]);
      changed = true;
    }

    // Remove the matched max clause before searching for current value
    const strippedForCurrent = maxMatch ? prompt.replace(maxMatch[0], ' ') : prompt;
    const numMatch = strippedForCurrent.match(
      /(?:设为|改为|改成|降到|升到|调到|变成|为|to|=|:|：)\s*(-?\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?)\s*(?:%|点|周天|筹|min|kPa|Hz)?(?:\s|$|[，,。])/i,
    );
    if (numMatch) {
      const candidateNum = Number(numMatch[1] ?? numMatch[2]);
      if (Number.isFinite(candidateNum)) {
        payload.current = candidateNum;
        changed = true;
      }
    }

    const tone = detectMeterTone(prompt);
    if (tone) {
      payload.tone = tone;
      changed = true;
    }

    if (quotes.length > 0 && /改名|重命名|标签|名称|rename|label/i.test(prompt)) {
      payload.label = quotes[0];
      changed = true;
    }

    if (changed) {
      return payload;
    }
  }

  return null;
}

export class NaturalPromptReader {
  constructor() {
    throw new TypeError('NaturalPromptReader is a stateless boundary parser');
  }

  static resolve(rawPrompt, card, currentLayout, availableThemes = []) {
    if (!(card instanceof WorldCard)) {
      throw new TypeError('NaturalPromptReader.resolve expects a WorldCard');
    }
    if (!(currentLayout instanceof LayoutSpec)) {
      throw new TypeError('NaturalPromptReader.resolve expects a LayoutSpec');
    }
    if (typeof rawPrompt !== 'string' || rawPrompt.trim().length === 0) {
      return fail(
        Object.freeze({
          code: NaturalPromptError.EmptyNaturalPrompt,
          detail: 'Prompt text cannot be empty',
        }),
      );
    }

    const trimmed = rawPrompt.trim();

    // Direct @region shorthand or structured JSON tool-call passthrough
    if (trimmed.startsWith('@') || trimmed.startsWith('{')) {
      const direct = CommandReader.parseDirective(trimmed);
      if (!direct.ok) {
        return direct;
      }
      return ok(
        Object.freeze({
          steps: Object.freeze([
            Object.freeze({
              stepKind: 'apply-patch',
              command: direct.value,
            }),
          ]),
          explanation: `Parsed structured patch targeting [${direct.value.targetRegion}]`,
        }),
      );
    }

    const steps = [];
    const notes = [];

    // 1. Check theme switch intent
    const matchedTheme = detectThemeSwitch(trimmed, availableThemes);
    if (matchedTheme) {
      steps.push(
        Object.freeze({
          stepKind: 'switch-theme',
          nextTheme: matchedTheme,
          nextLayout: matchedTheme.defaultLayout,
          summary: `Switched theme -> ${matchedTheme.title.get()}`,
        }),
      );
      notes.push(`Theme -> ${matchedTheme.title.get()}`);
    }

    // 2. Check layout intent
    const layoutDelta = detectLayoutDelta(trimmed);
    if (layoutDelta) {
      const baseLayout = matchedTheme ? matchedTheme.defaultLayout : currentLayout;
      const mergedLayout = baseLayout.withPatch(layoutDelta);
      if (mergedLayout.ok && !mergedLayout.value.equals(baseLayout)) {
        steps.push(
          Object.freeze({
            stepKind: 'update-layout',
            nextLayout: mergedLayout.value,
            summary: `Layout -> ${mergedLayout.value.describe()}`,
          }),
        );
        notes.push(`Layout -> ${mergedLayout.value.describe()}`);
      }
    }

    // 3. Check localized single-region slot patch intent
    const patchPayload = resolveRegionPatchPayload(trimmed, card);
    if (patchPayload) {
      const parsedCmd = CommandReader.parseObject(patchPayload);
      if (!parsedCmd.ok) {
        return fail(
          Object.freeze({
            code: NaturalPromptError.InvalidResolvedCommand,
            detail: parsedCmd.error.detail,
          }),
        );
      }
      steps.push(
        Object.freeze({
          stepKind: 'apply-patch',
          command: parsedCmd.value,
        }),
      );
      notes.push(`Region [${parsedCmd.value.targetRegion}] localized patch`);
    }

    if (steps.length === 0) {
      return fail(
        Object.freeze({
          code: NaturalPromptError.UnrecognizedNaturalIntent,
          detail:
            'Could not map prompt to a layout shift, theme switch, or card slot. Try naming a region/meter (e.g. "把理智降到 35", "双列紧凑布局，对话置顶", or "Rewrite dialogue to ...").',
        }),
      );
    }

    return ok(
      Object.freeze({
        steps: Object.freeze(steps),
        explanation: notes.join(' + '),
      }),
    );
  }
}
