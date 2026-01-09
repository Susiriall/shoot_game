# 射击游戏 (Shooting Game)
2026-1-9

一个基于 Three.js 和 WebSocket 的现代化 3D 射击游戏，支持单人和多人在线对战模式。

## 🎮 游戏特色

- **3D 第一人称射击体验**：基于 Three.js 构建的沉浸式 3D 环境
- **多人在线对战**：实时多人游戏支持，最多支持多名玩家同时在线
- **完整的用户系统**：用户注册、登录、积分排行榜
- **丰富的武器系统**：包括步枪、手榴弹、导弹等多种武器
- **智能敌人系统**：AI 敌人自动生成和追踪
- **音效系统**：完整的游戏音效和背景音乐
- **响应式界面**：支持各种屏幕尺寸的现代化 UI

## 🎯 游戏机制

### 核心玩法
- **移动系统**：WASD 控制移动，Shift 冲刺，空格跳跃
- **射击系统**：左键射击，右键瞄准模式（缩放视野）
- **武器系统**：
  - 步枪：无限弹药，连续射击
  - 手榴弹：G 键投掷，范围爆炸伤害
  - 导弹：F 键呼叫，大范围毁灭性攻击

### 敌人系统
- **普通敌人**：定期生成，追踪玩家
- **巨型敌人**：5% 概率生成，更高血量和伤害
- **智能 AI**：敌人会主动寻找并攻击玩家

### 积分系统
- 击杀普通敌人：100 分
- 击杀巨型敌人：1000 分（10倍奖励）
- 手榴弹击杀：额外奖励
- 导弹击杀：150 分基础 + 巨型敌人奖励

### 多人模式
- 实时同步玩家位置和动作
- 玩家间可见性和交互
- 共享敌人系统
- 实时排行榜

## 🏗️ 代码架构

### 前端架构 (Client)

```
shoot-game/
├── index.html              # 主页面入口
├── app.js                  # React 主应用组件
├── components/             # React 组件
│   ├── AuthScreen.js       # 认证界面
│   ├── GameModeSelection.js # 游戏模式选择
│   ├── GameUI.js           # 游戏内 UI
│   ├── GameOverlay.js      # 游戏结束界面
│   ├── LoginScreen.js      # 登录界面
│   ├── MultiplayerLobby.js # 多人游戏大厅
│   ├── Leaderboard.js      # 排行榜
│   └── StartScreen.js      # 开始界面
├── game/                   # 游戏核心逻辑
│   ├── Player.js           # 玩家类
│   ├── World.js            # 3D 世界环境
│   ├── Enemy.js            # 敌人类
│   ├── EnemyManager.js     # 敌人管理器
│   ├── Weapon.js           # 武器系统
│   ├── Bullet.js           # 子弹类
│   ├── BulletManager.js    # 子弹管理器
│   ├── Grenade.js          # 手榴弹类
│   ├── GrenadeManager.js   # 手榴弹管理器
│   ├── Blimp.js            # 飞艇和导弹系统
│   ├── ExplosionEffect.js  # 爆炸特效
│   ├── ConfettiEffect.js   # 庆祝特效
│   ├── MissileEffect.js    # 导弹特效
│   └── MultiplayerPlayer.js # 多人游戏玩家
├── utils/                  # 工具类
│   ├── controls.js         # 输入控制系统
│   ├── collision.js        # 碰撞检测系统
│   ├── PointerLockManager.js # 鼠标锁定管理
│   ├── SoundManager.js     # 音效管理器
│   ├── ScoreManager.js     # 积分管理器
│   ├── UserManager.js      # 用户管理器
│   ├── WebSocketManager.js # WebSocket 连接管理
│   └── [其他管理器...]
├── styles/
│   └── main.css            # 主样式文件
└── sounds/                 # 音效资源
    ├── gun-gunshot-01.mp3
    ├── explosion-01.mp3
    ├── drop-metal-1.mp3
    └── [其他音效文件...]
```

### 后端架构 (Server)

```
server/
├── server.js               # WebSocket 服务器
├── package.json            # 依赖配置
└── README.md               # 服务器说明
```

### 核心类说明

#### 游戏核心类
- **Player**: 玩家控制、移动、射击、生命值管理
- **World**: 3D 场景构建、环境渲染、光照系统
- **EnemyManager**: 敌人生成、AI 行为、碰撞检测
- **WeaponSystem**: 武器切换、射击逻辑、弹道计算

#### 管理器类
- **ScoreManager**: 积分计算、排行榜、用户数据持久化
- **SoundManager**: 音效播放、音量控制、音频资源管理
- **UserManager**: 用户认证、数据存储、会话管理
- **WebSocketManager**: 实时通信、多人同步、连接管理

#### 特效系统
- **ExplosionEffect**: 爆炸动画、粒子系统
- **ConfettiEffect**: 击杀庆祝特效
- **MissileEffect**: 导弹轨迹和爆炸特效

## 🚀 技术栈

### 前端技术
- **Three.js**: 3D 图形渲染引擎
- **React**: 用户界面框架
- **WebSocket**: 实时通信
- **HTML5 Canvas**: 2D 图形渲染
- **Web Audio API**: 音效处理
- **Pointer Lock API**: 鼠标控制
- **LocalStorage**: 本地数据存储

### 后端技术
- **Node.js**: 服务器运行环境
- **WebSocket (ws)**: 实时通信服务器
- **UUID**: 唯一标识符生成
- **CORS**: 跨域资源共享

### 开发工具
- **Babel**: JavaScript 转译
- **Tailwind CSS**: 样式框架
- **Font Awesome**: 图标库

## 📦 安装和启动

### 环境要求
- Node.js >= 14.0.0
- 现代浏览器（支持 WebGL 和 WebSocket）
- Python 3.x（用于本地开发服务器）

### 快速开始

1. **克隆项目**
```bash
git clone https://github.com/your-username/shoot-game.git
cd shoot-game
```

2. **启动多人游戏服务器（可选）**
```bash
cd server
npm install
npm start
```
服务器将在 `ws://localhost:8080` 启动

3. **启动游戏客户端**
```bash
# 返回项目根目录
cd ..
# 启动本地服务器
python3 -m http.server 8000
```

4. **访问游戏**
打开浏览器访问 `http://localhost:8000`

### 部署说明

#### 客户端部署
- 将所有前端文件部署到静态文件服务器
- 确保服务器支持 HTTPS（Pointer Lock API 要求）
- 配置正确的 MIME 类型支持

#### 服务器部署
- 部署 Node.js WebSocket 服务器
- 配置防火墙开放 WebSocket 端口
- 使用 PM2 或类似工具进行进程管理

## 🎮 游戏控制

| 操作 | 按键 | 说明 |
|------|------|------|
| 移动 | WASD | 前后左右移动 |
| 瞄准 | 鼠标移动 | 控制视角 |
| 射击 | 左键 | 连续射击 |
| 瞄准模式 | 右键 | 缩放视野，提高精度 |
| 跳跃 | 空格 | 跳跃动作 |
| 冲刺 | Shift | 快速移动 |
| 投掷手榴弹 | G | 范围爆炸攻击 |
| 呼叫导弹 | F | 大范围毁灭攻击 |
| 静音/取消静音 | 点击音量按钮 | 控制游戏音效 |

## 🔧 配置选项

### 游戏设置
- 鼠标灵敏度：在 `utils/controls.js` 中调整 `rotationSpeed`
- 移动速度：在 `game/Player.js` 中调整 `moveSpeed` 和 `sprintSpeed`
- 敌人生成频率：在 `game/EnemyManager.js` 中调整 `spawnInterval`
- 武器伤害：在相应的武器类中调整伤害值

### 服务器配置
- WebSocket 端口：在 `server/server.js` 中修改端口号
- 最大玩家数：在服务器代码中调整房间容量
- 游戏房间设置：配置房间数量和玩家限制

## 🐛 故障排除

### 常见问题

1. **游戏无法启动**
   - 检查浏览器是否支持 WebGL
   - 确保使用 HTTP/HTTPS 协议访问（不是 file://）
   - 检查控制台错误信息

2. **鼠标控制异常**
   - 确保浏览器支持 Pointer Lock API
   - 检查是否在安全上下文中运行（HTTPS 或 localhost）

3. **多人模式连接失败**
   - 检查 WebSocket 服务器是否正常运行
   - 确认防火墙设置允许 WebSocket 连接
   - 检查网络连接状态

4. **音效无法播放**
   - 检查浏览器音频权限
   - 确保音频文件路径正确
   - 检查音频文件格式兼容性

### 性能优化

- **降低图形质量**：减少敌人数量或简化 3D 模型
- **优化渲染**：调整渲染距离和细节级别
- **内存管理**：定期清理未使用的对象和纹理

## 🤝 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

### 代码规范
- 使用 ES6+ 语法
- 遵循现有的代码风格
- 添加必要的注释
- 确保新功能有适当的错误处理

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🙏 致谢

- Three.js 社区提供的优秀 3D 引擎
- React 团队的用户界面框架
- 所有贡献者和测试者的支持

## 📞 联系方式

- 项目主页：[GitHub Repository](https://github.com/your-username/shoot-game)
- 问题反馈：[Issues](https://github.com/your-username/shoot-game/issues)
- 讨论区：[Discussions](https://github.com/your-username/shoot-game/discussions)

---

**享受游戏！** 🎮✨
