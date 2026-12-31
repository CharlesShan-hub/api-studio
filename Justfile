# Windows 下使用 PowerShell 执行命令
set windows-shell := ["pwsh.exe", "-NoProfile", "-Command"]

# 启动 API Studio 开发服务器（默认命令）
default: dev

# 启动 Vite 开发服务器，访问 http://localhost:8002
dev:
    yarn dev
