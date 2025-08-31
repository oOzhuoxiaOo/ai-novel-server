# 默认模型配置指南

## 设置默认使用 DeepSeek 模型

### 方法一：环境变量配置（推荐）

在 `.env` 文件中添加以下配置：

```bash
# 默认模型配置
DEFAULT_OUTLINE_MODEL=deepseek-chat
DEFAULT_CHAPTER_MODEL=deepseek-chat
```

### 方法二：代码中直接修改

在 `src/modules/ai/ai.service.ts` 中修改默认值：

```typescript
// 设置默认模型
this.defaultOutlineModel = this.configService.get(
  'DEFAULT_OUTLINE_MODEL',
  'deepseek-chat', // 修改这里
);
this.defaultChapterModel = this.configService.get(
  'DEFAULT_CHAPTER_MODEL',
  'deepseek-chat', // 修改这里
);
```

## 支持的默认模型选项

### 目录生成模型

- `deepseek-chat` - DeepSeek 对话模型（推荐）
- `deepseek-coder` - DeepSeek 代码模型
- `gpt-4` - OpenAI GPT-4
- `gpt-3.5-turbo` - OpenAI GPT-3.5

### 章节生成模型

- `deepseek-chat` - DeepSeek 对话模型（推荐）
- `deepseek-coder` - DeepSeek 代码模型
- `gpt-3.5-turbo` - OpenAI GPT-3.5
- `gpt-4` - OpenAI GPT-4

## 配置优先级

1. **请求中明确指定模型** - 最高优先级
2. **环境变量配置** - 中等优先级
3. **代码默认值** - 最低优先级

## 使用示例

### 1. 使用默认模型（DeepSeek）

```bash
# 创建目录时不指定模型，将使用默认的 deepseek-chat
POST /api/outlines
{
  "title": "我的小说",
  "genre": "玄幻",
  "description": "修仙故事",
  "targetLength": 100000
  // 不指定 model，将使用 DEFAULT_OUTLINE_MODEL
}
```

### 2. 覆盖默认模型

```bash
# 即使设置了默认模型，也可以明确指定其他模型
POST /api/outlines
{
  "title": "我的小说",
  "genre": "玄幻",
  "description": "修仙故事",
  "targetLength": 100000,
  "model": "gpt-4"  // 明确指定使用 GPT-4
}
```

### 3. 生成章节时使用默认模型

```bash
# 生成章节时不指定模型，将使用默认的 deepseek-chat
POST /api/outlines/{outlineId}/chapters/{chapterId}/generate
{
  "chapterTitle": "第一章",
  "targetLength": 5000
  // 不指定 model，将使用 DEFAULT_CHAPTER_MODEL
}
```

## 验证配置

启动服务器后，查看日志确认默认模型：

```
[AiService] 默认目录模型: deepseek-chat
[AiService] 默认章节模型: deepseek-chat
```

## 测试默认配置

运行测试脚本验证默认模型是否生效：

```bash
node test-outline-flow.js
```

检查输出中的模型信息：

- 创建目录时如果不指定 `model` 参数
- 生成目录大纲时应该使用 `deepseek-chat`
- 生成章节时应该使用 `deepseek-chat`

## 故障排除

### 1. 模型不存在错误

确保在 `.env` 文件中配置了对应的 API 密钥：

```bash
DEEPSEEK_API_KEY=your-deepseek-api-key
```

### 2. 默认模型不生效

检查环境变量是否正确加载：

```bash
# 在 .env 文件中确保没有多余的空格
DEFAULT_OUTLINE_MODEL=deepseek-chat
DEFAULT_CHAPTER_MODEL=deepseek-chat
```

### 3. 重启服务器

修改配置后需要重启服务器：

```bash
npm run start:dev
```
