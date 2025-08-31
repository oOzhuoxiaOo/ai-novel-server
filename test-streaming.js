const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let accessToken = '';

async function testStreaming() {
    try {
        console.log('🚀 开始测试流式生成章节...\n');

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

        const response = await axios.post(
            `${BASE_URL}/outlines/${outline.id}/chapters/${chapter.id}/generate`,
            {
                chapterTitle: chapter.title,
                targetLength: chapter.targetLength,
                model: 'deepseek-chat'
            },
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                    'Accept': 'text/event-stream',
                },
                responseType: 'stream',
                onDownloadProgress: (progressEvent) => {
                    const chunk = progressEvent.event.target.response;
                    if (chunk) {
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
            }
        );

        console.log('\n✅ 流式生成完成！');

    } catch (error) {
        console.error('❌ 流式生成测试失败:', error.response?.data || error.message);
    }
}

function handleStreamData(data) {
    switch (data.type) {
        case 'start':
            console.log(`🟢 ${data.message}`);
            break;
        case 'status':
            console.log(`📊 ${data.message}`);
            break;
        case 'ai_call':
            console.log(`🤖 ${data.message}`);
            break;
        case 'content_chunk':
            process.stdout.write(data.content); // 实时显示生成的内容
            break;
        case 'ai_complete':
            console.log(`\n✅ ${data.message}`);
            break;
        case 'save_complete':
            console.log(`💾 ${data.message}`);
            break;
        case 'complete':
            console.log(`\n🎉 生成完成！`);
            console.log(`📊 最终结果:`, data.data);
            break;
        case 'error':
            console.error(`❌ 错误: ${data.message}`);
            break;
        default:
            console.log(`📡 收到数据:`, data);
    }
}

// 运行测试
testStreaming();
