import { existsSync as nodeExistsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname } from 'path';

export function ensureDir(filePath: string): void {
  const dir = dirname(filePath);
  if (!nodeExistsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

export function writeMemoryFile(filePath: string, content: string): void {
  ensureDir(filePath);
  writeFileSync(filePath, content, 'utf-8');
}

export function readMemoryFile(filePath: string): string {
  if (!nodeExistsSync(filePath)) {
    return ''; // 返回空字符串表示文件不存在
  }
  return readFileSync(filePath, 'utf-8');
}

export function existsSync(path: string): boolean {
  return nodeExistsSync(path);
}
