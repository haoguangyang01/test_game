# 游戏音效系统设计文档

## 概述

为"看谁跑得快"游戏添加实时生成的背景紧张音效和碰撞爆炸音效，使用 Web Audio API 实现，无需外部音频文件。

## 架构

### 核心组件

#### 1. AudioManager 单例类
- 管理音效上下文、资源、状态
- 提供统一的音效控制接口
- 处理浏览器兼容和用户交互策略

#### 2. BackgroundTensionRenderer
- 生成低频脉动氛围音
- 使用振荡器（60-120Hz）+ LFO 脉冲调制
- 参数随游戏难度实时动态更新

#### 3. ExplosionSoundRenderer
- 生成电子爆炸音效
- 噪波源 + 频率扫频 + 快速包络
- 0.15秒持续时间

#### 4. 音效开关按钮
- 控制全局音量和启用状态
- 保存用户偏好到 localStorage

### 音频设计

#### 背景紧张音
- **振荡器**: 低频, 频率范围 60-120Hz
- **LFO 调制**: 脉冲速度 1Hz-4Hz（随难度线性变化）
- **音量曲线**: 0.1-0.3（随难度线性变化）
- **效果**: 类似心跳、引擎轰鸣的低沉嗡嗡声

#### 爆炸音效
- **源**: 噪波缓冲器 (White Noise)
- **扫频**: 800Hz → 50Hz 快速下降
- **包络**: 0.15秒极快衰减
- **风格**: 电子游戏风格爆炸声

## 集成点

| 游戏事件 | 音效动作 |
|---------|---------|
| `startGame()` | 初始化 AudioContext，启动背景音渲染 |
| `togglePause()` | suspend/resume AudioContext |
| `exitGame()` / `gameOver` | 停止所有音效，释放资源 |
| `checkCollisions()` | 触发爆炸音效 |
| Game Loop 每帧 | 更新背景音参数（基于 difficultyLevel） |

## 数据流

### 状态管理
```javascript
{
  enabled: true,        // 音效总开关状态
  masterVolume: 1.0,    // 主音量（0-1）
  bgVolume: 0.1,        // 背景音当前音量（随难度动态变化）
  bgOscillator: null,   // 背景音振荡器实例
  bgLFO: null,          // 低频调制器实例
  context: AudioContext // Web Audio 上下文
}
```

### 难度到音频参数映射
- `difficultyLevel` 1-8 → `bgVolume` 0.1-0.3
- `difficultyLevel` 1-8 → `lfoFrequency` 1Hz-4Hz

每帧通过 `gameLoop()` 根据 `gameState.difficultyLevel` 更新音频参数。

## UI 设计

### 音效按钮位置
- 位于 `game-header` 中，在"暂停"和"退出"按钮之间
- 图标：🔊（开启）/ 🔇（静音）
- 点击切换状态，立即应用/移除主音量

### 用户偏好
- `localStorage.getItem('soundEnabled')` - 记录上次音效状态
- 默认值为 `true`

## 错误处理

### 浏览器兼容
- 检测 `window.AudioContext` vs `window.webkitAudioContext`
- 异常捕获并显示友好提示

### 用户手势策略
- AudioContext 必须在用户交互后初始化
- 在"开始游戏"按钮点击时初始化

### 资源管理
- 游戏暂停时 `context.suspend()`
- 游戏结束时 `disconnect()` 所有振荡器
- 页面卸载时关闭 AudioContext

### 调试
```javascript
const DEBUG_AUDIO = false;  // 控制控制台日志
```

## 文件结构

```
test_game/
├── templates/
│   └── index.html          # 添加音效按钮 UI
├── static/
│   ├── game.js             # 添加 AudioManager 类和集成逻辑
│   └── style.css           # 添加音效按钮样式
└── docs/
    └── plans/
        └── 2025-01-28-audio-system-design.md
```

## 实现清单

- [ ] 创建 `AudioManager` 单例类
- [ ] 实现 `BackgroundTensionRenderer`
- [ ] 实现 `ExplosionSoundRenderer`
- [ ] 在 `templates/index.html` 添加音效按钮
- [ ] 在 `static/style.css` 添加按钮样式
- [ ] 在 `startGame()` 中初始化音频
- [ ] 在 `togglePause()` 中暂停/恢复音频
- [ ] 在 `checkCollisions()` 中播放爆炸音
- [ ] 在 `gameLoop()` 中动态更新背景音参数
- [ ] 在 `gameOver` 中清理音频资源
- [ ] 实现 localStorage 偏好保存/加载
- [ ] 测试浏览器兼容性
