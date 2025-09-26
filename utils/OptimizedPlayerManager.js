/**
 * 优化的玩家信息管理系统
 * 采用业界最佳实践的内存访问模式
 */
class OptimizedPlayerManager {
    constructor() {
        // 核心数据存储 - 使用Map提供O(1)访问性能
        this.players = new Map(); // playerId -> PlayerData
        this.rooms = new Map();   // roomId -> RoomData
        this.playersByRoom = new Map(); // roomId -> Set<playerId>
        
        // 缓存层 - 减少重复计算
        this.cache = {
            roomPlayerLists: new Map(), // roomId -> Array<PlayerData>
            playerPositions: new Map(), // playerId -> Vector3
            lastUpdateTimes: new Map(), // playerId -> timestamp
            dirtyFlags: new Set(),      // 标记需要更新的数据
        };
        
        // 内存池 - 复用对象减少GC压力
        this.objectPools = {
            playerData: [],
            vector3: [],
            events: []
        };
        
        // 观察者模式 - 高效事件通知
        this.observers = {
            playerJoin: new Set(),
            playerLeave: new Set(),
            playerUpdate: new Set(),
            roomUpdate: new Set()
        };
        
        // 性能监控
        this.metrics = {
            cacheHits: 0,
            cacheMisses: 0,
            objectPoolHits: 0,
            objectPoolMisses: 0,
            updateCount: 0,
            lastCleanup: Date.now()
        };
        
        // 配置参数
        this.config = {
            maxCacheSize: 1000,
            cleanupInterval: 30000, // 30秒
            maxInactiveTime: 60000, // 1分钟
            batchUpdateSize: 50,
            compressionThreshold: 100
        };
        
        // 启动清理任务
        this.startCleanupTask();
        
        // 绑定方法以避免this丢失
        this.handleStorageChange = this.handleStorageChange.bind(this);
        this.cleanup = this.cleanup.bind(this);
        
        // 监听跨标签页通信
        window.addEventListener('storage', this.handleStorageChange);
    }

    /**
     * 从对象池获取对象，减少内存分配
     */
    getFromPool(type, initializer = null) {
        const pool = this.objectPools[type];
        if (pool && pool.length > 0) {
            this.metrics.objectPoolHits++;
            const obj = pool.pop();
            if (initializer) initializer(obj);
            return obj;
        }
        
        this.metrics.objectPoolMisses++;
        switch (type) {
            case 'playerData':
                return {
                    id: null,
                    username: null,
                    position: { x: 0, y: 0, z: 0 },
                    rotation: { x: 0, y: 0, z: 0 },
                    health: 100,
                    lastUpdate: 0,
                    roomId: null,
                    isActive: true,
                    metadata: {}
                };
            case 'vector3':
                return { x: 0, y: 0, z: 0 };
            case 'events':
                return { type: null, data: null, timestamp: 0 };
            default:
                return {};
        }
    }

    /**
     * 将对象返回到池中
     */
    returnToPool(type, obj) {
        const pool = this.objectPools[type];
        if (pool && pool.length < this.config.maxCacheSize) {
            // 重置对象状态
            if (type === 'playerData') {
                obj.id = null;
                obj.username = null;
                obj.position.x = obj.position.y = obj.position.z = 0;
                obj.rotation.x = obj.rotation.y = obj.rotation.z = 0;
                obj.health = 100;
                obj.lastUpdate = 0;
                obj.roomId = null;
                obj.isActive = true;
                obj.metadata = {};
            }
            pool.push(obj);
        }
    }

    /**
     * 添加玩家到房间
     */
    addPlayer(playerData, roomId) {
        const playerId = playerData.id;
        
        // 使用对象池创建玩家数据
        const player = this.getFromPool('playerData', (obj) => {
            Object.assign(obj, playerData);
            obj.roomId = roomId;
            obj.lastUpdate = Date.now();
            obj.isActive = true;
        });
        
        // 存储玩家数据
        this.players.set(playerId, player);
        
        // 更新房间玩家映射
        if (!this.playersByRoom.has(roomId)) {
            this.playersByRoom.set(roomId, new Set());
        }
        this.playersByRoom.get(roomId).add(playerId);
        
        // 确保房间存在
        if (!this.rooms.has(roomId)) {
            this.rooms.set(roomId, {
                id: roomId,
                maxPlayers: 8,
                gameMode: 'pvp',
                createdAt: Date.now(),
                lastUpdate: Date.now()
            });
        }
        
        // 标记缓存为脏
        this.markCacheDirty(roomId);
        
        // 通知观察者
        this.notifyObservers('playerJoin', { player, roomId });
        
        console.log(`玩家 ${player.username} 加入房间 ${roomId}`);
        return player;
    }

    /**
     * 移除玩家
     */
    removePlayer(playerId) {
        const player = this.players.get(playerId);
        if (!player) return false;
        
        const roomId = player.roomId;
        
        // 从房间中移除
        if (this.playersByRoom.has(roomId)) {
            this.playersByRoom.get(roomId).delete(playerId);
            
            // 如果房间为空，删除房间
            if (this.playersByRoom.get(roomId).size === 0) {
                this.playersByRoom.delete(roomId);
                this.rooms.delete(roomId);
            }
        }
        
        // 移除玩家数据
        this.players.delete(playerId);
        
        // 返回到对象池
        this.returnToPool('playerData', player);
        
        // 清理缓存
        this.cache.playerPositions.delete(playerId);
        this.cache.lastUpdateTimes.delete(playerId);
        this.markCacheDirty(roomId);
        
        // 通知观察者
        this.notifyObservers('playerLeave', { playerId, roomId });
        
        console.log(`玩家 ${playerId} 离开房间 ${roomId}`);
        return true;
    }

    /**
     * 批量更新玩家数据
     */
    batchUpdatePlayers(updates) {
        const updatedRooms = new Set();
        const now = Date.now();
        
        for (const update of updates) {
            const player = this.players.get(update.playerId);
            if (!player) continue;
            
            // 增量更新 - 只更新变化的字段
            let hasChanges = false;
            
            if (update.position && this.hasPositionChanged(player.position, update.position)) {
                Object.assign(player.position, update.position);
                this.cache.playerPositions.set(update.playerId, player.position);
                hasChanges = true;
            }
            
            if (update.rotation && this.hasRotationChanged(player.rotation, update.rotation)) {
                Object.assign(player.rotation, update.rotation);
                hasChanges = true;
            }
            
            if (update.health !== undefined && player.health !== update.health) {
                player.health = update.health;
                hasChanges = true;
            }
            
            if (hasChanges) {
                player.lastUpdate = now;
                this.cache.lastUpdateTimes.set(update.playerId, now);
                updatedRooms.add(player.roomId);
                this.metrics.updateCount++;
            }
        }
        
        // 批量标记缓存为脏
        for (const roomId of updatedRooms) {
            this.markCacheDirty(roomId);
        }
        
        // 批量通知观察者
        if (updatedRooms.size > 0) {
            this.notifyObservers('playerUpdate', { 
                updatedRooms: Array.from(updatedRooms),
                updateCount: updates.length 
            });
        }
    }

    /**
     * 获取房间内所有玩家（使用缓存）
     */
    getRoomPlayers(roomId) {
        // 检查缓存
        if (this.cache.roomPlayerLists.has(roomId) && !this.cache.dirtyFlags.has(roomId)) {
            this.metrics.cacheHits++;
            return this.cache.roomPlayerLists.get(roomId);
        }
        
        this.metrics.cacheMisses++;
        
        // 重建缓存
        const playerIds = this.playersByRoom.get(roomId);
        if (!playerIds) return [];
        
        const players = [];
        for (const playerId of playerIds) {
            const player = this.players.get(playerId);
            if (player && player.isActive) {
                players.push(player);
            }
        }
        
        // 缓存结果
        this.cache.roomPlayerLists.set(roomId, players);
        this.cache.dirtyFlags.delete(roomId);
        
        return players;
    }

    /**
     * 获取玩家位置（使用缓存）
     */
    getPlayerPosition(playerId) {
        if (this.cache.playerPositions.has(playerId)) {
            return this.cache.playerPositions.get(playerId);
        }
        
        const player = this.players.get(playerId);
        if (player) {
            this.cache.playerPositions.set(playerId, player.position);
            return player.position;
        }
        
        return null;
    }

    /**
     * 高效的空间查询 - 获取范围内的玩家
     */
    getPlayersInRange(centerPosition, range, excludePlayerId = null) {
        const result = [];
        const rangeSq = range * range; // 避免开方运算
        
        for (const [playerId, player] of this.players) {
            if (playerId === excludePlayerId || !player.isActive) continue;
            
            const pos = player.position;
            const distSq = (pos.x - centerPosition.x) ** 2 + 
                          (pos.y - centerPosition.y) ** 2 + 
                          (pos.z - centerPosition.z) ** 2;
            
            if (distSq <= rangeSq) {
                result.push(player);
            }
        }
        
        return result;
    }

    /**
     * 标记缓存为脏
     */
    markCacheDirty(roomId) {
        this.cache.dirtyFlags.add(roomId);
    }

    /**
     * 检查位置是否发生变化
     */
    hasPositionChanged(oldPos, newPos, threshold = 0.01) {
        return Math.abs(oldPos.x - newPos.x) > threshold ||
               Math.abs(oldPos.y - newPos.y) > threshold ||
               Math.abs(oldPos.z - newPos.z) > threshold;
    }

    /**
     * 检查旋转是否发生变化
     */
    hasRotationChanged(oldRot, newRot, threshold = 0.01) {
        return Math.abs(oldRot.x - newRot.x) > threshold ||
               Math.abs(oldRot.y - newRot.y) > threshold ||
               Math.abs(oldRot.z - newRot.z) > threshold;
    }

    /**
     * 添加观察者
     */
    addObserver(eventType, callback) {
        if (this.observers[eventType]) {
            this.observers[eventType].add(callback);
        }
    }

    /**
     * 移除观察者
     */
    removeObserver(eventType, callback) {
        if (this.observers[eventType]) {
            this.observers[eventType].delete(callback);
        }
    }

    /**
     * 通知观察者
     */
    notifyObservers(eventType, data) {
        const observers = this.observers[eventType];
        if (observers) {
            for (const callback of observers) {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`观察者回调错误 (${eventType}):`, error);
                }
            }
        }
    }

    /**
     * 处理跨标签页存储变化
     */
    handleStorageChange(event) {
        if (event.key === 'optimizedPlayerData' && event.newValue) {
            try {
                const data = JSON.parse(event.newValue);
                this.syncFromStorage(data);
            } catch (error) {
                console.error('同步存储数据失败:', error);
            }
        }
    }

    /**
     * 同步到localStorage
     */
    syncToStorage() {
        const data = {
            rooms: Array.from(this.rooms.entries()),
            players: Array.from(this.players.entries()),
            playersByRoom: Array.from(this.playersByRoom.entries()).map(([roomId, playerIds]) => [
                roomId, Array.from(playerIds)
            ]),
            timestamp: Date.now()
        };
        
        try {
            localStorage.setItem('optimizedPlayerData', JSON.stringify(data));
        } catch (error) {
            console.error('保存到localStorage失败:', error);
        }
    }

    /**
     * 从localStorage同步
     */
    syncFromStorage(data) {
        // 合并数据而不是完全替换
        for (const [roomId, roomData] of data.rooms) {
            if (!this.rooms.has(roomId) || this.rooms.get(roomId).lastUpdate < roomData.lastUpdate) {
                this.rooms.set(roomId, roomData);
            }
        }
        
        for (const [playerId, playerData] of data.players) {
            if (!this.players.has(playerId) || this.players.get(playerId).lastUpdate < playerData.lastUpdate) {
                this.players.set(playerId, playerData);
            }
        }
        
        for (const [roomId, playerIds] of data.playersByRoom) {
            this.playersByRoom.set(roomId, new Set(playerIds));
        }
        
        // 清理缓存
        this.cache.roomPlayerLists.clear();
        this.cache.dirtyFlags.clear();
    }

    /**
     * 启动清理任务
     */
    startCleanupTask() {
        setInterval(() => this.cleanup(), this.config.cleanupInterval);
    }

    /**
     * 清理过期数据和缓存
     */
    cleanup() {
        const now = Date.now();
        const maxInactiveTime = this.config.maxInactiveTime;
        
        // 清理非活跃玩家
        const inactivePlayers = [];
        for (const [playerId, player] of this.players) {
            if (now - player.lastUpdate > maxInactiveTime) {
                inactivePlayers.push(playerId);
            }
        }
        
        for (const playerId of inactivePlayers) {
            this.removePlayer(playerId);
        }
        
        // 清理过大的缓存
        if (this.cache.roomPlayerLists.size > this.config.maxCacheSize) {
            this.cache.roomPlayerLists.clear();
        }
        
        if (this.cache.playerPositions.size > this.config.maxCacheSize) {
            this.cache.playerPositions.clear();
        }
        
        // 限制对象池大小
        for (const [type, pool] of Object.entries(this.objectPools)) {
            if (pool.length > this.config.maxCacheSize) {
                pool.splice(this.config.maxCacheSize);
            }
        }
        
        this.metrics.lastCleanup = now;
        console.log(`清理完成 - 移除 ${inactivePlayers.length} 个非活跃玩家`);
    }

    /**
     * 获取性能指标
     */
    getMetrics() {
        const cacheHitRate = this.metrics.cacheHits / (this.metrics.cacheHits + this.metrics.cacheMisses) || 0;
        const poolHitRate = this.metrics.objectPoolHits / (this.metrics.objectPoolHits + this.metrics.objectPoolMisses) || 0;
        
        return {
            ...this.metrics,
            cacheHitRate: (cacheHitRate * 100).toFixed(2) + '%',
            poolHitRate: (poolHitRate * 100).toFixed(2) + '%',
            totalPlayers: this.players.size,
            totalRooms: this.rooms.size,
            cacheSize: this.cache.roomPlayerLists.size + this.cache.playerPositions.size,
            poolSizes: Object.fromEntries(
                Object.entries(this.objectPools).map(([type, pool]) => [type, pool.length])
            )
        };
    }

    /**
     * 销毁管理器
     */
    destroy() {
        // 清理所有数据
        this.players.clear();
        this.rooms.clear();
        this.playersByRoom.clear();
        
        // 清理缓存
        for (const cache of Object.values(this.cache)) {
            if (cache instanceof Map) cache.clear();
            if (cache instanceof Set) cache.clear();
        }
        
        // 清理对象池
        for (const pool of Object.values(this.objectPools)) {
            pool.length = 0;
        }
        
        // 清理观察者
        for (const observers of Object.values(this.observers)) {
            observers.clear();
        }
        
        // 移除事件监听器
        window.removeEventListener('storage', this.handleStorageChange);
        
        console.log('OptimizedPlayerManager 已销毁');
    }
}