# Memory Ant Network 推荐工作流程

## 完整开发周期中的记忆管理

### 阶段 1: 任务开始前 - 查询现有知识

```
用户提出任务
    ↓
AI 助手查询记忆网络
    ↓
┌─────────────┬─────────────┐
│ 找到相关知识  │ 未找到知识   │
└─────────────┴─────────────┘
       ↓              ↓
  基于历史决策      询问用户/探索代码
  继续开发              ↓
                  记录新发现
```

**示例对话：**

```
用户: 添加用户头像上传功能

AI: 让我先查询记忆网络，了解现有的认证和用户管理架构...
→ 查询结果：
  - 认证组件位于 frontend/src/components/Login.vue
  - 用户管理使用 Pinia store (frontend/src/stores/user.ts)
  - 后端 API 基础路径: /api/user

AI: 根据记忆，我需要在以下位置实现：
1. 前端：frontend/src/components/AvatarUpload.vue
2. Store：更新 frontend/src/stores/user.ts
3. 后端：POST /api/user/avatar

是否继续？
```

---

### 阶段 2: 开发过程中 - 记录关键发现

**触发学习时机：**

1. **探索代码库后**
   ```typescript
   await network.learn(`
   ## 认证流程发现

   **日期:** 2025-03-27

   **登录流程:**
   1. frontend/src/components/Login.vue 提交表单
   2. 调用 POST /api/auth/login
   3. 后端验证并返回 JWT token
   4. Token 存储在 localStorage
   5. Pinia store (auth.ts) 更新登录状态

   **依赖:**
   - axios 用于 HTTP 请求
   - jwt-decode 用于解析 token
   `);
   ```

2. **遇到并解决 bug 后**
   ```typescript
   await network.learn(`
   ## Bug 修复：CORS 错误

   **日期:** 2025-03-27

   **问题:** 前端调用后端 API 时出现 CORS 错误

   **原因:** 后端未配置允许的源

   **解决方案:**
   在 backend/src/main/config/CorsConfig.java 添加：
   \`\`\`java
   configuration.addAllowedOrigin("http://localhost:5173");
   \`\`\`

   **文件:** backend/src/main/config/CorsConfig.java:15
   `);
   ```

3. **技术决策时**
   ```typescript
   await network.learn(`
   ## 技术决策：使用 Zustand 替代部分 Pinia Store

   **日期:** 2025-03-27
   **决策者:** AI 助手

   **背景:** UI 状态管理需要更简单的方案

   **选择:** Zustand

   **原因:**
   - 更少的样板代码
   - 更好的 TypeScript 支持
   - 无需 Provider 包裹

   **使用场景:**
   - 弹窗状态
   - 侧边栏开关
   - 主题切换

   **仍使用 Pinia 的场景:**
   - 用户认证状态
   - 全局数据缓存
   `);
   ```

---

### 阶段 3: 任务完成后 - 全面总结

```typescript
await network.learn(`
## 功能完成：用户头像上传

**日期:** 2025-03-27
**状态:** ✅ 已完成

### 实现位置
- **前端组件:** frontend/src/components/AvatarUpload.vue
- **状态管理:** frontend/src/stores/user.ts
- **API 调用:** frontend/src/api/user.ts (uploadAvatar)
- **后端接口:** POST /api/user/avatar
- **控制器:** backend/src/main/controller/UserController.java (uploadAvatar)
- **服务层:** backend/src/main/service/UserService.java (handleAvatarUpload)
- **存储:** S3 bucket (vibeking-avatars)

### 技术要点
1. **前端裁剪:** 使用 vue-cropperlib
2. **文件限制:** 最大 5MB，仅支持 JPG/PNG
3. **压缩:** 自动压缩到 200x200
4. **安全:** 验证文件类型和用户权限

### 依赖
- vue-cropperlib: ^1.2.0
- aws-sdk: ^2.1500.0

### 测试
- 单元测试: frontend/tests/unit/AvatarUpload.spec.ts
- E2E 测试: frontend/tests/e2e/avatar-upload.spec.ts

### 相关文档
- 需求文档: docs/specs/user-avatar-upload.md
- API 文档: docs/api/user.md#avatar-upload
`);
```

---

## 典型使用模式

### 模式 1: 知识检索优先模式

**适用场景:** 用户提出问题或任务

```typescript
async function handleUserRequest(request: string) {
  // 1. 先查询记忆
  const memory = await network.query(request);

  if (memory.includes("未找到相关信息")) {
    // 2. 记忆不足，执行常规流程
    const result = await execute常规开发流程(request);

    // 3. 将新知识回存
    await network.learn(`
      ## ${request}

      **日期:** ${new Date().toISOString().split('T')[0]}
      **结果:** ${result}
    `);

    return result;
  } else {
    // 4. 基于记忆直接回答
    return `根据项目记录：${memory}`;
  }
}
```

---

### 模式 2: 持续学习模式

**适用场景:** 长期开发会话

```typescript
// 会话开始时
const sessionStartTime = new Date();

// ... 执行多个任务 ...

// 会话结束时总结
await network.learn(`
## 开发会话总结

**日期:** ${sessionStartTime.toISOString().split('T')[0]}
**任务数:** 5
**完成的功能:**
1. 用户头像上传
2. 密码重置流程
3. 个人信息编辑
4. 账户删除功能
5. 邮箱验证

**技术债务:**
- AvatarUpload.vue 需要重构（组件过大）
- 考虑提取头像裁剪逻辑到独立组件

**下次建议:**
- 优先处理技术债务
- 添加更多单元测试
`);
```

---

### 模式 3: 代码审查增强模式

**适用场景:** PR 审查时

```typescript
async function reviewWithMemory(pr: PullRequest) {
  // 1. 查询相关架构和决策
  const context = await network.query(`
    与 ${pr.changedFiles} 相关的架构和历史决策
  `);

  // 2. 基于记忆进行审查
  const review = {
    context: context,
    comments: generateComments(pr, context),
    approvals: checkAgainstStandards(pr, context)
  };

  // 3. 如果发现新模式，记录到记忆
  if (review.newPattern) {
    await network.learn(`
      ## 新发现的代码模式

      **PR:** ${pr.number}
      **模式:** ${review.newPattern}
      **位置:** ${pr.files}
    `);
  }

  return review;
}
```

---

## 知识组织最佳实践

### 1. 使用一致的格式

```markdown
## [功能/问题/决策] 标题

**日期:** YYYY-MM-DD
**状态:** [进行中/已完成/已关闭]
**优先级:** [高/中/低]

### 描述
[详细描述]

### 相关文件
- frontend/src/...
- backend/src/...

### 依赖
- 依赖项 1
- 依赖项 2

### 注意事项
- 重要提示 1
- 重要提示 2
```

---

### 2. 交叉引用相关知识

```markdown
## 用户认证系统

**相关内容:**
- 登录组件 → 参见 "Login 组件实现"
- JWT 管理 → 参见 "Token 存储策略"
- 权限控制 → 参见 "RBAC 权限模型"
```

---

### 3. 定期清理过时知识

```typescript
// 每月检查一次
async function cleanupOutdatedKnowledge() {
  const status = await network.getStatus();

  // 检查 3 个月前的知识
  const oldKnowledge = await findKnowledgeOlderThan(90);

  for (const item of oldKnowledge) {
    const stillValid = await verifyWithUser(item);

    if (!stillValid) {
      await network.archive(item);
    }
  }
}
```

---

## 与其他工具集成

### 与 Git 集成

```bash
# 提交前自动学习
git commit -m "feat: 添加用户头像上传" && \
memory-ant learn "已完成用户头像上传功能，见 commit $(git rev-parse HEAD)"
```

### 与文档系统集成

```typescript
// 生成文档时同步更新记忆
async function generateDocs() {
  const docs = await generateAPI文档();

  await network.learn(`
    ## API 文档更新

    **日期:** ${new Date().toISOString().split('T')[0]}
    **更新内容:**
    ${docs.map(d => `- ${d.path}`).join('\n')}

    **完整文档:** docs/api/
  `);
}
```

---

## 常见问题解答

**Q: 什么时候应该查询记忆？**
A: 任何用户询问、开发任务开始前、技术决策时。

**Q: 什么时候应该学习新知识？**
A: 完成功能后、解决 bug 后、做出技术决策时、探索代码库后发现新模式时。

**Q: 如何避免重复知识？**
A: 学习前先查询，确认记忆中是否已存在。

**Q: 知识太多怎么办？**
A: 定期整理和归档过时知识，使用清晰的结构和标签。

**Q: 如何保证知识质量？**
A: 使用结构化格式，包含日期、文件路径、代码示例，便于验证和更新。
