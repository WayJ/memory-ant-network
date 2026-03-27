# 🐜 记忆蚁群系统 - 交互式演示

## 启动交互式模式

```bash
cd D:\projects\vibe-king
memory-ant interactive
```

## 演示会话

```
╔════════════════════════════════════════════════════════╗
║          🐜 记忆蚁群系统 - 交互式模式                  ║
╚════════════════════════════════════════════════════════╝

💡 使用说明:
  - 直接输入问题或知识，系统会自动处理
  - 输入 "status" 查看网络状态
  - 输入 "clear" 清空屏幕
  - 输入 "exit" 或 "quit" 退出

🐜 你 > help

📖 帮助信息:

命令:
  status     - 查看网络状态
  clear      - 清空屏幕
  exit/quit  - 退出系统
  help/?     - 显示帮助

示例问题:
  登录组件在哪里？
  数据库配置是什么？
  如何部署这个应用？

🐜 你 > 登录组件在哪里？

📝 问题: 登录组件在哪里？
🚀 开始处理...

  📌 第0层: memory-0-0 处理中...
  ✅ 第0层完成: memory-0-0

✅ 处理完成

🤖 蚁群 > 登录组件位于 `frontend/src/components/Login.vue`。

⏱️  耗时: 3.45秒

🐜 你 > 这个组件使用了什么技术？

📝 问题: 这个组件使用了什么技术？
🚀 开始处理...

  📌 第0层: memory-0-1 处理中...
  ✅ 第0层完成: memory-0-1

✅ 处理完成

🤖 蚁群 > 登录组件使用了以下技术：
- Vue 3 Composition API
- TypeScript
- Element Plus UI 组件库
- Pinia 状态管理

⏱️  耗时: 2.87秒

🐜 你 > 需要什么数据库配置？

📝 问题: 需要什么数据库配置？
🚀 开始处理...

  📌 第0层: memory-0-0 处理中...
  ⬇️  传递到第1层: 关于"需要什么数据库配置？"的配置|环境相关信息
  📌 第1层: memory-1-1 处理中...
  ⬇️  传递到第2层: 关于"..."的配置|环境相关信息
  📌 第2层: memory-2-0 处理中...
  ✅ 第2层完成: memory-2-0

✅ 处理完成

🤖 蚁群 > ## 数据库配置

### 连接信息
- **类型**: MySQL
- **主机**: 10.1.1.221
- **端口**: 3306
- **数据库名**: vibe_king
- **用户名**: hzgl
- **密码**: Hzgl@2026

### 配置文件位置
- `backend/config/default.yaml` - 默认配置
- `backend/config/development.yaml` - 开发环境
- `backend/.env` - 环境变量

⏱️  耗时: 8.23秒

🐜 你 > 记住：API 接口文档在 docs/api/README.md

📝 问题: 记住：API 接口文档在 docs/api/README.md
🚀 开始处理...

  📌 第0层: memory-0-0 处理中...
  ✅ 第0层完成: memory-0-0

✅ 处理完成

🤖 蚁群 > ✅ 已将知识存储到 memory-0-0

⏱️  耗时: 2.15秒

🐜 你 > API 文档在哪里？

📝 问题: API 文档在哪里？
🚀 开始处理...

  📌 第0层: memory-0-0 处理中...
  ✅ 第0层完成: memory-0-0

✅ 处理完成

🤖 蚁群 > API 接口文档位于 `docs/api/README.md`。

⏱️  耗时: 1.98秒

🐜 你 > status

📊 网络状态:

总层数: 3

第0层:
  - memory-0-0: 7 条消息, 就绪
  - memory-0-1: 3 条消息, 就绪
  - memory-0-2: 1 条消息, 就绪

第1层:
  - memory-1-0: 1 条消息, 就绪
  - memory-1-1: 3 条消息, 就绪
  - memory-1-2: 1 条消息, 就绪

第2层:
  - memory-2-0: 3 条消息, 就绪
  - memory-2-1: 1 条消息, 就绪
  - memory-2-2: 1 条消息, 就绪

🐜 你 > 清空屏幕

🐜 你 > 部署这个应用需要什么步骤？

📝 问题: 部署这个应用需要什么步骤？
🚀 开始处理...

  📌 第0层: memory-0-0 处理中...
  ⬇️  传递到第1层: 关于"..."的配置|环境相关信息
  📌 第1层: memory-1-1 处理中...
  ⬇️  传递到第2层: 关于"..."的配置|环境相关信息
  📌 第2层: memory-2-1 处理中...
  ✅ 第2层完成: memory-2-1

✅ 处理完成

🤖 蚁群 > ## 部署步骤

### 1. 准备环境
- Node.js 18+
- MySQL 8.0+
- Redis 6.0+

### 2. 后端部署
```bash
cd backend
cp .env.example .env
# 编辑 .env 配置数据库
npm install
npm run build
npm run start:prod
```

### 3. 前端部署
```bash
cd frontend
npm install
npm run build
# 将 dist 目录部署到 Nginx
```

### 4. 配置 Nginx
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3000;
    }
}
```

⏱️  耗时: 12.34秒

🐜 你 > exit

👋 再见！
```

## 功能亮点

### 1. 自动层级传递
当问题涉及多个领域时，系统自动传递到下一层：
- 前端问题 → Layer 0
- 后端问题 → Layer 1
- 运维问题 → Layer 2

### 2. 智能层内选择
每层自动选择最合适的蚂蚁处理问题：
- Layer 0: memory-0-0 (认证), memory-0-1 (组件), memory-0-2 (路由)
- Layer 1: memory-1-0 (API), memory-1-1 (数据库), memory-1-2 (服务)
- Layer 2: memory-2-0 (配置), memory-2-1 (部署), memory-2-2 (调试)

### 3. 逐层汇总结果
每层汇总自己的结果 + 下一层的结果，返回完整答案

### 4. 自动学习
使用 "记住：" 前缀或让系统自动判断，将新知识存储到合适的蚂蚁

### 5. 持久化记忆
每只蚂蚁的记忆保存到独立的 `memory.md` 文件，重启后仍然保留

## 常见使用场景

### 场景1：代码位置查询
```
🐜 你 > 登录组件在哪里？
🤖 蚁群 > 登录组件位于 `frontend/src/components/Login.vue`。
```

### 场景2：技术栈查询
```
🐜 你 > 前端使用了什么框架？
🤖 蚁群 > 前端使用 Vue 3 + TypeScript + Element Plus
```

### 场景3：配置查询
```
🐜 你 > 数据库配置是什么？
🤖 蚁群 > 数据库配置: MySQL, host=10.1.1.221, port=3306...
```

### 场景4：多领域问题
```
🐜 你 > 登录功能涉及哪些配置？
🤖 蚁群 > 涉及前端路由配置、后端API配置、数据库配置...
```

### 场景5：学习新知识
```
🐜 你 > 记住：新增了用户管理功能
🤖 蚁群 > ✅ 已将知识存储到 memory-0-0
```

## 性能指标

- **简单查询**: 1-4秒
- **跨层查询**: 6-15秒
- **学习操作**: 2-5秒
- **状态查询**: <1秒

## 下一步

尝试自己使用交互式模式，探索更多功能！

```bash
cd D:\projects\vibe-king
memory-ant interactive
```
