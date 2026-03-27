// 网络配置类型
export interface NetworkConfig {
  network: {
    type: 'layered' | 'matrix' | 'star' | 'tree' | 'fully_connected';
    layers?: number;  // 用于 layered 类型
    rows?: number;
    cols?: number;
    total?: number;
    depth?: number;
    branching?: number;
  };
  bridge: string;
  memory_ants?: string[][];  // 可选，用于兼容旧配置
  memoryUnits?: Record<string, { description: string; layer: number }>;  // 新格式
  layerStructure?: string[][];  // 新格式：每层的蚂蚁列表
}

// 蚂蚁元数据
export interface AntMetadata {
  name: string;
  type: 'coordinator' | 'memory';
  domain?: string;
  createdAt: string;
  updatedAt: string;
}
