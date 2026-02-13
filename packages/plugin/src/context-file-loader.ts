import { readFile } from "fs/promises"
import { join, resolve, isAbsolute } from "path"
import type { ContextFile } from "./ability-schema"

/**
 * Loaded context file with content and metadata
 */
export interface LoadedContextFile {
  file: ContextFile
  content: string
  tokens: number
  loaded: boolean
  error?: string
}

/**
 * Context File Loader
 * 
 * Loads external context files referenced in ability definitions.
 * Supports relative and absolute paths, with graceful error handling.
 */
export class ContextFileLoader {
  /**
   * Load multiple context files from disk
   * 
   * @param files - Array of context file definitions
   * @param baseDir - Base directory for resolving relative paths
   * @returns Array of loaded files with content and metadata
   */
  async loadContextFiles(
    files: ContextFile[],
    baseDir: string
  ): Promise<LoadedContextFile[]> {
    const results: LoadedContextFile[] = []
    
    for (const file of files) {
      try {
        const filePath = this.resolveFilePath(file.path, baseDir)
        const content = await readFile(filePath, "utf-8")
        const tokens = this.estimateTokens(content)
        
        results.push({
          file,
          content,
          tokens,
          loaded: true
        })
      } catch (error) {
        results.push({
          file,
          content: "",
          tokens: 0,
          loaded: false,
          error: error instanceof Error ? error.message : "Unknown error"
        })
      }
    }
    
    return results
  }
  
  /**
   * Resolve file path (relative or absolute)
   * 
   * @param filePath - File path from ability definition
   * @param baseDir - Base directory for relative paths
   * @returns Resolved absolute path
   */
  resolveFilePath(filePath: string, baseDir: string): string {
    // Handle home directory expansion
    if (filePath.startsWith("~/")) {
      const homeDir = process.env.HOME || process.env.USERPROFILE || ""
      return resolve(homeDir, filePath.slice(2))
    }
    
    // Absolute path - use as-is
    if (isAbsolute(filePath)) {
      return filePath
    }
    
    // Relative path - resolve from base directory
    return resolve(baseDir, filePath)
  }
  
  /**
   * Estimate token count for content
   * 
   * Uses rough approximation: 1 token ≈ 4 characters
   * This is a conservative estimate for English text.
   * 
   * @param content - Text content
   * @returns Estimated token count
   */
  estimateTokens(content: string): number {
    return Math.ceil(content.length / 4)
  }
}
