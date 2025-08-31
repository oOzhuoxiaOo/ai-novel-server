const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let accessToken = '';

async function testStreamingSimple() {
    try {
        console.log('🚀 开始测试流式生成...\n');

        // 1. 登录获取 token
        console.log('1️⃣ 登录获取 token...');
        const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            username: 'xiana',
            password: '888888',
            captcha: true
        });

        accessToken = loginResponse.data.access_token;
        console.log('✅ 登录成功\n');

        // 2. 获取用户目录
        console.log('2️⃣ 获取用户目录...');
        const outlinesResponse = await axios.get(`${BASE_URL}/outlines`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        if (outlinesResponse.data.length === 0) {
            console.log('❌ 没有找到任何目录，请先创建目录');
            return;
        }

        const outline = outlinesResponse.data[0];
        console.log(`✅ 使用目录: ${outline.title} (ID: ${outline.id})`);

        // 3. 获取目录详情（包含章节）
        console.log('\n3️⃣ 获取目录详情...');
        const detailResponse = await axios.get(`${BASE_URL}/outlines/${outline.id}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        const outlineDetail = detailResponse.data;
        if (!outlineDetail.chapters || outlineDetail.chapters.length === 0) {
            console.log('❌ 该目录没有章节，请先生成目录大纲');
            return;
        }

        const chapter = outlineDetail.chapters[0];
        console.log(`✅ 使用章节: ${chapter.title} (ID: ${chapter.id})`);

        // 4. 测试流式生成
        console.log('\n4️⃣ 开始流式生成章节...');
        console.log('📡 建立 SSE 连接...\n');

        // 使用 fetch API 来测试流式响应
        const response = await fetch(`${BASE_URL}/outlines/${outline.id}/chapters/${chapter.id}/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'text/event-stream',
            },
            body: JSON.stringify({
                chapterTitle: chapter.title,
                targetLength: chapter.targetLength,
                model: 'deepseek-chat'
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        console.log('📡 开始接收流式数据...\n');

        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                console.log('\n✅ 流式传输完成');
                break;
            }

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

    } catch (error) {
        console.error('❌ 流式生成测试失败:', error.message);
    }
}

function handleStreamData(data) {
    const timestamp = new Date().toLocaleTimeString();

    switch (data.type) {
        case 'start':
            console.log(`[${timestamp}] 🟢 ${data.message}`);
            break;
        case 'status':
            console.log(`[${timestamp}] 📊 ${data.message}`);
            break;
        case 'ai_call':
            console.log(`[${timestamp}] 🤖 ${data.message}`);
            break;
        case 'content_chunk':
            process.stdout.write(data.content); // 实时显示生成的内容
            break;
        case 'ai_complete':
            console.log(`\n[${timestamp}] ✅ ${data.message}`);
            break;
        case 'save_complete':
            console.log(`[${timestamp}] 💾 ${data.message}`);
            break;
        case 'complete':
            console.log(`\n[${timestamp}] 🎉 生成完成！`);
            console.log(`📊 章节ID: ${data.data.id}`);
            console.log(`📝 标题: ${data.data.title}`);
            console.log(`📊 状态: ${data.data.status}`);
            console.log(`📊 字数: ${data.data.wordCount}`);
            break;
        case 'error':
            console.error(`[${timestamp}] ❌ 错误: ${data.message}`);
            break;
        default:
            console.log(`[${timestamp}] 📡 收到数据:`, data);
    }
}

// 运行测试
testStreamingSimple();
