# Memory Ant Network 安装指南

本文档说明如何安装 Memory Ant Network CLI 工具。

## 前置要求

- Node.js 18+ 或 Bun
- ANTHROPIC_API_KEY 环境变量已设置

## 安装步骤

### 1. 安装依赖

```bash
cd /d/projects/vibe-king/agent-harness/memory-ant-network
bun install
```

### 2. 设置环境变量

```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

### 3. 初始化网络

```bash
bun run cli.ts setup
```

## 验证安装

```bash
bun run cli.ts status
```

如果看到记忆网络状态信息，说明安装成功。

## 常见问题

**依赖安装失败**
```bash
# 清理并重新安装
rm -rf node_modules
bun install
```

**API Key 未设置**
```bash
# 设置临时环境变量
export ANTHROPIC_API_KEY="your-key"

# 或添加到 ~/.bashrc 永久生效
echo 'export ANTHROPIC_API_KEY="your-key"' >> ~/.bashrc
source ~/.bashrc
```

**setup 命令失败**
```bash
# 检查目录权限
ls -la /d/projects/vibe-king/ant-colony/

# 手动创建目录
mkdir -p /d/projects/vibe-king/ant-colony/memory-ants
```
