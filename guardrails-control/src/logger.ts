import { writeFile, appendFile, readFile, mkdir } from "fs/promises"
import { existsSync } from "fs"
import { join } from "path"

/**
 * Logger for Guardrails Control Plugin
 * 
 * Logs all detection events, ability matches, and errors to help debug
 */
export class GuardrailsLogger {
  private logDir: string
  private logFile: string
  private sessionID: string

  constructor(projectDir: string, sessionID: string = "default") {
    this.sessionID = sessionID
    this.logDir = join(projectDir, ".tmp", "guardrails-control")
    this.logFile = join(this.logDir, `${sessionID}.log`)
    
    this.ensureLogDir()
    this.log("info", "Guardrails Control Logger initialized")
  }

  private async ensureLogDir(): Promise<void> {
    try {
      if (!existsSync(this.logDir)) {
        await mkdir(this.logDir, { recursive: true })
      }
    } catch {
      // Silently fail - don't break OpenCode
    }
  }

  async log(level: "info" | "warn" | "error" | "debug", message: string, data?: unknown): Promise<void> {
    try {
      const timestamp = new Date().toISOString()
      const dataStr = data ? `\n${JSON.stringify(data, null, 2)}` : ""
      const logEntry = `[${timestamp}] [${level.toUpperCase()}] ${message}${dataStr}\n`
      
      await appendFile(this.logFile, logEntry).catch(() => {
        // If append fails, try to create the file first
        return writeFile(this.logFile, logEntry)
      })
    } catch {
      // Silently fail - don't break OpenCode
    }
  }

  async logAbilityDetection(abilityName: string, confidence: number, userMessage: string): Promise<void> {
    await this.log("info", `🎯 ABILITY DETECTED: ${abilityName}`, {
      ability: abilityName,
      confidence: `${Math.round(confidence * 100)}%`,
      userMessage: userMessage.substring(0, 200),
      timestamp: new Date().toISOString()
    })
  }

  async logEvent(eventType: string, eventData?: unknown): Promise<void> {
    await this.log("debug", `📡 EVENT: ${eventType}`, eventData)
  }

  async logError(context: string, error: unknown): Promise<void> {
    await this.log("error", `❌ ERROR in ${context}`, {
      error: String(error),
      stack: error instanceof Error ? error.stack : undefined
    })
  }

  getLogPath(): string {
    return this.logFile
  }

  getLogDir(): string {
    return this.logDir
  }

  async readLogs(lines: number = 100): Promise<string> {
    try {
      const content = await readFile(this.logFile, "utf-8")
      const allLines = content.split("\n").filter(l => l.trim())
      const recentLines = allLines.slice(-lines)
      return recentLines.join("\n")
    } catch {
      return "No logs yet."
    }
  }

  async logAbilitiesLoaded(count: number, abilityNames: string[]): Promise<void> {
    await this.log("info", `✅ Loaded ${count} abilities`, {
      count,
      abilities: abilityNames
    })
  }

  async logMessageReceived(role: string, messagePreview: string): Promise<void> {
    await this.log("debug", `💬 Message received from ${role}`, {
      role,
      preview: messagePreview.substring(0, 100)
    })
  }
}
