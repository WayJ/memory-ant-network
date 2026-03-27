import { readFileSync, writeFileSync, existsSync } from 'fs';
import type { NetworkConfig } from '../types/config.types';

export function loadConfig(configPath: string): NetworkConfig {
  if (!existsSync(configPath)) {
    throw new Error(`配置文件不存在: ${configPath}`);
  }

  const content = readFileSync(configPath, 'utf-8');
  return JSON.parse(content) as NetworkConfig;
}

export function createDefaultConfig(): NetworkConfig {
  const rows = 3;
  const cols = 3;
  const memoryAnts: string[][] = [];

  for (let i = 0; i < rows; i++) {
    const row: string[] = [];
    for (let j = 0; j < cols; j++) {
      row.push(`memory-${i}-${j}`);
    }
    memoryAnts.push(row);
  }

  return {
    network: {
      type: 'matrix',
      rows,
      cols,
      total: rows * cols
    },
    bridge: 'coordinator-ant',
    memory_ants: memoryAnts
  };
}

export function saveConfig(configPath: string, config: NetworkConfig): void {
  writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}
