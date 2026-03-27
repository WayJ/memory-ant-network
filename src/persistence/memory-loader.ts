import type { AgentMessage } from '@mariozechner/pi-agent-core';
import type { UserMessage, AssistantMessage } from '@mariozechner/pi-ai';

export function messagesToMarkdown(antName: string, messages: AgentMessage[]): string {
  let md = `# Memory Ant: ${antName}\n\n`;
  md += `**创建时间**: ${new Date().toISOString()}\n\n`;
  md += `**最后更新**: ${new Date().toISOString()}\n\n`;
  md += `---\n\n## 对话历史\n\n`;

  for (const msg of messages) {
    const timestamp = new Date(msg.timestamp || Date.now()).toLocaleString();

    if (msg.role === 'user') {
      const userMsg = msg as UserMessage;
      const content = typeof userMsg.content === 'string'
        ? userMsg.content
        : userMsg.content.map(c => c.type === 'text' ? c.text : '[图片]').join('\n');
      md += `### [${timestamp}] User\n${content}\n\n`;
    } else if (msg.role === 'assistant') {
      const asstMsg = msg as AssistantMessage;

      // 处理两种情况：content 是字符串或数组
      let content = '';
      if (typeof asstMsg.content === 'string') {
        content = asstMsg.content;
      } else if (Array.isArray(asstMsg.content)) {
        const textContents = asstMsg.content.filter(c => c.type === 'text');
        content = textContents.map(c => (c as any).text).join('\n');
      }

      md += `### [${timestamp}] Assistant\n${content}\n\n`;
    }
  }

  return md;
}

export function markdownToMessages(markdown: string): AgentMessage[] {
  const messages: AgentMessage[] = [];
  const lines = markdown.split('\n');
  let currentRole: 'user' | 'assistant' | null = null;
  let currentContent: string[] = [];

  for (const line of lines) {
    // 匹配 ### [timestamp] Role
    const headerMatch = line.match(/^### \[.*?\] (User|Assistant)$/);
    if (headerMatch) {
      // 保存之前的消息
      if (currentRole && currentContent.length > 0) {
        const content = currentContent.join('\n').trim();
        messages.push({
          role: currentRole,
          content: content,
          timestamp: Date.now()
        } as AgentMessage);
      }
      currentRole = headerMatch[1] === 'User' ? 'user' : 'assistant';
      currentContent = [];
    } else if (currentRole && !line.startsWith('#')) {
      currentContent.push(line);
    }
  }

  // 保存最后一条消息
  if (currentRole && currentContent.length > 0) {
    const content = currentContent.join('\n').trim();
    messages.push({
      role: currentRole,
      content: content,
      timestamp: Date.now()
    } as AgentMessage);
  }

  return messages;
}
