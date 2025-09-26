/**
 * 全局事件管理器
 * 实现跨实例、跨标签页的事件通信系统
 * 采用发布-订阅模式，确保所有实例都能接收到事件
 */
class GlobalEventManager {
    constructor() {
        // 单例模式
        if (GlobalEventManager.instance) {
            return GlobalEventManager.instance;
        }
        GlobalEventManager.instance = this;
        
        // 事件监听器存储
        this.listeners = new Map(); // eventType -> Set<callback>
        
        // 事件历史记录（用于新实例同步）
        this.eventHistory = [];
        this.maxHistorySize = 100;
        
        // 跨标签页通信
        this.storageKey = 'globalEventManager';
        this.messageChannel = new BroadcastChannel('gameEvents');
        
        // 初始化跨标签页监听
        this.initCrossTabCommunication();
        
        console.log('🎯 GlobalEventManager 初始化完成');
    }
    
    /**
     * 初始化跨标签页通信
     */
    initCrossTabCommunication() {
        // 监听 BroadcastChannel
        this.messageChannel.addEventListener('message', (event) => {
            this.handleCrossTabEvent(event.data);
        });
        
        // 监听 localStorage 作为备用
        window.addEventListener('storage', (event) => {
            if (event.key === this.storageKey && event.newValue) {
                try {
                    const eventData = JSON.parse(event.newValue);
                    this.handleCrossTabEvent(eventData);
                } catch (error) {
                    console.error('解析跨标签页事件失败:', error);
                }
            }
        });
        
        // 监听 postMessage 作为同页面通信
        window.addEventListener('message', (event) => {
            if (event.data && event.data.source === 'GlobalEventManager') {
                this.handleCrossTabEvent(event.data);
            }
        });
    }
    
    /**
     * 处理跨标签页事件
     */
    handleCrossTabEvent(eventData) {
        if (!eventData || !eventData.type) return;
        
        // 避免重复处理自己发送的事件
        if (eventData.sourceId === this.getInstanceId()) return;
        
        console.log('📡 接收跨标签页事件:', eventData.type, eventData.data);
        
        // 触发本地监听器
        this.triggerLocalListeners(eventData.type, eventData.data, false);
    }
    
    /**
     * 获取实例ID
     */
    getInstanceId() {
        if (!this.instanceId) {
            this.instanceId = 'instance_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
        }
        return this.instanceId;
    }
    
    /**
     * 订阅事件
     */
    on(eventType, callback) {
        if (!this.listeners.has(eventType)) {
            this.listeners.set(eventType, new Set());
        }
        
        this.listeners.get(eventType).add(callback);
        
        console.log(`📝 订阅事件: ${eventType}, 当前监听器数量: ${this.listeners.get(eventType).size}`);
        
        // 返回取消订阅函数
        return () => this.off(eventType, callback);
    }
    
    /**
     * 取消订阅事件
     */
    off(eventType, callback) {
        if (this.listeners.has(eventType)) {
            this.listeners.get(eventType).delete(callback);
            
            // 如果没有监听器了，删除事件类型
            if (this.listeners.get(eventType).size === 0) {
                this.listeners.delete(eventType);
            }
        }
    }
    
    /**
     * 发布事件
     */
    emit(eventType, data, options = {}) {
        const {
            broadcast = true,  // 是否广播到其他实例
            persistent = false, // 是否持久化到历史记录
            priority = 'normal' // 事件优先级
        } = options;
        
        const eventData = {
            type: eventType,
            data: data,
            timestamp: Date.now(),
            sourceId: this.getInstanceId(),
            priority: priority
        };
        
        console.log(`🚀 发布事件: ${eventType}`, data);
        
        // 添加到历史记录
        if (persistent) {
            this.addToHistory(eventData);
        }
        
        // 触发本地监听器
        this.triggerLocalListeners(eventType, data, true);
        
        // 广播到其他实例
        if (broadcast) {
            this.broadcastEvent(eventData);
        }
    }
    
    /**
     * 触发本地监听器
     */
    triggerLocalListeners(eventType, data, isLocal) {
        if (this.listeners.has(eventType)) {
            const callbacks = Array.from(this.listeners.get(eventType));
            
            callbacks.forEach(callback => {
                try {
                    callback(data, { eventType, isLocal, timestamp: Date.now() });
                } catch (error) {
                    console.error(`事件回调执行失败 [${eventType}]:`, error);
                }
            });
        }
    }
    
    /**
     * 广播事件到其他实例
     */
    broadcastEvent(eventData) {
        try {
            // 方法1: BroadcastChannel (现代浏览器)
            this.messageChannel.postMessage(eventData);
            
            // 方法2: localStorage (兼容性更好)
            localStorage.setItem(this.storageKey, JSON.stringify(eventData));
            
            // 立即删除，确保每次都能触发 storage 事件
            setTimeout(() => {
                localStorage.removeItem(this.storageKey);
            }, 50);
            
            // 方法3: postMessage (同页面内的其他实例)
            window.postMessage({
                ...eventData,
                source: 'GlobalEventManager'
            }, '*');
            
        } catch (error) {
            console.error('广播事件失败:', error);
        }
    }
    
    /**
     * 添加到历史记录
     */
    addToHistory(eventData) {
        this.eventHistory.push(eventData);
        
        // 限制历史记录大小
        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory.shift();
        }
    }
    
    /**
     * 获取事件历史
     */
    getEventHistory(eventType = null, limit = 10) {
        let history = this.eventHistory;
        
        if (eventType) {
            history = history.filter(event => event.type === eventType);
        }
        
        return history.slice(-limit);
    }
    
    /**
     * 一次性事件监听
     */
    once(eventType, callback) {
        const wrappedCallback = (data, meta) => {
            callback(data, meta);
            this.off(eventType, wrappedCallback);
        };
        
        return this.on(eventType, wrappedCallback);
    }
    
    /**
     * 等待特定事件
     */
    waitFor(eventType, timeout = 5000) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.off(eventType, handler);
                reject(new Error(`等待事件 ${eventType} 超时`));
            }, timeout);
            
            const handler = (data, meta) => {
                clearTimeout(timer);
                resolve({ data, meta });
            };
            
            this.once(eventType, handler);
        });
    }
    
    /**
     * 批量发布事件
     */
    emitBatch(events) {
        events.forEach(({ type, data, options }) => {
            this.emit(type, data, options);
        });
    }
    
    /**
     * 获取统计信息
     */
    getStats() {
        const stats = {
            instanceId: this.getInstanceId(),
            totalListeners: 0,
            eventTypes: [],
            historySize: this.eventHistory.length
        };
        
        for (let [eventType, listeners] of this.listeners) {
            stats.totalListeners += listeners.size;
            stats.eventTypes.push({
                type: eventType,
                listenerCount: listeners.size
            });
        }
        
        return stats;
    }
    
    /**
     * 清理资源
     */
    destroy() {
        // 清理监听器
        this.listeners.clear();
        
        // 关闭 BroadcastChannel
        this.messageChannel.close();
        
        // 清理历史记录
        this.eventHistory = [];
        
        console.log('🧹 GlobalEventManager 已销毁');
    }
}

// 创建全局单例实例
window.GlobalEventManager = window.GlobalEventManager || new GlobalEventManager();

// 导出常用事件类型
GlobalEventManager.Events = {
    // 玩家相关事件
    PLAYER_JOIN: 'player:join',
    PLAYER_LEAVE: 'player:leave',
    PLAYER_UPDATE: 'player:update',
    
    // 房间相关事件
    ROOM_CREATE: 'room:create',
    ROOM_UPDATE: 'room:update',
    ROOM_DELETE: 'room:delete',
    
    // 游戏相关事件
    GAME_START: 'game:start',
    GAME_END: 'game:end',
    GAME_PAUSE: 'game:pause',
    
    // 系统事件
    SYSTEM_READY: 'system:ready',
    SYSTEM_ERROR: 'system:error'
};