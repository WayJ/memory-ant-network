---
name: memory-ant-network
description: Memory Ant Network - 项目记忆系统。当用户询问项目相关问题（组件位置、架构设计、技术决策）、或 AI 需要查询/存储项目知识时自动触发。典型触发：(1) 用户问"XX组件在哪里？"、"为什么用XX技术？" (2) AI需要记住项目信息 (3) 完成任务后需要存储知识。
---

# Memory Ant Network CLI

项目级分布式记忆系统，为每个项目提供独立的持久化知识存储和检索。

## 什么时候用

**查询场景：**
- 用户询问项目相关问题（组件位置、架构设计、技术决策等）
- AI助手编码过程中需要一个长期记忆单元协助
- 需要了解历史决策或实现细节
- 查找已有的功能或代码

**存储场景：**
- 完成开发任务后记录关键信息
- 学习到新的项目知识
- 需要持久化重要决策

**检查场景：**
- 验证记忆网络是否正常工作
- 查看已存储的知识状态

## 快速开始

### 首次使用（一次性设置）

```bash
# 1. 安装依赖（仅需首次）
cd .claude/skills/memory-ant-network
bun install

# 2. 设置 API Key
export ANTHROPIC_API_KEY="your-api-key-here"
```

### 在项目中使用

```bash
# 在任意项目目录中

# 初始化记忆网络（创建 .ant-colony 文件夹)
bun ~/.claude/skills/memory-ant-network/cli.ts setup

# 查询知识
bun ~/.claude/skills/memory-ant-network/cli.ts query "用户认证组件在哪里？"

# 存储知识
bun ~/.claude/skills/memory-ant-network/cli.ts learn "用户认证功能位于 src/auth/ 目录"

# 查看状态
bun ~/.claude/skills/memory-ant-network/cli.ts status
```

## 核心命令

### query - 查询知识

```bash
bun ~/.claude/skills/memory-ant-network/cli.ts query "你的问题"
```

**用途：** 查找已存储的项目知识、组件位置、技术决策等

### learn - 存储知识

```bash
bun ~/.claude/skills/memory-ant-network/cli.ts learn "要存储的知识"
```

**用途：** 将开发经验、架构决策、组件信息等存储到记忆网络

**建议格式：**
```bash
bun ~/.claude/skills/memory-ant-network/cli.ts learn '## 功能名称
- 位置: src/modules/example
- API: POST /api/example
- 依赖: 核心服务、数据库连接'
```

### status - 查看状态

```bash
bun ~/.claude/skills/memory-ant-network/cli.ts status
```

**用途：** 检查记忆网络是否正常运行

### setup - 初始化（仅首次）

```bash
bun ~/.claude/skills/memory-ant-network/cli.ts setup
```

**用途：** 在项目根目录创建 `.ant-colony/` 文件夹和配置

## 使用建议

1. **及时存储** - 完成开发任务后立即记录关键信息
2. **结构化格式** - 使用标题和列表组织知识
3. **先查后存** - 存储前先查询，避免重复信息
4. **定期检查** - 使用 `status` 验证网络健康

## 故障排查

**Configuration file not found**
```bash
# 在项目根目录初始化
bun ~/.claude/skills/memory-ant-network/cli.ts setup
```

**API key is required**
```bash
export ANTHROPIC_API_KEY="your-key"
```

**Cannot find module**
```bash
# 安装依赖
cd ~/.claude/skills/memory-ant-network
bun install
```

## 项目结构

初始化后的项目结构：

```
your-project/
├── .ant-colony/              # 记忆蚁群目录
│   ├── config.json           # 网络配置
│   └── memory-ants/          # 记忆存储目录
│       ├── ants.json         # 网络配置
│       ├── master-ant/   # 桥梁蚂蚁
│       │   └── memory.md
│       ├── memory-0-0/       # 记忆单元
│       │   └── memory.md
│       └── ... (共 9 个记忆单元)
```

每个项目有独立的 `.ant-colony/` 文件夹，知识不会跨项目混淆。
