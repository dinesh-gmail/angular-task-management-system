export interface LiveMetric {
  capacity: number;
  utilization: number;
  updatedAt: string;
}

export interface AllocationRow {
  id: number;
  person: string;
  role: string;
  jan: number;
  feb: number;
  mar: number;
  apr: number;
  team: 'Platform' | 'Product' | 'Design';
}

export interface ChatMessage {
  role: 'assistant' | 'user';
  text: string;
  citations?: string[];
}
