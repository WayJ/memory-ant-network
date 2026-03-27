# Memory Ant Network

基于 pi-agent 的分布式记忆蚁群系统，通过网络架构实现无限扩展的记忆能力。

## 🎯 核心特性

- **无限扩展**: 将记忆分散到大量轻量级 pi-agent 实例
- **三层架构**: 主 Agent → Master蚂蚁 → 3x3 记忆蚂蚁矩阵
- **纯粹记忆**: 使用少量工具的 pi-agent，避免系统提示词挤占上下文
- **文件持久化**: 记忆自动保存到 `memory.md` 文件

## 📦 安装

```bash
cd agent-harness/memory-ant-network
bun install
```

## 🚀 快速开始

### CLI 命令行使用

#### 1. 安装依赖

```bash
cd ~/.claude/skills/memory-ant-network
bun install
```

#### 2. 设置 API Key

```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

#### 3. 初始化网络

```bash
# 在你的项目目录下
cd /path/to/your-project

# 初始化记忆网络（创建 .ant-colony 文件夹）
bun ~/.claude/skills/memory-ant-network/cli.ts setup
```

#### 4. 启动交互式模式

```bash
bun ~/.claude/skills/memory-ant-network/cli.ts interactive
```

#### 3. 交互式命令

进入交互式模式后：

```
🐜 你 > 登录组件在哪里？
🤖 蚁群 > 登录组件位于 `frontend/src/components/Login.vue`。

🐜 你 > 需要什么数据库配置？
🤖 蚁群 > 数据库配置如下：...

🐜 你 > status
📊 网络状态: ...

🐜 你 > help
📖 帮助信息: ...

🐜 你 > exit
👋 再见！
```

### 编程方式使用

```typescript
import { MemoryAntNetwork } from './src/core/network';

// 初始化网络
const network = new MemoryAntNetwork('./.ant-colony/memory-ants/ants.json', apiKey);

// 查询记忆
const answer = await network.query('登录组件在哪？');
console.log(answer);
// 输出: 登录组件位于 src/components/Login.vue

// 学习新知识
await network.learn('登录组件添加了 Google OAuth 支持');

// 查看网络状态
const status = network.getStatus();
console.log(status);
// { totalAnts: 9, bridge: 'master-ant', ... }
```

## 🏗️ 架构

### 三层结构

1. **主 Agent (Claude Code)**
   - 任务执行者
   - 不能直接访问记忆

2. **桥梁蚂蚁 (MasterAnt)**
   - 问题分解：复杂问题 → 多个子问题
   - 路由分发：分配给合适的记忆蚂蚁
   - 答案汇聚：整合多个蚂蚁的答案

3. **记忆矩阵 (3x3 Memory Units)**
   - 每个 pi-agent 维护一块记忆
   - 基于 memory.md 回答问题
   - 纯粹性：空工具列表

### 文件结构

```
memory-ant-network/
├── src/
│   ├── types/                    # 类型定义
│   ├── persistence/              # 持久化层
│   │   ├── file-utils.ts
│   │   ├── memory-loader.ts
│   │   └── config-loader.ts
│   ├── core/                     # 核心类
│   │   ├── memory-ant.ts         # 记忆蚂蚁
│   │   ├── master-ant.ts         # 桥梁蚂蚁
│   │   ├── layer-network.ts      # 分层网络
│   │   └── network.ts            # 网络管理器
│   └── tools/                    # 工具和权限配置
│       ├── permission-config.ts
│       ├── path-validator.ts
│       └── restricted-tools.ts
├── tests/                        # 测试
└── .ant-colony/                  # 记忆存储（项目根目录）
    └── memory-ants/
        ├── ants.json             # 网络配置
        ├── master-ant/           # 桥梁蚂蚁的记忆
        │   └── memory.md
        ├── memory-0-0/           # 记忆单元
        │   └── memory.md
        └── ... (共9个记忆蚂蚁)
```

## 💡 使用方式

### CLI 命令行

```bash
# 初始化
bun ~/.claude/skills/memory-ant-network/cli.ts setup

# 查询
bun ~/.claude/skills/memory-ant-network/cli.ts query "登录组件在哪？"

# 学习
bun ~/.claude/skills/memory-ant-network/cli.ts learn "新知识内容"

# 状态
bun ~/.claude/skills/memory-ant-network/cli.ts status

# 交互模式
bun ~/.claude/skills/memory-ant-network/cli.ts interactive
```

### 编程接口

```typescript
import { MemoryAntNetwork } from '@vibeking/memory-ant-network';

const network = new MemoryAntNetwork('./.ant-colony/memory-ants/ants.json', apiKey);

// 查询
const answer = await network.query('登录组件在哪？');

// 学习
await network.learn('登录组件在 src/components/Login.vue');

// 获取状态
const status = network.getStatus();
```

## 🧪 测试

```bash
bun test
```

## 📝 开发

```bash
# 构建
bun run build

# 运行测试
bun test
```

## 📄 License

MIT

## 🔗 相关项目

- [Vibe King](../../) - 主项目
- [pi-agent-core](https://github.com/badlogic/pi-mono) - Agent 运行时
