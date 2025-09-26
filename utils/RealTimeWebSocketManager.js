/**
 * 真实WebSocket管理器
 * 连接到真实的Node.js WebSocket服务器
 * 支持跨设备、跨IP地址的实时多人游戏
 */
class RealTimeWebSocketManager {
    constructor(serverUrl = null) {
        // 服务器配置
        this.serverUrl = serverUrl || this.detectServerUrl();
        this.socket = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 2000;
        
        // 玩家信息
        this.playerId = null;
        this.roomId = null;
        this.username = null;
        this.connectionId = null;
        
        // 回调函数
        this.callbacks = {
            onPlayerJoin: null,
            onPlayerLeave: null,
            onPlayerUpdate: null,
            onPlayerShoot: null,
            onPlayerHit: null,
            onGameStart: null,
            onGameEnd: null,
            onError: null,
            onConnect: null,
            onDisconnect: null,
            onRoomUpdate: null
        };
        
        // 状态管理
        this.roomPlayers = new Map();
        this.lastHeartbeat = Date.now();
        this.heartbeatInterval = null;
        
        console.log('🚀 RealTimeWebSocketManager 初始化完成');
        console.log(`🔗 服务器地址: ${this.serverUrl}`);
    }
    
    /**
     * 自动检测服务器URL
     */
    detectServerUrl() {
        const hostname = window.location.hostname;
        const port = 8000;
        
        // 如果是localhost，使用localhost
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return `ws://localhost:${port}`;
        }
        
        // 否则使用当前主机的IP
        return `ws://${hostname}:${port}`;
    }
    
    /**
     * 连接到服务器
     */
    connect() {
        if (this.isConnected) {
            console.warn('⚠️ 已经连接到服务器');
            return Promise.resolve();
        }
        
        return new Promise((resolve, reject) => {
            try {
                console.log(`🔗 正在连接到服务器: ${this.serverUrl}`);
                
                this.socket = new WebSocket(this.serverUrl);
                
                this.socket.onopen = () => {
                    console.log('✅ WebSocket连接成功');
                    this.isConnected = true;
                    this.reconnectAttempts = 0;
                    
                    // 启动心跳
                    this.startHeartbeat();
                    
                    resolve();
                };
                
                this.socket.onmessage = (event) => {
                    this.handleMessage(event.data);
                };
                
                this.socket.onclose = (event) => {
                    console.log(`🔌 WebSocket连接关闭: ${event.code} - ${event.reason}`);
                    this.handleDisconnection();
                };
                
                this.socket.onerror = (error) => {
                    console.error('❌ WebSocket连接错误:', error);
                    this.handleError('CONNECTION_ERROR', '连接服务器失败');
                    reject(error);
                };
                
                // 连接超时
                setTimeout(() => {
                    if (!this.isConnected) {
                        reject(new Error('连接超时'));
                    }
                }, 10000);
                
            } catch (error) {
                console.error('❌ 创建WebSocket连接失败:', error);
                reject(error);
            }
        });
    }
    
    /**
     * 连接到多人游戏
     */
    async connectToMultiplayer(username, gameMode = 'multiplayer') {
        try {
            this.username = username;
            this.playerId = this.generatePlayerId();
            
            // 先连接到服务器
            await this.connect();
            
            // 加入房间
            const roomId = `global_${gameMode}_room`;
            await this.joinRoom(roomId, {
                id: this.playerId,
                username: username,
                position: { x: Math.random() * 10 - 5, y: 2, z: Math.random() * 10 - 5 },
                rotation: { x: 0, y: Math.random() * Math.PI * 2, z: 0 },
                health: 100
            });
            
            return true;
            
        } catch (error) {
            console.error('❌ 连接多人游戏失败:', error);
            this.handleError('MULTIPLAYER_CONNECTION_FAILED', error.message);
            return false;
        }
    }
    
    /**
     * 加入房间
     */
    joinRoom(roomId, playerData) {
        return new Promise((resolve, reject) => {
            if (!this.isConnected) {
                reject(new Error('未连接到服务器'));
                return;
            }
            
            // 设置临时回调等待响应
            const originalCallback = this.callbacks.onConnect;
            this.callbacks.onConnect = (data) => {
                this.callbacks.onConnect = originalCallback;
                resolve(data);
            };
            
            // 发送加入房间请求
            this.sendMessage({
                type: 'JOIN_ROOM',
                roomId: roomId,
                player: playerData,
                gameMode: 'multiplayer'
            });
            
            // 超时处理
            setTimeout(() => {
                this.callbacks.onConnect = originalCallback;
                reject(new Error('加入房间超时'));
            }, 10000);
        });
    }
    
    /**
     * 离开房间
     */
    leaveRoom() {
        if (this.isConnected && this.roomId) {
            this.sendMessage({
                type: 'LEAVE_ROOM',
                roomId: this.roomId
            });
        }
    }
    
    /**
     * 发送玩家更新
     */
    sendPlayerUpdate(playerData) {
        if (this.isConnected && this.playerId) {
            this.sendMessage({
                type: 'PLAYER_UPDATE',
                playerData: playerData
            });
        }
    }
    
    /**
     * 发送射击数据
     */
    sendPlayerShoot(shootData) {
        if (this.isConnected && this.playerId) {
            this.sendMessage({
                type: 'PLAYER_SHOOT',
                shootData: shootData
            });
        }
    }
    
    /**
     * 发送击中数据
     */
    sendPlayerHit(hitData) {
        if (this.isConnected && this.playerId) {
            this.sendMessage({
                type: 'PLAYER_HIT',
                hitData: hitData
            });
        }
    }
    
    /**
     * 处理服务器消息
     */
    handleMessage(data) {
        try {
            const message = JSON.parse(data);
            
            switch (message.type) {
                case 'CONNECTION_ESTABLISHED':
                    this.connectionId = message.connectionId;
                    console.log(`🔗 连接已建立: ${this.connectionId}`);
                    break;
                    
                case 'JOIN_ROOM_SUCCESS':
                    this.handleJoinRoomSuccess(message);
                    break;
                    
                case 'PLAYER_JOINED':
                    this.handlePlayerJoined(message);
                    break;
                    
                case 'PLAYER_LEFT':
                    this.handlePlayerLeft(message);
                    break;
                    
                case 'PLAYER_UPDATED':
                    this.handlePlayerUpdated(message);
                    break;
                    
                case 'PLAYER_SHOOT':
                    this.handlePlayerShoot(message);
                    break;
                    
                case 'PLAYER_HIT':
                    this.handlePlayerHit(message);
                    break;
                    
                case 'HEARTBEAT_ACK':
                    this.lastHeartbeat = Date.now();
                    break;
                    
                case 'ERROR':
                    this.handleServerError(message);
                    break;
                    
                case 'GAME_START':
                    this.handleGameStart(message);
                    break;
                    
                case 'SERVER_SHUTDOWN':
                    this.handleServerShutdown(message);
                    break;
                    
                default:
                    console.warn(`⚠️ 未知消息类型: ${message.type}`);
            }
            
        } catch (error) {
            console.error('❌ 处理服务器消息失败:', error);
        }
    }
    
    /**
     * 处理加入房间成功
     */
    handleJoinRoomSuccess(message) {
        this.roomId = message.roomId;
        this.playerId = message.playerId;
        
        // 更新房间玩家列表
        this.roomPlayers.clear();
        message.roomPlayers.forEach(player => {
            this.roomPlayers.set(player.id, player);
        });
        
        console.log(`✅ 成功加入房间: ${this.roomId}, 玩家数: ${this.roomPlayers.size}`);
        
        // 触发连接成功回调
        if (this.callbacks.onConnect) {
            this.callbacks.onConnect({
                playerId: this.playerId,
                roomId: this.roomId,
                username: this.username,
                roomPlayers: Array.from(this.roomPlayers.values())
            });
        }
        
        // 通知现有玩家
        message.roomPlayers.forEach(player => {
            if (player.id !== this.playerId && this.callbacks.onPlayerJoin) {
                this.callbacks.onPlayerJoin(player);
            }
        });
    }
    
    /**
     * 处理玩家加入
     */
    handlePlayerJoined(message) {
        const player = message.player;
        this.roomPlayers.set(player.id, player);
        
        console.log(`👤 玩家加入: ${player.username}`);
        
        if (this.callbacks.onPlayerJoin) {
            this.callbacks.onPlayerJoin(player);
        }
    }
    
    /**
     * 处理玩家离开
     */
    handlePlayerLeft(message) {
        const playerId = message.playerId;
        this.roomPlayers.delete(playerId);
        
        console.log(`👋 玩家离开: ${playerId}`);
        
        if (this.callbacks.onPlayerLeave) {
            this.callbacks.onPlayerLeave({ playerId: playerId });
        }
    }
    
    /**
     * 处理玩家更新
     */
    handlePlayerUpdated(message) {
        const player = this.roomPlayers.get(message.playerId);
        if (player) {
            Object.assign(player, message.playerData);
            
            if (this.callbacks.onPlayerUpdate) {
                this.callbacks.onPlayerUpdate(player);
            }
        }
    }
    
    /**
     * 处理玩家射击
     */
    handlePlayerShoot(message) {
        if (this.callbacks.onPlayerShoot) {
            this.callbacks.onPlayerShoot({
                playerId: message.playerId,
                ...message.shootData
            });
        }
    }
    
    /**
     * 处理玩家击中
     */
    handlePlayerHit(message) {
        if (this.callbacks.onPlayerHit) {
            this.callbacks.onPlayerHit({
                shooterId: message.shooterId,
                ...message.hitData
            });
        }
    }
    
    /**
     * 处理服务器错误
     */
    handleServerError(message) {
        console.error(`❌ 服务器错误 [${message.errorCode}]: ${message.message}`);
        this.handleError(message.errorCode, message.message);
    }
    
    /**
     * 处理服务器关闭
     */
    handleServerShutdown(message) {
        console.warn(`⚠️ 服务器关闭: ${message.message}`);
        this.handleError('SERVER_SHUTDOWN', message.message);
    }
    
    /**
     * 处理连接断开
     */
    handleDisconnection() {
        this.isConnected = false;
        this.stopHeartbeat();
        
        if (this.callbacks.onDisconnect) {
            this.callbacks.onDisconnect();
        }
        
        // 尝试重连
        this.attemptReconnect();
    }
    
    /**
     * 尝试重连
     */
    attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = this.reconnectDelay * this.reconnectAttempts;
            
            console.log(`🔄 尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts}) 延迟: ${delay}ms`);
            
            setTimeout(() => {
                this.connect().catch(error => {
                    console.error('重连失败:', error);
                });
            }, delay);
        } else {
            console.error('❌ 重连失败，已达到最大尝试次数');
            this.handleError('RECONNECT_FAILED', '无法重连到服务器');
        }
    }
    
    /**
     * 启动心跳
     */
    startHeartbeat() {
        this.heartbeatInterval = setInterval(() => {
            if (this.isConnected) {
                this.sendMessage({
                    type: 'HEARTBEAT',
                    timestamp: Date.now()
                });
            }
        }, 30000); // 30秒心跳
    }
    
    /**
     * 停止心跳
     */
    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
    
    /**
     * 发送消息到服务器
     */
    sendMessage(message) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            try {
                this.socket.send(JSON.stringify(message));
            } catch (error) {
                console.error('❌ 发送消息失败:', error);
            }
        } else {
            console.warn('⚠️ WebSocket未连接，无法发送消息');
        }
    }
    
    /**
     * 处理错误
     */
    handleError(errorCode, errorMessage) {
        if (this.callbacks.onError) {
            this.callbacks.onError({
                code: errorCode,
                message: errorMessage
            });
        }
    }
    
    /**
     * 发送游戏开始请求
     */
    sendGameStart() {
        if (this.isConnected && this.roomId) {
            this.sendMessage({
                type: 'GAME_START',
                roomId: this.roomId
            });
            console.log('🎮 RealTimeWebSocketManager: 发送游戏开始请求');
        }
    }
     
     /**
      * 处理游戏开始事件
      */
     handleGameStart(data) {
        console.log('🎮 RealTimeWebSocketManager: 游戏开始事件', data);
        if (this.callbacks.onGameStart) {
            this.callbacks.onGameStart(data);
        }
    }
    
    /**
     * 断开连接
     */
    disconnect() {
        console.log('🔌 主动断开连接');
        
        // 离开房间
        this.leaveRoom();
        
        // 停止心跳
        this.stopHeartbeat();
        
        // 关闭连接
        if (this.socket) {
            this.socket.close();
        }
        
        // 重置状态
        this.isConnected = false;
        this.playerId = null;
        this.roomId = null;
        this.username = null;
        this.connectionId = null;
        this.roomPlayers.clear();
    }
    
    /**
     * 获取连接状态
     */
    getConnectionStatus() {
        return {
            isConnected: this.isConnected,
            playerId: this.playerId,
            roomId: this.roomId,
            playerCount: this.roomPlayers.size,
            maxPlayers: 8,
            roomPlayers: Array.from(this.roomPlayers.values()),
            serverUrl: this.serverUrl,
            connectionId: this.connectionId
        };
    }
    
    /**
     * 获取所有玩家
     */
    getPlayers() {
        return Array.from(this.roomPlayers.values());
    }
    
    /**
     * 获取特定玩家
     */
    getPlayer(playerId) {
        return this.roomPlayers.get(playerId);
    }
    
    /**
     * 设置回调函数
     */
    setCallback(eventName, callback) {
        if (this.callbacks.hasOwnProperty(eventName)) {
            this.callbacks[eventName] = callback;
        }
    }
    
    /**
     * 生成玩家ID
     */
    generatePlayerId() {
        return 'player_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }
    
    /**
     * 获取统计信息
     */
    getStats() {
        return {
            isConnected: this.isConnected,
            serverUrl: this.serverUrl,
            playerId: this.playerId,
            roomId: this.roomId,
            playerCount: this.roomPlayers.size,
            reconnectAttempts: this.reconnectAttempts,
            lastHeartbeat: this.lastHeartbeat
        };
    }
}

// 导出类
window.RealTimeWebSocketManager = RealTimeWebSocketManager;