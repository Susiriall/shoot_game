/**
 * 玩家管理系统集成层
 * 提供简化的API来使用优化的玩家管理系统
 */
class PlayerManagerIntegration {
    constructor() {
        this.optimizedManager = new OptimizedPlayerManager();
        this.webSocketManager = null;
        this.isInitialized = false;
        
        // 性能监控
        this.performanceMonitor = {
            startTime: Date.now(),
            operationCounts: {
                playerAdded: 0,
                playerRemoved: 0,
                playerUpdated: 0,
                cacheHits: 0,
                cacheMisses: 0
            }
        };
        
        // 自动性能报告
        setInterval(() => {
            this.logPerformanceMetrics();
        }, 30000); // 每30秒报告一次
    }

    /**
     * 初始化集成系统
     */
    initialize(webSocketManager) {
        if (this.isInitialized) {
            console.warn('PlayerManagerIntegration 已经初始化');
            return;
        }
        
        this.webSocketManager = webSocketManager;
        
        // 设置事件监听
        this.setupEventListeners();
        
        this.isInitialized = true;
        console.log('PlayerManagerIntegration 初始化完成');
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        if (!this.webSocketManager) return;
        
        // 监听WebSocket事件并转发到优化管理器
        this.webSocketManager.setCallback('onPlayerJoin', (playerData) => {
            this.handlePlayerJoin(playerData);
        });
        
        this.webSocketManager.setCallback('onPlayerLeave', (data) => {
            this.handlePlayerLeave(data.playerId);
        });
        
        this.webSocketManager.setCallback('onPlayerUpdate', (data) => {
            this.handlePlayerUpdate(data);
        });
        
        // 设置优化管理器的观察者
        this.optimizedManager.addObserver('playerJoin', (data) => {
            console.log('集成层：玩家加入事件', data.player.username);
            this.performanceMonitor.operationCounts.playerAdded++;
        });
        
        this.optimizedManager.addObserver('playerLeave', (data) => {
            console.log('集成层：玩家离开事件', data.playerId);
            this.performanceMonitor.operationCounts.playerRemoved++;
        });
        
        this.optimizedManager.addObserver('playerUpdate', (data) => {
            this.performanceMonitor.operationCounts.playerUpdated++;
        });
    }

    /**
     * 处理玩家加入
     */
    handlePlayerJoin(playerData) {
        if (!this.webSocketManager || !this.webSocketManager.roomId) {
            console.warn('无法处理玩家加入：WebSocket管理器未准备好');
            return;
        }
        
        try {
            const player = this.optimizedManager.addPlayer(playerData, this.webSocketManager.roomId);
            console.log(`玩家 ${player.username} 成功加入房间 ${this.webSocketManager.roomId}`);
            return player;
        } catch (error) {
            console.error('处理玩家加入失败:', error);
        }
    }

    /**
     * 处理玩家离开
     */
    handlePlayerLeave(playerId) {
        try {
            const success = this.optimizedManager.removePlayer(playerId);
            if (success) {
                console.log(`玩家 ${playerId} 成功离开房间`);
            }
            return success;
        } catch (error) {
            console.error('处理玩家离开失败:', error);
            return false;
        }
    }

    /**
     * 处理玩家更新
     */
    handlePlayerUpdate(updateData) {
        try {
            // 转换为批量更新格式
            const updates = Array.isArray(updateData) ? updateData : [updateData];
            this.optimizedManager.batchUpdatePlayers(updates);
        } catch (error) {
            console.error('处理玩家更新失败:', error);
        }
    }

    /**
     * 获取房间内所有玩家
     */
    getRoomPlayers(roomId = null) {
        const targetRoomId = roomId || (this.webSocketManager ? this.webSocketManager.roomId : null);
        if (!targetRoomId) {
            console.warn('无法获取房间玩家：房间ID未指定');
            return [];
        }
        
        try {
            const players = this.optimizedManager.getRoomPlayers(targetRoomId);
            this.performanceMonitor.operationCounts.cacheHits++;
            return players;
        } catch (error) {
            console.error('获取房间玩家失败:', error);
            this.performanceMonitor.operationCounts.cacheMisses++;
            return [];
        }
    }

    /**
     * 获取指定范围内的玩家
     */
    getPlayersInRange(position, range, excludePlayerId = null) {
        try {
            return this.optimizedManager.getPlayersInRange(position, range, excludePlayerId);
        } catch (error) {
            console.error('获取范围内玩家失败:', error);
            return [];
        }
    }

    /**
     * 获取玩家位置
     */
    getPlayerPosition(playerId) {
        try {
            return this.optimizedManager.getPlayerPosition(playerId);
        } catch (error) {
            console.error('获取玩家位置失败:', error);
            return null;
        }
    }

    /**
     * 批量更新玩家数据
     */
    batchUpdatePlayers(updates) {
        try {
            this.optimizedManager.batchUpdatePlayers(updates);
            console.log(`批量更新 ${updates.length} 个玩家的数据`);
        } catch (error) {
            console.error('批量更新玩家失败:', error);
        }
    }

    /**
     * 添加事件观察者
     */
    addObserver(eventType, callback) {
        this.optimizedManager.addObserver(eventType, callback);
    }

    /**
     * 移除事件观察者
     */
    removeObserver(eventType, callback) {
        this.optimizedManager.removeObserver(eventType, callback);
    }

    /**
     * 获取性能指标
     */
    getPerformanceMetrics() {
        const optimizedMetrics = this.optimizedManager.getMetrics();
        const uptime = Date.now() - this.performanceMonitor.startTime;
        
        return {
            uptime: Math.floor(uptime / 1000) + '秒',
            operationCounts: this.performanceMonitor.operationCounts,
            optimizedManagerMetrics: optimizedMetrics,
            averageOperationsPerSecond: {
                playerAdded: (this.performanceMonitor.operationCounts.playerAdded / (uptime / 1000)).toFixed(2),
                playerRemoved: (this.performanceMonitor.operationCounts.playerRemoved / (uptime / 1000)).toFixed(2),
                playerUpdated: (this.performanceMonitor.operationCounts.playerUpdated / (uptime / 1000)).toFixed(2)
            }
        };
    }

    /**
     * 记录性能指标
     */
    logPerformanceMetrics() {
        const metrics = this.getPerformanceMetrics();
        console.group('🚀 玩家管理系统性能报告');
        console.log('运行时间:', metrics.uptime);
        console.log('操作统计:', metrics.operationCounts);
        console.log('平均操作频率:', metrics.averageOperationsPerSecond);
        console.log('优化管理器指标:', metrics.optimizedManagerMetrics);
        console.groupEnd();
    }

    /**
     * 获取房间统计信息
     */
    getRoomStats(roomId = null) {
        const targetRoomId = roomId || (this.webSocketManager ? this.webSocketManager.roomId : null);
        if (!targetRoomId) return null;
        
        const players = this.getRoomPlayers(targetRoomId);
        const activePlayers = players.filter(p => p.isActive && p.health > 0);
        
        return {
            roomId: targetRoomId,
            totalPlayers: players.length,
            activePlayers: activePlayers.length,
            averageHealth: activePlayers.length > 0 ? 
                activePlayers.reduce((sum, p) => sum + p.health, 0) / activePlayers.length : 0,
            playerList: players.map(p => ({
                id: p.id,
                username: p.username,
                health: p.health,
                isActive: p.isActive,
                lastUpdate: new Date(p.lastUpdate).toLocaleTimeString()
            }))
        };
    }

    /**
     * 导出房间数据（用于调试）
     */
    exportRoomData(roomId = null) {
        const stats = this.getRoomStats(roomId);
        const metrics = this.getPerformanceMetrics();
        
        return {
            timestamp: new Date().toISOString(),
            roomStats: stats,
            performanceMetrics: metrics,
            systemInfo: {
                isInitialized: this.isInitialized,
                hasWebSocketManager: !!this.webSocketManager,
                optimizedManagerActive: !!this.optimizedManager
            }
        };
    }

    /**
     * 重置性能计数器
     */
    resetPerformanceCounters() {
        this.performanceMonitor.startTime = Date.now();
        this.performanceMonitor.operationCounts = {
            playerAdded: 0,
            playerRemoved: 0,
            playerUpdated: 0,
            cacheHits: 0,
            cacheMisses: 0
        };
        console.log('性能计数器已重置');
    }

    /**
     * 销毁集成系统
     */
    destroy() {
        if (this.optimizedManager) {
            this.optimizedManager.destroy();
        }
        
        this.webSocketManager = null;
        this.isInitialized = false;
        
        console.log('PlayerManagerIntegration 已销毁');
    }
}

// 全局实例（单例模式）
window.PlayerManagerIntegration = window.PlayerManagerIntegration || new PlayerManagerIntegration();