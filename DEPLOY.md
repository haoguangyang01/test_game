# 游戏部署到免费云平台指南

## 推荐平台

### 1. Render (推荐，永久免费)
- **优点**: 免费套餐永久有效，稳定，支持域名
- **限制**: 512MB RAM，750小时/月
- **部署时间**: ~5分钟

### 2. Railway (免费额度用完收费)
- **优点**: 配置简单，支持数据库
- **限制**: 免费额度有限

### 3. PythonAnywhere
- **优点**: 稳定，Python 专门
- **限制**: 免费版访问受限

## Render 部署步骤（推荐）

### 1. 准备 GitHub 仓库
```bash
cd /mnt/d/work/Project/test_game
git init
git add .
git commit -m "Initial commit"

# 推送到你的 GitHub 仓库
# 先在 GitHub 创建新仓库，然后：
git remote add origin https://github.com/你的用户名/test_game.git
git branch -M main
git push -u origin main
```

### 2. 在 Render.com 注册
1. 访问 https://render.com
2. 使用 GitHub 账号登录
3. 点击 "New +" → "Web Service"

### 3. 配置部署
- **Repository**: 选择你的 test_game 仓库
- **Branch**: main
- **Root Directory**: 留空
- **Runtime**: Python 3
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `python fly.py` 或 `gunicorn app:app`
- **Instance Type**: Free (推荐)

### 4. 获取公网链接
部署完成后会自动获得：
- `https://你的应用名.onrender.com`

## 生产环境优化

当前 `fly.py` 使用 debug 模式，生产环境建议关闭：

### 方案1: 使用 Gunicorn
```bash
pip install gunicorn
```
修改 `Procfile`:
```
web: gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### 方案2: 修改 fly.py
```python
import os

if __name__ == "__main__":
    from app import app
    # 生产环境关闭 debug
    debug = os.environ.get('ENV') != 'production'
    app.run(debug=debug, host='0.0.0.0', port=5000)
```

## 注意事项

1. **环境变量**: 生产环境数据持久化需要使用真实数据库（如 PostgreSQL）
2. **数据保存**: 当前 `game_data.json` 在 Render 重启后会丢失
3. **免费资源**: 免费套餐无休眠时间限制

## 快速测试链接

部署后即可分享给任何人访问，无需本机在线！
