@echo off
echo 启动小说生成网站开发环境...
echo.

echo 1. 检查环境变量...
if not exist .env (
    echo 警告: 未找到 .env 文件，请复制 env.example 为 .env 并配置数据库连接
    echo.
)

echo 2. 启动开发服务器...
echo 应用将在 http://localhost:3000 启动
echo API接口前缀: /api
echo.
echo 按 Ctrl+C 停止服务器
echo.

pnpm start:dev
