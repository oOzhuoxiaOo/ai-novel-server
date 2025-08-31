const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let accessToken = '';

async function getChapterId() {
    try {
        console.log('🚀 获取章节 ID...\n');

        // 1. 登录获取 token
        console.log('1️⃣ 登录获取 token...');
        const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            username: 'xiana',
            password: '888888',
            captcha: true
        });

        accessToken = loginResponse.data.access_token;
        console.log('✅ 登录成功\n');

        // 2. 获取用户的所有目录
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

        console.log(`✅ 找到 ${outlinesResponse.data.length} 个目录`);

        // 3. 查找指定的目录
        const targetOutlineId = 'b8947317-734a-4340-9c69-f7630c8ab671';
        const targetOutline = outlinesResponse.data.find(outline => outline.id === targetOutlineId);

        if (!targetOutline) {
            console.log(`❌ 没有找到 ID 为 ${targetOutlineId} 的目录`);
            console.log('可用的目录:');
            outlinesResponse.data.forEach(outline => {
                console.log(`  - ${outline.id}: ${outline.title}`);
            });
            return;
        }

        console.log(`✅ 找到目标目录: ${targetOutline.title}`);
        console.log(`📊 目录状态: ${targetOutline.status}`);
        console.log(`📚 章节数量: ${targetOutline.chapters?.length || 0}`);

        // 4. 获取目录详情（包含章节信息）
        console.log('\n3️⃣ 获取目录详情...');
        const detailResponse = await axios.get(`${BASE_URL}/outlines/${targetOutlineId}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        const outline = detailResponse.data;
        console.log(`✅ 目录详情获取成功`);
        console.log(`📚 章节数量: ${outline.chapters?.length || 0}`);

        if (!outline.chapters || outline.chapters.length === 0) {
            console.log('❌ 该目录没有章节，请先生成目录大纲');
            return;
        }

        // 5. 显示所有章节信息
        console.log('\n📋 章节列表:');
        outline.chapters.forEach((chapter, index) => {
            console.log(`\n  章节 ${index + 1}:`);
            console.log(`    ID: ${chapter.id}`);
            console.log(`    章节号: ${chapter.chapterNumber}`);
            console.log(`    标题: ${chapter.title}`);
            console.log(`    状态: ${chapter.status}`);
            console.log(`    创建时间: ${chapter.createdAt}`);
        });

        // 6. 生成正确的请求 URL
        console.log('\n🔗 正确的请求 URL:');
        outline.chapters.forEach((chapter, index) => {
            console.log(`\n  章节 ${index + 1} (${chapter.title}):`);
            console.log(`    POST ${BASE_URL}/outlines/${targetOutlineId}/chapters/${chapter.id}/generate`);
            console.log(`    请求体:`);
            console.log(`    {`);
            console.log(`      "chapterTitle": "${chapter.title}",`);
            console.log(`      "targetLength": ${chapter.targetLength},`);
            console.log(`      "model": "deepseek-chat"`);
            console.log(`    }`);
        });

        // 7. 提供 curl 命令示例
        if (outline.chapters.length > 0) {
            const firstChapter = outline.chapters[0];
            console.log('\n📝 curl 命令示例:');
            console.log(`curl -X POST "${BASE_URL}/outlines/${targetOutlineId}/chapters/${firstChapter.id}/generate" \\`);
            console.log(`  -H "Content-Type: application/json" \\`);
            console.log(`  -H "Authorization: Bearer ${accessToken}" \\`);
            console.log(`  -d '{`);
            console.log(`    "chapterTitle": "${firstChapter.title}",`);
            console.log(`    "targetLength": ${firstChapter.targetLength},`);
            console.log(`    "model": "deepseek-chat"`);
            console.log(`  }'`);
        }

    } catch (error) {
        console.error('❌ 获取章节 ID 失败:', error.response?.data || error.message);
        if (error.response?.data) {
            console.error('错误详情:', JSON.stringify(error.response.data, null, 2));
        }
    }
}

// 运行脚本
getChapterId();
