import { Ability, DetectionResult } from "../types";

export class DetectTrigger {
  /**
   * Detects which ability (if any) matches the given message text.
   * Uses regex pattern matching with confidence scoring.
   */
  detectTrigger(messageText: string, abilities: Ability[]): DetectionResult {
    const lowerMessage = messageText.toLowerCase();
    let bestMatch: {
      ability: Ability;
      confidence: number;
      extractedParams?: Record<string, string>;
    } | null = null;

    for (const ability of abilities) {
      for (const trigger of ability.triggers) {
        try {
          const regex = new RegExp(trigger.pattern, "i");
          const match = regex.exec(messageText);

          if (match) {
            // Calculate confidence based on:
            // 1. Pattern complexity (longer = more specific = higher confidence)
            // 2. Position of match (earlier = higher confidence)
            const patternLength = trigger.pattern.length;
            const matchPosition = match.index;
            const messageLength = messageText.length;

            const positionScore = 1 - matchPosition / messageLength;
            const patternScore = Math.min(
              1,
              patternLength / 100 // Normalize to 0-1 range
            );
            const confidence = (positionScore + patternScore) / 2;

            // Extract parameters from the match
            const extractedParams: Record<string, string> = {};
            if (match.length > 1) {
              for (let i = 1; i < match.length; i++) {
                extractedParams[`param${i}`] = match[i];
              }
            }

            // Update best match if this has higher confidence
            if (!bestMatch || confidence > bestMatch.confidence) {
              bestMatch = {
                ability,
                confidence,
                extractedParams: Object.keys(extractedParams).length > 0 ? extractedParams : undefined,
              };
            }
          }
        } catch (error) {
          // Invalid regex pattern, skip this trigger
          console.warn(`Invalid regex pattern in trigger: ${trigger.pattern}`);
          continue;
        }
      }
    }

    if (bestMatch && bestMatch.confidence > 0.3) {
      // Confidence threshold of 0.3
      return {
        matched: true,
        ability: bestMatch.ability,
        confidence: bestMatch.confidence,
        extractedParams: bestMatch.extractedParams,
      };
    }

    return {
      matched: false,
      ability: null,
      confidence: 0,
    };
  }

  /**
   * Get all abilities and their trigger patterns (for debugging/logging)
   */
  getTriggerPatterns(abilities: Ability[]): Array<{
    abilityName: string;
    patterns: string[];
  }> {
    return abilities.map((ability) => ({
      abilityName: ability.name,
      patterns: ability.triggers.map((t) => t.pattern),
    }));
  }
}
