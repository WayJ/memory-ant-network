import { Ant, AntConfig } from './ant';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';

/**
 * 记忆蚂蚁 - 特定领域的记忆存储和检索
 *
 * 本质上与 MasterAnt 相同，只是提示词不同
 */
export class MemoryAnt {
  private ant!: Ant;
  private maxMemoryTokens: number;

  private constructor(ant: Ant, maxMemoryTokens: number) {
    this.ant = ant;
    this.maxMemoryTokens = maxMemoryTokens;
  }

  /**
   * 工厂方法 - 异步创建 MemoryAnt
   */
  static async create(
    name: string,
    apiKey: string,
    baseUrl?: string,
    projectPath?: string,
    silent?: boolean,
    maxMemoryTokens: number = 32768  // 默认 32K
  ): Promise<MemoryAnt> {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);

    // 第一段：基础提示词
    const promptPath = join(__dirname, '../core/prompts/memory-ant.md');
    let basePrompt: string;

    try {
      basePrompt = readFileSync(promptPath, 'utf-8');
    } catch (error) {
      console.warn(`⚠️  无法加载记忆蚂蚁提示词: ${error}`);
      basePrompt = '你是记忆蚁群中的一只记忆蚂蚁。';
    }

    // 获取记忆文件路径
    const memoryDir = join(projectPath || process.cwd(), '.ant-colony/memory-ants', name);
    const memoryPath = join(memoryDir, 'memory.md');

    // 读取记忆文件并计算信息
    let memoryContent = '';
    let memoryTokenCount = 0;
    let memoryMd5 = '';

    if (existsSync(memoryPath)) {
      memoryContent = readFileSync(memoryPath, 'utf-8');
      // 简单估算：token 数 ≈ 字符数 / 4（这是粗略估计）
      memoryTokenCount = Math.ceil(memoryContent.length / 4);
      // 计算 MD5 作为唯一标识
      memoryMd5 = createHash('md5').update(memoryContent).digest('hex').substring(0, 8);
    }

    // 第二段：配置参数
    const configSection = `
---

# 📋 记忆空间配置

- **记忆空间容量**: ${maxMemoryTokens} tokens
- **记忆文件路径**: ${memoryPath}
- **记忆文件唯一标识**: ${memoryMd5 || '(未初始化)'}
- **当前记忆大小**: ${memoryTokenCount} tokens / ${maxMemoryTokens} tokens (${((memoryTokenCount / maxMemoryTokens) * 100).toFixed(1)}%)
- **记忆文件状态**: ${memoryTokenCount > 0 ? '已初始化' : '未初始化'}

${memoryTokenCount >= maxMemoryTokens * 0.9 ? '⚠️  **警告**: 记忆空间接近上限，请优先保存高价值信息！' : ''}

---

`;
    // 第三段：当前记忆内容
    const memorySection = `
# Memory load

---

${memoryContent}
`;

    // 组合三段式提示词
    const systemPrompt = basePrompt + configSection + memorySection;

    // 输出记忆空间信息
    if (!silent) {
      console.log(`💾 记忆空间容量: ${maxMemoryTokens} tokens`);
      console.log(`📄 当前记忆大小: ${memoryTokenCount} tokens (${memoryMd5 ? 'MD5: ' + memoryMd5 : '未初始化'})`);
    }

    const config: AntConfig = {
      name,
      role: 'memory',
      apiKey,
      baseUrl,
      projectPath,
      silent,
      systemPrompt
    };

    const ant = await Ant.create(config);
    return new MemoryAnt(ant, maxMemoryTokens);
  }

  async prompt(question: string): Promise<string> {
    return await this.ant.prompt(question);
  }

  getName(): string {
    return this.ant.getName();
  }

  isReady(): boolean {
    return this.ant.isReady();
  }

  /**
   * 获取记忆状态信息
   */
  getMemoryStatus(projectPath?: string): { tokenCount: number; maxTokens: number; usagePercent: number; md5: string } {
    const memoryDir = join(projectPath || process.cwd(), '.ant-colony/memory-ants', this.getName());
    const memoryPath = join(memoryDir, 'memory.md');

    let tokenCount = 0;
    let md5 = '';

    if (existsSync(memoryPath)) {
      const content = readFileSync(memoryPath, 'utf-8');
      tokenCount = Math.ceil(content.length / 4);
      md5 = createHash('md5').update(content).digest('hex').substring(0, 8);
    }

    const usagePercent = (tokenCount / this.maxMemoryTokens) * 100;

    return { tokenCount, maxTokens: this.maxMemoryTokens, usagePercent, md5 };
  }

  destroy(): void {
    this.ant.destroy();
  }
}
