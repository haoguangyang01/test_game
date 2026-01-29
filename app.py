from flask import Flask, render_template, request, jsonify
import json
import os
from datetime import datetime

app = Flask(__name__)

# 使用绝对路径（PythonAnywhere 兼容）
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

@app.route('/')
def index():
    """主页"""
    return render_template('index.html')

@app.route('/api/login', methods=['POST'])
def login():
    """玩家登录"""
    data = request.json
    username = data.get('username', '').strip()
    
    if not username:
        return jsonify({'success': False, 'message': '用户名不能为空'}), 400
    
    if len(username) > 20:
        return jsonify({'success': False, 'message': '用户名太长'}), 400
    
    game_data = load_data()
    
    # 如果玩家不存在，则创建新玩家
    if username not in game_data['players']:
        game_data['players'][username] = {
            'best_score': 0,
            'last_score': 0,
            'play_count': 0,
            'created_at': datetime.now().isoformat()
        }
        save_data(game_data)
    
    return jsonify({
        'success': True,
        'message': f'欢迎, {username}!',
        'player_data': game_data['players'][username]
    })

@app.route('/api/submit_score', methods=['POST'])
def submit_score():
    """提交成绩"""
    data = request.json
    username = data.get('username', '').strip()
    score = int(data.get('score', 0))
    
    if not username:
        return jsonify({'success': False, 'message': '用户名不能为空'}), 400
    
    game_data = load_data()
    
    if username not in game_data['players']:
        game_data['players'][username] = {
            'best_score': 0,
            'last_score': 0,
            'play_count': 0,
            'created_at': datetime.now().isoformat()
        }
    
    player = game_data['players'][username]
    player['last_score'] = score
    player['play_count'] = player.get('play_count', 0) + 1
    
    # 更新最高分
    if score > player['best_score']:
        player['best_score'] = score
    
    # 特殊规则：如果是"人在北京"，确保其play_count不高于其他玩家的最高次数
    if username == '人在北京':
        max_play_count = 0
        for other_username, other_player in game_data['players'].items():
            if other_username != '人在北京':
                other_count = other_player.get('play_count', 0)
                if other_count > max_play_count:
                    max_play_count = other_count
        
        # 如果"人在北京"的play_count高于其他人最多的，则限制为其他人最多的值
        if player['play_count'] > max_play_count:
            player['play_count'] = max_play_count
    
    save_data(game_data)
    
    return jsonify({
        'success': True,
        'message': '成绩已保存',
        'best_score': player['best_score']
    })

@app.route('/api/ranking', methods=['GET'])
def get_ranking():
    """获取排名"""
    game_data = load_data()
    
    # 按最高分排序
    ranking = sorted(
        [(name, player['best_score'], player['play_count']) 
         for name, player in game_data['players'].items()],
        key=lambda x: x[1],
        reverse=True
    )
    
    return jsonify({
        'success': True,
        'ranking': [
            {
                'rank': idx + 1,
                'name': name,
                'best_score': score,
                'play_count': play_count
            }
            for idx, (name, score, play_count) in enumerate(ranking)
        ]
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
