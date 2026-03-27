/**
 * 记忆蚂蚁工具定义
 */

import { z } from 'zod';

/**
 * 读取文件工具
 */
export const readTool = {
  name: 'read',
  description: '读取文件内容',
  inputSchema: {
    filePath: z.string().describe('要读取的文件路径')
  },
  handler: async (input: { filePath: string }) => {
    try {
      const fs = await import('fs/promises');
      const content = await fs.readFile(input.filePath, 'utf-8');
      return {
        success: true,
        content: content,
        size: content.length
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * 写入文件工具
 */
export const writeTool = {
  name: 'write',
  description: '写入内容到文件',
  inputSchema: {
    filePath: z.string().describe('要写入的文件路径'),
    content: z.string().describe('要写入的内容')
  },
  handler: async (input: { filePath: string; content: string }) => {
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(input.filePath, input.content, 'utf-8');
      return {
        success: true,
        filePath: input.filePath,
        size: input.content.length
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * 编辑文件工具
 */
export const editTool = {
  name: 'edit',
  description: '编辑文件，替换指定内容',
  inputSchema: {
    filePath: z.string().describe('要编辑的文件路径'),
    oldText: z.string().describe('要替换的旧内容'),
    newText: z.string().describe('新内容')
  },
  handler: async (input: { filePath: string; oldText: string; newText: string }) => {
    try {
      const fs = await import('fs/promises');
      const content = await fs.readFile(input.filePath, 'utf-8');

      if (!content.includes(input.oldText)) {
        return {
          success: false,
          error: '未找到要替换的内容'
        };
      }

      const newContent = content.replace(input.oldText, input.newText);
      await fs.writeFile(input.filePath, newContent, 'utf-8');

      return {
        success: true,
        filePath: input.filePath,
        replacements: 1
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * 执行命令工具
 */
export const bashTool = {
  name: 'bash',
  description: '执行 shell 命令',
  inputSchema: {
    command: z.string().describe('要执行的命令')
  },
  handler: async (input: { command: string }) => {
    try {
      const { exec } = await import('child_process');

      return new Promise((resolve, reject) => {
        exec(input.command, (error, stdout, stderr) => {
          if (error) {
            resolve({
              success: false,
              error: error.message,
              stderr: stderr
            });
          } else {
            resolve({
              success: true,
              stdout: stdout.trim(),
              stderr: stderr.trim()
            });
          }
        });
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * 获取记忆蚂蚁工具列表
 */
export function getMemoryAntTools() {
  return [
    readTool,
    writeTool,
    editTool,
    bashTool
  ];
}
