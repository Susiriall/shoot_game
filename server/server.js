/**
 * 真实多人游戏WebSocket服务器
 * 支持跨设备、跨IP地址的实时多人游戏
 */

const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const http = require('http');

class GameServer {
    constructor(port = 8080) {
        this.port = port;
        this.server = null;
        this.wss = null;
        
        // 游戏状态
        this.rooms = new Map();           // roomId -> Room
        this.players = new Map();         // playerId -> Player
        this.connections = new Map();     // ws -> Connection
        
        // 配置
        this.config = {
            maxPlayersPerRoom: 8,
            heartbeatInterval: 30000,     // 30秒心跳
            cleanupInterval: 60000,       // 60秒清理
            maxRooms: 100
        };
        
        // 统计信息
        this.stats = {
            totalConnections: 0,
            activeConnections: 0,
            totalRooms: 0,
            totalPlayers: 0,
            startTime: Date.now()
        };
        
        this.init();
    }
    
    /**
     * 初始化服务器
     */
    init() {
        // 创建HTTP服务器
        this.server = http.createServer();
        
        // 创建WebSocket服务器
        this.wss = new WebSocket.Server({ 
            server: this.server,
            perMessageDeflate: false
        });
        
        // 设置WebSocket事件监听
        this.setupWebSocketHandlers();
        
        // 启动定期任务
        this.startPeriodicTasks();
        
        console.log('🚀 GameServer initialized');
    }
    
    /**
     * 设置WebSocket事件处理
     */
    setupWebSocketHandlers() {
        this.wss.on('connection', (ws, req) => {
            const clientIP = req.socket.remoteAddress;
            const connectionId = uuidv4();
            
            console.log(`🔗 新连接: ${connectionId} from ${clientIP}`);
            
            // 创建连接对象
            const connection = {
                id: connectionId,
                ws: ws,
                ip: clientIP,
                playerId: null,
                roomId: null,
                lastHeartbeat: Date.now(),
                isAlive: true
            };
            
            this.connections.set(ws, connection);
            this.stats.totalConnections++;
            this.stats.activeConnections++;
            
            // 设置消息处理
            ws.on('message', (data) => {
                this.handleMessage(ws, data);
            });
            
            // 设置连接关闭处理
            ws.on('close', () => {
                this.handleDisconnection(ws);
            });
            
            // 设置错误处理
            ws.on('error', (error) => {
                console.error(`❌ WebSocket错误 [${connectionId}]:`, error);
                this.handleDisconnection(ws);
            });
            
            // 设置心跳检测
            ws.on('pong', () => {
                connection.isAlive = true;
                connection.lastHeartbeat = Date.now();
            });
            
            // 发送连接确认
            this.sendToClient(ws, {
                type: 'CONNECTION_ESTABLISHED',
                connectionId: connectionId,
                serverTime: Date.now()
            });
        });
        
        console.log('✅ WebSocket handlers setup complete');
    }
    
    /**
     * 处理客户端消息
     */
    handleMessage(ws, data) {
        const connection = this.connections.get(ws);
        if (!connection) return;
        
        try {
            const message = JSON.parse(data);
            console.log(`📨 收到消息 [${connection.id}]:`, message.type);
            
            switch (message.type) {
                case 'JOIN_ROOM':
                    this.handleJoinRoom(ws, message);
                    break;
                    
                case 'LEAVE_ROOM':
                    this.handleLeaveRoom(ws, message);
                    break;
                    
                case 'PLAYER_UPDATE':
                    this.handlePlayerUpdate(ws, message);
                    break;
                    
                case 'PLAYER_SHOOT':
                    this.handlePlayerShoot(ws, message);
                    break;
                    
                case 'PLAYER_HIT':
                    this.handlePlayerHit(ws, message);
                    break;
                    
                case 'HEARTBEAT':
                    this.handleHeartbeat(ws, message);
                    break;
                    
                case 'GAME_START':
                    this.handleGameStart(ws, message);
                    break;
                    
                case 'GET_ROOM_LIST':
                    this.handleGetRoomList(ws, message);
                    break;
                    
                default:
                    console.warn(`⚠️ 未知消息类型: ${message.type}`);
            }
            
        } catch (error) {
            console.error(`❌ 消息处理错误 [${connection.id}]:`, error);
            this.sendError(ws, 'INVALID_MESSAGE', '消息格式错误');
        }
    }
    
    /**
     * 处理加入房间
     */
    handleJoinRoom(ws, message) {
        const connection = this.connections.get(ws);
        const { roomId, player } = message;
        
        try {
            // 验证玩家数据
            if (!player || !player.username || !player.id) {
                this.sendError(ws, 'INVALID_PLAYER_DATA', '玩家数据无效');
                return;
            }
            
            // 查找或创建房间
            let room = this.rooms.get(roomId);
            if (!room) {
                room = this.createRoom(roomId, message.gameMode || 'multiplayer');
            }
            
            // 检查房间是否已满
            if (room.players.size >= this.config.maxPlayersPerRoom) {
                this.sendError(ws, 'ROOM_FULL', '房间已满');
                return;
            }
            
            // 检查玩家是否已在其他房间
            if (connection.playerId && connection.roomId) {
                this.handleLeaveRoom(ws, { roomId: connection.roomId });
            }
            
            // 添加玩家到房间
            const playerData = {
                ...player,
                connectionId: connection.id,
                ip: connection.ip,
                joinedAt: Date.now(),
                lastUpdate: Date.now(),
                isActive: true
            };
            
            room.players.set(player.id, playerData);
            this.players.set(player.id, playerData);
            
            // 更新连接信息
            connection.playerId = player.id;
            connection.roomId = roomId;
            
            console.log(`👤 玩家加入房间: ${player.username} -> ${roomId}`);
            
            // 发送加入成功确认
            this.sendToClient(ws, {
                type: 'JOIN_ROOM_SUCCESS',
                roomId: roomId,
                playerId: player.id,
                roomPlayers: Array.from(room.players.values())
            });
            
            // 通知房间内其他玩家
            this.broadcastToRoom(roomId, {
                type: 'PLAYER_JOINED',
                player: playerData
            }, player.id);
            
            // 更新统计
            this.updateStats();
            
        } catch (error) {
            console.error('处理加入房间失败:', error);
            this.sendError(ws, 'JOIN_ROOM_FAILED', '加入房间失败');
        }
    }
    
    /**
     * 处理离开房间
     */
    handleLeaveRoom(ws, message) {
        const connection = this.connections.get(ws);
        if (!connection.playerId || !connection.roomId) return;
        
        const room = this.rooms.get(connection.roomId);
        if (room) {
            // 从房间移除玩家
            room.players.delete(connection.playerId);
            
            // 通知其他玩家
            this.broadcastToRoom(connection.roomId, {
                type: 'PLAYER_LEFT',
                playerId: connection.playerId
            }, connection.playerId);
            
            console.log(`👋 玩家离开房间: ${connection.playerId} <- ${connection.roomId}`);
            
            // 如果房间为空，删除房间
            if (room.players.size === 0) {
                this.rooms.delete(connection.roomId);
                console.log(`🗑️ 删除空房间: ${connection.roomId}`);
            }
        }
        
        // 清理玩家数据
        this.players.delete(connection.playerId);
        connection.playerId = null;
        connection.roomId = null;
        
        // 更新统计
        this.updateStats();
    }
    
    /**
     * 处理玩家状态更新
     */
    handlePlayerUpdate(ws, message) {
        const connection = this.connections.get(ws);
        if (!connection.playerId || !connection.roomId) return;
        
        const player = this.players.get(connection.playerId);
        if (!player) return;
        
        // 更新玩家数据
        Object.assign(player, message.playerData, {
            lastUpdate: Date.now()
        });
        
        // 广播给房间内其他玩家
        this.broadcastToRoom(connection.roomId, {
            type: 'PLAYER_UPDATED',
            playerId: connection.playerId,
            playerData: message.playerData
        }, connection.playerId);
    }
    
    /**
     * 处理玩家射击
     */
    handlePlayerShoot(ws, message) {
        const connection = this.connections.get(ws);
        if (!connection.playerId || !connection.roomId) return;
        
        // 广播射击事件
        this.broadcastToRoom(connection.roomId, {
            type: 'PLAYER_SHOOT',
            playerId: connection.playerId,
            shootData: message.shootData
        }, connection.playerId);
    }
    
    /**
     * 处理玩家击中
     */
    handlePlayerHit(ws, message) {
        const connection = this.connections.get(ws);
        if (!connection.playerId || !connection.roomId) return;
        
        // 广播击中事件
        this.broadcastToRoom(connection.roomId, {
            type: 'PLAYER_HIT',
            shooterId: connection.playerId,
            hitData: message.hitData
        });
    }
    
    /**
     * 处理心跳
     */
    handleHeartbeat(ws, message) {
        const connection = this.connections.get(ws);
        if (connection) {
            connection.lastHeartbeat = Date.now();
            connection.isAlive = true;
            
            // 回复心跳
            this.sendToClient(ws, {
                type: 'HEARTBEAT_ACK',
                serverTime: Date.now()
            });
        }
    }
    
    /**
     * 处理游戏开始
     */
    handleGameStart(ws, message) {
        const connection = this.connections.get(ws);
        if (!connection.playerId || !connection.roomId) return;
        
        const room = this.rooms.get(connection.roomId);
        if (!room) return;
        
        console.log(`🎮 游戏开始请求: ${connection.playerId} 在房间 ${connection.roomId}`);
        
        // 广播游戏开始事件给房间内所有玩家
        this.broadcastToRoom(connection.roomId, {
            type: 'GAME_START',
            roomId: connection.roomId,
            startedBy: connection.playerId,
            players: Array.from(room.players.values())
        });
        
        console.log(`🚀 房间 ${connection.roomId} 游戏开始，玩家数: ${room.players.size}`);
    }
     
     /**
      * 处理获取房间列表
      */
     handleGetRoomList(ws, message) {
        const roomList = Array.from(this.rooms.values()).map(room => ({
            id: room.id,
            gameMode: room.gameMode,
            playerCount: room.players.size,
            maxPlayers: this.config.maxPlayersPerRoom,
            createdAt: room.createdAt
        }));
        
        this.sendToClient(ws, {
            type: 'ROOM_LIST',
            rooms: roomList
        });
    }
    
    /**
     * 处理连接断开
     */
    handleDisconnection(ws) {
        const connection = this.connections.get(ws);
        if (!connection) return;
        
        console.log(`🔌 连接断开: ${connection.id}`);
        
        // 处理玩家离开房间
        if (connection.playerId && connection.roomId) {
            this.handleLeaveRoom(ws, { roomId: connection.roomId });
        }
        
        // 清理连接
        this.connections.delete(ws);
        this.stats.activeConnections--;
        
        // 更新统计
        this.updateStats();
    }
    
    /**
     * 创建房间
     */
    createRoom(roomId, gameMode = 'multiplayer') {
        const room = {
            id: roomId,
            gameMode: gameMode,
            players: new Map(),
            createdAt: Date.now(),
            lastActivity: Date.now()
        };
        
        this.rooms.set(roomId, room);
        console.log(`🏠 创建房间: ${roomId} (${gameMode})`);
        
        return room;
    }
    
    /**
     * 向房间内所有玩家广播消息
     */
    broadcastToRoom(roomId, message, excludePlayerId = null) {
        const room = this.rooms.get(roomId);
        if (!room) return;
        
        let sentCount = 0;
        
        for (const [playerId, player] of room.players) {
            if (playerId === excludePlayerId) continue;
            
            // 找到玩家的连接
            for (const [ws, connection] of this.connections) {
                if (connection.playerId === playerId) {
                    this.sendToClient(ws, message);
                    sentCount++;
                    break;
                }
            }
        }
        
        console.log(`📡 广播消息到房间 ${roomId}: ${message.type} (${sentCount}个玩家)`);
    }
    
    /**
     * 向所有连接广播消息
     */
    broadcastToAll(message) {
        let sentCount = 0;
        
        for (const [ws, connection] of this.connections) {
            this.sendToClient(ws, message);
            sentCount++;
        }
        
        console.log(`📡 全局广播: ${message.type} (${sentCount}个连接)`);
    }
    
    /**
     * 向客户端发送消息
     */
    sendToClient(ws, message) {
        if (ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(JSON.stringify(message));
            } catch (error) {
                console.error('发送消息失败:', error);
            }
        }
    }
    
    /**
     * 发送错误消息
     */
    sendError(ws, errorCode, errorMessage) {
        this.sendToClient(ws, {
            type: 'ERROR',
            errorCode: errorCode,
            message: errorMessage,
            timestamp: Date.now()
        });
    }
    
    /**
     * 启动定期任务
     */
    startPeriodicTasks() {
        // 心跳检测
        setInterval(() => {
            this.performHeartbeatCheck();
        }, this.config.heartbeatInterval);
        
        // 清理任务
        setInterval(() => {
            this.performCleanup();
        }, this.config.cleanupInterval);
        
        // 统计报告
        setInterval(() => {
            this.logStats();
        }, 300000); // 5分钟
        
        console.log('⏰ 定期任务已启动');
    }
    
    /**
     * 执行心跳检测
     */
    performHeartbeatCheck() {
        const now = Date.now();
        const deadConnections = [];
        
        for (const [ws, connection] of this.connections) {
            if (now - connection.lastHeartbeat > this.config.heartbeatInterval * 2) {
                deadConnections.push(ws);
            } else {
                // 发送ping
                if (ws.readyState === WebSocket.OPEN) {
                    ws.ping();
                }
            }
        }
        
        // 清理死连接
        deadConnections.forEach(ws => {
            console.log('💀 清理死连接');
            this.handleDisconnection(ws);
            ws.terminate();
        });
    }
    
    /**
     * 执行清理任务
     */
    performCleanup() {
        const now = Date.now();
        const emptyRooms = [];
        
        // 清理空房间
        for (const [roomId, room] of this.rooms) {
            if (room.players.size === 0 && now - room.lastActivity > this.config.cleanupInterval) {
                emptyRooms.push(roomId);
            }
        }
        
        emptyRooms.forEach(roomId => {
            this.rooms.delete(roomId);
            console.log(`🧹 清理空房间: ${roomId}`);
        });
        
        // 更新统计
        this.updateStats();
    }
    
    /**
     * 更新统计信息
     */
    updateStats() {
        this.stats.totalRooms = this.rooms.size;
        this.stats.totalPlayers = this.players.size;
    }
    
    /**
     * 记录统计信息
     */
    logStats() {
        const uptime = Math.floor((Date.now() - this.stats.startTime) / 1000);
        console.log('📊 服务器统计:');
        console.log(`   运行时间: ${uptime}秒`);
        console.log(`   活跃连接: ${this.stats.activeConnections}`);
        console.log(`   总连接数: ${this.stats.totalConnections}`);
        console.log(`   活跃房间: ${this.stats.totalRooms}`);
        console.log(`   在线玩家: ${this.stats.totalPlayers}`);
    }
    
    /**
     * 启动服务器
     */
    start() {
        this.server.listen(this.port, '0.0.0.0', () => {
            console.log(`🌟 游戏服务器启动成功!`);
            console.log(`🔗 WebSocket服务器监听: ws://0.0.0.0:${this.port}`);
            console.log(`🌐 局域网访问: ws://[本机IP]:${this.port}`);
            console.log(`📊 最大房间数: ${this.config.maxRooms}`);
            console.log(`👥 每房间最大玩家数: ${this.config.maxPlayersPerRoom}`);
        });
    }
    
    /**
     * 停止服务器
     */
    stop() {
        console.log('🛑 正在停止服务器...');
        
        // 通知所有客户端
        this.broadcastToAll({
            type: 'SERVER_SHUTDOWN',
            message: '服务器即将关闭'
        });
        
        // 关闭所有连接
        this.wss.clients.forEach(ws => {
            ws.close();
        });
        
        // 关闭服务器
        this.server.close(() => {
            console.log('✅ 服务器已停止');
        });
    }
}

// 创建并启动服务器
const gameServer = new GameServer(8000);
gameServer.start();

// 优雅关闭
process.on('SIGINT', () => {
    console.log('\n收到SIGINT信号，正在关闭服务器...');
    gameServer.stop();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n收到SIGTERM信号，正在关闭服务器...');
    gameServer.stop();
    process.exit(0);
});