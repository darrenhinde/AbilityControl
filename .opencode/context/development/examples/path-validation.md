# Example: Path Validation (Path Traversal Prevention)

**Core Idea**: Path traversal attacks use `../` sequences to access files outside allowed directories (e.g., `../../etc/passwd`). Prevent by normalizing paths, validating they're within allowed directories, and blocking system paths.

**Key Points**:
- **Normalize paths** - Use `normalize(resolve(path))` to eliminate `..` sequences
- **Validate boundaries** - Ensure resolved path starts with allowed base directory
- **Block system paths** - Reject `/etc`, `/sys`, `/usr`, `/bin`, `/root`
- **Whitelist approach** - Only allow project directory and home directory
- **Fail securely** - Reject suspicious paths, log attempts

---

## Vulnerable Code Example

```typescript
// ❌ VULNERABLE - No path validation
export class ConfigLoader {
  async loadConfig(projectDir: string): Promise<Config> {
    const configPath = join(projectDir, ".opencode", "ability-control", "config.json")
    
    // User can specify: abilityDirectories: ["../../etc/passwd"]
    const configContent = await readFile(configPath, "utf-8")
    const config = JSON.parse(configContent)
    
    // This will read /etc/passwd!
    const dirs = config.abilityDirectories || []
    for (const dir of dirs) {
      const files = await readdir(join(projectDir, dir))
      // ...
    }
  }
}
```

**Attack vector**: User sets `abilityDirectories: ["../../../etc"]` in config, reads system files.

---

## Safe Implementation

```typescript
import { resolve, normalize, join } from "path"
import { readFile, readdir } from "fs/promises"

export class ConfigLoader {
  async loadConfig(projectDir: string): Promise<Config> {
    const configPath = join(projectDir, ".opencode", "ability-control", "config.json")
    
    // Validate config path is within project
    if (!this.isPathSafe(configPath, projectDir)) {
      console.error(`[ability-control] Unsafe config path: ${configPath}`)
      return DEFAULT_CONFIG
    }
    
    const configContent = await readFile(configPath, "utf-8")
    const configData = JSON.parse(configContent)
    
    const config = ConfigSchema.parse(configData)
    
    return config
  }
  
  getAbilityDirectories(config: Config, projectDir: string): string[] {
    const dirs = config.abilityDirectories || ["abilities"]
    
    return dirs
      .map(dir => {
        // Expand ~ to home directory
        if (dir.startsWith("~/")) {
          const homeDir = process.env.HOME || process.env.USERPROFILE || ""
          return join(homeDir, dir.slice(2))
        }
        
        // Resolve relative paths from project directory
        if (!dir.startsWith("/")) {
          return join(projectDir, dir)
        }
        
        return dir
      })
      .filter(dir => this.isPathSafe(dir, projectDir)) // Validate all paths
  }
  
  /**
   * Check if a path is safe (no traversal outside allowed directories)
   */
  private isPathSafe(targetPath: string, basePath: string): boolean {
    const normalizedTarget = normalize(resolve(targetPath))
    const normalizedBase = normalize(resolve(basePath))
    
    // Allow paths within project directory
    if (normalizedTarget.startsWith(normalizedBase)) {
      return true
    }
    
    // Allow paths in home directory
    const homeDir = process.env.HOME || process.env.USERPROFILE || ""
    if (homeDir && normalizedTarget.startsWith(normalize(homeDir))) {
      return true
    }
    
    // Block everything else (especially /etc, /sys, /usr, etc.)
    const dangerousPaths = ['/etc', '/sys', '/usr', '/bin', '/sbin', '/var', '/root']
    if (dangerousPaths.some(p => normalizedTarget.startsWith(p))) {
      console.error(`[ability-control] Blocked dangerous path: ${normalizedTarget}`)
      return false
    }
    
    return false
  }
}
```

---

## Schema Validation (Defense in Depth)

```typescript
import { z } from 'zod'

export const ConfigSchema = z.object({
  version: z.string().default("1.0.0"),
  
  // Validate paths at schema level
  abilityDirectories: z.array(
    z.string().refine(
      (path) => {
        // Reject obvious traversal attempts
        if (path.includes('..')) return false
        
        // Reject absolute paths to system directories
        if (path.startsWith('/etc')) return false
        if (path.startsWith('/sys')) return false
        if (path.startsWith('/usr')) return false
        if (path.startsWith('/bin')) return false
        
        return true
      },
      { message: "Invalid ability directory path" }
    )
  ).optional().default(["abilities"])
})
```

---

## Testing Path Validation

```typescript
import { describe, it, expect } from 'vitest'

describe('ConfigLoader - Path Validation', () => {
  it('should allow paths within project directory', () => {
    const loader = new ConfigLoader()
    const projectDir = '/home/user/project'
    
    const safe = loader['isPathSafe'](
      '/home/user/project/abilities',
      projectDir
    )
    
    expect(safe).toBe(true)
  })
  
  it('should block path traversal attempts', () => {
    const loader = new ConfigLoader()
    const projectDir = '/home/user/project'
    
    const safe = loader['isPathSafe'](
      '/home/user/project/../../../etc/passwd',
      projectDir
    )
    
    expect(safe).toBe(false)
  })
  
  it('should block system directories', () => {
    const loader = new ConfigLoader()
    const projectDir = '/home/user/project'
    
    const paths = ['/etc/passwd', '/sys/kernel', '/usr/bin', '/root/.ssh']
    
    paths.forEach(path => {
      const safe = loader['isPathSafe'](path, projectDir)
      expect(safe).toBe(false)
    })
  })
  
  it('should allow home directory paths', () => {
    const loader = new ConfigLoader()
    const projectDir = '/home/user/project'
    
    const safe = loader['isPathSafe'](
      '/home/user/.config/abilities',
      projectDir
    )
    
    expect(safe).toBe(true)
  })
})
```

---

## Common Path Traversal Attacks

| Attack Vector | Normalized Result | Blocked? |
|---------------|-------------------|----------|
| `../../etc/passwd` | `/etc/passwd` | ✅ Yes (system path) |
| `abilities/../../../etc` | `/etc` | ✅ Yes (system path) |
| `~/../../root/.ssh` | `/root/.ssh` | ✅ Yes (system path) |
| `abilities/custom` | `/project/abilities/custom` | ✅ No (safe) |
| `~/.config/abilities` | `/home/user/.config/abilities` | ✅ No (safe) |

---

## Defense Layers

1. **Schema validation** - Reject obvious traversal patterns (`..`, `/etc`)
2. **Path normalization** - Resolve all `..` sequences
3. **Boundary checking** - Ensure within allowed directories
4. **System path blocking** - Reject `/etc`, `/sys`, etc.
5. **Logging** - Log all rejected paths for security monitoring

---

## Security Checklist

Before accepting user-provided paths:

- [ ] Normalize with `normalize(resolve(path))`?
- [ ] Validate within allowed base directory?
- [ ] Block system paths (`/etc`, `/sys`, `/usr`)?
- [ ] Log rejected paths for monitoring?
- [ ] Schema validation applied?
- [ ] Tested with traversal attempts?

---

**Reference**: OWASP Path Traversal - https://owasp.org/www-community/attacks/Path_Traversal

**Related**:
- `concepts/code-quality-standards.md` - Security standards
- `examples/redos-protection.md` - Another security example
- `errors/security-errors.md` - Common security issues
