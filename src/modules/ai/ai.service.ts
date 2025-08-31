import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface GenerateOutlineRequest {
  title: string;
  genre: string;
  description: string;
  targetLength: number; // 目标字数
  model?: string; // 可选模型参数
}

export interface GenerateChapterRequest {
  outline: string;
  chapterTitle: string;
  previousContent?: string;
  targetLength: number;
  model?: string; // 可选模型参数
}

export interface AIResponse {
  content: string;
  tokens: number;
  model: string;
}

export interface ModelConfig {
  name: string;
  provider: 'openai' | 'deepseek' | 'anthropic' | 'custom';
  baseUrl: string;
  apiKey: string;
  maxTokens: number;
  temperature: number;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly models: Map<string, ModelConfig>;
  private readonly defaultOutlineModel: string;
  private readonly defaultChapterModel: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('AI_API_KEY') || '';
    this.baseUrl =
      this.configService.get<string>(
        'AI_BASE_URL',
        'https://api.openai.com/v1',
      ) || 'https://api.openai.com/v1';

    // 初始化模型配置
    this.models = new Map();
    this.initializeModels();

    // 设置默认模型
    this.defaultOutlineModel = this.configService.get(
      'DEFAULT_OUTLINE_MODEL',
      'deepseek-chat',
    );
    this.defaultChapterModel = this.configService.get(
      'DEFAULT_CHAPTER_MODEL',
      'deepseek-chat',
    );

    this.logger.log(`默认目录模型: ${this.defaultOutlineModel}`);
    this.logger.log(`默认章节模型: ${this.defaultChapterModel}`);
  }

  /**
   * 初始化可用模型配置
   */
  private initializeModels() {
    // OpenAI 模型
    this.models.set('gpt-4', {
      name: 'gpt-4',
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: this.configService.get('OPENAI_API_KEY') || this.apiKey,
      maxTokens: 4000,
      temperature: 0.7,
    });

    this.models.set('gpt-3.5-turbo', {
      name: 'gpt-3.5-turbo',
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: this.configService.get('OPENAI_API_KEY') || this.apiKey,
      maxTokens: 4000,
      temperature: 0.7,
    });

    // DeepSeek 模型
    this.models.set('deepseek-chat', {
      name: 'deepseek-chat',
      provider: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: this.configService.get('DEEPSEEK_API_KEY') || this.apiKey,
      maxTokens: 4000,
      temperature: 0.7,
    });

    this.models.set('deepseek-coder', {
      name: 'deepseek-coder',
      provider: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: this.configService.get('DEEPSEEK_API_KEY') || this.apiKey,
      maxTokens: 4000,
      temperature: 0.7,
    });

    // 自定义模型（如果有配置）
    const customModel = this.configService.get('CUSTOM_MODEL_NAME');
    const customBaseUrl = this.configService.get('CUSTOM_MODEL_BASE_URL');
    const customApiKey = this.configService.get('CUSTOM_MODEL_API_KEY');

    if (customModel && customBaseUrl && customApiKey) {
      this.models.set(customModel, {
        name: customModel,
        provider: 'custom',
        baseUrl: customBaseUrl,
        apiKey: customApiKey,
        maxTokens: 4000,
        temperature: 0.7,
      });
    }

    this.logger.log(`初始化了 ${this.models.size} 个模型配置`);
  }

  /**
   * 生成小说目录
   */
  async generateOutline(request: GenerateOutlineRequest): Promise<AIResponse> {
    this.logger.log('开始生成目录...');
    this.logger.log(`请求参数: ${JSON.stringify(request, null, 2)}`);

    const prompt = this.buildOutlinePrompt(request);
    this.logger.log(`生成的提示词长度: ${prompt.length} 字符`);

    try {
      this.logger.log('调用 AI 服务生成目录...');
      const response = await this.callAI(prompt, 'outline', request.model);

      this.logger.log('目录生成成功');
      this.logger.log(`返回内容长度: ${response.content.length} 字符`);
      this.logger.log(`消耗 tokens: ${response.tokens}`);
      this.logger.log(`使用模型: ${response.model}`);

      return {
        content: response.content,
        tokens: response.tokens,
        model: response.model,
      };
    } catch (error) {
      this.logger.error('生成目录失败:', error);
      this.logger.error(`错误类型: ${error.constructor.name}`);
      this.logger.error(`错误消息: ${error.message}`);
      throw new Error('生成目录失败，请稍后重试');
    }
  }

  /**
   * 流式生成章节内容
   */
  async generateChapterStream(
    request: GenerateChapterRequest,
    onChunk: (chunk: string) => void,
  ): Promise<AIResponse> {
    this.logger.log('开始流式生成章节...');
    this.logger.log(`请求参数: ${JSON.stringify(request, null, 2)}`);

    const prompt = this.buildChapterPrompt(request);
    this.logger.log(`生成的提示词长度: ${prompt.length} 字符`);

    try {
      this.logger.log('调用 AI 服务流式生成章节...');
      const response = await this.callAIStream(
        prompt,
        'chapter',
        request.model,
        onChunk,
      );

      this.logger.log('章节流式生成成功');
      this.logger.log(`返回内容长度: ${response.content.length} 字符`);
      this.logger.log(`消耗 tokens: ${response.tokens}`);
      this.logger.log(`使用模型: ${response.model}`);

      return {
        content: response.content,
        tokens: response.tokens,
        model: response.model,
      };
    } catch (error) {
      this.logger.error('流式生成章节失败:', error);
      this.logger.error(`错误类型: ${error.constructor.name}`);
      this.logger.error(`错误消息: ${error.message}`);
      throw new Error('流式生成章节失败，请稍后重试');
    }
  }

  /**
   * 根据目录生成章节内容
   */
  async generateChapter(request: GenerateChapterRequest): Promise<AIResponse> {
    this.logger.log('开始生成章节...');
    this.logger.log(`请求参数: ${JSON.stringify(request, null, 2)}`);

    const prompt = this.buildChapterPrompt(request);
    this.logger.log(`生成的提示词长度: ${prompt.length} 字符`);

    try {
      this.logger.log('调用 AI 服务生成章节...');
      const response = await this.callAI(prompt, 'chapter', request.model);

      this.logger.log('章节生成成功');
      this.logger.log(`返回内容长度: ${response.content.length} 字符`);
      this.logger.log(`消耗 tokens: ${response.tokens}`);
      this.logger.log(`使用模型: ${response.model}`);

      return {
        content: response.content,
        tokens: response.tokens,
        model: response.model,
      };
    } catch (error) {
      this.logger.error('生成章节失败:', error);
      this.logger.error(`错误类型: ${error.constructor.name}`);
      this.logger.error(`错误消息: ${error.message}`);
      throw new Error('生成章节失败，请稍后重试');
    }
  }

  /**
   * 构建目录生成提示词
   */
  private buildOutlinePrompt(request: GenerateOutlineRequest): string {
    this.logger.log('构建目录生成提示词...');

    const prompt = `你是一个专业的小说创作助手。请为以下小说生成详细的目录大纲。

## 小说信息
- 标题：${request.title}
- 类型：${request.genre}
- 简介：${request.description}
- 目标字数：${request.targetLength}字

## 要求
1. 章节标题要简洁明了，吸引读者
2. 每章节概要要详细描述主要情节
3. 章节之间要有清晰的逻辑关系
4. 字数分配要合理，符合目标总字数
5. 故事结构要完整，有起承转合

## 输出格式
请严格按照以下JSON格式返回，不要包含任何其他内容：

{
  "outline": [
    {
      "chapterNumber": 1,
      "title": "章节标题",
      "summary": "章节概要（100-200字）",
      "estimatedWords": 5000
    }
  ],
  "totalChapters": 20,
  "estimatedTotalWords": 100000
}

请确保JSON格式正确，可以直接解析。`;

    this.logger.log(`提示词构建完成，长度: ${prompt.length} 字符`);
    return prompt;
  }

  /**
   * 构建章节生成提示词
   */
  private buildChapterPrompt(request: GenerateChapterRequest): string {
    this.logger.log('构建章节生成提示词...');

    let prompt = `你是一个专业的小说创作助手。请根据以下信息生成章节内容。

## 创作信息
- 目录大纲：${request.outline}
- 章节标题：${request.chapterTitle}
- 目标字数：${request.targetLength}字

## 创作要求
1. **内容质量**：内容要生动有趣，符合小说风格
2. **情节连贯**：情节要连贯，严格遵循目录设定
3. **语言流畅**：语言要流畅自然，避免重复和啰嗦
4. **字数控制**：字数要控制在目标范围内（±10%）
5. **结构完整**：章节要有完整的结构，有开头、发展、高潮、结尾

## 写作风格
- 使用第三人称叙述
- 注重细节描写和人物刻画
- 对话要自然生动
- 场景描写要具体形象`;

    if (request.previousContent) {
      this.logger.log('包含前文内容，用于保持连贯性');
      prompt += `\n\n## 前文内容（请保持连贯性）
${request.previousContent}`;
    }

    prompt += `\n\n## 输出要求
请直接返回章节内容，不要包含标题、章节号或其他格式。内容要完整，可以直接作为小说章节使用。`;

    this.logger.log(`章节提示词构建完成，长度: ${prompt.length} 字符`);
    return prompt;
  }

  /**
   * 流式调用 AI API
   */
  private async callAIStream(
    prompt: string,
    type: 'outline' | 'chapter',
    requestedModel?: string,
    onChunk?: (chunk: string) => void,
  ): Promise<any> {
    // 选择模型
    const modelName =
      requestedModel ||
      (type === 'outline'
        ? this.defaultOutlineModel
        : this.defaultChapterModel);
    const modelConfig = this.models.get(modelName);

    if (!modelConfig) {
      this.logger.error(`模型 ${modelName} 不存在`);
      throw new Error(`模型 ${modelName} 不存在`);
    }

    if (!modelConfig.apiKey) {
      this.logger.error(`模型 ${modelName} 的 API 密钥未配置`);
      throw new Error(`模型 ${modelName} 的 API 密钥未配置`);
    }

    this.logger.log(`使用模型: ${modelName} (${modelConfig.provider})`);
    this.logger.log(`模型配置: ${JSON.stringify(modelConfig, null, 2)}`);

    const maxTokens = type === 'outline' ? 2000 : 4000;

    try {
      const response = await fetch(`${modelConfig.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${modelConfig.apiKey}`,
          'Content-Type': 'application/json',
          ...(modelConfig.provider === 'openai' && {
            'OpenAI-Beta': 'assistants=v1',
          }),
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            {
              role: 'system',
              content:
                '你是一个专业的小说创作助手，擅长生成小说目录和章节内容。请严格按照用户的要求和格式进行创作。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          max_tokens: maxTokens,
          temperature: modelConfig.temperature,
          top_p: 1,
          frequency_penalty: 0,
          presence_penalty: 0,
          stream: true, // 启用流式输出
        }),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: 'Unknown error' }));
        this.logger.error(`OpenAI API 错误: ${response.status}`, errorData);
        throw new Error(
          `AI API 调用失败: ${response.status} - ${errorData.error?.message || 'Unknown error'}`,
        );
      }

      // 处理流式响应
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('无法获取响应流');
      }

      let fullContent = '';
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              continue; // 继续处理其他行，而不是退出循环
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.choices && parsed.choices[0]?.delta?.content) {
                const content = parsed.choices[0].delta.content;
                fullContent += content;
                onChunk?.(content);
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      const tokens = Math.ceil(fullContent.length / 4); // 粗略估算
      const modelUsed = modelName;

      this.logger.log(
        `AI ${type} 流式生成成功，消耗 tokens: ${tokens}, 模型: ${modelUsed}`,
      );

      return {
        content: fullContent,
        tokens,
        model: modelUsed,
      };
    } catch (error) {
      this.logger.error(`OpenAI API 流式调用异常:`, error);
      throw error;
    }
  }

  /**
   * 调用 AI API
   */
  private async callAI(
    prompt: string,
    type: 'outline' | 'chapter',
    requestedModel?: string,
  ): Promise<any> {
    // 选择模型 - 使用配置的默认值
    const modelName =
      requestedModel ||
      (type === 'outline'
        ? this.defaultOutlineModel
        : this.defaultChapterModel);
    const modelConfig = this.models.get(modelName);

    if (!modelConfig) {
      this.logger.error(`模型 ${modelName} 不存在`);
      throw new Error(`模型 ${modelName} 不存在`);
    }

    if (!modelConfig.apiKey) {
      this.logger.error(`模型 ${modelName} 的 API 密钥未配置`);
      throw new Error(`模型 ${modelName} 的 API 密钥未配置`);
    }

    this.logger.log(`使用模型: ${modelName} (${modelConfig.provider})`);
    this.logger.log(`模型配置: ${JSON.stringify(modelConfig, null, 2)}`);

    const maxTokens = type === 'outline' ? 2000 : 4000;

    try {
      const response = await fetch(`${modelConfig.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${modelConfig.apiKey}`,
          'Content-Type': 'application/json',
          ...(modelConfig.provider === 'openai' && {
            'OpenAI-Beta': 'assistants=v1',
          }),
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            {
              role: 'system',
              content:
                '你是一个专业的小说创作助手，擅长生成小说目录和章节内容。请严格按照用户的要求和格式进行创作。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          max_tokens: maxTokens,
          temperature: modelConfig.temperature,
          top_p: 1,
          frequency_penalty: 0,
          presence_penalty: 0,
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: 'Unknown error' }));
        this.logger.error(`OpenAI API 错误: ${response.status}`, errorData);
        throw new Error(
          `AI API 调用失败: ${response.status} - ${errorData.error?.message || 'Unknown error'}`,
        );
      }

      const data = await response.json();

      // 验证响应格式
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('AI API 响应格式错误');
      }

      const content = data.choices[0].message.content;
      const tokens = data.usage?.total_tokens || 0;
      const modelUsed = data.model || modelName;

      this.logger.log(
        `AI ${type} 生成成功，消耗 tokens: ${tokens}, 模型: ${modelUsed}`,
      );

      return {
        content,
        tokens,
        model: modelUsed,
      };
    } catch (error) {
      this.logger.error(`OpenAI API 调用异常:`, error);
      throw error;
    }
  }

  /**
   * 获取可用模型列表
   */
  getAvailableModels(): Array<{
    name: string;
    provider: string;
    description: string;
  }> {
    const models: Array<{
      name: string;
      provider: string;
      description: string;
    }> = [];
    for (const [name, config] of this.models) {
      models.push({
        name,
        provider: config.provider,
        description: `${config.provider} 模型`,
      });
    }
    return models;
  }

  /**
   * 测试网络连接
   */
  async testNetworkConnection(): Promise<boolean> {
    try {
      this.logger.log('开始测试网络连接...');

      // 测试基本网络连接
      const response = await fetch('https://httpbin.org/get', {
        signal: AbortSignal.timeout(5000),
      });

      this.logger.log(`网络连接测试成功: ${response.status}`);
      return true;
    } catch (error) {
      this.logger.error('网络连接测试失败:', error);
      return false;
    }
  }

  /**
   * 检查 AI 服务状态
   */
  async checkHealth(): Promise<boolean> {
    try {
      if (!this.apiKey) {
        return false;
      }

      // 简单的健康检查
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      return response.ok;
    } catch (error) {
      this.logger.error('AI 服务健康检查失败:', error);
      return false;
    }
  }
}
