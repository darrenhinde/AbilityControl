import type { Ability, DetectionResult } from "./types"

/**
 * Pattern matching engine for detecting abilities in user messages
 */

export class PatternMatcher {
  private debugLog: Array<{ ability: string; pattern: string; matched: boolean; error?: string }> = []

  /**
   * Match a message against all abilities and return the best match
   */
  detectTrigger(message: string, abilities: Ability[]): DetectionResult {
    this.debugLog = [] // Reset debug log
    
    let bestMatch: DetectionResult = {
      matched: false,
      ability: null,
      confidence: 0
    }

    for (const ability of abilities) {
      for (const trigger of ability.triggers) {
        try {
          const regex = new RegExp(trigger.pattern, "i")
          const match = message.match(regex)

          this.debugLog.push({
            ability: ability.name,
            pattern: trigger.pattern,
            matched: !!match
          })

          if (match) {
            // Calculate confidence based on pattern specificity
            const confidence = this.calculateConfidence(trigger.pattern, match)

            if (confidence > bestMatch.confidence) {
              bestMatch = {
                matched: true,
                ability,
                confidence,
                extractedParams: this.extractParams(match)
              }
            }
          }
        } catch (error) {
          this.debugLog.push({
            ability: ability.name,
            pattern: trigger.pattern,
            matched: false,
            error: String(error)
          })
        }
      }
    }

    return bestMatch
  }

  /**
   * Get debug information about the last pattern matching attempt
   */
  getDebugLog(): Array<{ ability: string; pattern: string; matched: boolean; error?: string }> {
    return this.debugLog
  }

  /**
   * Calculate confidence score based on pattern specificity and match quality
   */
  private calculateConfidence(pattern: string, match: RegExpMatchArray): number {
    // Base confidence on pattern length (longer = more specific)
    const patternScore = Math.min(pattern.length / 100, 0.5)

    // Bonus for match position (earlier = better)
    const positionScore = match.index === 0 ? 0.3 : 0.1

    // Bonus for full word matches
    const fullWordScore = match[0].length > 3 ? 0.2 : 0.1

    return Math.min(patternScore + positionScore + fullWordScore, 1.0)
  }

  /**
   * Extract named parameters from regex match
   */
  private extractParams(match: RegExpMatchArray): Record<string, string> {
    const params: Record<string, string> = {}

    if (match.groups) {
      Object.assign(params, match.groups)
    }

    return params
  }

  /**
   * Get all trigger patterns for debugging
   */
  getTriggerPatterns(abilities: Ability[]): string[] {
    return abilities.flatMap(ability =>
      ability.triggers.map(t => `${ability.name}: ${t.pattern}`)
    )
  }
}
