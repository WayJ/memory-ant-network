import { Agent } from '@mariozechner/pi-agent-core';

// 蚂蚁状态
export interface AntState {
  name: string;
  messages: any[];
  isReady: boolean;
}

// 问题分析结果
export interface QuestionAnalysis {
  type: 'simple' | 'complex' | 'cross_domain';
  domains: string[];
  complexity: number;
}

// 子问题
export interface SubQuestion {
  question: string;
  targetAnt: string;
  priority: number;
}

// 答案
export interface AntAnswer {
  ant: string;
  question: string;
  answer: string;
  timestamp: number;
}
