/**
 * 统一状态管理器
 * 采用事件驱动架构，管理所有房间和玩家状态
 * 确保所有实例的状态同步和一致性
 */
class UnifiedStateManager {
    constructor() {
        // 单例模式
        if (UnifiedStateManager.instance) {
            return UnifiedStateManager.instance;
        }
        UnifiedStateManager.instance = this;
        
        // 状态存储
        this.state = {
            rooms: new Map(),           // roomId -> RoomState
            players: new Map(),         // playerId -> PlayerState
            globalSettings: {},         // 全局设置
            metadata: {
                lastUpdate: Date.now(),
                version: '1.0.0'
            }
        };
        
        // 事件管理器
        this.eventManager = window.GlobalEventManager;
        
        // 状态变更监听器
        this.stateListeners = new Map(); // stateKey -> Set<callback>
        
        // 持久化配置
        this.persistenceConfig = {
            enabled: true,
            storageKey: 'unifiedGameState',
            autoSave: true,
            saveInterval: 2000 // 2秒自动保存
        };
        
        // 初始化
        this.init();
        
        console.log('🏗️ UnifiedStateManager 初始化完成');
    }
    
    /**
     * 初始化状态管理器
     */
    init() {
        // 从持久化存储加载状态
        this.loadFromStorage();
        
        // 设置事件监听
        this.setupEventListeners();
        
        // 启动自动保存
        if (this.persistenceConfig.autoSave) {
            this.startAutoSave();
        }
        
        // 发布系统就绪事件
        this.eventManager.emit(GlobalEventManager.Events.SYSTEM_READY, {
            manager: 'UnifiedStateManager',
            instanceId: this.getInstanceId()
        });
    }
    
    /**
     * 设置事件监听
     */
    setupEventListeners() {
        // 监听玩家事件
        this.eventManager.on(GlobalEventManager.Events.PLAYER_JOIN, (data) => {
            this.handlePlayerJoin(data);
        });
        
        this.eventManager.on(GlobalEventManager.Events.PLAYER_LEAVE, (data) => {
            this.handlePlayerLeave(data);
        });
        
        this.eventManager.on(GlobalEventManager.Events.PLAYER_UPDATE, (data) => {
            this.handlePlayerUpdate(data);
        });
        
        // 监听房间事件
        this.eventManager.on(GlobalEventManager.Events.ROOM_CREATE, (data) => {
            this.handleRoomCreate(data);
        });
        
        this.eventManager.on(GlobalEventManager.Events.ROOM_UPDATE, (data) => {
            this.handleRoomUpdate(data);
        });
        
        this.eventManager.on(GlobalEventManager.Events.ROOM_DELETE, (data) => {
            this.handleRoomDelete(data);
        });
    }
    
    /**
     * 获取实例ID
     */
    getInstanceId() {
        if (!this.instanceId) {
            this.instanceId = 'state_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
        }
        return this.instanceId;
    }
    
    // ==================== 房间管理 ====================
    
    /**
     * 创建房间
     */
    createRoom(roomData) {
        const roomId = roomData.id || this.generateRoomId(roomData.gameMode);
        
        const room = {
            id: roomId,
            gameMode: roomData.gameMode || 'multiplayer',
            maxPlayers: roomData.maxPlayers || 8,
            players: new Map(),
            settings: roomData.settings || {},
            createdAt: Date.now(),
            lastUpdate: Date.now(),
            isActive: true
        };
        
        this.state.rooms.set(roomId, room);
        this.updateMetadata();
        
        // 发布房间创建事件
        this.eventManager.emit(GlobalEventManager.Events.ROOM_CREATE, {
            room: this.serializeRoom(room),
            source: this.getInstanceId()
        }, { broadcast: true, persistent: true });
        
        // 触发状态监听器
        this.notifyStateChange('rooms', roomId, room);
        
        console.log(`🏠 房间创建: ${roomId}`);
        return room;
    }
    
    /**
     * 获取房间
     */
    getRoom(roomId) {
        return this.state.rooms.get(roomId);
    }
    
    /**
     * 获取所有房间
     */
    getAllRooms() {
        return Array.from(this.state.rooms.values());
    }
    
    /**
     * 查找或创建全局房间
     */
    findOrCreateGlobalRoom(gameMode = 'multiplayer') {
        const globalRoomId = `global_${gameMode}_room`;
        
        // 先查找现有房间
        for (let [roomId, room] of this.state.rooms) {
            if (room.gameMode === gameMode && room.isActive) {
                return room;
            }
        }
        
        // 创建新的全局房间
        return this.createRoom({
            id: globalRoomId,
            gameMode: gameMode,
            maxPlayers: 8
        });
    }
    
    /**
     * 处理房间创建事件
     */
    handleRoomCreate(data) {
        if (data.source === this.getInstanceId()) return; // 忽略自己发送的事件
        
        const room = this.deserializeRoom(data.room);
        this.state.rooms.set(room.id, room);
        this.updateMetadata();
        
        this.notifyStateChange('rooms', room.id, room);
        console.log(`📡 接收房间创建: ${room.id}`);
    }
    
    /**
     * 处理房间更新事件
     */
    handleRoomUpdate(data) {
        if (data.source === this.getInstanceId()) return;
        
        const room = this.deserializeRoom(data.room);
        this.state.rooms.set(room.id, room);
        this.updateMetadata();
        
        this.notifyStateChange('rooms', room.id, room);
        console.log(`📡 接收房间更新: ${room.id}`);
    }
    
    /**
     * 处理房间删除事件
     */
    handleRoomDelete(data) {
        if (data.source === this.getInstanceId()) return;
        
        this.state.rooms.delete(data.roomId);
        this.updateMetadata();
        
        this.notifyStateChange('rooms', data.roomId, null);
        console.log(`📡 接收房间删除: ${data.roomId}`);
    }
    
    // ==================== 玩家管理 ====================
    
    /**
     * 添加玩家到房间
     */
    addPlayerToRoom(playerData, roomId) {
        const room = this.getRoom(roomId);
        if (!room) {
            console.error(`房间不存在: ${roomId}`);
            return null;
        }
        
        const player = {
            id: playerData.id,
            username: playerData.username,
            roomId: roomId,
            position: playerData.position || { x: 0, y: 2, z: 0 },
            rotation: playerData.rotation || { x: 0, y: 0, z: 0 },
            health: playerData.health || 100,
            isActive: true,
            joinedAt: Date.now(),
            lastUpdate: Date.now()
        };
        
        // 添加到房间
        room.players.set(player.id, player);
        room.lastUpdate = Date.now();
        
        // 添加到全局玩家列表
        this.state.players.set(player.id, player);
        this.updateMetadata();
        
        // 发布玩家加入事件
        this.eventManager.emit(GlobalEventManager.Events.PLAYER_JOIN, {
            player: this.serializePlayer(player),
            roomId: roomId,
            source: this.getInstanceId()
        }, { broadcast: true, persistent: true });
        
        // 触发状态监听器
        this.notifyStateChange('players', player.id, player);
        this.notifyStateChange('rooms', roomId, room);
        
        console.log(`👤 玩家加入房间: ${player.username} -> ${roomId}`);
        return player;
    }
    
    /**
     * 从房间移除玩家
     */
    removePlayerFromRoom(playerId, roomId) {
        const room = this.getRoom(roomId);
        const player = this.state.players.get(playerId);
        
        if (room && player) {
            room.players.delete(playerId);
            room.lastUpdate = Date.now();
            
            this.state.players.delete(playerId);
            this.updateMetadata();
            
            // 发布玩家离开事件
            this.eventManager.emit(GlobalEventManager.Events.PLAYER_LEAVE, {
                playerId: playerId,
                roomId: roomId,
                source: this.getInstanceId()
            }, { broadcast: true, persistent: true });
            
            // 触发状态监听器
            this.notifyStateChange('players', playerId, null);
            this.notifyStateChange('rooms', roomId, room);
            
            console.log(`👋 玩家离开房间: ${playerId} <- ${roomId}`);
            
            // 如果房间为空，考虑删除房间
            if (room.players.size === 0 && !room.id.startsWith('global_')) {
                this.deleteRoom(roomId);
            }
        }
    }
    
    /**
     * 更新玩家状态
     */
    updatePlayer(playerId, updateData) {
        const player = this.state.players.get(playerId);
        if (!player) return null;
        
        // 更新玩家数据
        Object.assign(player, updateData, { lastUpdate: Date.now() });
        
        // 同步更新房间中的玩家数据
        const room = this.getRoom(player.roomId);
        if (room && room.players.has(playerId)) {
            room.players.set(playerId, player);
            room.lastUpdate = Date.now();
        }
        
        this.updateMetadata();
        
        // 发布玩家更新事件
        this.eventManager.emit(GlobalEventManager.Events.PLAYER_UPDATE, {
            player: this.serializePlayer(player),
            updateData: updateData,
            source: this.getInstanceId()
        }, { broadcast: true });
        
        // 触发状态监听器
        this.notifyStateChange('players', playerId, player);
        if (room) {
            this.notifyStateChange('rooms', player.roomId, room);
        }
        
        return player;
    }
    
    /**
     * 获取房间内的所有玩家
     */
    getRoomPlayers(roomId) {
        const room = this.getRoom(roomId);
        return room ? Array.from(room.players.values()) : [];
    }
    
    /**
     * 处理玩家加入事件
     */
    handlePlayerJoin(data) {
        if (data.source === this.getInstanceId()) return;
        
        const player = this.deserializePlayer(data.player);
        const room = this.getRoom(data.roomId);
        
        if (room) {
            room.players.set(player.id, player);
            room.lastUpdate = Date.now();
        }
        
        this.state.players.set(player.id, player);
        this.updateMetadata();
        
        this.notifyStateChange('players', player.id, player);
        if (room) {
            this.notifyStateChange('rooms', data.roomId, room);
        }
        
        console.log(`📡 接收玩家加入: ${player.username} -> ${data.roomId}`);
    }
    
    /**
     * 处理玩家离开事件
     */
    handlePlayerLeave(data) {
        if (data.source === this.getInstanceId()) return;
        
        const room = this.getRoom(data.roomId);
        if (room) {
            room.players.delete(data.playerId);
            room.lastUpdate = Date.now();
        }
        
        this.state.players.delete(data.playerId);
        this.updateMetadata();
        
        this.notifyStateChange('players', data.playerId, null);
        if (room) {
            this.notifyStateChange('rooms', data.roomId, room);
        }
        
        console.log(`📡 接收玩家离开: ${data.playerId} <- ${data.roomId}`);
    }
    
    /**
     * 处理玩家更新事件
     */
    handlePlayerUpdate(data) {
        if (data.source === this.getInstanceId()) return;
        
        const player = this.deserializePlayer(data.player);
        const room = this.getRoom(player.roomId);
        
        if (room && room.players.has(player.id)) {
            room.players.set(player.id, player);
            room.lastUpdate = Date.now();
        }
        
        this.state.players.set(player.id, player);
        this.updateMetadata();
        
        this.notifyStateChange('players', player.id, player);
        if (room) {
            this.notifyStateChange('rooms', player.roomId, room);
        }
    }
    
    // ==================== 状态监听 ====================
    
    /**
     * 监听状态变化
     */
    onStateChange(stateKey, callback) {
        if (!this.stateListeners.has(stateKey)) {
            this.stateListeners.set(stateKey, new Set());
        }
        
        this.stateListeners.get(stateKey).add(callback);
        
        // 返回取消监听函数
        return () => {
            if (this.stateListeners.has(stateKey)) {
                this.stateListeners.get(stateKey).delete(callback);
            }
        };
    }
    
    /**
     * 通知状态变化
     */
    notifyStateChange(stateKey, itemId, newValue) {
        if (this.stateListeners.has(stateKey)) {
            const callbacks = Array.from(this.stateListeners.get(stateKey));
            
            callbacks.forEach(callback => {
                try {
                    callback({
                        stateKey,
                        itemId,
                        newValue,
                        timestamp: Date.now()
                    });
                } catch (error) {
                    console.error(`状态监听器执行失败 [${stateKey}]:`, error);
                }
            });
        }
    }
    
    // ==================== 工具方法 ====================
    
    /**
     * 生成房间ID
     */
    generateRoomId(gameMode) {
        return `room_${gameMode}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    }
    
    /**
     * 序列化房间数据
     */
    serializeRoom(room) {
        return {
            ...room,
            players: Array.from(room.players.entries())
        };
    }
    
    /**
     * 反序列化房间数据
     */
    deserializeRoom(roomData) {
        return {
            ...roomData,
            players: new Map(roomData.players)
        };
    }
    
    /**
     * 序列化玩家数据
     */
    serializePlayer(player) {
        return { ...player };
    }
    
    /**
     * 反序列化玩家数据
     */
    deserializePlayer(playerData) {
        return { ...playerData };
    }
    
    /**
     * 更新元数据
     */
    updateMetadata() {
        this.state.metadata.lastUpdate = Date.now();
    }
    
    // ==================== 持久化 ====================
    
    /**
     * 保存到存储
     */
    saveToStorage() {
        if (!this.persistenceConfig.enabled) return;
        
        try {
            const serializedState = {
                rooms: Array.from(this.state.rooms.entries()).map(([id, room]) => [id, this.serializeRoom(room)]),
                players: Array.from(this.state.players.entries()),
                globalSettings: this.state.globalSettings,
                metadata: this.state.metadata
            };
            
            localStorage.setItem(this.persistenceConfig.storageKey, JSON.stringify(serializedState));
            console.log('💾 状态已保存到存储');
        } catch (error) {
            console.error('保存状态失败:', error);
        }
    }
    
    /**
     * 从存储加载
     */
    loadFromStorage() {
        if (!this.persistenceConfig.enabled) return;
        
        try {
            const savedState = localStorage.getItem(this.persistenceConfig.storageKey);
            if (savedState) {
                const parsedState = JSON.parse(savedState);
                
                // 恢复房间数据
                this.state.rooms = new Map(parsedState.rooms.map(([id, room]) => [id, this.deserializeRoom(room)]));
                
                // 恢复玩家数据
                this.state.players = new Map(parsedState.players);
                
                // 恢复全局设置
                this.state.globalSettings = parsedState.globalSettings || {};
                
                // 恢复元数据
                this.state.metadata = parsedState.metadata || { lastUpdate: Date.now(), version: '1.0.0' };
                
                console.log('📂 状态已从存储加载');
            }
        } catch (error) {
            console.error('加载状态失败:', error);
        }
    }
    
    /**
     * 启动自动保存
     */
    startAutoSave() {
        this.autoSaveInterval = setInterval(() => {
            this.saveToStorage();
        }, this.persistenceConfig.saveInterval);
    }
    
    /**
     * 停止自动保存
     */
    stopAutoSave() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
    }
    
    /**
     * 获取状态统计
     */
    getStats() {
        return {
            instanceId: this.getInstanceId(),
            rooms: this.state.rooms.size,
            players: this.state.players.size,
            stateListeners: this.stateListeners.size,
            lastUpdate: this.state.metadata.lastUpdate
        };
    }
    
    /**
     * 清理资源
     */
    destroy() {
        this.stopAutoSave();
        this.saveToStorage();
        
        this.stateListeners.clear();
        this.state.rooms.clear();
        this.state.players.clear();
        
        console.log('🧹 UnifiedStateManager 已销毁');
    }
}

// 创建全局单例实例
window.UnifiedStateManager = window.UnifiedStateManager || new UnifiedStateManager();