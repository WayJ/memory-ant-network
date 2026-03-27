# Memory Ant Network 安装指南

## 快速安装

```bash
# 进入 memory-ant-network 目录
cd ~/.claude/skills/memory-ant-network

# 安装依赖（仅需首次）
bun install

# 设置 API Key
export ANTHROPIC_API_KEY="your-api-key-here"
```

## 使用

在任何项目目录中：

```bash
# 初始化记忆网络（创建 .ant-colony 文件夹）
bun ~/.claude/skills/memory-ant-network/cli.ts setup

# 查询知识
bun ~/.claude/skills/memory-ant-network/cli.ts query "用户认证组件在哪里？"

# 存储知识
bun ~/.claude/skills/memory-ant-network/cli.ts learn "新知识内容"

# 查看状态
bun ~/.claude/skills/memory-ant-network/cli.ts status
```

初始化后会在项目根目录创建 `.ant-colony/` 文件夹存储记忆。

## 验证安装

```bash
# 检查状态
bun ~/.claude/skills/memory-ant-network/cli.ts status
```

如果看到记忆网络状态信息，说明安装成功。

## 常见问题

**依赖未安装**
```bash
cd ~/.claude/skills/memory-ant-network
bun install
```

**API Key 未设置**
```bash
export ANTHROPIC_API_KEY="your-key"
```
