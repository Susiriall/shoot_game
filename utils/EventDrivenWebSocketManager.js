/**
 * 事件驱动的WebSocket管理器
 * 集成全局事件管理器和统一状态管理器
 * 解决跨实例用户可见性问题
 */
class EventDrivenWebSocketManager {
    constructor() {
        // 基础属性
        this.socket = null;
        this.isConnected = false;
        this.playerId = null;
        this.roomId = null;
        this.username = null;
        
        // 事件和状态管理器
        this.eventManager = window.GlobalEventManager;
        this.stateManager = window.UnifiedStateManager;
        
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
        
        // 配置
        this.config = {
            serverUrl: 'ws://localhost:8080',
            reconnectAttempts: 0,
            maxReconnectAttempts: 5,
            reconnectDelay: 1000
        };
        
        // 初始化
        this.init();
        
        console.log('🚀 EventDrivenWebSocketManager 初始化完成');
    }
    
    /**
     * 初始化管理器
     */
    init() {
        // 设置事件监听
        this.setupEventListeners();
        
        // 设置状态监听
        this.setupStateListeners();
        
        console.log('✅ 事件驱动WebSocket管理器已就绪');
    }
    
    /**
     * 设置事件监听
     */
    setupEventListeners() {
        // 监听玩家事件
        this.eventManager.on(GlobalEventManager.Events.PLAYER_JOIN, (data, meta) => {
            if (!meta.isLocal && data.player.id !== this.playerId) {
                console.log('📡 接收到玩家加入事件:', data.player.username);
                if (this.callbacks.onPlayerJoin) {
                    this.callbacks.onPlayerJoin(data.player);
                }
            }
        });
        
        this.eventManager.on(GlobalEventManager.Events.PLAYER_LEAVE, (data, meta) => {
            if (!meta.isLocal && data.playerId !== this.playerId) {
                console.log('📡 接收到玩家离开事件:', data.playerId);
                if (this.callbacks.onPlayerLeave) {
                    this.callbacks.onPlayerLeave({ playerId: data.playerId });
                }
            }
        });
        
        this.eventManager.on(GlobalEventManager.Events.PLAYER_UPDATE, (data, meta) => {
            if (!meta.isLocal && data.player.id !== this.playerId) {
                if (this.callbacks.onPlayerUpdate) {
                    this.callbacks.onPlayerUpdate(data.player);
                }
            }
        });
        
        // 监听房间事件
        this.eventManager.on(GlobalEventManager.Events.ROOM_UPDATE, (data, meta) => {
            if (!meta.isLocal && this.callbacks.onRoomUpdate) {
                this.callbacks.onRoomUpdate(data);
            }
        });
    }
    
    /**
     * 设置状态监听
     */
    setupStateListeners() {
        // 监听房间状态变化
        this.stateManager.onStateChange('rooms', (change) => {
            if (change.itemId === this.roomId && this.callbacks.onRoomUpdate) {
                this.callbacks.onRoomUpdate({
                    roomId: change.itemId,
                    room: change.newValue
                });
            }
        });
        
        // 监听玩家状态变化
        this.stateManager.onStateChange('players', (change) => {
            const player = change.newValue;
            
            if (player && player.roomId === this.roomId && player.id !== this.playerId) {
                // 新玩家加入当前房间
                if (this.callbacks.onPlayerJoin) {
                    this.callbacks.onPlayerJoin(player);
                }
            } else if (!player && change.itemId !== this.playerId) {
                // 玩家离开
                if (this.callbacks.onPlayerLeave) {
                    this.callbacks.onPlayerLeave({ playerId: change.itemId });
                }
            }
        });
    }
    
    /**
     * 连接到多人游戏
     */
    connectToMultiplayer(username, gameMode = 'multiplayer') {
        console.log(`🔗 连接到多人游戏: ${username}, 模式: ${gameMode}`);
        
        this.username = username;
        this.playerId = this.generatePlayerId();
        
        // 查找或创建全局房间
        const room = this.stateManager.findOrCreateGlobalRoom(gameMode);
        this.roomId = room.id;
        
        // 创建玩家数据
        const playerData = {
            id: this.playerId,
            username: username,
            position: { x: Math.random() * 10 - 5, y: 2, z: Math.random() * 10 - 5 },
            rotation: { x: 0, y: Math.random() * Math.PI * 2, z: 0 },
            health: 100,
            isActive: true
        };
        
        // 添加玩家到房间（这会自动触发事件）
        const addedPlayer = this.stateManager.addPlayerToRoom(playerData, this.roomId);
        
        if (addedPlayer) {
            this.isConnected = true;
            
            console.log(`✅ 成功连接到房间: ${this.roomId}, 玩家ID: ${this.playerId}`);
            
            // 触发连接成功回调
            if (this.callbacks.onConnect) {
                const roomPlayers = this.stateManager.getRoomPlayers(this.roomId);
                this.callbacks.onConnect({
                    playerId: this.playerId,
                    roomId: this.roomId,
                    username: username,
                    roomPlayers: roomPlayers
                });
            }
            
            // 通知现有玩家（通过状态变化自动处理）
            const existingPlayers = this.stateManager.getRoomPlayers(this.roomId);
            existingPlayers.forEach(player => {
                if (player.id !== this.playerId && this.callbacks.onPlayerJoin) {
                    console.log('👥 发现现有玩家:', player.username);
                    this.callbacks.onPlayerJoin(player);
                }
            });
            
            return true;
        }
        
        return false;
    }
    
    /**
     * 模拟连接（兼容性方法）
     */
    simulateConnection(username, gameMode) {
        return this.connectToMultiplayer(username, gameMode);
    }
    
    /**
     * 断开连接
     */
    disconnect() {
        if (this.isConnected && this.playerId && this.roomId) {
            // 从房间移除玩家（这会自动触发事件）
            this.stateManager.removePlayerFromRoom(this.playerId, this.roomId);
            
            console.log(`🔌 断开连接: ${this.playerId}`);
        }
        
        this.isConnected = false;
        this.playerId = null;
        this.roomId = null;
        this.username = null;
        
        if (this.callbacks.onDisconnect) {
            this.callbacks.onDisconnect();
        }
    }
    
    /**
     * 发送玩家更新
     */
    sendPlayerUpdate(playerData) {
        if (!this.isConnected || !this.playerId) return;
        
        // 更新玩家状态（这会自动触发事件）
        this.stateManager.updatePlayer(this.playerId, playerData);
        
        console.log('📤 发送玩家更新:', playerData);
    }
    
    /**
     * 获取连接状态
     */
    getConnectionStatus() {
        const roomPlayers = this.isConnected ? this.stateManager.getRoomPlayers(this.roomId) : [];
        const room = this.isConnected ? this.stateManager.getRoom(this.roomId) : null;
        
        return {
            isConnected: this.isConnected,
            playerId: this.playerId,
            roomId: this.roomId,
            playerCount: roomPlayers.length,
            maxPlayers: room ? room.maxPlayers : 0,
            roomPlayers: roomPlayers
        };
    }
    
    /**
     * 获取所有玩家
     */
    getPlayers() {
        return this.isConnected ? this.stateManager.getRoomPlayers(this.roomId) : [];
    }
    
    /**
     * 获取特定玩家
     */
    getPlayer(playerId) {
        return this.stateManager.state.players.get(playerId);
    }
    
    /**
     * 获取所有房间信息
     */
    getAllRooms() {
        return this.stateManager.getAllRooms().map(room => ({
            id: room.id,
            gameMode: room.gameMode,
            playerCount: room.players.size,
            maxPlayers: room.maxPlayers,
            players: Array.from(room.players.values()).map(p => ({
                id: p.id,
                username: p.username,
                health: p.health
            }))
        }));
    }
    
    /**
     * 设置回调函数
     */
    setCallback(eventName, callback) {
        if (this.callbacks.hasOwnProperty(eventName)) {
            this.callbacks[eventName] = callback;
            console.log(`📝 设置回调: ${eventName}`);
        }
    }
    
    /**
     * 生成玩家ID
     */
    generatePlayerId() {
        return 'player_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }
    
    /**
     * 发送射击数据
     */
    sendPlayerShoot(shootData) {
        if (this.callbacks.onPlayerShoot) {
            this.callbacks.onPlayerShoot(shootData);
        }
    }
    
    /**
     * 发送击中数据
     */
    sendPlayerHit(hitData) {
        if (this.callbacks.onPlayerHit) {
            this.callbacks.onPlayerHit(hitData);
        }
    }
    
    /**
     * 处理游戏开始
     */
    handleGameStart(data) {
        if (this.callbacks.onGameStart) {
            this.callbacks.onGameStart(data);
        }
    }
    
    /**
     * 处理游戏结束
     */
    handleGameEnd(data) {
        if (this.callbacks.onGameEnd) {
            this.callbacks.onGameEnd(data);
        }
    }
    
    /**
     * 获取统计信息
     */
    getStats() {
        return {
            isConnected: this.isConnected,
            playerId: this.playerId,
            roomId: this.roomId,
            username: this.username,
            eventManager: this.eventManager.getStats(),
            stateManager: this.stateManager.getStats()
        };
    }
    
    /**
     * 清理资源
     */
    destroy() {
        this.disconnect();
        console.log('🧹 EventDrivenWebSocketManager 已销毁');
    }
}

// 为了兼容性，也可以替换原有的WebSocketManager
window.EventDrivenWebSocketManager = EventDrivenWebSocketManager;