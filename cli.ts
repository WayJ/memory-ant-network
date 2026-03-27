#!/usr/bin/env bun
import { MemoryAntNetwork } from './src/core/network';
import { MemoryAnt } from './src/core/memory-ant';
import { join } from 'path';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';

interface ModelConfig {
  apiKey: string;
  baseUrl: string;
  maxTokens: number;
}

interface MemoryAntConfig {
  model: ModelConfig[];
}

/**
 * 加载配置（从 .ant-colony/config.json）
 */
function loadConfig(rootDir: string = process.cwd()): ModelConfig | null {
  const configPath = join(rootDir, '.ant-colony/config.json');

  if (!existsSync(configPath)) {
    return null;
  }

  try {
    const content = readFileSync(configPath, 'utf-8');
    const config: MemoryAntConfig = JSON.parse(content);

    if (config.model && config.model.length > 0) {
      return config.model[0];
    }
  } catch (error) {
    console.error(`❌ 加载配置失败: ${error}`);
  }

  return null;
}

/**
 * 从环境变量加载配置（兼容旧方式）
 */
function loadFromEnv(): ModelConfig | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return null;
  }

  return {
    apiKey,
    baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
    maxTokens: 32768
  };
}

/**
 * 获取模型配置
 */
function getModelConfig(rootDir: string = process.cwd()): ModelConfig {
  // 优先从配置文件加载
  let config = loadConfig(rootDir);

  // 如果配置文件不存在，尝试从环境变量加载
  if (!config) {
    config = loadFromEnv();
  }

  // 如果还是没有，返回错误
  if (!config) {
    console.error('❌ 错误: 未找到 API 配置');
    console.error('\n💡 请选择以下方式之一配置:\n');
    console.error('方式1: 创建配置文件');
    console.error('   在 .ant-colony/config.json 中配置:');
    console.error('   {');
    console.error('     "model": [{');
    console.error('       "apiKey": "your-key",');
    console.error('       "baseUrl": "baseUrl",');
    console.error('       "maxTokens": 32768');
    console.error('     }]');
    console.error('   }\n');
    console.error('方式2: 使用环境变量');
    console.error('   export ANTHROPIC_API_KEY=your_key');
    console.error('   export ANTHROPIC_BASE_URL=baseUrl \n');
    process.exit(1);
  }

  return config;
}

async function setup(rootDir: string = process.cwd()) {
  console.log('🐜 记忆蚁群系统 - 初始化\n');

  // 创建 .ant-colony 目录和 memory-ants 子目录
  const colonyDir = join(rootDir, '.ant-colony');
  const antsDir = join(colonyDir, 'memory-ants');
  if (!existsSync(antsDir)) {
    mkdirSync(antsDir, { recursive: true });
  }

  // 检查是否有配置
  const modelConfig = loadConfig(rootDir) || loadFromEnv();

  // 创建默认配置文件（放在 .ant-colony 目录）
  const configPath = join(colonyDir, 'config.json');
  if (!existsSync(configPath) && modelConfig) {
    const config: MemoryAntConfig = {
      model: [modelConfig]
    };
    writeFileSync(configPath, JSON.stringify(config, null, 2));
  }

  // 创建网络配置（放在 memory-ants 子目录）
  const antsConfigPath = join(antsDir, 'ants.json');
  const networkConfig = {
    network: {
      type: 'layered',
      layers: 2
    },
    bridge: 'master-ant',
    memoryUnits: {},  // 由 init 命令生成
    layerStructure: [
      ['memory-0-0', 'memory-0-1', 'memory-0-2'],  // 第0层：宏观
      ['memory-1-0', 'memory-1-1', 'memory-1-2']   // 第1层：微观
    ]
  };
  writeFileSync(antsConfigPath, JSON.stringify(networkConfig, null, 2));

  // 创建记忆目录（2层 x 3个 = 6个蚂蚁）
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 3; j++) {
      const antDir = join(antsDir, `memory-${i}-${j}`);
      if (!existsSync(antDir)) {
        mkdirSync(antDir, { recursive: true });
      }
      const memoryFile = join(antDir, 'memory.md');
      if (!existsSync(memoryFile)) {
        writeFileSync(memoryFile, `# Memory Ant: memory-${i}-${j}\n\n创建时间: ${new Date().toISOString()}\n\n## 对话历史\n\n暂无记忆\n`);
      }
    }
  }

  // 创建 coordinator 目录
  const coordinatorDir = join(antsDir, 'coordinator-ant');
  if (!existsSync(coordinatorDir)) {
    mkdirSync(coordinatorDir, { recursive: true });
  }

  console.log(`✅ 记忆网络已初始化！\n`);
  console.log(`📊 网络信息:`);
  console.log(`   - 规模: 3x3 = 9 个记忆单元`);
  console.log(`   - 位置: ${antsDir}`);
  console.log(`   - 配置: ${configPath}`);

  if (modelConfig) {
    console.log(`\n🔑 API 配置:`);
    console.log(`   - BaseURL: ${modelConfig.baseUrl}`);
    console.log(`   - MaxTokens: ${modelConfig.maxTokens}`);
  }

  console.log(`\n📝 使用方法:`);
  console.log(`   memory-ant query "登录组件在哪？"`);
  console.log(`   memory-ant learn "登录组件在 src/components/Login.vue"`);
  console.log(`   memory-ant status\n`);
}

async function query(question: string, rootDir: string = process.cwd()) {
  const antsDir = join(rootDir, '.ant-colony', 'memory-ants');
  const configPath = join(antsDir, 'ants.json');
  const modelConfig = getModelConfig(rootDir);

  if (!existsSync(configPath)) {
    console.error(`❌ 错误: 记忆网络未初始化`);
    console.log(`\n💡 请先运行: memory-ant setup\n`);
    process.exit(1);
  }

  try {
    // Network 会自动从 config.json 加载配置，启用静默模式
    const network = await MemoryAntNetwork.create(
      configPath,
      modelConfig.apiKey,  // 会从 config.json 重新加载
      antsDir,
      rootDir,  // 传递项目路径
      true  // silent: true - 启用静默模式
    );

    const answer = await network.query(question);
    console.log(`💡 ${answer}\n`);

    // 等待记忆更新在后台完成（最多30秒）
    console.log(`⏳ 等待记忆更新完成（最多30秒）...\n`);
    await new Promise(resolve => setTimeout(resolve, 30000));
    console.log(`✅ 记忆更新窗口结束\n`);

    network.destroy();
  } catch (error) {
    console.error(`❌ 查询失败: ${error}\n`);
    process.exit(1);
  }
}

async function learnCmd(rootDir: string = process.cwd()) {
  const antsDir = join(rootDir, '.ant-colony', 'memory-ants');
  const configPath = join(antsDir, 'ants.json');
  const modelConfig = getModelConfig(rootDir);

  if (!existsSync(configPath)) {
    console.error(`❌ 错误: 记忆网络未初始化`);
    console.log(`\n💡 请先运行: memory-ant setup\n`);
    process.exit(1);
  }

  try {
    // 学习模式不需要静默，需要显示进度
    const network = await MemoryAntNetwork.create(
      configPath,
      modelConfig.apiKey,
      antsDir,
      rootDir,
      false  // silent: false - 显示学习进度
    );

    await network.learnProject(rootDir);
    network.destroy();
  } catch (error) {
    console.error(`❌ 学习失败: ${error}\n`);
    process.exit(1);
  }
}

async function initCmd(rootDir: string = process.cwd()) {
  const antsDir = join(rootDir, '.ant-colony', 'memory-ants');
  const configPath = join(antsDir, 'ants.json');
  const modelConfig = getModelConfig(rootDir);

  if (!existsSync(configPath)) {
    console.error(`❌ 错误: 记忆网络未初始化`);
    console.log(`\n💡 请先运行: memory-ant setup\n`);
    process.exit(1);
  }

  try {
    // init 命令不需要静默模式，需要显示详细信息
    const network = await MemoryAntNetwork.create(
      configPath,
      modelConfig.apiKey,
      antsDir,
      rootDir,
      false  // silent: false - init 模式需要显示详细信息
    );

    await network.init(configPath);
    network.destroy();
  } catch (error) {
    console.error(`❌ 初始化失败: ${error}\n`);
    process.exit(1);
  }
}

async function status(rootDir: string = process.cwd()) {
  const antsDir = join(rootDir, '.ant-colony', 'memory-ants');
  const configPath = join(antsDir, 'ants.json');

  if (!existsSync(configPath)) {
    console.error(`❌ 错误: 记忆网络未初始化`);
    console.log(`\n💡 请先运行: memory-ant setup\n`);
    process.exit(1);
  }

  try {
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    const memoryUnitCount = config.memoryUnits ? Object.keys(config.memoryUnits).length : 0;
    console.log('📊 记忆网络状态:\n');
    console.log(`   网络类型: ${config.network.type}`);
    console.log(`   网络层数: ${config.network.layers}`);
    console.log(`   记忆单元: ${memoryUnitCount} 个`);
    console.log(`   桥梁蚂蚁: ${config.bridge}`);
    console.log(`   存储位置: ${antsDir}\n`);

    // 显示配置信息
    const modelConfig = loadConfig(rootDir) || loadFromEnv();
    if (modelConfig) {
      console.log(`🔑 API 配置:`);
      console.log(`   BaseURL: ${modelConfig.baseUrl}`);
      console.log(`   MaxTokens: ${modelConfig.maxTokens}\n`);
    }

    // 显示记忆文件统计
    let totalFiles = 0;
    for (let i = 0; i < config.network.layers; i++) {
      for (let j = 0; j < 3; j++) {
        const memoryFile = join(antsDir, `memory-${i}-${j}`, 'memory.md');
        if (existsSync(memoryFile)) {
          totalFiles++;
        }
      }
    }
    console.log(`   记忆文件: ${totalFiles}/${config.network.layers * 3} 个\n`);

    // 显示记忆单元详情
    if (config.memoryUnits) {
      console.log('📋 记忆单元配置:');
      for (const [antId, antConfig] of Object.entries(config.memoryUnits)) {
        console.log(`   ${antId}: ${(antConfig as any).description}`);
      }
      console.log('');
    }
  } catch (error) {
    console.error(`❌ 状态查询失败: ${error}\n`);
    process.exit(1);
  }
}

/**
 * 与单个记忆蚂蚁对话
 */
async function talkCmd(antName: string, question: string, rootDir: string = process.cwd()) {
  const modelConfig = getModelConfig(rootDir);

  console.log(`\n🐜 单独对话模式`);
  console.log(`🎯 蚂蚁: ${antName}`);
  console.log(`📝 问题: ${question}\n`);

  try {
    // 创建单个记忆蚂蚁（启用静默模式）
    const ant = await MemoryAnt.create(
      antName,
      modelConfig.apiKey,
      modelConfig.baseUrl,
      rootDir,
      true  // silent: true - 启用静默模式
    );

    if (!ant.isReady()) {
      console.error('❌ 蚂蚁未就绪\n');
      process.exit(1);
    }

    // 发送问题并获取响应
    const startTime = Date.now();
    const answer = await ant.prompt(question);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`\n💬 ${antName} 的回答:\n`);
    console.log(answer);
    console.log(`\n⏱️  耗时: ${duration}秒\n`);

    // 清理
    ant.destroy();
  } catch (error) {
    console.error(`\n❌ 错误: ${error}\n`);
    process.exit(1);
  }
}

async function interactive(rootDir: string = process.cwd()) {
  const antsDir = join(rootDir, '.ant-colony', 'memory-ants');
  const configPath = join(antsDir, 'ants.json');
  const modelConfig = getModelConfig(rootDir);

  if (!existsSync(configPath)) {
    console.error(`❌ 错误: 记忆网络未初始化`);
    console.log(`\n💡 请先运行: memory-ant setup\n`);
    process.exit(1);
  }

  // 创建 readline 接口
  const readline = await import('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  // 初始化网络（启用静默模式）
  const network = await MemoryAntNetwork.create(
    configPath,
    modelConfig.apiKey,
    antsDir,
    rootDir,  // 传递项目路径
    true  // silent: true - 启用静默模式
  );

  // 显示欢迎信息
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║          🐜 记忆蚁群系统 - 交互式模式                  ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');
  console.log('💡 使用说明:');
  console.log('  - 直接输入问题，系统会并行查询所有 L0 记忆单元');
  console.log('  - 输入 "/focus <蚂蚁>" 限制只与某个蚂蚁对话');
  console.log('  - 输入 "/unfocus" 取消限制，恢复默认模式');
  console.log('  - 输入 "/talk <蚂蚁> <问题>" 单次与某个蚂蚁对话');
  console.log('  - 输入 "init" 让 AI 自动分析项目并分配记忆单元');
  console.log('  - 输入 "learn" 让蚁群学习项目文件');
  console.log('  - 输入 "status" 查看网络状态');
  console.log('  - 输入 "clear" 清空屏幕');
  console.log('  - 输入 "exit" 或 "quit" 退出');
  console.log('  - 输入 "help" 查看更多帮助\n');
  console.log('可用的记忆蚂蚁:');
  console.log('  memory-0-0, memory-0-1, memory-0-2 (L0层 - 技能领域)');
  console.log('  memory-1-0, memory-1-1, memory-1-2 (L1层 - 交叉问题)\n');

  // 当前聚焦的蚂蚁（null 表示未聚焦）
  let focusedAnt: string | null = null;

  const askQuestion = () => {
    // 根据聚焦状态显示不同的提示符
    const prompt = focusedAnt ? `🐜 [${focusedAnt}] > ` : '🐜 你 > ';
    rl.question(prompt, async (input) => {
      const trimmedInput = input.trim();

      // 空输入
      if (!trimmedInput) {
        askQuestion();
        return;
      }

      // 退出命令
      if (trimmedInput.toLowerCase() === 'exit' || trimmedInput.toLowerCase() === 'quit') {
        console.log('\n👋 再见！\n');
        network.destroy();
        rl.close();
        process.exit(0);
      }

      // 清屏命令
      if (trimmedInput.toLowerCase() === 'clear') {
        console.clear();
        askQuestion();
        return;
      }

      // 状态命令
      if (trimmedInput.toLowerCase() === 'status') {
        const status = network.getStatus();
        console.log('\n📊 网络状态:\n');
        console.log(`总层数: ${status.totalLayers}`);

        if (status.network && status.network.layers) {
          for (const layer of status.network.layers) {
            console.log(`\n第${layer.layer}层:`);
            for (const ant of layer.ants) {
              console.log(`  - ${ant.name}: ${ant.messages} 条消息, ${ant.ready ? '就绪' : '未就绪'}`);
            }
          }
        }
        console.log('');
        askQuestion();
        return;
      }

      // init 命令
      if (trimmedInput.toLowerCase() === 'init') {
        try {
          await network.init();
          console.log('\n✅ 项目初始化完成！\n');
        } catch (error) {
          console.error(`\n❌ 初始化失败: ${error}\n`);
        }
        askQuestion();
        return;
      }

      // learn 命令
      if (trimmedInput.toLowerCase() === 'learn') {
        try {
          console.log('\n🎓 开始学习项目文件...\n');
          await network.learnProject(rootDir);
          console.log('\n✅ 学习完成！\n');
        } catch (error) {
          console.error(`\n❌ 学习失败: ${error}\n`);
        }
        askQuestion();
        return;
      }

      // talk 命令 - 与单个蚂蚁对话
      if (trimmedInput.toLowerCase().startsWith('/talk ')) {
        const parts = trimmedInput.slice(6).trim().split(' ');
        if (parts.length < 2) {
          console.log('\n❌ 用法: /talk <蚂蚁名称> <问题>\n');
          console.log('示例: /talk memory-0-0 Vue3组件如何通信？\n');
          askQuestion();
          return;
        }

        const antName = parts[0];
        const question = parts.slice(1).join(' ');

        try {
          const ant = await MemoryAnt.create(
            antName,
            modelConfig.apiKey,
            modelConfig.baseUrl,
            rootDir,
            true  // silent: true - 启用静默模式
          );

          if (!ant.isReady()) {
            console.log('\n❌ 蚂蚁未就绪\n');
            askQuestion();
            return;
          }

          console.log(`\n🎯 直接与 ${antName} 对话...\n`);

          const startTime = Date.now();
          const answer = await ant.prompt(question);
          const duration = ((Date.now() - startTime) / 1000).toFixed(2);

          console.log(`\n💬 ${antName} 的回答:\n`);
          console.log(answer);
          console.log(`\n⏱️  耗时: ${duration}秒\n`);

          ant.destroy();
        } catch (error) {
          console.error(`\n❌ 错误: ${error}\n`);
        }

        askQuestion();
        return;
      }

      // 帮助命令
      if (trimmedInput.toLowerCase() === 'help' || trimmedInput === '?') {
        console.log('\n📖 帮助信息:\n');
        console.log('命令:');
        console.log('  /focus <蚂蚁>       - 限制只与某个蚂蚁对话');
        console.log('  /unfocus            - 取消限制，恢复默认模式');
        console.log('  /talk <蚂蚁> <问题> - 单次与某个蚂蚁对话');
        console.log('  init                - AI 自动分析项目并分配记忆单元');
        console.log('  learn               - 让蚁群学习项目文件');
        console.log('  status              - 查看网络状态');
        console.log('  clear               - 清空屏幕');
        console.log('  exit/quit           - 退出系统');
        console.log('  help/?              - 显示帮助\n');

        if (focusedAnt) {
          console.log(`🎯 当前聚焦: ${focusedAnt}\n`);
        } else {
          console.log('🎯 当前模式: 并行查询所有 L0 记忆单元\n');
        }

        console.log('可用的记忆蚂蚁:');
        console.log('  L0层（技能领域）:');
        console.log('    - memory-0-0, memory-0-1, memory-0-2');
        console.log('  L1层（交叉问题）:');
        console.log('    - memory-1-0, memory-1-1, memory-1-2\n');
        console.log('示例:');
        console.log('  /focus memory-0-0');
        console.log('  /focus memory-1-0');
        console.log('  /unfocus');
        console.log('  /talk memory-0-0 Vue3 组件如何通信？\n');
        askQuestion();
        return;
      }

      // focus 命令 - 限制只与某个蚂蚁对话
      if (trimmedInput.toLowerCase().startsWith('/focus ')) {
        const antName = trimmedInput.slice(7).trim();
        focusedAnt = antName;
        console.log(`\n🎯 已聚焦到: ${antName}`);
        console.log('💡 所有后续问题都将只发送给该蚂蚁');
        console.log('   输入 /unfocus 取消聚焦\n');
        askQuestion();
        return;
      }

      // unfocus 命令 - 取消聚焦
      if (trimmedInput.toLowerCase() === '/unfocus') {
        focusedAnt = null;
        console.log('\n✅ 已取消聚焦');
        console.log('💡 恢复默认模式：并行查询所有 L0 记忆单元\n');
        askQuestion();
        return;
      }

      // 处理问题或知识
      try {
        const startTime = Date.now();
        let answer: string;

        // 根据聚焦状态选择查询方式
        if (focusedAnt) {
          // 聚焦模式：只与特定蚂蚁对话
          answer = await network.talkTo(focusedAnt, trimmedInput);
        } else {
          // 默认模式：并行查询所有 L0 记忆单元
          answer = await network.query(trimmedInput);
        }

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);

        console.log(`\n🤖 ${focusedAnt ? focusedAnt + ' > ' : '蚁群 > '}${answer}\n`);
        console.log(`⏱️  耗时: ${duration}秒\n`);
      } catch (error) {
        console.error(`\n❌ 错误: ${error}\n`);
      }

      askQuestion();
    });
  };

  askQuestion();
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('🐜 记忆蚁群系统 CLI\n');
    console.log('用法:');
    console.log('  memory-ant setup              # 初始化记忆网络');
    console.log('  memory-ant init               # AI 自动分析项目并分配记忆单元');
    console.log('  memory-ant learn              # 让蚁群学习项目文件');
    console.log('  memory-ant query "问题"        # 通过蚁群查询记忆');
    console.log('  memory-ant talk <蚂蚁> "问题"  # 与单个记忆蚂蚁对话');
    console.log('  memory-ant interactive        # 进入交互式模式');
    console.log('  memory-ant status             # 查看状态\n');
    console.log('示例:');
    console.log('  memory-ant learn');
    console.log('  memory-ant talk memory-0-0 "前端路由如何配置？"');
    console.log('  memory-ant talk memory-1-0 "JWT 认证怎么实现的？"\n');
    console.log('配置方式:');
    console.log('  方式1: 在 .ant-colony/config.json 中配置');
    console.log('  方式2: 使用环境变量 ANTHROPIC_API_KEY 和 ANTHROPIC_BASE_URL\n');
    return;
  }

  const command = args[0];

  switch (command) {
    case 'setup':
      const dirIndex = args.indexOf('--dir');
      const customDir = dirIndex !== -1 ? args[dirIndex + 1] : process.cwd();
      await setup(customDir);
      break;

    case 'init':
      const initDirIndex = args.indexOf('--dir');
      const initDir = initDirIndex !== -1 ? args[initDirIndex + 1] : process.cwd();
      await initCmd(initDir);
      break;

    case 'learn':
      const learnDirIndex = args.indexOf('--dir');
      const learnDir = learnDirIndex !== -1 ? args[learnDirIndex + 1] : process.cwd();
      await learnCmd(learnDir);
      break;

    case 'query':
      if (args.length < 2) {
        console.error('❌ 错误: 请提供要查询的问题或要学习的知识\n');
        console.log('用法: memory-ant query "问题或知识"\n');
        process.exit(1);
      }
      await query(args[1]);
      break;

    case 'interactive':
    case 'i':
      const interactiveDirIndex = args.indexOf('--dir');
      const interactiveDir = interactiveDirIndex !== -1 ? args[interactiveDirIndex + 1] : process.cwd();
      await interactive(interactiveDir);
      break;

    case 'status':
      await status();
      break;

    case 'talk':
      if (args.length < 3) {
        console.error('❌ 错误: 参数不足\n');
        console.log('用法: memory-ant talk <蚂蚁名称> "问题"\n');
        console.log('示例: memory-ant talk memory-0-0 "前端路由如何配置？"\n');
        console.log('可用蚂蚁: memory-0-0, memory-0-1, memory-0-2, memory-1-0, memory-1-1, memory-1-2\n');
        process.exit(1);
      }
      const talkDirIndex = args.indexOf('--dir');
      const talkDir = talkDirIndex !== -1 ? args[talkDirIndex + 1] : process.cwd();
      await talkCmd(args[1], args[2], talkDir);
      break;

    default:
      console.error(`❌ 未知命令: ${command}\n`);
      console.log('可用命令: setup, init, learn, query, talk, interactive, status\n');
      process.exit(1);
  }
}

main().catch(console.error);
