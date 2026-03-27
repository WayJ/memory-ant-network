import { MemoryAnt } from './memory-ant';
import { appendFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

export interface LayerResult {
  layer: number;
  antName: string;
  result: string;
  subLayerResults?: LayerResult[]; // 下一层的结果
}

export interface MemoryUnitConfig {
  description: string;
}

export class LayerNetwork {
  private layers: Map<number, MemoryAnt[]>; // layerIndex -> [ant1, ant2, ant3]
  private memoryConfigs: Map<string, MemoryUnitConfig>; // antName -> config
  private silent: boolean = false;  // 静默模式
  private projectPath: string;  // 项目路径
  private queryLogPath: string;  // 查询日志文件路径

  constructor(configs?: Map<string, MemoryUnitConfig>, silent: boolean = false, projectPath: string = process.cwd()) {
    this.layers = new Map();
    this.memoryConfigs = configs || new Map();
    this.silent = silent;
    this.projectPath = projectPath;
    this.queryLogPath = join(projectPath, '.ant-colony/memory-ants/query.log');

    // 确保日志目录存在
    const logDir = join(projectPath, '.ant-colony/memory-ants');
    if (!existsSync(logDir)) {
      mkdirSync(logDir, { recursive: true });
    }
  }

  /**
   * 获取所有层
   */
  getLayers(): Map<number, MemoryAnt[]> {
    return this.layers;
  }

  /**
   * 获取记忆单元配置
   */
  getMemoryConfigs(): Map<string, MemoryUnitConfig> {
    return this.memoryConfigs;
  }

  /**
   * 添加层
   * @param layerIndex 层索引 (0, 1, 2)
   * @param ants 该层的蚂蚁数组
   */
  addLayer(layerIndex: number, ants: MemoryAnt[]): void {
    this.layers.set(layerIndex, ants);
  }

  /**
   * 设置记忆单元配置
   */
  setMemoryConfigs(configs: Map<string, MemoryUnitConfig>): void {
    this.memoryConfigs = configs;
  }

  /**
   * 处理请求 - 并行查询 L0 层的所有蚂蚁，简单拼接结果
   *
   * 流程：
   * 1. 查询模式：基于记忆 + 文件搜索回答问题（不更新记忆）
   * 2. 记忆更新：异步触发蚂蚁更新 memory.md（不阻塞回答）
   */
  async process(input: string): Promise<string> {
    const layer = this.layers.get(0);
    if (!layer || layer.length === 0) {
      return '❌ 没有可用的记忆单元';
    }

    // 显示查询开始（即使在 silent 模式也显示）
    console.log(`\n🔍 正在并行查询 ${layer.length} 个记忆单元...\n`);

    // 阶段1：查询模式 - 快速回答
    const queryPromises = layer.map(async (ant) => {
      const config = this.memoryConfigs.get(ant.getName());
      const description = config?.description || ant.getName();

      // 显示开始信息（类似 Claude Code 的 tool 调用）
      console.log(`⚙️  ${description} 正在思考...`);

      try {
        // 查询模式提示词：只回答，不更新记忆
        const queryPrompt = `[查询模式]
项目路径：当前项目目录
负责领域：${description}

**用户问题**：${input}

**任务**：
1. 基于你的 memory.md 记忆回答问题
2. 如果记忆不足，可以使用 read 工具搜索相关文件
3. **重要**：此阶段不要更新 memory.md
4. 尽可能简洁、准确地回答问题

**记忆文件路径**：.ant-colony/memory-ants/${ant.getName()}/memory.md`;

        const response = await ant.prompt(queryPrompt);
        console.log(`✅ ${description} 完成`);
        return {
          antName: ant.getName(),
          description,
          response,
          ant  // 保存 ant 引用，用于后续更新记忆
        };
      } catch (error) {
        console.log(`❌ ${description} 失败: ${error}`);
        return {
          antName: ant.getName(),
          description,
          response: `处理出错: ${error}`,
          ant
        };
      }
    });

    const results = await Promise.all(queryPromises);

    // 用 markdown 格式拼接结果
    let markdown = `# 查询结果\n\n`;
    markdown += `**问题**: ${input}\n\n`;
    markdown += `---\n\n`;

    for (const result of results) {
      markdown += `## ${result.description} \n`;
      markdown += `_来源: ${result.antName}_\n\n`;
      markdown += `${result.response}\n\n`;
      markdown += `---\n\n`;
    }

    // 记录查询日志
    this.logQuery(input, markdown);

    // 阶段2：异步更新记忆（不阻塞回答）
    console.log(`\n💾 后台更新记忆中...\n`);

    // 异步触发记忆更新，不等待完成
    for (const result of results) {
      if (!result.ant || result.response.startsWith('处理出错')) {
        continue;
      }

      const config = this.memoryConfigs.get(result.antName);
      const description = config?.description || result.antName;

      // 异步执行记忆更新
      result.ant.prompt(`[记忆更新模式]
刚才回答了问题：${input}

**任务**：
将刚才的回答中涉及的新知识、信息补充到你的 memory.md 文件中。

**步骤**：
1. 回顾刚才的回答内容
2. 识别有价值的新信息
3. 使用 read 工具补充相关文件内容（如果需要）
4. 使用 write 工具更新 memory.md
5. 记忆要精简、结构化、高密度

**记忆文件路径**：.ant-colony/memory-ants/${result.antName}/memory.md

**重要**：
- 只更新真正有价值的新信息
- 避免重复已有内容
- 保持记忆文件简洁（控制在5000字符以内）
- 完成后简单回复"记忆已更新"`).catch((error: unknown) => {
        if (!this.silent) {
          console.log(`⚠️  ${description} 记忆更新失败: ${error}`);
        }
      });
    }

    // 立即返回回答，不等待记忆更新完成
    return markdown;
  }

  /**
   * 与特定蚂蚁对话（用于交互式模式）
   */
  async talkTo(antName: string, input: string): Promise<string> {
    // 在所有层中查找指定的蚂蚁
    for (const ants of this.layers.values()) {
      const ant = ants.find(a => a.getName() === antName);
      if (ant) {
        const config = this.memoryConfigs.get(antName);
        const description = config?.description || antName;

        // 显示开始信息（即使在 silent 模式也显示）
        console.log(`\n⚙️  ${description} 正在思考...\n`);

        try {
          const response = await ant.prompt(input);
          return response;
        } catch (error) {
          return `❌ 处理出错: ${error}`;
        }
      }
    }

    return `❌ 未找到记忆单元: ${antName}`;
  }

  /**
   * 获取网络状态
   */
  getStatus(): any {
    const layersInfo: any[] = [];

    for (const [layerIndex, ants] of this.layers.entries()) {
      const antsInfo = ants.map(ant => {
        const config = this.memoryConfigs.get(ant.getName());
        return {
          name: ant.getName(),
          description: config?.description || '',
          ready: ant.isReady()
        };
      });

      layersInfo.push({
        layer: layerIndex,
        ants: antsInfo
      });
    }

    return {
      totalLayers: this.layers.size,
      layers: layersInfo
    };
  }

  /**
   * 记录查询日志
   */
  private logQuery(query: string, answer: string): void {
    try {
      const now = new Date();
      const timestamp = now.toISOString();
      const formattedTime = now.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

      const logEntry = `---
# 查询记录

**时间**: ${formattedTime} (${timestamp})
**项目路径**: ${this.projectPath}
**查询时间**: ${now.getTime()}

## 问题

${query}

## 回答

${answer}

`;
      appendFileSync(this.queryLogPath, logEntry, 'utf-8');
    } catch (error) {
      // 日志记录失败不影响主流程
      if (!this.silent) {
        console.warn(`⚠️  查询日志记录失败: ${error}`);
      }
    }
  }

  /**
   * 销毁网络
   */
  destroy(): void {
    for (const ants of this.layers.values()) {
      for (const ant of ants) {
        ant.destroy();
      }
    }
    this.layers.clear();
  }
}
