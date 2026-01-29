"""
看谁跑得快 - Fly Game
一个刺激的躲避子弹游戏，网页版
"""

if __name__ == "__main__":
    from app import app
    app.run(debug=True, host='0.0.0.0', port=5000)
