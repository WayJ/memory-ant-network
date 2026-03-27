import { getModel } from '@mariozechner/pi-ai';
import { join } from 'path';
import {
  createAgentSession,
  SessionManager,
  AuthStorage,
  ModelRegistry,
  DefaultResourceLoader,
} from '@mariozechner/pi-coding-agent';
import {
  createRestrictedTools,
  MASTER_ANT_PERMISSIONS,
  createMemoryAntPermissions,
  type ToolPermissionConfig,
} from './tools';

export type AntRole = 'master' | 'memory';

export interface AntConfig {
  name: string;
  role: AntRole;
  apiKey: string;
  baseUrl?: string;
  projectPath?: string;
  systemPrompt?: string;
  silent?: boolean;  // 静默模式，减少日志输出
}

/**
 * 蚂蚁 - 基础 Agent 类
 */
export class Ant {
  private session!: Awaited<ReturnType<typeof createAgentSession>>['session'];
  private name: string;
  private ready: boolean = false;
  private silent: boolean = false;  // 静默模式

  private constructor(name: string) {
    this.name = name;
  }

  /**
   * 工厂方法 - 异步创建 Ant
   */
  static async create(config: AntConfig): Promise<Ant> {
    // 计算 session 目录
    const baseDir = config.projectPath || process.cwd();
    const antDir = join(baseDir, '.ant-colony', 'memory-ants', config.name);
    const sessionDir = join(antDir, 'sessions');

    const ant = new Ant(config.name);

    // 保存配置
    ant.silent = config.silent || false;

    if (!config.silent) {
      console.log(`📁 蚂蚁目录: ${antDir}`);
      console.log(`📝 Session 目录: ${sessionDir}`);
    }

    // 设置认证
    const authStorage = AuthStorage.create();
    authStorage.setRuntimeApiKey('anthropic', config.apiKey);

    // 模型配置
    const modelRegistry = new ModelRegistry(authStorage);
    const baseModel = getModel('anthropic', 'claude-sonnet-4-20250514');
    if (!baseModel) throw new Error('Model not found');

    const model = config.baseUrl
      ? { ...baseModel, baseUrl: config.baseUrl }
      : baseModel;

    const cwd = config.projectPath || process.cwd();

    // 工具权限配置
    const permissionConfig: ToolPermissionConfig = config.role === 'master'
      ? MASTER_ANT_PERMISSIONS
      : createMemoryAntPermissions(cwd, config.name);

    const tools = createRestrictedTools(config.role, cwd, permissionConfig);

    // 系统提示词
    const resourceLoaderOptions: any = { cwd };
    if (config.systemPrompt) {
      if (!config.silent) {
        console.log(`📋 追加自定义提示词: ${config.systemPrompt.length} 字符`);
      }
      // 使用 appendSystemPromptOverride 追加，保留默认提示词（包括工具列表）
      resourceLoaderOptions.appendSystemPromptOverride = (base: string[]) => [
        ...base,  // 保留 pi-agent 的默认提示词
        config.systemPrompt!  // 追加自定义提示词
      ];
    }

    const resourceLoader = new DefaultResourceLoader(resourceLoaderOptions);
    await resourceLoader.reload();

    // 创建 session（使用持久化的 SessionManager）
    const sessionManager = SessionManager.create(cwd, sessionDir);

    const { session } = await createAgentSession({
      sessionManager,
      authStorage,
      modelRegistry,
      model,
      thinkingLevel: 'off',
      tools,
      cwd,
      resourceLoader,
    });

    if (!config.silent) {
      console.log('✅ Session 已创建（持久化模式）');
    }

    ant.session = session;

    // 暂时不恢复历史消息，避免 usage 为 undefined 的问题
    // TODO: 实现 proper usage 持久化后再启用
    // const existingMessages = ant.loadMemory();
    // if (existingMessages.length > 0) {
    //   session.agent.replaceMessages(existingMessages);
    // }

    ant.ready = true;
    return ant;
  }

  /**
   * 发送提示词并获取响应
   */
  async prompt(question: string): Promise<string> {
    if (!this.ready) throw new Error('蚂蚁未就绪');

    if (!this.silent) {
      console.log(`\n📤 发送提示词: ${question.substring(0, 50)}...`);
    }

    let fullResponse = '';

    // 订阅事件获取响应
    const unsubscribe = this.session.subscribe((event) => {
      // 捕获流式文本
      if (event.type === 'message_update' && event.assistantMessageEvent?.type === 'text_delta') {
        fullResponse += event.assistantMessageEvent.delta;
      }
    });

    try {
      await this.session.prompt(question);
      await this.session.agent.waitForIdle();

      // 如果流式捕获为空，从 agent state 获取完整消息
      if (!fullResponse || fullResponse.length === 0) {
        const messages = this.session.agent.state.messages;

        // 找到最后一条 assistant 消息
        for (let i = messages.length - 1; i >= 0; i--) {
          const msg = messages[i];
          if (msg.role === 'assistant') {
            const asstMsg = msg as any;
            if (asstMsg.content && Array.isArray(asstMsg.content)) {
              const textContents = asstMsg.content.filter((c: any) => c.type === 'text');
              fullResponse = textContents.map((c: any) => c.text).join('');
              if (fullResponse) break;
            }
          }
        }
      }

      if (!this.silent) {
        console.log(`✅ 响应长度: ${fullResponse.length} 字符`);
        console.log(`💾 Session 已自动保存到 ${this.name}/sessions/`);
      }

      return fullResponse;
    } finally {
      unsubscribe();
    }
  }

  /**
   * 获取名称
   */
  getName(): string {
    return this.name;
  }

  /**
   * 检查是否就绪
   */
  isReady(): boolean {
    return this.ready;
  }

  /**
   * 销毁资源
   */
  destroy(): void {
    this.session.dispose();
    this.ready = false;
  }
}
