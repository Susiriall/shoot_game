# API 文档

本文档描述了射击游戏的核心 API 和类接口。

## 核心游戏类

### Player 类

玩家控制和状态管理的核心类。

```javascript
class Player {
    constructor(collisionSystem)
}
```

#### 属性

| 属性 | 类型 | 描述 |
|------|------|------|
| `health` | Number | 玩家生命值 (0-100) |
| `ammo` | Number | 弹药数量 (Infinity 表示无限) |
| `grenades` | Number | 手榴弹数量 |
| `camera` | THREE.PerspectiveCamera | 玩家视角相机 |
| `isAiming` | Boolean | 是否处于瞄准模式 |
| `moveSpeed` | Number | 移动速度 |
| `sprintSpeed` | Number | 冲刺速度 |

#### 方法

```javascript
// 更新玩家状态
update(controls)

// 射击
shoot()

// 投掷手榴弹
throwGrenade()

// 受到伤害
takeDamage(amount)

// 获取玩家位置
getPosition()

// 检查是否在瞄准模式
isInAimMode()
```

### World 类

3D 世界环境和渲染管理。

```javascript
class World {
    constructor()
}
```

#### 属性

| 属性 | 类型 | 描述 |
|------|------|------|
| `scene` | THREE.Scene | Three.js 场景对象 |
| `renderer` | THREE.WebGLRenderer | WebGL 渲染器 |
| `collisionSystem` | CollisionSystem | 碰撞检测系统 |

#### 方法

```javascript
// 设置光照
setupLighting()

// 创建环境
createEnvironment()

// 创建工厂建筑
createFactory()

// 渲染场景
render(camera)

// 获取碰撞系统
getCollisionSystem()
```

### EnemyManager 类

敌人生成和管理系统。

```javascript
class EnemyManager {
    constructor(scene, collisionSystem)
}
```

#### 属性

| 属性 | 类型 | 描述 |
|------|------|------|
| `enemies` | Array | 敌人实例数组 |
| `spawnInterval` | Number | 生成间隔 (毫秒) |
| `giantProbability` | Number | 巨型敌人生成概率 |

#### 方法

```javascript
// 更新敌人状态
update(playerPosition, currentTime)

// 生成新敌人
spawnEnemy()

// 处理射击命中
handleShot(raycaster)

// 处理手榴弹爆炸
handleGrenadeExplosion(position, radius)

// 重置敌人系统
reset()

// 设置玩家碰撞回调
setPlayerCollisionCallback(callback)
```

## 管理器类

### ScoreManager 类

积分和排行榜管理。

```javascript
class ScoreManager {
    constructor(userManager, gameMode)
}
```

#### 方法

```javascript
// 添加分数
addScore(points)

// 获取当前分数
getCurrentScore()

// 获取总分数
getTotalScore()

// 完成游戏并保存分数
finalizeScore()

// 重置当前分数
resetCurrentScore()
```

### SoundManager 类

音效系统管理。

```javascript
class SoundManager {
    constructor()
}
```

#### 方法

```javascript
// 播放音效
playSound(soundName, volume = 1.0)

// 切换静音状态
toggleMute()

// 检查是否静音
isMuted()

// 设置音量
setVolume(volume)
```

### UserManager 类

用户认证和数据管理。

```javascript
class UserManager {
    constructor()
}
```

#### 方法

```javascript
// 用户登录
login(username, password)

// 用户注册
register(username, password, confirmPassword)

// 用户登出
logout()

// 获取当前用户
getCurrentUser()

// 检查是否已认证
isAuthenticated()

// 更新用户分数
updateUserScore(score)

// 获取排行榜
getLeaderboard()
```

### WebSocketManager 类

多人游戏实时通信管理。

```javascript
class WebSocketManager {
    constructor(serverUrl)
}
```

#### 方法

```javascript
// 连接到服务器
connect()

// 断开连接
disconnect()

// 发送玩家数据
sendPlayerData(playerData)

// 发送射击数据
sendPlayerShoot(shootData)

// 设置事件回调
setCallback(eventName, callback)

// 检查连接状态
isConnected()
```

## 工具类

### CollisionSystem 类

碰撞检测系统。

```javascript
class CollisionSystem {
    constructor(scene)
}
```

#### 方法

```javascript
// 检查移动碰撞
checkMovement(from, to, radius)

// 射线检测
raycast(origin, direction, maxDistance)

// 添加碰撞对象
addCollisionObject(object)

// 移除碰撞对象
removeCollisionObject(object)
```

### PointerLockManager 类

鼠标锁定管理。

```javascript
class PointerLockManager {
    constructor()
}
```

#### 方法

```javascript
// 锁定鼠标
lock(element)

// 解锁鼠标
unlock()

// 检查锁定状态
isLocked

// 清理资源
cleanup()
```

## 控制系统

### controls 对象

输入控制状态管理。

```javascript
const controls = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    mouseX: 0,
    mouseY: 0,
    grenade: false,
    jump: false,
    aim: false,
    sprint: false,
    shoot: false,
    missile: false
}
```

#### 函数

```javascript
// 设置控制监听器
setupControls()

// 清理控制监听器
cleanupControls()

// 重置控制状态
resetControls()
```

## WebSocket 协议

### 客户端到服务器消息

```javascript
// 玩家加入游戏
{
    type: 'playerJoin',
    data: {
        playerId: string,
        username: string,
        position: { x, y, z },
        health: number
    }
}

// 玩家移动
{
    type: 'playerMove',
    data: {
        playerId: string,
        position: { x, y, z },
        rotation: { x, y, z }
    }
}

// 玩家射击
{
    type: 'playerShoot',
    data: {
        playerId: string,
        position: { x, y, z },
        direction: { x, y, z }
    }
}

// 玩家离开
{
    type: 'playerLeave',
    data: {
        playerId: string
    }
}
```

### 服务器到客户端消息

```javascript
// 玩家列表更新
{
    type: 'playersUpdate',
    data: {
        players: [
            {
                id: string,
                username: string,
                position: { x, y, z },
                health: number
            }
        ]
    }
}

// 游戏开始
{
    type: 'gameStart',
    data: {
        roomId: string,
        players: Array
    }
}

// 玩家命中
{
    type: 'playerHit',
    data: {
        targetId: string,
        damage: number,
        shooterId: string
    }
}
```

## 事件系统

### 游戏事件

```javascript
// 玩家死亡事件
window.dispatchEvent(new CustomEvent('playerDeath', {
    detail: { playerId, cause }
}));

// 敌人击杀事件
window.dispatchEvent(new CustomEvent('enemyKilled', {
    detail: { enemyType, score, position }
}));

// 分数更新事件
window.dispatchEvent(new CustomEvent('scoreUpdate', {
    detail: { newScore, totalScore }
}));
```

## 配置选项

### 游戏配置

```javascript
const GameConfig = {
    // 玩家设置
    PLAYER_HEALTH: 100,
    PLAYER_GRENADES: 6,
    MOVE_SPEED: 0.1,
    SPRINT_SPEED: 0.2,
    
    // 敌人设置
    ENEMY_SPAWN_INTERVAL: 3000,
    GIANT_PROBABILITY: 0.05,
    
    // 武器设置
    SHOOTING_COOLDOWN: 100,
    GRENADE_EXPLOSION_RADIUS: 15,
    MISSILE_EXPLOSION_RADIUS: 30,
    
    // 积分设置
    KILL_SCORE: 100,
    GIANT_KILL_MULTIPLIER: 10,
    GRENADE_KILL_BONUS: 1,
    MISSILE_KILL_SCORE: 150
};
```

## 错误处理

### 常见错误类型

```javascript
// WebGL 不支持
class WebGLNotSupportedError extends Error {
    constructor() {
        super('WebGL is not supported in this browser');
    }
}

// WebSocket 连接失败
class WebSocketConnectionError extends Error {
    constructor(message) {
        super(`WebSocket connection failed: ${message}`);
    }
}

// 用户认证失败
class AuthenticationError extends Error {
    constructor(message) {
        super(`Authentication failed: ${message}`);
    }
}
```

## 性能优化

### 建议的优化设置

```javascript
// 渲染优化
const RenderConfig = {
    MAX_ENEMIES: 50,           // 最大敌人数量
    PARTICLE_COUNT: 100,       // 粒子数量
    SHADOW_MAP_SIZE: 1024,     // 阴影贴图大小
    RENDER_DISTANCE: 500,      // 渲染距离
    LOD_DISTANCE: 100          // 细节层次距离
};

// 网络优化
const NetworkConfig = {
    UPDATE_RATE: 60,           // 更新频率 (Hz)
    COMPRESSION: true,         // 启用压缩
    BATCH_SIZE: 10            // 批处理大小
};
```

这个 API 文档提供了游戏核心功能的详细接口说明，便于开发者理解和扩展游戏功能。