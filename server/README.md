# 🎮 Shoot Game 多人游戏服务器

## 📋 概述

这是一个基于 Node.js 和 WebSocket 的实时多人游戏服务器，支持跨设备、跨IP地址的多人游戏体验。

## 🚀 快速开始

### 1. 安装依赖

```bash
cd server
npm install
```

### 2. 启动服务器

```bash
# 生产模式
npm start

# 开发模式（自动重启）
npm run dev
```

### 3. 服务器信息

- **端口**: 8000
- **协议**: WebSocket
- **监听地址**: 0.0.0.0 (所有网络接口)

## 🌐 网络配置

### 局域网访问

服务器启动后，局域网内的其他设备可以通过以下地址访问：

```
ws://[服务器IP地址]:8000
```

例如：
- `ws://192.168.1.100:8000`
- `ws://10.0.0.5:8000`

### 获取服务器IP地址

**Windows:**
```cmd
ipconfig
```

**macOS/Linux:**
```bash
ifconfig
# 或
ip addr show
```

## 🏗️ 架构特性

### 核心功能

- ✅ **跨设备通信**: 支持不同IP地址的设备互相连接
- ✅ **实时同步**: 玩家状态、位置、动作实时同步
- ✅ **房间管理**: 自动创建和管理游戏房间
- ✅ **心跳检测**: 自动检测和清理断开的连接
- ✅ **错误恢复**: 自动重连和错误处理
- ✅ **性能监控**: 实时统计和性能监控

### 技术规格

- **最大房间数**: 100
- **每房间最大玩家数**: 8
- **心跳间隔**: 30秒
- **清理间隔**: 60秒
- **重连尝试**: 5次

## 📡 WebSocket API

### 客户端 → 服务器

#### 加入房间
```json
{
  "type": "JOIN_ROOM",
  "roomId": "global_multiplayer_room",
  "player": {
    "id": "player_abc123",
    "username": "Alice",
    "position": { "x": 0, "y": 2, "z": 0 },
    "rotation": { "x": 0, "y": 0, "z": 0 },
    "health": 100
  },
  "gameMode": "multiplayer"
}
```

#### 玩家状态更新
```json
{
  "type": "PLAYER_UPDATE",
  "playerData": {
    "position": { "x": 1.5, "y": 2, "z": 3.2 },
    "rotation": { "x": 0, "y": 1.57, "z": 0 },
    "health": 85
  }
}
```

#### 玩家射击
```json
{
  "type": "PLAYER_SHOOT",
  "shootData": {
    "direction": { "x": 0, "y": 0, "z": 1 },
    "position": { "x": 1, "y": 2, "z": 3 },
    "timestamp": 1640995200000
  }
}
```

### 服务器 → 客户端

#### 加入房间成功
```json
{
  "type": "JOIN_ROOM_SUCCESS",
  "roomId": "global_multiplayer_room",
  "playerId": "player_abc123",
  "roomPlayers": [
    {
      "id": "player_abc123",
      "username": "Alice",
      "position": { "x": 0, "y": 2, "z": 0 },
      "health": 100
    }
  ]
}
```

#### 玩家加入通知
```json
{
  "type": "PLAYER_JOINED",
  "player": {
    "id": "player_def456",
    "username": "Bob",
    "position": { "x": 2, "y": 2, "z": 1 },
    "health": 100
  }
}
```

## 🔧 客户端集成

### 使用 RealTimeWebSocketManager

```javascript
// 创建管理器实例
const manager = new RealTimeWebSocketManager('ws://192.168.1.100:8080');

// 设置回调函数
manager.setCallback('onPlayerJoin', (player) => {
    console.log('玩家加入:', player.username);
});

manager.setCallback('onPlayerLeave', (data) => {
    console.log('玩家离开:', data.playerId);
});

// 连接到多人游戏
manager.connectToMultiplayer('Alice', 'multiplayer')
    .then(() => {
        console.log('连接成功!');
    })
    .catch(error => {
        console.error('连接失败:', error);
    });
```

### 自动服务器发现

客户端会自动检测服务器地址：
- 本地开发: `ws://localhost:8080`
- 局域网部署: `ws://[当前主机IP]:8080`

## 📊 监控和调试

### 服务器日志

服务器会输出详细的运行日志：

```
🌟 游戏服务器启动成功!
🔗 WebSocket服务器监听: ws://0.0.0.0:8080
🌐 局域网访问: ws://[本机IP]:8080
🔗 新连接: abc-123-def from 192.168.1.101
👤 玩家加入房间: Alice -> global_multiplayer_room
📡 广播消息到房间 global_multiplayer_room: PLAYER_JOINED (1个玩家)
```

### 统计信息

每5分钟输出一次统计信息：

```
📊 服务器统计:
   运行时间: 300秒
   活跃连接: 3
   总连接数: 5
   活跃房间: 1
   在线玩家: 3
```

## 🛠️ 故障排除

### 常见问题

1. **连接被拒绝**
   - 检查服务器是否启动
   - 确认端口8080未被占用
   - 检查防火墙设置

2. **局域网无法访问**
   - 确认服务器IP地址正确
   - 检查网络连通性: `ping [服务器IP]`
   - 确认防火墙允许8000端口

3. **玩家看不到彼此**
   - 检查是否连接到同一服务器
   - 确认加入了相同的房间
   - 查看服务器日志确认玩家状态

### 调试命令

```bash
# 检查端口占用
netstat -an | grep 8000

# 测试WebSocket连接
curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Key: test" -H "Sec-WebSocket-Version: 13" http://localhost:8000/
```

## 🔒 安全考虑

- 建议在生产环境中配置防火墙
- 考虑添加身份验证机制
- 限制连接频率和消息大小

## 📈 性能优化

- 使用对象池减少GC压力
- 批量处理消息
- 定期清理无效连接
- 监控内存使用情况

## 🚀 部署建议

### 开发环境
- 使用 `npm run dev` 启动
- 服务器自动重启

### 生产环境
- 使用 PM2 或类似工具管理进程
- 配置日志轮转
- 设置监控和告警

```bash
# 使用PM2部署
npm install -g pm2
pm2 start server.js --name "shoot-game-server"
pm2 startup
pm2 save
```