/**
 * File System Utilities
 * Helper functions for file operations
 */

import { writeFile, mkdir, readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join, dirname } from 'path'

export async function ensureDir(path: string): Promise<void> {
  if (!existsSync(path)) {
    await mkdir(path, { recursive: true })
  }
}

export async function writeFileWithDir(filePath: string, content: string): Promise<void> {
  await ensureDir(dirname(filePath))
  await writeFile(filePath, content, 'utf-8')
}

export async function fileExists(path: string): Promise<boolean> {
  return existsSync(path)
}

export async function readFileIfExists(path: string): Promise<string | null> {
  if (!existsSync(path)) {
    return null
  }
  
  try {
    return await readFile(path, 'utf-8')
  } catch {
    return null
  }
}

export function resolveHome(path: string): string {
  if (path.startsWith('~/')) {
    const homeDir = process.env.HOME || process.env.USERPROFILE || ''
    return join(homeDir, path.slice(2))
  }
  return path
}

export function getSetupLocation(): { local: string; global: string } {
  const cwd = process.cwd()
  const isInOpenCodeDir = cwd.includes('.opencode')
  
  const local = isInOpenCodeDir 
    ? join(cwd, 'ability-control')
    : join(cwd, '.opencode', 'ability-control')
  
  const global = join(
    process.env.HOME || process.env.USERPROFILE || '',
    '.config',
    'opencode',
    'ability-control'
  )
  
  return { local, global }
}
