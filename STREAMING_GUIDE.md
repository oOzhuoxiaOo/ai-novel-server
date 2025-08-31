# 流式生成章节内容指南

## 功能说明

流式生成章节内容功能允许实时显示 AI 生成的内容，提供更好的用户体验。

## 接口变化

### 原接口（同步）

```bash
POST /api/outlines/{outlineId}/chapters/{chapterId}/generate
Content-Type: application/json
Authorization: Bearer {token}

{
  "chapterTitle": "第一章",
  "targetLength": 5000,
  "model": "deepseek-chat"
}
```

### 新接口（流式）

```bash
POST /api/outlines/{outlineId}/chapters/{chapterId}/generate
Content-Type: application/json
Authorization: Bearer {token}
Accept: text/event-stream

{
  "chapterTitle": "第一章",
  "targetLength": 5000,
  "model": "deepseek-chat"
}
```

## 流式响应格式

### 事件类型

1. **start** - 开始生成

   ```json
   {
     "type": "start",
     "message": "开始生成章节内容..."
   }
   ```

2. **status** - 状态更新

   ```json
   {
     "type": "status",
     "message": "章节状态已更新为生成中"
   }
   ```

3. **ai_call** - AI 调用开始

   ```json
   {
     "type": "ai_call",
     "message": "开始调用 AI 服务生成章节内容..."
   }
   ```

4. **content_chunk** - 内容片段

   ```json
   {
     "type": "content_chunk",
     "content": "生成的内容片段"
   }
   ```

5. **ai_complete** - AI 生成完成

   ```json
   {
     "type": "ai_complete",
     "message": "AI 生成完成，正在保存数据..."
   }
   ```

6. **save_complete** - 保存完成

   ```json
   {
     "type": "save_complete",
     "message": "章节数据保存完成"
   }
   ```

7. **complete** - 全部完成

   ```json
   {
     "type": "complete",
     "data": {
       "id": "chapter-id",
       "title": "第一章",
       "content": "完整内容",
       "status": "completed"
     }
   }
   ```

8. **error** - 错误信息
   ```json
   {
     "type": "error",
     "message": "错误描述"
   }
   ```

## 前端使用示例

### JavaScript (Fetch API)

```javascript
async function generateChapterStream(outlineId, chapterId, data) {
  const response = await fetch(
    `/api/outlines/${outlineId}/chapters/${chapterId}/generate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(data),
    },
  );

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          handleStreamData(data);
        } catch (e) {
          // 忽略解析错误
        }
      }
    }
  }
}

function handleStreamData(data) {
  switch (data.type) {
    case 'start':
      console.log('开始生成...');
      break;
    case 'content_chunk':
      // 实时显示内容
      document.getElementById('content').textContent += data.content;
      break;
    case 'complete':
      console.log('生成完成！', data.data);
      break;
    case 'error':
      console.error('生成失败:', data.message);
      break;
  }
}
```

### JavaScript (EventSource)

```javascript
function generateChapterStream(outlineId, chapterId, data) {
  // 先发送 POST 请求启动生成
  fetch(`/api/outlines/${outlineId}/chapters/${chapterId}/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  // 然后监听流式响应
  const eventSource = new EventSource(
    `/api/outlines/${outlineId}/chapters/${chapterId}/stream`,
  );

  eventSource.onmessage = function (event) {
    const data = JSON.parse(event.data);
    handleStreamData(data);
  };

  eventSource.onerror = function (error) {
    console.error('SSE 错误:', error);
    eventSource.close();
  };
}
```

### Vue.js 示例

```vue
<template>
  <div>
    <button @click="generateChapter" :disabled="isGenerating">
      {{ isGenerating ? '生成中...' : '生成章节' }}
    </button>
    <div v-if="isGenerating" class="progress">
      <div class="status">{{ status }}</div>
      <div class="content" v-html="content"></div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      isGenerating: false,
      status: '',
      content: '',
    };
  },
  methods: {
    async generateChapter() {
      this.isGenerating = true;
      this.content = '';
      this.status = '';

      try {
        const response = await fetch(
          `/api/outlines/${this.outlineId}/chapters/${this.chapterId}/generate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${this.token}`,
              Accept: 'text/event-stream',
            },
            body: JSON.stringify({
              chapterTitle: this.chapterTitle,
              targetLength: this.targetLength,
              model: 'deepseek-chat',
            }),
          },
        );

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                this.handleStreamData(data);
              } catch (e) {
                // 忽略解析错误
              }
            }
          }
        }
      } catch (error) {
        console.error('生成失败:', error);
        this.status = '生成失败: ' + error.message;
      } finally {
        this.isGenerating = false;
      }
    },
    handleStreamData(data) {
      switch (data.type) {
        case 'start':
          this.status = data.message;
          break;
        case 'content_chunk':
          this.content += data.content;
          break;
        case 'complete':
          this.status = '生成完成！';
          break;
        case 'error':
          this.status = '错误: ' + data.message;
          break;
      }
    },
  },
};
</script>
```

## 测试方法

运行测试脚本：

```bash
node test-streaming.js
```

## 注意事项

1. **流式响应**：接口现在返回 Server-Sent Events (SSE) 格式
2. **实时显示**：内容会分块实时返回，可以立即显示
3. **错误处理**：任何错误都会通过 error 事件返回
4. **连接管理**：需要正确处理连接关闭和错误情况
5. **浏览器兼容性**：确保浏览器支持 Fetch API 和 ReadableStream

## 优势

1. **用户体验**：用户可以看到内容实时生成，而不是等待
2. **进度反馈**：可以显示生成进度和状态
3. **错误处理**：可以立即显示错误信息
4. **取消支持**：可以实现生成过程的取消功能
