import { resolve, normalize, relative } from 'node:path';

/**
 * 检查路径是否在允许的目录内（防止路径遍历攻击）
 *
 * @param targetPath - 要检查的目标路径
 * @param allowedPaths - 允许的路径列表（相对路径或绝对路径）
 * @param cwd - 当前工作目录
 * @returns 是否允许访问该路径
 */
export function isPathAllowed(targetPath: string, allowedPaths: string[], cwd: string): boolean {
  // 解析目标路径为绝对路径
  const resolved = resolve(cwd, targetPath);
  const normalized = normalize(resolved);

  // 检查是否完全匹配任意一个允许的路径
  return allowedPaths.some(allowed => {
    const resolvedAllowed = resolve(cwd, allowed);
    const normalizedAllowed = normalize(resolvedAllowed);

    // 精确匹配路径
    return normalized === normalizedAllowed;
  });
}

/**
 * 安全地解析路径，防止路径遍历攻击
 *
 * @param basePath - 基础路径
 * @param targetPath - 目标路径
 * @returns 解析后的安全路径
 */
export function resolveSafePath(basePath: string, targetPath: string): string {
  const resolved = resolve(basePath, targetPath);
  const normalized = normalize(resolved);
  const normalizedBase = normalize(basePath);

  // 检查解析后的路径是否在基础路径内
  const relPath = relative(normalizedBase, normalized);
  if (relPath.startsWith('..') || relPath.includes('..')) {
    throw new Error(`路径遍历攻击检测：${targetPath} 试图访问 ${normalizedBase} 之外的路径`);
  }

  return normalized;
}

/**
 * 规范化路径（处理 . 和 .. 等）
 *
 * @param path - 要规范化的路径
 * @returns 规范化后的路径
 */
export function normalizePath(path: string): string {
  return normalize(path);
}
