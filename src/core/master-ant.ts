import { Ant, AntConfig } from './ant';
import { LayerNetwork } from './layer-network';
import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';
import { init_prompt, system_prompt } from './prompts/master-ant';

/**
 * 从 Markdown 表格中提取 memory-X-Y 配置
 * 支持格式:
 * | 层级 | ID | 描述 |
 * |------|-----|------|
 * | L0-技能 | memory-0-0 | 前端技能（Vue3...） |
 * 同时支持从表格行中提取 L0/L1 层级的记忆单元描述
 */
function extractFromMarkdownTable(response: string): string | null {
  const lines = response.split('\n');
  const config: Record<string, string> = {};

  // 用于跟踪当前处理的层级
  let currentLayer = -1;
  let layerIndex = [0, 0]; // [L0索引, L1索引]

  for (const line of lines) {
    const trimmed = line.trim();

    // 检测层级标记
    if (trimmed.includes('**L0') || trimmed.includes('L0-') || /第\s*0\s*层/.test(trimmed)) {
      currentLayer = 0;
      layerIndex = [0, 0]; // 重置 L0 索引
    } else if (trimmed.includes('**L1') || trimmed.includes('L1-') || /第\s*1\s*层/.test(trimmed)) {
      currentLayer = 1;
      layerIndex = [3, 0]; // L1 从 memory-1-0 开始编号
    }

    // 匹配表格行
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) {
      continue;
    }

    // 跳过表头和分隔线
    if (trimmed.includes('---') || trimmed.includes('|:--') ||
        trimmed.includes('| 领域') || trimmed.includes('| 层级') ||
        trimmed.includes('| 模块')) {
      continue;
    }

    // 解析单元格
    const cells = trimmed
      .split('|')
      .slice(1, -1)
      .map(cell => cell.trim().replace(/\*\*/g, '').replace(/`/g, ''));

    // 检查是否有 memory-X-Y 格式的 ID
    let foundAntId: string | null = null;
    let description: string | null = null;

    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const idMatch = cell.match(/memory-\d-\d/);
      if (idMatch) {
        foundAntId = idMatch[0];
        // 描述通常在同一行的其他单元格中
        for (let j = 0; j < cells.length; j++) {
          if (j !== i && cells[j] && cells[j].length > 3 && !cells[j].match(/memory-\d-\d/)) {
            description = cells[j];
            break;
          }
        }
        break;
      }
    }

    // 如果没有找到显式 ID，但有描述，则根据当前层级自动分配
    if (!foundAntId && currentLayer >= 0) {
      for (const cell of cells) {
        if (cell && cell.length > 3 && !cell.match(/memory-\d-\d/) &&
            (cell.includes('技能') || cell.includes('问题') || cell.includes('坑') ||
             cell.includes('联调') || cell.includes('迁移') || cell.includes('配置'))) {
          const antId = `memory-${currentLayer}-${layerIndex[currentLayer]}`;
          description = cell;

          // 检查是否已存在
          if (!config[antId]) {
            config[antId] = description;
            layerIndex[currentLayer]++;
            break;
          }
        }
      }
    } else if (foundAntId && description && !config[foundAntId]) {
      config[foundAntId] = description;
    }
  }

  // 如果成功提取到配置，转换为 JSON 字符串
  if (Object.keys(config).length >= 3) {
    return JSON.stringify(config);
  }

  return null;
}

/**
 * 主控蚂蚁 - 网络的入口和出口
 */
export class MasterAnt {
  private ant!: Ant;
  private layerNetwork: LayerNetwork;
  private projectPath: string;
  private silent: boolean = false;  // 静默模式

  private constructor(layerNetwork: LayerNetwork, projectPath: string, silent: boolean = false) {
    this.layerNetwork = layerNetwork;
    this.projectPath = projectPath;
    this.silent = silent;
  }

  /**
   * 工厂方法 - 异步创建 MasterAnt
   */
  static async create(
    name: string,
    layerNetwork: LayerNetwork,
    apiKey: string,
    baseUrl?: string,
    projectPath: string = process.cwd(),
    silent: boolean = false
  ): Promise<MasterAnt> {
    if (!silent) {
      console.log(`\n🔧 MasterAnt.create: 创建 MasterAnt "${name}"`);
    }

    const config: AntConfig = {
      name,
      role: 'master',
      apiKey,
      baseUrl,
      projectPath,
      systemPrompt: system_prompt,  // 使用 master_system.md 作为系统提示词
      silent
    };

    if (!silent) {
      console.log(`🔧 config.systemPrompt 长度: ${(config.systemPrompt || '').length} 字符`);
    }

    const ant = await Ant.create(config);
    const masterAnt = new MasterAnt(layerNetwork, projectPath, silent);
    masterAnt.ant = ant;
    return masterAnt;
  }

  /**
   * 处理用户请求 - 转发给分层网络
   */
  async process(question: string): Promise<string> {
    // 直接转发给分层网络
    const result = await this.layerNetwork.process(question);
    return result;
  }

  /**
   * 与特定记忆蚂蚁对话
   */
  async talkTo(antName: string, question: string): Promise<string> {
    // 直接转发给分层网络
    const result = await this.layerNetwork.talkTo(antName, question);
    return result;
  }

  /**
   * 初始化项目 - 自动分析并生成配置
   */
  async init(configPath: string): Promise<void> {
    if (!this.silent) {
      console.log(`\n🔍 正在分析项目: ${this.projectPath}`);
      console.log(`📁 配置路径: ${configPath}\n`);
      console.log('🤖 正在请求 AI 分析...\n');
    }

    // 发送 init_prompt 作为消息内容
    const response = await this.ant.prompt(init_prompt);

    if (!this.silent) {
      console.log(`\n📝 AI 响应长度: ${response.length} 字符`);
    }

    if (!response || response.length === 0) {
      throw new Error('AI 返回空响应');
    }

    if (!this.silent) {
      console.log('📝 响应内容预览:', response.substring(0, 300) + '...\n');
    }

    // 提取 JSON - 支持多种格式
    let jsonStr = '';

    // 方式1: 提取 ```json ... ``` 代码块（必须内容以 { 开头才是有效 JSON）
    const jsonCodeBlockMatch = response.match(/```json\s*(\{[\s\S]*?\})\s*```/);
    if (jsonCodeBlockMatch) {
      jsonStr = jsonCodeBlockMatch[1];
      if (!this.silent) console.log('✅ 从 ```json 代码块提取');
    } else {
      // 方式2: 提取 ``` ... ``` 代码块（检查是否以 { 开头）
      const codeBlockMatch = response.match(/```\s*(\{[\s\S]*?\})\s*```/);
      if (codeBlockMatch) {
        jsonStr = codeBlockMatch[1];
        if (!this.silent) console.log('✅ 从 ``` 代码块提取');
      } else {
        // 方式3: 从 Markdown 表格提取
        const tableMatch = extractFromMarkdownTable(response);
        if (tableMatch) {
          jsonStr = tableMatch;
          if (!this.silent) console.log('✅ 从 Markdown 表格提取');
        } else {
          // 方式4: 宽松匹配 { ... }
          const jsonMatch = response.match(/\{[\s\S]*?\}/);
          if (jsonMatch) {
            jsonStr = jsonMatch[0];
            if (!this.silent) console.log('✅ 从纯 JSON 提取');
          }
        }
      }
    }

    if (!jsonStr) {
      console.error('❌ 无法从响应中提取 JSON');
      console.error('完整 AI 响应:', response);
      throw new Error('无法提取 JSON 配置');
    }

    if (!this.silent) {
      console.log('提取的 JSON 长度:', jsonStr.length, '字符');
      console.log('JSON 预览:', jsonStr.substring(0, 200) + '...\n');
    }

    // 清理 JSON 字符串：移除注释
    const cleanedJson = jsonStr
      .split('\n')
      .map(line => {
        // 移除行内注释 (// ...)
        const commentIndex = line.indexOf('//');
        if (commentIndex !== -1) {
          line = line.substring(0, commentIndex);
        }
        return line;
      })
      .filter(line => line.trim() !== '')
      .join('\n');

    if (!this.silent) {
      console.log('清理后的 JSON:', cleanedJson.substring(0, 200) + '...\n');
    }

    // 解析 JSON
    let config;
    try {
      config = JSON.parse(cleanedJson);
      if (!this.silent) console.log('✅ JSON 解析成功');
    } catch (error) {
      console.error('❌ JSON 解析失败:', error);
      console.error('清理后的 JSON 字符串:', cleanedJson.substring(0, 500));
      console.error('\n完整 AI 响应:', response);
      throw new Error('无法解析配置 JSON');
    }

    // 验证配置格式 - 检查是否是简单的 { "memory-0-0": "description", ... } 格式
    if (Object.keys(config).length === 0) {
      throw new Error('配置为空');
    }

    // 检查键名格式（应该是 memory-X-Y 格式）
    const keys = Object.keys(config);
    const validKeys = keys.filter(k => /^memory-\d-\d$/.test(k));

    if (validKeys.length === 0) {
      throw new Error('配置格式错误：没有找到 memory-X-Y 格式的键');
    }

    if (!this.silent) {
      console.log(`✅ 找到 ${validKeys.length} 个记忆单元配置`);
    }

    // 转换为标准格式
    const memoryUnits: any = {};
    for (const [key, description] of Object.entries(config)) {
      if (/^memory-\d-\d$/.test(key)) {
        const [, layer] = key.split('-').map(Number);
        memoryUnits[key] = {
          description: String(description),
          layer: layer
        };
      }
    }

    // 生成 layerStructure
    const layer0Units = Object.keys(memoryUnits).filter(k => k.startsWith('memory-0-')).sort();
    const layer1Units = Object.keys(memoryUnits).filter(k => k.startsWith('memory-1-')).sort();

    // 保存到配置文件
    const fullConfig = {
      network: {
        type: 'layered',
        layers: 2
      },
      bridge: 'master-ant',
      memoryUnits,
      layerStructure: [
        layer0Units,
        layer1Units
      ]
    };

    if (!this.silent) {
      console.log('💾 正在保存配置...\n');
    }
    writeFileSync(configPath, JSON.stringify(fullConfig, null, 2), 'utf-8');

    if (!this.silent) {
      console.log(`\n✅ 配置已生成: ${configPath}`);
      console.log('\n📊 记忆单元分配：');
      for (const [key, value] of Object.entries(memoryUnits)) {
        console.log(`  ${key}: ${(value as any).description}`);
      }
      console.log();
    }
  }

  /**
   * 获取网络状态
   */
  getStatus(): any {
    return this.layerNetwork.getStatus();
  }

  getName(): string {
    return this.ant.getName();
  }

  destroy(): void {
    this.ant.destroy();
    this.layerNetwork.destroy();
  }
}
