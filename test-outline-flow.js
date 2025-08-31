const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let accessToken = '';

async function testOutlineFlow() {
    try {
        console.log('🚀 开始测试目录生成流程...\n');

        // 1. 登录获取 token
        console.log('1️⃣ 登录获取 token...');
        const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            username: 'xiana',
            password: '888888',
            captcha: true
        });

        accessToken = loginResponse.data.access_token;
        console.log('✅ 登录成功，获取到 token\n');

        // 2. 创建目录（指定使用 DeepSeek 模型）
        console.log('2️⃣ 创建目录（使用 DeepSeek 模型）...');
        const createResponse = await axios.post(`${BASE_URL}/outlines`, {
            title: '测试修仙小说',
            genre: '玄幻',
            description: '这是一个测试用的修仙小说',
            targetLength: 50000,
            model: 'deepseek-chat'  // 明确指定使用 DeepSeek 模型
        }, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        const outlineId = createResponse.data.id;
        console.log(`✅ 目录创建成功，ID: ${outlineId}`);
        console.log(`📝 目录信息: ${JSON.stringify(createResponse.data, null, 2)}\n`);

        // 3. 获取可用模型列表
        console.log('3️⃣ 获取可用模型列表...');
        const modelsResponse = await axios.get(`${BASE_URL}/outlines/models`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        console.log('✅ 可用模型列表:');
        console.log(JSON.stringify(modelsResponse.data, null, 2));
        console.log('');

        // 4. 测试 AI 连接
        console.log('4️⃣ 测试 AI 连接...');
        const testResponse = await axios.get(`${BASE_URL}/outlines/test/ai-connection`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        console.log('✅ AI 连接测试结果:');
        console.log(JSON.stringify(testResponse.data, null, 2));
        console.log('');

        // 5. 生成目录大纲
        console.log('5️⃣ 生成目录大纲...');
        console.log('⏳ 正在生成，请稍候...');

        const generateResponse = await axios.post(`${BASE_URL}/outlines/${outlineId}/generate`, {}, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        console.log('✅ 目录大纲生成成功:');
        console.log(`📊 状态: ${generateResponse.data.status}`);
        console.log(`🤖 使用的模型: ${generateResponse.data.aiModelUsed}`);
        console.log(`📈 消耗的 tokens: ${generateResponse.data.aiTokensUsed}`);
        console.log(`📚 总章节数: ${generateResponse.data.totalChapters}`);
        console.log('');

        // 6. 获取目录详情
        console.log('6️⃣ 获取目录详情...');
        const detailResponse = await axios.get(`${BASE_URL}/outlines/${outlineId}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        console.log('✅ 目录详情:');
        console.log(`📝 标题: ${detailResponse.data.title}`);
        console.log(`🎭 类型: ${detailResponse.data.genre}`);
        console.log(`🤖 模型: ${detailResponse.data.model}`);
        console.log(`📊 状态: ${detailResponse.data.status}`);

        console.log('\n🎉 测试完成！');

    } catch (error) {
        console.error('❌ 测试失败:', error.response?.data || error.message);
        if (error.response?.data) {
            console.error('错误详情:', JSON.stringify(error.response.data, null, 2));
        }
    }
}

// 运行测试
testOutlineFlow();
