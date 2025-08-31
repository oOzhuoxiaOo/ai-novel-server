const { Client } = require('pg');

async function testDatabase() {
    console.log('🔍 开始测试数据库连接...\n');

    // 数据库配置
    const config = {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'root',
        database: process.env.DB_NAME || 'novel',
    };

    console.log('📊 数据库配置:');
    console.log(JSON.stringify(config, null, 2));
    console.log('');

    const client = new Client(config);

    try {
        // 连接数据库
        console.log('🔌 连接数据库...');
        await client.connect();
        console.log('✅ 数据库连接成功\n');

        // 查询数据库列表
        console.log('📋 查询数据库列表...');
        const dbResult = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false;');
        console.log('可用数据库:');
        dbResult.rows.forEach(row => {
            console.log(`  - ${row.datname}`);
        });
        console.log('');

        // 查询表列表
        console.log('📋 查询表列表...');
        const tableResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

        if (tableResult.rows.length === 0) {
            console.log('❌ 没有找到任何表');
        } else {
            console.log('数据库中的表:');
            tableResult.rows.forEach(row => {
                console.log(`  - ${row.table_name}`);
            });
        }
        console.log('');

        // 查询 outlines 表
        console.log('📋 查询 outlines 表...');
        try {
            const outlineResult = await client.query('SELECT * FROM outlines LIMIT 5;');
            console.log(`找到 ${outlineResult.rows.length} 条目录记录:`);
            outlineResult.rows.forEach((row, index) => {
                console.log(`  记录 ${index + 1}:`);
                console.log(`    ID: ${row.id}`);
                console.log(`    标题: ${row.title}`);
                console.log(`    类型: ${row.genre}`);
                console.log(`    状态: ${row.status}`);
                console.log(`    创建时间: ${row.created_at}`);
                console.log(`    用户ID: ${row.user_id}`);
                console.log('');
            });
        } catch (error) {
            console.log('❌ outlines 表不存在或查询失败:', error.message);
        }

        // 查询 chapters 表
        console.log('📋 查询 chapters 表...');
        try {
            const chapterResult = await client.query('SELECT * FROM chapters LIMIT 5;');
            console.log(`找到 ${chapterResult.rows.length} 条章节记录:`);
            chapterResult.rows.forEach((row, index) => {
                console.log(`  记录 ${index + 1}:`);
                console.log(`    ID: ${row.id}`);
                console.log(`    章节号: ${row.chapter_number}`);
                console.log(`    标题: ${row.title}`);
                console.log(`    状态: ${row.status}`);
                console.log(`    创建时间: ${row.created_at}`);
                console.log(`    目录ID: ${row.outline_id}`);
                console.log(`    用户ID: ${row.user_id}`);
                console.log('');
            });
        } catch (error) {
            console.log('❌ chapters 表不存在或查询失败:', error.message);
        }

        // 查询 users 表
        console.log('📋 查询 users 表...');
        try {
            const userResult = await client.query('SELECT id, username, email, role, created_at FROM users LIMIT 5;');
            console.log(`找到 ${userResult.rows.length} 条用户记录:`);
            userResult.rows.forEach((row, index) => {
                console.log(`  记录 ${index + 1}:`);
                console.log(`    ID: ${row.id}`);
                console.log(`    用户名: ${row.username}`);
                console.log(`    邮箱: ${row.email}`);
                console.log(`    角色: ${row.role}`);
                console.log(`    创建时间: ${row.created_at}`);
                console.log('');
            });
        } catch (error) {
            console.log('❌ users 表不存在或查询失败:', error.message);
        }

    } catch (error) {
        console.error('❌ 数据库测试失败:', error.message);
        console.error('错误详情:', error);
    } finally {
        await client.end();
        console.log('🔌 数据库连接已关闭');
    }
}

// 运行测试
testDatabase();
