
import { readFileSync } from 'fs';
import { join } from 'path';

// 获取源文件目录（TypeScript 编译后会改变路径）
const getSourceDir = () => {
  const fileUrl = import.meta.url;
  let filePath = fileUrl;
  if (filePath.startsWith('file:///')) {
    filePath = decodeURIComponent(filePath.slice(8));
  } else if (filePath.startsWith('file://')) {
    filePath = decodeURIComponent(filePath.slice(5));
  }

  const dir = filePath.replace(/\/[^/]*$/, '').replace(/\\[^\\]*$/, '');

  if (dir.includes('/dist/') || dir.includes('\\dist\\')) {
    return dir.replace(/\/dist\//g, '/src/').replace(/\\dist\\/g, '\\src\\');
  }
  return dir;
};

/**
 * Init 功能提示词 - 只在 init() 方法中使用
 */
export const init_prompt: string = readFileSync(
  join(getSourceDir(), 'master_init.md'),
  'utf-8'
);

/**
 * 系统提示词 - MasterAnt 日常对话使用
 */
export const system_prompt: string = readFileSync(
  join(getSourceDir(), 'master_system.md'),
  'utf-8'
);

export const answer_prompt = `
整合以下多个来源的答案，形成一个完整的回答。

原始问题：{original_question}

各来源答案：
{answers}

整合要求：
1. 按领域或流程组织内容
2. 保留所有关键信息
3. 标明信息来自哪个记忆蚂蚁
4. 如有矛盾，指出差异
5. 最后给出整体视图或结论

输出格式：
## 概览
[一句话总结]

## 详细信息
### [领域1]（来自 memory-0-0）
[内容]

### [领域2]（来自 memory-1-0）
[内容]

## 整合说明
[如何组合这些部分]

## 建议
[如适用，给出下一步建议]
`;