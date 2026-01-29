# PythonAnywhere 部署指南

## 简单部署步骤

### 1. 注册账号
1. 访问 https://www.pythonanywhere.com
2. 点击 "Create account" → "免费开户"
3. 使用邮箱注册即可（无需信用卡）

### 2. 上传代码
登录后有两种方式：

**方式 A：从 GitHub 拉取（推荐）**
- 进入 "Bash" 控制台
- 运行：
  ```bash
  git clone https://github.com/haoguangyang01/test_game.git
  cd test_game
  ```

**方式 B：上传文件**
- 进入 "Files" 标签页
- 将项目文件拖拽上传

### 3. 安装依赖
在 "Bash" 控制台运行：
```bash
cd test_game
pip3 install flask
```

### 4. 创建 Web 应用
1. 进入 "Web" 标签页
2. 点击 "Add a new web app"
3. 选择：
   - Framework: Flask
   - Python version: 3.12
4. Path: `/test_game`
5. 完成后进入应用配置页面

### 6. 配置 WSGI 文件
在 "Code" 部分点击 "WSGI configuration file"，修改为：
```python
import sys
sys.path.insert(0, '/home/你的用户名/test_game')

from app import app as application
```

### 7. 启动应用
点击 "Reload" 按钮

### 8. 访问你的网站
URL 格式：`https://你的用户名.pythonanywhere.com/`
或：`https://你的用户名.pythonanywhere.com/test_game/`

## 注意事项

- 免费账号访问会休眠，首次加载需要几秒唤醒
- 数据文件 `game_data.json` 会自动保存在服务器
- 如需修改，随时重新拉取 git 代码即可

## 更新代码
```bash
cd ~/test_game
git pull
# 然后在 Web 页面点击 "Reload"
```
