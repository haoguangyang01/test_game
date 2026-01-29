# PythonAnywhere 部署故障排除指南

## 问题诊断清单

### ✅ 1. 检查静态文件引用是否正确
当前配置是正确的：
- `templates/index.html`: `{{ url_for('static', filename='style.css') }}`
- `templates/index.html`: `{{ url_for('static', filename='game.js') }}`

**无需重组 static 文件夹**，当前结构就是标准的 Flask 项目结构。

---

### ⚠️ 2. 最可能的问题：数据文件路径

你的 `app.py` 第 9 行用了相对路径：
```python
DATA_FILE = 'game_data.json'  # ❌ 相对路径在 PythonAnywhere 上不可靠
```

**解决方案：**

修改 `app.py` 为绝对路径：
```python
import os

# 使用绝对路径
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATA_FILE = os.path.join(BASE_DIR, 'game_data.json')
```

---

### ⚠️ 3. WSGI 配置问题

点击 Web 应用的 "Configuration" 链接，检查 WSGI 文件：

**WSGI 配置文件应该是** `/var/www/你的用户名_pythonanywhere_com_wsgi.py`：
```python
import sys
sys.path.insert(0, '/home/你的用户名/test_game')

from app import app as application
```

**❌ 不要用**：
- `from flask import Flask` ...
- `app.run(...)`  ❌ WSGI 文件不应该有这个

---

### ⚠️ 4. 静态文件路径配置

在 PythonAnywhere 的 Web 配置页面，找到 "Static files" 部分：

添加以下配置：
```
URL: /static/
Directory: /home/你的用户名/test_game/static
```

如果没有这个配置，静态文件 (JS/CSS) 将无法加载。

---

### ⚠️ 5. 检查错误日志

1. 在 Web 应用页面找到 "Log files"
2. 点击查看：
   - `error.log` - 错误日志（最重要！）
   - `access.log` - 访问日志
   - `server.log` - 服务器日志

**常见错误信息：**
- `FileNotFoundError: game_data.json` → 需要绝对路径
- `404 Not Found` for `/static/...` → 静态文件配置问题
- `ImportError: No module named flask` → 需要安装依赖

---

## 完整修复步骤

### 步骤 1: 修改 app.py 使用绝对路径

```python
from flask import Flask, render_template, request, jsonify
import json
import os
from datetime import datetime

app = Flask(__name__)

# ✅ 使用绝对路径
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATA_FILE = os.path.join(BASE_DIR, 'game_data.json')

def load_data():
    """加载玩家数据"""
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {'players': {}}

def save_data(data):
    """保存玩家数据"""
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

# ... 其余代码保持不变 ...
```

### 步骤 2: 配置静态文件

在 PythonAnywhere Web 配置页：
1. 找到 "Static files" 部分
2. 点击 "Add a new static file mapping"
3. 填写：
   - URL: `/static/`
   - Directory: `/home/你的用户名/test_game/static`

### 步骤 3: 正确配置 WSGI

```python
import sys
sys.path.insert(0, '/home/你的用户名/test_game')

from app import app as application
```

### 步骤 4: 安装依赖

在 Bash 控制台：
```bash
pip3 install flask
```

### 步骤 5: 初始化数据文件

在 Bash 控制台：
```bash
cd ~/test_game
echo '{"players": {}}' > game_data.json
```

### 步骤 6: 重载应用

点击 Web 配置页面的 "Reload" 按钮

---

## 验证步骤

1. **检查主页是否加载**：
   - 访问 `https://你的用户名.pythonanywhere.com/`
   - 应该看到登录界面

2. **检查静态文件**：
   - 右键查看网页源码
   - 找到 `<link rel="stylesheet" ...>` 和 `<script src="...">`
   - 复制链接直接访问，检查是否能加载

3. **检查 API**：
   - 访问 `https://你的用户名.pythonanywhere.com/api/ranking`
   - 应该返回 JSON 数据：`{"success": true, "ranking": []}`

---

## 如果还是不行

请提供以下信息：

1. **错误日志内容**（Web → Log files → error.log）
2. **访问日志内容**（Web → Log files → access.log）
3. **浏览器报什么错？**
   - 白屏？
   - 404？
   - 500？

我可以根据具体错误进一步帮你诊断。
