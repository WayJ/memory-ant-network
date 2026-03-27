import {
  createReadTool,
  createBashTool,
  createWriteTool,
  createEditTool,
} from '@mariozechner/pi-coding-agent';
import { type AgentTool } from '@mariozechner/pi-agent-core';
import { isPathAllowed } from './path-validator';
import { ToolPermissionConfig } from './permission-config';

// Tool 类型别名
type Tool = AgentTool<any>;

/**
 * 创建受限的 write 工具
 *
 * @param cwd - 当前工作目录
 * @param config - 权限配置
 * @returns 受限的 write 工具
 */
export function createRestrictedWriteTool(
  cwd: string,
  config: ToolPermissionConfig
): Tool {
  const baseTool: any = createWriteTool(cwd);
  const originalExecute = baseTool.execute.bind(baseTool);

  return {
    ...baseTool,
    async execute(toolCallId: string, params: any, signal?: any, onUpdate?: any, ctx?: any): Promise<any> {
      // 权限检查
      if (!isPathAllowed(params.path, config.write.allowedPaths, cwd)) {
        throw new Error(
          `权限拒绝：不允许写入路径 "${params.path}"。允许的路径：${config.write.allowedPaths.join(', ')}`
        );
      }

      // 执行原始工具
      return originalExecute(toolCallId, params, signal, onUpdate, ctx);
    }
  };
}

/**
 * 创建受限的 edit 工具
 *
 * @param cwd - 当前工作目录
 * @param config - 权限配置
 * @returns 受限的 edit 工具
 */
export function createRestrictedEditTool(
  cwd: string,
  config: ToolPermissionConfig
): Tool {
  const baseTool: any = createEditTool(cwd);
  const originalExecute = baseTool.execute.bind(baseTool);

  return {
    ...baseTool,
    async execute(toolCallId: string, params: any, signal?: any, onUpdate?: any, ctx?: any): Promise<any> {
      // 权限检查
      if (!isPathAllowed(params.path, config.edit.allowedPaths, cwd)) {
        throw new Error(
          `权限拒绝：不允许编辑路径 "${params.path}"。允许的路径：${config.edit.allowedPaths.join(', ')}`
        );
      }

      return originalExecute(toolCallId, params, signal, onUpdate, ctx);
    }
  };
}

/**
 * 根据角色创建受限工具集
 *
 * @param role - 角色（'master' 或 'memory'）
 * @param cwd - 当前工作目录
 * @param config - 权限配置
 * @returns 受限工具数组
 */
export function createRestrictedTools(
  role: 'master' | 'memory',
  cwd: string,
  config: ToolPermissionConfig
): Tool[] {
  return [
    createReadTool(cwd),                      // 读取无限制
    createBashTool(cwd),                      // bash 无限制
    createRestrictedWriteTool(cwd, config),   // write 受限
    createRestrictedEditTool(cwd, config),    // edit 受限
  ];
}
