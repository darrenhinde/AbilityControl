import { Ability } from "../types";
import { AbilitySchema } from "./AbilitySchema";
import * as fs from "fs";
import * as path from "path";
import { parse as parseYaml } from "yaml";

export class LoadAbility {
  private logger: any;
  private abilitiesDir: string;

  constructor(logger: any) {
    this.logger = logger;
    // Assuming abilities are in an abilities/ directory relative to the plugin
    this.abilitiesDir = path.join(process.cwd(), "abilities");
  }

  async loadAbilities(): Promise<Ability[]> {
    const abilities: Ability[] = [];

    try {
      // Check if abilities directory exists
      if (!fs.existsSync(this.abilitiesDir)) {
        this.logger.warn(
          `Abilities directory not found at ${this.abilitiesDir}. Creating it...`
        );
        fs.mkdirSync(this.abilitiesDir, { recursive: true });
        return abilities;
      }

      // Read all YAML files from the abilities directory
      const files = fs.readdirSync(this.abilitiesDir);
      const yamlFiles = files.filter((f) => f.endsWith(".ability.yaml"));

      for (const file of yamlFiles) {
        try {
          const filePath = path.join(this.abilitiesDir, file);
          const content = fs.readFileSync(filePath, "utf-8");
          const parsed = parseYaml(content);

          // Validate against schema
          const ability = AbilitySchema.parse(parsed);
          abilities.push(ability);
          this.logger.info(`Loaded ability: ${ability.name}`);
        } catch (error) {
          this.logger.error(
            `Failed to load ability from ${file}:`,
            error instanceof Error ? error.message : String(error)
          );
          // Continue loading other abilities
          continue;
        }
      }

      if (abilities.length === 0) {
        this.logger.warn("No ability files found in abilities directory");
      }

      return abilities;
    } catch (error) {
      this.logger.error(
        "Error loading abilities:",
        error instanceof Error ? error.message : String(error)
      );
      return [];
    }
  }

  /**
   * Load a single ability by name
   */
  async loadAbilityByName(name: string): Promise<Ability | null> {
    try {
      const filePath = path.join(this.abilitiesDir, `${name}.ability.yaml`);

      if (!fs.existsSync(filePath)) {
        this.logger.warn(`Ability file not found: ${filePath}`);
        return null;
      }

      const content = fs.readFileSync(filePath, "utf-8");
      const parsed = parseYaml(content);
      const ability = AbilitySchema.parse(parsed);

      return ability;
    } catch (error) {
      this.logger.error(
        `Failed to load ability ${name}:`,
        error instanceof Error ? error.message : String(error)
      );
      return null;
    }
  }

  /**
   * Get the path where abilities are stored
   */
  getAbilitiesDirectory(): string {
    return this.abilitiesDir;
  }
}
