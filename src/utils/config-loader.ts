import { readFileSync } from 'fs';
import { join, extname } from 'path';
import { ServerConfig } from '../types/config';
import * as yaml from 'js-yaml';

/**
 * Loads and validates server configuration from JSON or YAML file
 */
export function loadConfig(configPath?: string): ServerConfig {
  const defaultPath = join(process.cwd(), 'config', 'server-template.json');
  const path = configPath || defaultPath;

  try {
    const fileContent = readFileSync(path, 'utf-8');
    const ext = extname(path).toLowerCase();
    
    let config: ServerConfig;
    
    if (ext === '.yaml' || ext === '.yml') {
      // Parse YAML
      config = yaml.load(fileContent) as ServerConfig;
    } else {
      // Parse JSON (default)
      config = JSON.parse(fileContent);
    }

    // Basic validation
    if (!config) {
      throw new Error('Config file is empty or invalid');
    }

    return config;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new Error(`Config file not found: ${path}`);
    }
    if (error instanceof SyntaxError || error.name === 'YAMLException') {
      throw new Error(`Invalid config file format: ${error.message}`);
    }
    throw new Error(`Failed to load config: ${error.message}`);
  }
}

