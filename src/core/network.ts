import { MemoryAnt } from './memory-ant';
import { MasterAnt } from './master-ant';
import { LayerNetwork, type MemoryUnitConfig } from './layer-network';
import { loadConfig, createDefaultConfig, saveConfig } from '../persistence/config-loader';
import type { NetworkConfig } from '../types/config.types';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

interface ModelConfig {
  apiKey: string;
  baseUrl: string;
  maxTokens: number;
}

interface MemoryAntNetworkConfig {
  model: ModelConfig[];
}

export class MemoryAntNetwork {
  private config!: NetworkConfig;
  private bridge!: MasterAnt;
  private layerNetwork!: LayerNetwork;
  private baseDir: string;
  private configPath: string;
  private apiKey: string;
  private baseUrl?: string;
  private maxMemoryTokens: number = 32768;  // 默认 32K
  private projectPath: string;
  private silent: boolean = false;  // 静默模式
  private ready: boolean = false;

  private constructor(
    apiKey: string,
    baseDir: string,
    projectPath: string,
    silent: boolean = false
  ) {
    this.apiKey = apiKey;
    this.baseDir = baseDir;
    this.configPath = join(baseDir, 'ants.json');  // 默认配置文件路径
    this.projectPath = projectPath;
    this.silent = silent;
  }

  /**
   * 工厂方法 - 异步创建 MemoryAntNetwork
   */
  static async create(
    configPath: string,
    apiKey: string,
    baseDir: string = './ant-colony/memory-ants',
    projectPath: string = process.cwd(),
    silent: boolean = false
  ): Promise<MemoryAntNetwork> {
    const network = new MemoryAntNetwork(apiKey, baseDir, projectPath, silent);
    network.configPath = configPath;  // 保存配置文件路径

    // 加载 model 配置（如果存在）
    network.loadModelConfig(baseDir);

    // 1. 加载配置
    try {
      network.config = loadConfig(configPath);
    } catch (error) {
      // 配置不存在，创建默认配置
      network.config = createDefaultConfig();
      saveConfig(configPath, network.config);
    }

    // 2. 初始化分层网络（异步）
    network.layerNetwork = await network.initLayerNetwork();

    // 3. 初始化主控蚂蚁（传递 baseUrl、projectPath 和 silent）
    network.bridge = await MasterAnt.create(
      network.config.bridge,
      network.layerNetwork,
      apiKey,
      network.baseUrl,
      network.projectPath,
      network.silent
    );

    network.ready = true;
    return network;
  }

  /**
   * 加载 model 配置
   * 配置文件位于 .ant-colony/config.json
   */
  private loadModelConfig(antsDir: string): void {
    // 从 antsDir 向上一层找到 .ant-colony 目录
    const colonyDir = join(antsDir, '..');
    const configPath = join(colonyDir, 'config.json');

    if (existsSync(configPath)) {
      try {
        const content = readFileSync(configPath, 'utf-8');
        const config: MemoryAntNetworkConfig = JSON.parse(content);

        if (config.model && config.model.length > 0) {
          const modelConfig = config.model[0];
          this.apiKey = modelConfig.apiKey;
          this.baseUrl = modelConfig.baseUrl;
          this.maxMemoryTokens = modelConfig.maxTokens ?? 32768;  // 默认 32K
          if (!this.silent) {
            console.log(`✅ 已加载 API 配置: baseUrl=${modelConfig.baseUrl}, maxMemoryTokens=${this.maxMemoryTokens}`);
          }
        }
      } catch (error) {
        if (!this.silent) {
          console.error(`加载 model 配置失败: ${error}`);
        }
      }
    } else {
      if (!this.silent) {
        console.log(`⚠️  未找到配置文件: ${configPath}`);
      }
    }
  }

  async query(question: string): Promise<string> {
    // 通过主控蚂蚁处理
    return await this.bridge.process(question);
  }

  /**
   * 与特定记忆蚂蚁对话
   */
  async talkTo(antName: string, question: string): Promise<string> {
    return await this.bridge.talkTo(antName, question);
  }

  /**
   * 初始化项目 - 自动分析并生成配置
   */
  async init(configPath?: string): Promise<void> {
    const targetConfigPath = configPath || join(this.baseDir, 'ants.json');
    await this.bridge.init(targetConfigPath);
  }

  async learn(knowledge: string): Promise<void> {
    // 学习功能已集成到 query 中，系统会自动判断
    // 如果需要强制学习，可以通过特殊前缀实现
    const learnQuestion = `记住：${knowledge}`;
    await this.bridge.process(learnQuestion);
  }

  /**
   * 批量学习项目文件 - 多轮学习直到记忆填充到 90%
   */
  async learnProject(projectPath: string = this.projectPath): Promise<void> {
    console.log(`\n🎓 记忆蚁群学习模式（智能多轮学习）\n`);
    console.log(`📂 项目路径: ${projectPath}\n`);

    // 获取所有 L0 记忆蚂蚁
    const layer = this.layerNetwork.getLayers().get(0);
    if (!layer || layer.length === 0) {
      console.log('❌ 没有可用的记忆蚂蚁');
      return;
    }

    console.log(`📋 分配学习任务：\n`);

    // 并行学习
    const learnPromises = layer.map(async (ant: MemoryAnt) => {
      const config = this.layerNetwork.getMemoryConfigs().get(ant.getName());
      const description = config?.description || ant.getName();

      console.log(`  ⚙️  ${description} (${ant.getName()}) 开始学习...\n`);

      let round = 1;
      const maxRounds = 3;  // 最多学习 3 轮
      let shouldContinue = true;

      while (shouldContinue) {
        console.log(`  🔄 第 ${round} 轮学习...`);

        // 获取当前记忆状态
        const status = ant.getMemoryStatus(projectPath);
        const { tokenCount, maxTokens, usagePercent, md5 } = status;

        console.log(`  📊 当前记忆: ${tokenCount} tokens / ${maxTokens} tokens (${usagePercent.toFixed(1)}%) [MD5: ${md5 || '未初始化'}]`);

        // 根据使用率决定学习策略
        let learnPrompt = '';

        if (usagePercent < 70) {
          // 必须继续学习
          learnPrompt = `[学习任务 - 第 ${round} 轮]
项目路径：${projectPath}
负责领域：${description}

**当前记忆状态**：${tokenCount} tokens / ${maxTokens} tokens (${usagePercent.toFixed(1)}%)
**目标**：记忆填充率应达到 70%-90%

**任务**：
1. 探索项目目录，识别与你领域相关的文件
2. 提取关键知识并使用 write 工具更新你的 memory.md 文件
3. **重点关注**：优先学习核心文件、关键代码、重要配置
4. **质量要求**：只保存高价值、高密度的信息

记忆文件路径：.ant-colony/memory-ants/${ant.getName()}/memory.md

完成后请回复"已学习完成"。`;
        } else if (usagePercent >= 70 && usagePercent < 90) {
          // 建议学习，提醒信息提炼
          learnPrompt = `[学习任务 - 第 ${round} 轮]
项目路径：${projectPath}
负责领域：${description}

**当前记忆状态**：${tokenCount} tokens / ${maxTokens} tokens (${usagePercent.toFixed(1)}%)
**状态**：记忆填充率良好，建议继续学习以达到 90%

**任务**：
1. 探索项目目录，识别与你领域相关的文件
2. 提取关键知识并使用 write 工具更新你的 memory.md 文件
3. **信息提炼**：注意精简已有内容，去除冗余信息
4. **质量优先**：优先保存核心、关键、高价值的信息

记忆文件路径：.ant-colony/memory-ants/${ant.getName()}/memory.md

完成后请回复"已学习完成"。`;
        } else if (usagePercent >= 90 && usagePercent < 100) {
          // 不触发，结束学习
          console.log(`  ✅ ${description} 记忆填充率 ${usagePercent.toFixed(1)}% 已达标，停止学习\n`);
          shouldContinue = false;
          break;
        } else {
          // > 100%，要求信息提炼压缩
          learnPrompt = `[记忆压缩任务 - 第 ${round} 轮]
项目路径：${projectPath}
负责领域：${description}

**⚠️ 警告**：当前记忆大小 ${tokenCount} tokens 已超过容量 ${maxTokens} tokens！

**任务**：
1. 使用 read 工具读取当前的 memory.md 文件
2. **信息提炼**：识别并删除低价值、冗余、过时的内容
3. **结构优化**：使用列表、表格、代码块等格式提高信息密度
4. **关键保留**：只保留最核心、最重要的信息
5. 使用 write 工具重写 memory.md，确保大小在 ${maxTokens} tokens 以内

记忆文件路径：.ant-colony/memory-ants/${ant.getName()}/memory.md

**目标**：将记忆压缩到 ${maxTokens} tokens 的 90% 左右（约 ${Math.floor(maxTokens * 0.9)} tokens）

完成后请回复"记忆已压缩"。`;
        }

        try {
          await ant.prompt(learnPrompt);

          // 学习后再次检查状态
          const newStatus = ant.getMemoryStatus(projectPath);
          console.log(`  📈 更新后记忆: ${newStatus.tokenCount} tokens / ${newStatus.maxTokens} tokens (${newStatus.usagePercent.toFixed(1)}%)`);

          // 如果使用率 >= 90% 且 < 100%，结束学习
          if (newStatus.usagePercent >= 90 && newStatus.usagePercent < 100) {
            console.log(`  ✅ ${description} 记忆填充率达标 (${newStatus.usagePercent.toFixed(1)}%)，学习完成\n`);
            shouldContinue = false;
          } else if (newStatus.usagePercent >= 100) {
            // 如果超过 100%，继续压缩
            console.log(`  ⚠️  ${description} 记忆超限 (${newStatus.usagePercent.toFixed(1)}%)，继续压缩...`);
            round++;
          } else {
            // 继续学习
            round++;
            // 防止无限循环，最多 3 轮
            if (round > maxRounds) {
              console.log(`  ⏹️  ${description} 已达到最大学习轮数 (${maxRounds})，停止学习\n`);
              shouldContinue = false;
            }
          }
        } catch (error) {
          console.log(`  ❌ ${description} 第 ${round} 轮失败: ${error}`);
          shouldContinue = false;
        }
      }
    });

    await Promise.all(learnPromises);

    console.log(`\n✅ 学习完成！\n`);
    console.log(`💡 提示：每个记忆蚂蚁已将学习到的知识保存到其 memory.md 文件中。`);
    console.log(`   你可以使用 "memory-ant status" 查看记忆状态。\n`);
  }

  getStatus(): any {
    return {
      totalLayers: this.config.network.layers,
      bridge: this.config.bridge,
      network: this.bridge.getStatus()
    };
  }

  /**
   * 初始化分层网络
   * 根据配置文件动态创建层数
   */
  private async initLayerNetwork(): Promise<LayerNetwork> {
    // 传递 silent 和 projectPath 参数到 LayerNetwork
    const network = new LayerNetwork(undefined, this.silent, this.projectPath);

    // 加载配置
    const memoryConfigs = new Map<string, MemoryUnitConfig>();
    const configData = this.loadAntsConfig();

    // 解析配置到 Map 中
    if (configData && configData.memoryUnits) {
      for (const [antName, config] of Object.entries(configData.memoryUnits)) {
        memoryConfigs.set(antName, config as MemoryUnitConfig);
      }
    }

    network.setMemoryConfigs(memoryConfigs);

    // 从配置文件读取层数，如果没有配置则默认为 2
    const numLayers = configData?.network?.layers || 2;
    if (!this.silent) {
      console.log(`📊 配置层数: ${numLayers}`);
    }

    // 创建各层蚂蚁
    for (let i = 0; i < numLayers; i++) {
      const layerAnts: MemoryAnt[] = [];

      // 使用 layerStructure 确定每层的蚂蚁，如果没有则每层创建 3 个
      let antsInLayer: string[];
      if (configData?.layerStructure && configData.layerStructure[i]) {
        antsInLayer = configData.layerStructure[i];
      } else {
        // 默认每层 3 个蚂蚁
        antsInLayer = [];
        for (let j = 0; j < 3; j++) {
          const antName = `memory-${i}-${j}`;
          if (memoryConfigs.has(antName)) {
            antsInLayer.push(antName);
          }
        }
      }

      // 为配置中的蚂蚁创建实例（传递 silent 和 maxMemoryTokens 参数）
      for (const antName of antsInLayer) {
        const { MemoryAnt } = await import('./memory-ant');
        const ant = await MemoryAnt.create(
          antName,
          this.apiKey,
          this.baseUrl,
          this.projectPath,
          this.silent,
          this.maxMemoryTokens
        );
        layerAnts.push(ant);
        if (!this.silent) {
          console.log(`  ✅ 创建蚂蚁: ${antName}`);
        }
      }

      if (layerAnts.length > 0) {
        network.addLayer(i, layerAnts);
        if (!this.silent) {
          console.log(`📌 第 ${i} 层创建完成，包含 ${layerAnts.length} 个蚂蚁\n`);
        }
      }
    }

    return network;
  }

  /**
   * 加载蚂蚁配置
   */
  private loadAntsConfig(): any {
    if (existsSync(this.configPath)) {
      try {
        const content = readFileSync(this.configPath, 'utf-8');
        return JSON.parse(content);
      } catch (error) {
        if (!this.silent) {
          console.error(`加载配置失败 ${this.configPath}: ${error}`);
        }
      }
    } else {
      if (!this.silent) {
        console.log(`⚠️  配置文件不存在: ${this.configPath}`);
      }
    }

    return null;
  }

  destroy(): void {
    // 清理所有资源
    this.bridge.destroy();
  }
}
