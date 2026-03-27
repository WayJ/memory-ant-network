# Memory Ant Network API 参考

## CLI 命令

### setup - 初始化网络

```bash
memory-ant setup
```

**功能：**
- 创建 `ant-colony/memory-ants/` 目录
- 生成网络配置文件 `ants.json`
- 初始化 10 个 pi-agent（1 个桥梁 + 9 个记忆）

**选项：** 无

**示例：**
```bash
cd /d/projects/vibe-king
memory-ant setup
# 输出: ✅ 记忆蚁群初始化完成！
```

---

### interactive - 交互式模式

```bash
memory-ant interactive
```

**功能：**
- 启动交互式命令行界面
- 支持连续查询和学习
- 内置 `help`、`status`、`exit` 命令

**命令：**
- `help` - 显示帮助信息
- `status` - 查看网络状态
- `exit` - 退出交互模式
- 其他输入 - 作为问题查询

**示例：**
```
🐜 你 > 登录组件在哪里？
🤖 蚁群 > 登录组件位于 frontend/src/components/Login.vue

🐜 你 > status
📊 网络状态: 9 个记忆单元 | 桥梁: coordinator-ant

🐜 你 > exit
👋 再见！
```

---

### status - 查看状态

```bash
memory-ant status
```

**功能：** 显示网络健康状态

**输出示例：**
```
📊 记忆蚁群状态
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
总蚂蚁数: 10
├── 桥梁蚂蚁: 1 (coordinator-ant)
└── 记忆单元: 9 (memory-0-0 ~ memory-2-2)

配置文件: ant-colony/memory-ants/ants.json
```

---

## TypeScript API

### MemoryAntNetwork 类

#### 构造函数

```typescript
import { MemoryAntNetwork } from '@vibeking/memory-ant-network';

const network = new MemoryAntNetwork(
  configPath: string,    // ants.json 文件路径
  apiKey: string         // Anthropic API Key
);
```

**参数：**
- `configPath`: 网络配置文件路径（默认：`./ant-colony/memory-ants/ants.json`）
- `apiKey`: Anthropic API 密钥（从环境变量 `ANTHROPIC_API_KEY` 读取）

**示例：**
```typescript
const network = new MemoryAntNetwork(
  './ant-colony/memory-ants/ants.json',
  process.env.ANTHROPIC_API_KEY
);
```

---

#### query() - 查询知识

```typescript
const answer: string = await network.query(
  question: string
);
```

**参数：**
- `question`: 要查询的问题

**返回：**
- `string`: 蚁群的答案

**示例：**
```typescript
const answer = await network.query('登录组件在哪里？');
console.log(answer);
// 输出: 登录组件位于 frontend/src/components/Login.vue
```

**行为：**
1. 将问题发送给桥梁蚂蚁
2. 桥梁蚂蚁分解问题并分发给记忆单元
3. 并行查询所有相关记忆单元
4. 汇总答案并返回

---

#### learn() - 存储知识

```typescript
await network.learn(
  knowledge: string,
  options?: {
    specificAnt?: string;  // 指定存储到哪个蚂蚁
  }
);
```

**参数：**
- `knowledge`: 要学习的知识内容
- `options.specificAnt`（可选）: 指定存储到特定的记忆单元（如 `"memory-0-0"`）

**返回：**
- `Promise<void>`

**示例：**
```typescript
// 自动选择合适的蚂蚁
await network.learn('登录组件位于 frontend/src/components/Login.vue');

// 指定存储到前端组件专家
await network.learn('新增了用户资料编辑组件', {
  specificAnt: 'memory-0-0'
});
```

**行为：**
1. 分析知识内容，确定应该存储到哪个记忆单元
2. 追加到对应蚂蚁的 `memory.md` 文件
3. 自动添加时间戳

**格式建议：**
```typescript
await network.learn(`
## 新功能：用户资料编辑

**日期：** 2025-03-27
**位置：** frontend/src/components/ProfileEditor.vue
**功能：**
- 头像上传
- 个人信息修改
- 密码变更
**API：** PUT /api/user/profile
`);
```

---

#### getStatus() - 获取状态

```typescript
const status: NetworkStatus = await network.getStatus();
```

**返回：**
```typescript
interface NetworkStatus {
  totalAnts: number;           // 总蚂蚁数
  bridge: string;              // 桥梁蚂蚁 ID
  memoryUnits: string[];       // 记忆单元 ID 列表
  configPath: string;          // 配置文件路径
  lastUpdate?: string;         // 最后更新时间
}
```

**示例：**
```typescript
const status = network.getStatus();
console.log(status);
// {
//   totalAnts: 10,
//   bridge: 'coordinator-ant',
//   memoryUnits: ['memory-0-0', 'memory-0-1', ...],
//   configPath: './ant-colony/memory-ants/ants.json'
// }
```

---

## 配置文件

### ants.json 结构

```json
{
  "bridge": {
    "id": "coordinator-ant",
    "role": "记忆蚁群协调者",
    "path": "./ant-colony/memory-ants/coordinator-ant"
  },
  "ants": [
    {
      "id": "memory-0-0",
      "role": "前端组件专家",
      "path": "./ant-colony/memory-ants/memory-0-0"
    },
    {
      "id": "memory-0-1",
      "role": "后端 API 专家",
      "path": "./ant-colony/memory-ants/memory-0-1"
    }
    // ... 更多记忆单元
  ]
}
```

**字段说明：**
- `bridge`: 桥梁蚂蚁配置
  - `id`: 唯一标识符
  - `role`: 角色描述（用于系统提示词）
  - `path`: 相对路径
- `ants`: 记忆单元数组
  - `id`: 唯一标识符（格式：`memory-{row}-{col}`）
  - `role`: 专业领域描述
  - `path`: 相对路径

---

## 错误处理

### 常见错误

#### 1. 配置文件未找到

```
Error: Configuration file not found: ./ant-colony/memory-ants/ants.json
```

**解决：** 先运行 `memory-ant setup`

#### 2. API Key 无效

```
Error: Invalid API key
```

**解决：** 检查 `ANTHROPIC_API_KEY` 环境变量

#### 3. 蚂蚁启动失败

```
Error: Failed to start agent: memory-0-0
```

**解决：**
- 检查 pi-agent 服务是否运行
- 查看日志：`ant-colony/memory-ants/memory-0-0/logs/`

---

## 高级用法

### 并发查询

```typescript
// 同时查询多个问题
const answers = await Promise.all([
  network.query('登录组件在哪里？'),
  network.query('数据库配置是什么？'),
  network.query('如何部署？')
]);
```

### 批量学习

```typescript
// 批量存储知识
const knowledgeList = [
  '登录组件位于 frontend/src/components/Login.vue',
  '认证 API: POST /api/auth/login',
  '使用 JWT token 存储'
];

for (const knowledge of knowledgeList) {
  await network.learn(knowledge);
}
```

### 自定义提示词

通过修改 `memory.md` 可以调整每个蚂蚁的行为：

```markdown
# 前端组件专家

你专门负责前端组件相关的知识。

## 专业领域
- Vue 组件
- Element Plus UI
- Tailwind CSS 样式
- Pinia 状态管理

## 回答原则
1. 优先提供组件文件路径
2. 包含使用示例
3. 注明依赖关系

---

## 你的记忆
（后续内容为实际存储的知识）
```

---

## 性能优化

### 两阶段查询

```typescript
// 第一阶段：快速回答（基于现有记忆）
const quickAnswer = await network.query(question, {
  mode: 'fast'
});

// 第二阶段：异步更新（可选）
network.query(question, { mode: 'update' })
  .then(updatedAnswer => {
    // 如果需要更准确的答案，可以更新
  });
```

### 缓存常见问题

```typescript
const cache = new Map();

async function cachedQuery(question: string): Promise<string> {
  if (cache.has(question)) {
    return cache.get(question);
  }

  const answer = await network.query(question);
  cache.set(question, answer);
  return answer;
}
```
