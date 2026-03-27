/**
 * 工具权限配置接口
 */
export interface ToolPermissionConfig {
  write: {
    allowedPaths: string[];
  };
  edit: {
    allowedPaths: string[];
  };
}

/**
 * MasterAnt 权限配置
 *
 * - 写入：仅限 .ant-colony 目录（用于生成配置文件）
 * - 编辑：仅限 .ant-colony 目录
 */
export const MASTER_ANT_PERMISSIONS: ToolPermissionConfig = {
  write: {
    allowedPaths: ['.ant-colony'],
  },
  edit: {
    allowedPaths: ['.ant-colony'],
  },
};

/**
 * 创建 MemoryAnt 权限配置
 *
 * MemoryAnt 只能写入自己的 memory.md 文件
 *
 * @param baseDir - 蚂蚁基础目录
 * @param antName - 蚂蚁名称
 * @returns 权限配置
 */
export function createMemoryAntPermissions(baseDir: string, antName: string): ToolPermissionConfig {
  // 正确的蚂蚁目录路径：.ant-colony/memory-ants/{antName}
  const antDir = `${baseDir}/.ant-colony/memory-ants/${antName}`;

  return {
    write: {
      allowedPaths: [`${antDir}/memory.md`],  // 只允许写入 memory.md
    },
    edit: {
      allowedPaths: [`${antDir}/memory.md`],  // 只允许编辑 memory.md
    },
  };
}
