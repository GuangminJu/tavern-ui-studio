import { assertNever } from '../data/TextValue.mjs';
import { MeterRange } from '../data/MeterRange.mjs';
import {
  createActorRegion,
  createChoiceSlot,
  createChoicesRegion,
  createChronicleRegion,
  createDialogueRegion,
  createInventoryRegion,
  createInventorySlot,
  createMeterSlot,
  createMetersRegion,
  WorldCard,
} from '../data/WorldCard.mjs';

export const PatchOutcomeTag = Object.freeze({
  Applied: 'Applied',
  NoChange: 'NoChange',
  SlotNotFound: 'SlotNotFound',
  InvalidMeterRange: 'InvalidMeterRange',
});

function applied(card, touchedRegion, targetKey, summary) {
  return Object.freeze({
    tag: PatchOutcomeTag.Applied,
    card,
    touchedRegion,
    targetKey,
    summary,
  });
}

function noChange(card, targetRegion, targetKey) {
  return Object.freeze({
    tag: PatchOutcomeTag.NoChange,
    card,
    targetRegion,
    targetKey,
  });
}

function slotNotFound(card, targetRegion, slotId) {
  return Object.freeze({
    tag: PatchOutcomeTag.SlotNotFound,
    card,
    targetRegion,
    slotId,
  });
}

export class PartialPatch {
  constructor() {
    throw new TypeError('PartialPatch is a stateless mechanism');
  }

  // Verify -> Prepare -> Commit:
  // Clones and updates ONLY the targeted region; all 5 untouched regions keep exact object identity (===).
  static apply(card, command) {
    if (!(card instanceof WorldCard)) {
      throw new TypeError('PartialPatch.apply expects a WorldCard instance');
    }

    switch (command.kind) {
      case 'patch-chronicle-field': {
        const current = card.chronicle;
        const existing = current[command.field];
        const targetKey = `chronicle.${command.field}`;
        if (existing.equals(command.value)) {
          return noChange(card, 'chronicle', targetKey);
        }
        const prepared = createChronicleRegion({
          worldTitle: current.worldTitle,
          chapterCode: current.chapterCode,
          location: current.location,
          timestamp: current.timestamp,
          weatherOrMood: current.weatherOrMood,
          [command.field]: command.value,
        });
        return applied(
          card.withRegion('chronicle', prepared),
          'chronicle',
          targetKey,
          `Patched ${targetKey} -> "${command.value.get()}"`,
        );
      }

      case 'patch-actor-field': {
        const current = card.actor;
        const existing = current[command.field];
        const targetKey = `actor.${command.field}`;
        if (existing.equals(command.value)) {
          return noChange(card, 'actor', targetKey);
        }
        const prepared = createActorRegion({
          name: current.name,
          epithet: current.epithet,
          allegiance: current.allegiance,
          monogram: current.monogram,
          disposition: current.disposition,
          [command.field]: command.value,
        });
        return applied(
          card.withRegion('actor', prepared),
          'actor',
          targetKey,
          `Patched ${targetKey} -> "${command.value.get()}"`,
        );
      }

      case 'patch-dialogue-field': {
        const current = card.dialogue;
        const existing = current[command.field];
        const targetKey = `dialogue.${command.field}`;
        if (existing.equals(command.value)) {
          return noChange(card, 'dialogue', targetKey);
        }
        const prepared = createDialogueRegion({
          speaker: current.speaker,
          stageDirection: current.stageDirection,
          utterance: current.utterance,
          innerMonologue: current.innerMonologue,
          [command.field]: command.value,
        });
        const preview = command.value.get().slice(0, 40);
        return applied(
          card.withRegion('dialogue', prepared),
          'dialogue',
          targetKey,
          `Patched ${targetKey} -> "${preview}${command.value.get().length > 40 ? '...' : ''}"`,
        );
      }

      case 'patch-meter': {
        const items = card.meters.items;
        const targetId = command.slotId.get();
        const foundIndex = items.findIndex((slot) => slot.id.equals(command.slotId));
        if (foundIndex === -1) {
          return slotNotFound(card, 'meters', targetId);
        }

        const slot = items[foundIndex];
        const nextLabel = command.changes.label ?? slot.label;
        const nextCurrent = command.changes.current ?? slot.range.getCurrent();
        const nextMax = command.changes.max ?? slot.range.getMax();
        const nextUnit = command.changes.unit ?? slot.unit;
        const nextTone = command.changes.tone ?? slot.tone;

        const nextRangeOutcome = MeterRange.parse(nextCurrent, nextMax);
        if (!nextRangeOutcome.ok) {
          return Object.freeze({
            tag: PatchOutcomeTag.InvalidMeterRange,
            card,
            targetRegion: 'meters',
            slotId: targetId,
            detail: nextRangeOutcome.error,
          });
        }
        const nextRange = nextRangeOutcome.value;

        const targetKey = `meters[${targetId}]`;
        if (
          nextLabel.equals(slot.label) &&
          nextRange.equals(slot.range) &&
          nextUnit.equals(slot.unit) &&
          nextTone.equals(slot.tone)
        ) {
          return noChange(card, 'meters', targetKey);
        }

        const updatedSlot = createMeterSlot({
          id: slot.id,
          label: nextLabel,
          range: nextRange,
          unit: nextUnit,
          tone: nextTone,
        });
        const nextItems = items.map((each, idx) => (idx === foundIndex ? updatedSlot : each));
        const prepared = createMetersRegion(nextItems);

        return applied(
          card.withRegion('meters', prepared),
          'meters',
          targetKey,
          `Patched ${targetKey} (${nextLabel.get()}: ${nextCurrent}/${nextMax}${nextUnit.get()})`,
        );
      }

      case 'patch-inventory': {
        const items = card.inventory.items;
        const targetId = command.slotId.get();
        const foundIndex = items.findIndex((slot) => slot.id.equals(command.slotId));
        if (foundIndex === -1) {
          return slotNotFound(card, 'inventory', targetId);
        }

        const slot = items[foundIndex];
        const nextName = command.changes.name ?? slot.name;
        const nextDetail = command.changes.detail ?? slot.detail;
        const nextQuantity = command.changes.quantity ?? slot.quantity;

        const targetKey = `inventory[${targetId}]`;
        if (
          nextName.equals(slot.name) &&
          nextDetail.equals(slot.detail) &&
          nextQuantity.equals(slot.quantity)
        ) {
          return noChange(card, 'inventory', targetKey);
        }

        const updatedSlot = createInventorySlot({
          id: slot.id,
          name: nextName,
          detail: nextDetail,
          quantity: nextQuantity,
        });
        const nextItems = items.map((each, idx) => (idx === foundIndex ? updatedSlot : each));
        const prepared = createInventoryRegion(nextItems);

        return applied(
          card.withRegion('inventory', prepared),
          'inventory',
          targetKey,
          `Patched ${targetKey} (${nextName.get()} x${nextQuantity.get()})`,
        );
      }

      case 'patch-choice': {
        const items = card.choices.items;
        const targetId = command.slotId.get();
        const foundIndex = items.findIndex((slot) => slot.id.equals(command.slotId));
        if (foundIndex === -1) {
          return slotNotFound(card, 'choices', targetId);
        }

        const slot = items[foundIndex];
        const nextLabel = command.changes.label ?? slot.label;
        const nextCue = command.changes.cue ?? slot.cue;
        const nextRiskTag = command.changes.riskTag ?? slot.riskTag;

        const targetKey = `choices[${targetId}]`;
        if (
          nextLabel.equals(slot.label) &&
          nextCue.equals(slot.cue) &&
          nextRiskTag.equals(slot.riskTag)
        ) {
          return noChange(card, 'choices', targetKey);
        }

        const updatedSlot = createChoiceSlot({
          id: slot.id,
          label: nextLabel,
          cue: nextCue,
          riskTag: nextRiskTag,
        });
        const nextItems = items.map((each, idx) => (idx === foundIndex ? updatedSlot : each));
        const prepared = createChoicesRegion(card.choices.promptHeader, nextItems);

        return applied(
          card.withRegion('choices', prepared),
          'choices',
          targetKey,
          `Patched ${targetKey} -> "${nextLabel.get()}"`,
        );
      }

      case 'patch-choices-header': {
        const current = card.choices;
        const targetKey = 'choices.promptHeader';
        if (current.promptHeader.equals(command.promptHeader)) {
          return noChange(card, 'choices', targetKey);
        }
        const prepared = createChoicesRegion(command.promptHeader, [...current.items]);
        return applied(
          card.withRegion('choices', prepared),
          'choices',
          targetKey,
          `Patched ${targetKey} -> "${command.promptHeader.get()}"`,
        );
      }

      default:
        return assertNever(command.kind, 'PartialPatch.apply');
    }
  }
}
