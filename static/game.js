// 游戏配置
const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 640;
const PLAYER_SIZE = 20;
const BULLET_RADIUS = 4;

// 游戏状态
let gameState = {
    username: null,
    running: false,
    paused: false,
    score: 0,
    survivalTime: 0,
    difficultyLevel: 1,
    spawnCount: 0,
    bulletSpawnInterval: 120,
    maxBulletsPerSpawn: 30,
    bestScore: 0,
    isFirstGame: true  // 标记是否首次游戏
};

// 玩家对象
let player = {
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    size: PLAYER_SIZE,
    speed: 7,  // 增加玩家速度
    dx: 0,
    dy: 0
};

// 子弹数组
let bullets = [];

// 键盘状态
const keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false
};

// Canvas和Context
let canvas;
let ctx;

// ==================== 音效系统 ====================
const DEBUG_AUDIO = false;

// AudioManager 单例类
class AudioManager {
    constructor() {
        if (AudioManager.instance) {
            return AudioManager.instance;
        }
        AudioManager.instance = this;

        this.enabled = typeof localStorage.getItem('soundEnabled') === 'boolean'
            ? localStorage.getItem('soundEnabled') === 'true'
            : localStorage.getItem('soundEnabled') !== 'false';

        this.masterVolume = this.enabled ? 1.0 : 0.0;
        this.context = null;
        this.masterGain = null;
        this.bgOscillator = null;
        this.bgLFO = null;
        this.bgLFOGain = null;
        this.initialized = false;

        if (DEBUG_AUDIO) console.log('AudioManager: 音效状态:', this.enabled);
    }

    // 初始化 AudioContext（必须在用户交互后调用）
    init() {
        if (this.initialized) return;

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                console.warn('浏览器不支持 Web Audio API');
                return;
            }

            this.context = new AudioContextClass();
            this.masterGain = this.context.createGain();
            this.masterGain.gain.value = this.masterVolume;
            this.masterGain.connect(this.context.destination);

            this.initialized = true;
            this.updateSoundButton();

            if (DEBUG_AUDIO) console.log('AudioManager: 初始化成功');
        } catch (error) {
            console.error('AudioManager: 初始化失败', error);
        }
    }

    // 切换音效开关
    toggle() {
        this.enabled = !this.enabled;
        this.masterVolume = this.enabled ? 1.0 : 0.0;

        if (this.masterGain) {
            this.masterGain.gain.value = this.masterVolume;
        }

        localStorage.setItem('soundEnabled', this.enabled.toString());
        this.updateSoundButton();

        if (DEBUG_AUDIO) console.log('AudioManager: 音效开关切换到', this.enabled);
    }

    // 更新音效按钮显示
    updateSoundButton() {
        const soundBtn = document.getElementById('soundBtn');
        if (soundBtn) {
            soundBtn.textContent = this.enabled ? '🔊' : '🔇';
            if (!this.enabled) {
                soundBtn.classList.add('muted');
            } else {
                soundBtn.classList.remove('muted');
            }
        }
    }

    // 开始背景紧张音效
    startBackgroundTension() {
        if (!this.initialized || !this.enabled || this.bgOscillator) return;
        if (!this.context) return;

        try {
            // 恢复 AudioContext（可能在暂停状态）
            if (this.context.state === 'suspended') {
                this.context.resume();
            }

            // 创建低频振荡器（低频心跳/引擎声）
            this.bgOscillator = this.context.createOscillator();
            this.bgOscillator.type = 'sine';
            this.bgOscillator.frequency.value = 80; // 初始低频 80Hz

            // 创建 LFO 用于脉冲调制
            this.bgLFO = this.context.createOscillator();
            this.bgLFO.type = 'sine';
            this.bgLFO.frequency.value = 1.0; // 初始脉冲速度 1Hz

            // LFO 增益（控制调制深度）
            this.bgLFOGain = this.context.createGain();
            this.bgLFOGain.gain.value = 0.3;

            // 背景音主增益
            const bgGain = this.context.createGain();
            bgGain.gain.value = 0.1;

            // 连接音频图
            this.bgLFO.connect(this.bgLFOGain);
            this.bgLFOGain.connect(bgGain.gain);
            this.bgOscillator.connect(bgGain);
            bgGain.connect(this.masterGain);

            // 启动振荡器
            this.bgOscillator.start();
            this.bgLFO.start();

            if (DEBUG_AUDIO) console.log('AudioManager: 背景音效已启动');
        } catch (error) {
            console.error('AudioManager: 启动背景音效失败', error);
        }
    }

    // 更新背景紧张音效参数（随难度变化）
    updateBackgroundTension(difficultyLevel) {
        if (!this.initialized || !this.context || !this.bgOscillator || !this.bgLFO) return;

        try {
            // 难度 1-8 → 音量 0.1-0.3
            const bgVolume = 0.1 + ((difficultyLevel - 1) / 7) * 0.2;

            // 难度 1-8 → LFO 频率 1Hz-4Hz
            const lfoFreq = 1.0 + ((difficultyLevel - 1) / 7) * 3.0;

            // 平滑过渡
            const time = this.context.currentTime;
            this.bgLFO.frequency.linearRampToValueAtTime(lfoFreq, time + 0.5);

            // 音量通过连接的增益节点更新（这里通过调节振荡器频率模拟紧张感）
            // 基础频率随难度略微提升：80Hz → 120Hz
            const baseFreq = 80 + ((difficultyLevel - 1) / 7) * 40;
            this.bgOscillator.frequency.linearRampToValueAtTime(baseFreq, time + 0.5);

            if (DEBUG_AUDIO && difficultyLevel % 2 === 0) {
                console.log('AudioManager: 背景音效更新 - 难度:', difficultyLevel, '音量:', bgVolume.toFixed(3), 'LFO:', lfoFreq.toFixed(2) + 'Hz', '基础频率:', baseFreq + 'Hz');
            }
        } catch (error) {
            console.error('AudioManager: 更新背景音效失败', error);
        }
    }

    // 播放爆炸音效
    playExplosion() {
        if (!this.initialized || !this.context || !this.enabled) return;

        try {
            // 恢复 AudioContext
            if (this.context.state === 'suspended') {
                this.context.resume();
            }

            const time = this.context.currentTime;

            // 创建噪波源
            const bufferSize = this.context.sampleRate * 0.15;
            const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
            const data = buffer.getChannelData(0);

            // 生成白噪波
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.context.createBufferSource();
            noise.buffer = buffer;

            // 创建频率扫频滤波器（800Hz → 50Hz）
            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 800;
            filter.frequency.linearRampToValueAtTime(50, time + 0.15);

            // 创建增益包络
            const gain = this.context.createGain();
            gain.gain.value = 0.8;
            gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

            // 连接音频图
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);

            // 播放
            noise.start(time);
            noise.stop(time + 0.15);

            if (DEBUG_AUDIO) console.log('AudioManager: 播放爆炸音效');
        } catch (error) {
            console.error('AudioManager: 播放爆炸音效失败', error);
        }
    }

    // 暂停音效
    pause() {
        if (this.context && this.context.state === 'running') {
            this.context.suspend();
            if (DEBUG_AUDIO) console.log('AudioManager: 音效已暂停');
        }
    }

    // 恢复音效
    resume() {
        if (this.context && this.context.state === 'suspended') {
            this.context.resume();
            if (DEBUG_AUDIO) console.log('AudioManager: 音效已恢复');
        }
    }

    // 停止所有音效
    stop() {
        if (this.bgOscillator) {
            try {
                this.bgOscillator.stop();
                this.bgOscillator.disconnect();
            } catch (e) {}
            this.bgOscillator = null;
        }

        if (this.bgLFO) {
            try {
                this.bgLFO.stop();
                this.bgLFO.disconnect();
            } catch (e) {}
            this.bgLFO = null;
        }

        if (this.bgLFOGain) {
            try {
                this.bgLFOGain.disconnect();
            } catch (e) {}
            this.bgLFOGain = null;
        }

        if (DEBUG_AUDIO) console.log('AudioManager: 所有音效已停止');
    }

    // 清理资源
    dispose() {
        this.stop();

        if (this.masterGain) {
            try {
                this.masterGain.disconnect();
            } catch (e) {}
            this.masterGain = null;
        }

        if (this.context) {
            try {
                this.context.close();
            } catch (e) {}
            this.context = null;
        }

        this.initialized = false;
        if (DEBUG_AUDIO) console.log('AudioManager: 已清理资源');
    }
}

// 创建全局音效管理器实例
const audioManager = new AudioManager();

// 切换音效的全局函数
function toggleSound() {
    audioManager.toggle();
}

// ==================== 游戏配置 ====================

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT - 60;

    setupKeyboardListeners();
    loadRanking();

    // 检查是否有保存的用户名，有的话自动登录
    const savedUsername = localStorage.getItem('lastUsername');
    if (savedUsername) {
        document.getElementById('usernameInput').value = savedUsername;
    }

    // 初始化音效按钮状态
    audioManager.updateSoundButton();
});

// 设置键盘监听
function setupKeyboardListeners() {
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        
        if (key === 'w') keys.w = true;
        if (key === 'a') keys.a = true;
        if (key === 's') keys.s = true;
        if (key === 'd') keys.d = true;
        if (e.key === 'ArrowUp') keys.ArrowUp = true;
        if (e.key === 'ArrowDown') keys.ArrowDown = true;
        if (e.key === 'ArrowLeft') keys.ArrowLeft = true;
        if (e.key === 'ArrowRight') keys.ArrowRight = true;
        
        // Enter键处理
        if (e.code === 'Enter') {
            e.preventDefault();
            const loginScreen = document.getElementById('loginScreen');
            const gameScreen = document.getElementById('gameScreen');
            const gameOverModal = document.getElementById('gameOverModal');
            const pauseModal = document.getElementById('pauseModal');
            const tutorialModal = document.getElementById('tutorialModal');
            
            // 在登录页面 - 按Enter登录
            if (loginScreen.classList.contains('active')) {
                login();
            }
            // 教程窗口 - 开始游戏
            else if (!tutorialModal.classList.contains('hidden')) {
                tutorialModal.classList.add('hidden');
                startGameImpl();
            }
            // 游戏结束界面 - 再来一次
            else if (!gameOverModal.classList.contains('hidden')) {
                restartGame();
            }
            // 暂停界面 - 继续游戏
            else if (!pauseModal.classList.contains('hidden')) {
                togglePause();
            }
            // 在游戏中 - 按Enter暂停
            else if (gameScreen.classList.contains('active') && gameState.running) {
                togglePause();
            }
        }
        
        // Esc键 - 返回登录页面
        if (e.key === 'Escape') {
            e.preventDefault();
            const loginScreen = document.getElementById('loginScreen');
            if (!loginScreen.classList.contains('active')) {
                exitGame();
            }
        }
    });
    
    document.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        
        if (key === 'w') keys.w = false;
        if (key === 'a') keys.a = false;
        if (key === 's') keys.s = false;
        if (key === 'd') keys.d = false;
        if (e.key === 'ArrowUp') keys.ArrowUp = false;
        if (e.key === 'ArrowDown') keys.ArrowDown = false;
        if (e.key === 'ArrowLeft') keys.ArrowLeft = false;
        if (e.key === 'ArrowRight') keys.ArrowRight = false;
    });
}

// 登录
function login() {
    const usernameInput = document.getElementById('usernameInput');
    const username = usernameInput.value.trim();
    
    if (!username) {
        alert('请输入昵称');
        return;
    }
    
    fetch('/api/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // 保存用户名到localStorage
            localStorage.setItem('lastUsername', username);
            gameState.username = username;
            gameState.bestScore = data.player_data.best_score;
            
            // 检查是否是首次游戏（play_count为0）
            const isFirstGame = data.player_data.play_count === 0;
            
            // 无论首次还是否，都先切到游戏屏幕
            switchScreen('gameScreen');
            document.getElementById('playerName').textContent = gameState.username;
            
            if (isFirstGame) {
                // 首次游戏显示教程
                document.getElementById('tutorialModal').classList.remove('hidden');
            } else {
                // 非首次直接开始
                startGameImpl();
            }
        } else {
            alert(data.message);
        }
    })
    .catch(error => console.error('登录错误:', error));
}

// 显示教程
function showTutorial() {
    switchScreen('gameScreen');
    document.getElementById('tutorialModal').classList.remove('hidden');
}

// 开始游戏（实现函数）
function startGameImpl() {
    document.getElementById('playerName').textContent = gameState.username;

    // 初始化音效系统（必须在用户交互后）
    audioManager.init();

    // 重置游戏状态
    gameState.running = true;
    gameState.paused = false;
    gameState.score = 0;
    gameState.survivalTime = 0;
    gameState.difficultyLevel = 1;
    gameState.spawnCount = 0;
    gameState.bulletSpawnInterval = 120;
    gameState.maxBulletsPerSpawn = 30;

    // 重置玩家位置
    player.x = CANVAS_WIDTH / 2;
    player.y = canvas.height / 2;

    // 清空子弹
    bullets = [];

    // 隐藏游戏结束和暂停窗口
    document.getElementById('gameOverModal').classList.add('hidden');
    document.getElementById('pauseModal').classList.add('hidden');

    // 启动游戏循环
    gameLoop();
}

// 开始游戏（外部接口）
function startGame() {
    // 关闭教程窗口
    document.getElementById('tutorialModal').classList.add('hidden');
    switchScreen('gameScreen');
    startGameImpl();
}

// 游戏循环
function gameLoop() {
    if (!gameState.running) return;
    
    if (!gameState.paused) {
        updateGame();
    }
    
    drawGame();
    
    requestAnimationFrame(gameLoop);
}

// 更新游戏状态
function updateGame() {
    // 更新玩家位置
    updatePlayer();

    // 生成子弹
    spawnBullets();

    // 更新子弹
    updateBullets();

    // 检查碰撞
    checkCollisions();

    // 增加存活时间
    gameState.survivalTime++;
    gameState.score = Math.floor(gameState.survivalTime / 60);

    // 更新UI
    document.getElementById('survivalTime').textContent = gameState.score;
    document.getElementById('difficultyLevel').textContent = gameState.difficultyLevel;
    document.getElementById('bulletCount').textContent = bullets.length;
}

// 更新玩家
function updatePlayer() {
    if (keys.w || keys.ArrowUp) {
        player.y = Math.max(0, player.y - player.speed);
    }
    if (keys.s || keys.ArrowDown) {
        player.y = Math.min(canvas.height - player.size, player.y + player.speed);
    }
    if (keys.a || keys.ArrowLeft) {
        player.x = Math.max(0, player.x - player.speed);
    }
    if (keys.d || keys.ArrowRight) {
        player.x = Math.min(CANVAS_WIDTH - player.size, player.x + player.speed);
    }
}

// 生成子弹
let bulletSpawnTimer = 0;

function spawnBullets() {
    bulletSpawnTimer++;
    
    if (bulletSpawnTimer >= gameState.bulletSpawnInterval) {
        bulletSpawnTimer = 0;
        gameState.spawnCount++;
        
        // 难度曲线：前5秒保持1级，5-20秒缓慢提升到8级，20秒后固定
        let difficulty = 1;
        
        if (gameState.score < 5) {
            // 前5秒：难度保持在1级
            difficulty = 1;
        } else if (gameState.score < 20) {
            // 5-20秒：缓慢上升到8级（每秒上升0.53级）
            difficulty = 1 + Math.floor((gameState.score - 5) * 0.53);
        } else {
            // 20秒后：固定在8级
            difficulty = 8;
        }
        
        gameState.difficultyLevel = difficulty;
        gameState.bulletSpawnInterval = Math.max(40, 120 - (gameState.difficultyLevel * 6));
        gameState.maxBulletsPerSpawn = Math.min(70, 8 + (gameState.difficultyLevel * 6));  // 限制最多70个
        
        // 如果当前子弹数量已经达到70的限制，不再生成
        if (bullets.length >= 70) {
            return;
        }
        
        // 随机生成子弹，但总数不超过70
        let bulletCount = Math.floor(Math.random() * gameState.maxBulletsPerSpawn) + 1;
        
        // 确保总子弹数不超过70
        if (bullets.length + bulletCount > 70) {
            bulletCount = Math.max(0, 70 - bullets.length);
        }
        
        for (let i = 0; i < bulletCount; i++) {
            const edge = Math.floor(Math.random() * 4);
            let x, y;
            
            if (edge === 0) { // 顶部
                x = Math.random() * CANVAS_WIDTH;
                y = -10;
            } else if (edge === 1) { // 底部
                x = Math.random() * CANVAS_WIDTH;
                y = canvas.height + 10;
            } else if (edge === 2) { // 左侧
                x = -10;
                y = Math.random() * canvas.height;
            } else { // 右侧
                x = CANVAS_WIDTH + 10;
                y = Math.random() * canvas.height;
            }
            
            // 目标位置附近
            const targetX = player.x + (Math.random() - 0.5) * 100;
            const targetY = player.y + (Math.random() - 0.5) * 100;
            
            bullets.push(createBullet(x, y, targetX, targetY));
        }
    }
}

// 创建子弹
function createBullet(x, y, targetX, targetY) {
    const dx = targetX - x;
    const dy = targetY - y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    const speed = 3;
    let vx = 0;
    let vy = 0;
    
    if (distance > 0) {
        vx = (dx / distance) * speed;
        vy = (dy / distance) * speed;
    }
    
    return {
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        radius: BULLET_RADIUS,
        baseSpeed: 3,
        lifeTime: 0,
        trackStrength: 0.015,  // 增加追踪强度，让子弹紧紧跟随
        directStrength: 0.985
    };
}

// 更新子弹
function updateBullets() {
    // 使用正序循环以正确处理数组删除
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.lifeTime++;
        
        // 根据生存时间增加速度
        const speedMultiplier = 1.0 + (bullet.lifeTime / 200.0);
        const currentSpeed = bullet.baseSpeed * speedMultiplier;
        
        // 追踪玩家
        const dx = player.x - bullet.x;
        const dy = player.y - bullet.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            const playerVx = (dx / distance) * currentSpeed;
            const playerVy = (dy / distance) * currentSpeed;
            
            bullet.vx = bullet.vx * bullet.directStrength + playerVx * bullet.trackStrength;
            bullet.vy = bullet.vy * bullet.directStrength + playerVy * bullet.trackStrength;
        }
        
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        
        // 移除超出屏幕的子弹
        if (bullet.x < -20 || bullet.x > CANVAS_WIDTH + 20 ||
            bullet.y < -20 || bullet.y > canvas.height + 20) {
            bullets.splice(i, 1);
        }
    }
    
    // 检测子弹碰撞并合并
    mergeBullets();
}

// 合并碰撞的子弹
function mergeBullets() {
    for (let i = 0; i < bullets.length; i++) {
        for (let j = i + 1; j < bullets.length; j++) {
            const bullet1 = bullets[i];
            const bullet2 = bullets[j];
            
            const dx = bullet2.x - bullet1.x;
            const dy = bullet2.y - bullet1.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // 如果两个子弹距离小于它们半径之和，则合并（删除其中一个）
            if (distance < bullet1.radius + bullet2.radius + 5) {
                // 删除较新的子弹（保留较旧的）
                bullets.splice(j, 1);
                j--;
            }
        }
    }
}

// 检查碰撞
function checkCollisions() {
    const playerCenterX = player.x + player.size / 2;
    const playerCenterY = player.y + player.size / 2;
    const playerRadius = player.size / 2;

    for (let bullet of bullets) {
        const dx = bullet.x - playerCenterX;
        const dy = bullet.y - playerCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < playerRadius + bullet.radius) {
            // 播放碰撞爆炸音效
            audioManager.playExplosion();
            endGame();
            return;
        }
    }
}

// 结束游戏
function endGame() {
    gameState.running = false;

    // 停止背景音效
    audioManager.stop();

    // 提交成绩
    fetch('/api/submit_score', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: gameState.username,
            score: gameState.score
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            gameState.bestScore = data.best_score;
        }
        showGameOverModal();
        loadRanking();
    })
    .catch(error => console.error('提交成绩错误:', error));
}

// 显示游戏结束窗口
function showGameOverModal() {
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('finalLevel').textContent = gameState.difficultyLevel;
    document.getElementById('bestScore').textContent = gameState.bestScore;
    document.getElementById('gameOverModal').classList.remove('hidden');
}

// 重启游戏
function restartGame() {
    startGame();
}

// 暂停/继续
function togglePause() {
    gameState.paused = !gameState.paused;

    if (gameState.paused) {
        audioManager.pause();
        document.getElementById('pauseTime').textContent = gameState.score;
        document.getElementById('pauseModal').classList.remove('hidden');
    } else {
        audioManager.resume();
        document.getElementById('pauseModal').classList.add('hidden');
    }
}

// 退出游戏
function exitGame() {
    gameState.running = false;
    audioManager.stop();
    document.getElementById('gameOverModal').classList.add('hidden');
    document.getElementById('pauseModal').classList.add('hidden');
    switchScreen('loginScreen');
}

// 绘制游戏
function drawGame() {
    // 清空画布
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制边界
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);
    
    // 绘制星空背景
    ctx.fillStyle = '#888';
    for (let i = 0; i < 100; i++) {
        const x = (i * 73) % canvas.width;
        const y = (i * 97) % canvas.height;
        ctx.fillRect(x, y, 1, 1);
    }
    
    // 绘制玩家
    drawPlayer();
    
    // 绘制子弹
    drawBullets();
}

// 绘制玩家
function drawPlayer() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(player.x + player.size / 2, player.y);
    ctx.lineTo(player.x + player.size, player.y + player.size);
    ctx.lineTo(player.x + player.size / 2, player.y + player.size - 5);
    ctx.lineTo(player.x, player.y + player.size);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 绘制眼睛
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(player.x + player.size / 2 - 2, player.y + 5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(player.x + player.size / 2 + 2, player.y + 5, 2, 0, Math.PI * 2);
    ctx.fill();
}

// 绘制子弹
function drawBullets() {
    bullets.forEach(bullet => {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(Math.round(bullet.x), Math.round(bullet.y), bullet.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.stroke();
    });
}

// 切换屏幕
function switchScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// 显示排名
function switchToRanking() {
    switchScreen('rankingScreen');
    loadRanking();
}

// 返回登录
function switchToLogin() {
    switchScreen('loginScreen');
    // 保留用户名，不清空
}

// 加载排名
function loadRanking() {
    fetch('/api/ranking')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displayRanking(data.ranking);
            }
        })
        .catch(error => console.error('加载排名错误:', error));
}

// 显示排名
function displayRanking(ranking) {
    const rankingList = document.getElementById('rankingList');
    
    if (ranking.length === 0) {
        rankingList.innerHTML = '<div class="ranking-loading">暂无玩家成绩</div>';
        return;
    }
    
    rankingList.innerHTML = ranking.map((player, index) => {
        let className = 'ranking-item';
        if (player.rank === 1) className += ' top1';
        else if (player.rank === 2) className += ' top2';
        else if (player.rank === 3) className += ' top3';
        
        return `
            <div class="${className}">
                <div class="rank-badge">#${player.rank}</div>
                <div class="rank-name">${escapeHtml(player.name)}</div>
                <div class="rank-score">${player.best_score}秒</div>
                <div class="rank-plays">玩了${player.play_count}次</div>
            </div>
        `;
    }).join('');
}

// HTML转义
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
