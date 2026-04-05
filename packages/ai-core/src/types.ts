export interface AIProvider {
  name: string;
  complete(request: AICompletionRequest): Promise<AICompletionResponse>;
}

export interface AICompletionRequest {
  prompt: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AICompletionResponse {
  text: string;
  model: string;
  provider: string;
  tokenUsage?: {
    prompt: number;
    completion: number;
    total: number;
  };
}
