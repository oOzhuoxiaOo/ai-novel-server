-- 小说生成网站数据库初始化脚本
-- 请在Navicat中执行此脚本

-- 1. 创建数据库（如果不存在）
-- CREATE DATABASE IF NOT EXISTS novel_website CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE novel_website;

-- 2. 创建用户角色枚举类型
-- 注意：PostgreSQL使用CREATE TYPE，MySQL使用ENUM

-- 3. 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    nickname VARCHAR(100),
    avatar VARCHAR(500),
    bio VARCHAR(500),
    password VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'vip', 'admin')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'banned')),
    points INTEGER DEFAULT 0,
    generation_count INTEGER DEFAULT 0,
    last_login_at TIMESTAMP,
    email_verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. 创建小说类型枚举
CREATE TABLE IF NOT EXISTS novel_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT
);

-- 5. 创建小说状态枚举
CREATE TABLE IF NOT EXISTS novel_statuses (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT
);

-- 6. 创建小说表
CREATE TABLE IF NOT EXISTS novels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'other',
    status VARCHAR(50) DEFAULT 'draft',
    genre VARCHAR(100),
    style VARCHAR(100),
    word_count INTEGER DEFAULT 0,
    chapter_count INTEGER DEFAULT 0,
    is_public BOOLEAN DEFAULT FALSE,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    favorite_count INTEGER DEFAULT 0,
    author_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. 创建章节表（扩展功能）
CREATE TABLE IF NOT EXISTS chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    novel_id UUID NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    chapter_number INTEGER NOT NULL,
    word_count INTEGER DEFAULT 0,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (novel_id) REFERENCES novels(id) ON DELETE CASCADE,
    UNIQUE(novel_id, chapter_number)
);

-- 8. 创建用户收藏表
CREATE TABLE IF NOT EXISTS user_favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    novel_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (novel_id) REFERENCES novels(id) ON DELETE CASCADE,
    UNIQUE(user_id, novel_id)
);

-- 9. 创建用户点赞表
CREATE TABLE IF NOT EXISTS user_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    novel_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (novel_id) REFERENCES novels(id) ON DELETE CASCADE,
    UNIQUE(user_id, novel_id)
);

-- 10. 插入小说类型数据
INSERT INTO novel_types (name, description) VALUES
('fantasy', '奇幻小说'),
('urban', '都市小说'),
('science_fiction', '科幻小说'),
('romance', '言情小说'),
('mystery', '悬疑小说'),
('historical', '历史小说'),
('other', '其他类型')
ON CONFLICT (name) DO NOTHING;

-- 11. 插入小说状态数据
INSERT INTO novel_statuses (name, description) VALUES
('draft', '草稿'),
('in_progress', '连载中'),
('completed', '已完结'),
('paused', '暂停更新')
ON CONFLICT (name) DO NOTHING;

-- 12. 创建管理员用户（密码：888888）
INSERT INTO users (username, email, nickname, bio, password, role, status) VALUES
('admin', 'admin@example.com', '系统管理员', '系统管理员账户', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj3ZxQQxq6eG', 'admin', 'active')
ON CONFLICT (username) DO NOTHING;

-- 13. 创建测试用户（密码：888888）
INSERT INTO users (username, email, nickname, bio, password, role, status) VALUES
('xiana', 'xiana@example.com', '测试用户', '这是一个测试用户账户', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj3ZxQQxq6eG', 'user', 'active'),
('testuser', 'test@example.com', '普通用户', '普通用户账户', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj3ZxQQxq6eG', 'user', 'active')
ON CONFLICT (username) DO NOTHING;

-- 14. 创建示例小说
INSERT INTO novels (title, description, type, status, genre, style, word_count, chapter_count, is_public, author_id) VALUES
('我的第一本小说', '这是一个示例小说，用于测试系统功能', 'fantasy', 'in_progress', '奇幻', '轻松幽默', 5000, 3, true, 
 (SELECT id FROM users WHERE username = 'xiana')),
('都市传奇', '一个关于现代都市生活的故事', 'urban', 'draft', '都市', '现实', 2000, 1, false,
 (SELECT id FROM users WHERE username = 'testuser'))
ON CONFLICT DO NOTHING;

-- 15. 创建示例章节
INSERT INTO chapters (novel_id, title, content, chapter_number, word_count, is_public) VALUES
((SELECT id FROM novels WHERE title = '我的第一本小说'), '第一章 开始', '这是一个美好的开始...', 1, 2000, true),
((SELECT id FROM novels WHERE title = '我的第一本小说'), '第二章 发展', '故事继续发展...', 2, 1500, true),
((SELECT id FROM novels WHERE title = '我的第一本小说'), '第三章 高潮', '故事达到高潮...', 3, 1500, true),
((SELECT id FROM novels WHERE title = '都市传奇'), '第一章 都市生活', '在繁华的都市中...', 1, 2000, false)
ON CONFLICT DO NOTHING;

-- 16. 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

CREATE INDEX IF NOT EXISTS idx_novels_author_id ON novels(author_id);
CREATE INDEX IF NOT EXISTS idx_novels_type ON novels(type);
CREATE INDEX IF NOT EXISTS idx_novels_status ON novels(status);
CREATE INDEX IF NOT EXISTS idx_novels_is_public ON novels(is_public);

CREATE INDEX IF NOT EXISTS idx_chapters_novel_id ON chapters(novel_id);
CREATE INDEX IF NOT EXISTS idx_chapters_chapter_number ON chapters(chapter_number);

CREATE INDEX IF NOT EXISTS idx_user_favorites_user_id ON user_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_user_favorites_novel_id ON user_favorites(novel_id);

CREATE INDEX IF NOT EXISTS idx_user_likes_user_id ON user_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_likes_novel_id ON user_likes(novel_id);

-- 17. 创建触发器函数来更新updated_at字段
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 18. 为相关表创建触发器
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_novels_updated_at BEFORE UPDATE ON novels
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chapters_updated_at BEFORE UPDATE ON chapters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 19. 查看创建的表
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- 20. 查看初始数据
SELECT 'Users' as table_name, count(*) as count FROM users
UNION ALL
SELECT 'Novels', count(*) FROM novels
UNION ALL
SELECT 'Chapters', count(*) FROM chapters
UNION ALL
SELECT 'Novel Types', count(*) FROM novel_types
UNION ALL
SELECT 'Novel Statuses', count(*) FROM novel_statuses;
