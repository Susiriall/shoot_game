class WebSocketManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.playerId = null;
        this.roomId = null;
        this.players = new Map(); // 存储其他玩家信息（保持向后兼容）
        
        // 初始化回调函数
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
        
        // 模拟服务器URL（在实际部署时需要替换为真实的WebSocket服务器）
        this.serverUrl = 'ws://localhost:8080';
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        
        // 使用localStorage作为跨标签页的共享存储
        this.storageKey = 'multiplayerGameRooms';
        this.playerStorageKey = 'multiplayerCurrentPlayer';
        
        // 集成优化的玩家管理器（在callbacks初始化之后）
        this.playerManager = new PlayerManagerIntegration();
        this.playerManager.initialize(this);
        
        // 设置优化管理器的观察者
        this.setupPlayerManagerObservers();
        
        // 初始化全局房间系统（保持向后兼容）
        this.initializeGlobalRooms();
        
        // 设置优化管理器的观察者
        this.setupPlayerManagerObservers();
        
        // 监听localStorage变化以实现跨标签页通信
        window.addEventListener('storage', this.handleStorageChange.bind(this));
        
        // 监听postMessage事件
        window.addEventListener('message', this.handlePostMessage.bind(this));
        
        // 定期同步房间状态
        this.syncInterval = setInterval(() => {
            this.syncRoomState();
        }, 1000);
    }

    // 设置优化管理器的观察者
    setupPlayerManagerObservers() {
        if (this.playerManager && this.playerManager.addObserver) {
            // 玩家加入事件
            this.playerManager.addObserver('playerJoin', (data) => {
                console.log('优化管理器通知：玩家加入', data);
                if (this.callbacks.onPlayerJoin) {
                    this.callbacks.onPlayerJoin(data.player || data);
                }
            });
            
            // 玩家离开事件
            this.playerManager.addObserver('playerLeave', (data) => {
                console.log('优化管理器通知：玩家离开', data);
                if (this.callbacks.onPlayerLeave) {
                    this.callbacks.onPlayerLeave({ playerId: data.playerId || data.id });
                }
            });
            
            // 玩家更新事件
            this.playerManager.addObserver('playerUpdate', (data) => {
                if (this.callbacks.onPlayerUpdate) {
                    this.callbacks.onPlayerUpdate(data);
                }
            });
            
            // 房间更新事件
            this.playerManager.addObserver('roomUpdate', (data) => {
                if (this.callbacks.onRoomUpdate) {
                    this.callbacks.onRoomUpdate(data);
                }
            });
        }
    }

    // 初始化全局房间系统
    initializeGlobalRooms() {
        try {
            const savedRooms = localStorage.getItem(this.storageKey);
            if (savedRooms) {
                const roomsData = JSON.parse(savedRooms);
                this.globalRooms = new Map();
                roomsData.forEach(room => {
                    const roomObj = {
                        ...room,
                        players: new Map(room.players.map(p => [p.id, p]))
                    };
                    this.globalRooms.set(room.id, roomObj);
                });
            } else {
                this.globalRooms = new Map();
            }
        } catch (error) {
            console.error('Failed to load rooms from localStorage:', error);
            this.globalRooms = new Map();
        }
    }

    // 保存房间状态到localStorage
    saveRoomsToStorage() {
        try {
            const roomsArray = Array.from(this.globalRooms.values()).map(room => ({
                ...room,
                players: Array.from(room.players.values())
            }));
            localStorage.setItem(this.storageKey, JSON.stringify(roomsArray));
            
            // 触发storage事件通知其他标签页
            window.dispatchEvent(new StorageEvent('storage', {
                key: this.storageKey,
                newValue: JSON.stringify(roomsArray),
                storageArea: localStorage
            }));
        } catch (error) {
            console.error('Failed to save rooms to localStorage:', error);
        }
    }

    // 处理localStorage变化事件
    handleStorageChange(event) {
        if (event.key === this.storageKey && event.newValue) {
            try {
                const roomsData = JSON.parse(event.newValue);
                const oldRooms = new Map(this.globalRooms);
                
                // 更新房间数据
                this.globalRooms.clear();
                roomsData.forEach(room => {
                    const roomObj = {
                        ...room,
                        players: new Map(room.players.map(p => [p.id, p]))
                    };
                    this.globalRooms.set(room.id, roomObj);
                });
                
                // 检查当前玩家所在房间的变化
                if (this.roomId && this.globalRooms.has(this.roomId)) {
                    const currentRoom = this.globalRooms.get(this.roomId);
                    const oldRoom = oldRooms.get(this.roomId);
                    
                    if (oldRoom) {
                        // 检查新加入的玩家
                        for (let [playerId, player] of currentRoom.players) {
                            if (playerId !== this.playerId && !oldRoom.players.has(playerId)) {
                                console.log('检测到新玩家加入:', player);
                                if (this.callbacks.onPlayerJoin) {
                                    this.callbacks.onPlayerJoin(player);
                                }
                            }
                        }
                        
                        // 检查离开的玩家
                        for (let [playerId, player] of oldRoom.players) {
                            if (playerId !== this.playerId && !currentRoom.players.has(playerId)) {
                                console.log('检测到玩家离开:', player);
                                if (this.callbacks.onPlayerLeave) {
                                    this.callbacks.onPlayerLeave({ playerId: playerId });
                                }
                            }
                        }
                    }
                }
            } catch (error) {
                console.error('Failed to handle storage change:', error);
            }
        }
        
        // 处理玩家加入通知
        if (event.key === 'playerJoinNotification' && event.newValue) {
            try {
                const notification = JSON.parse(event.newValue);
                if (notification.type === 'PLAYER_JOIN_NOTIFICATION' && 
                    notification.roomId === this.roomId &&
                    notification.newPlayer.id !== this.playerId) {
                    
                    console.log('收到玩家加入通知:', notification.newPlayer);
                    if (this.callbacks.onPlayerJoin) {
                        this.callbacks.onPlayerJoin(notification.newPlayer);
                    }
                }
            } catch (error) {
                console.error('Failed to handle player join notification:', error);
            }
        }
    }

    // 处理postMessage事件
    handlePostMessage(event) {
        if (event.data && event.data.type === 'PLAYER_JOIN_NOTIFICATION') {
            const { roomId, newPlayer, fromPlayerId } = event.data;
            
            // 只处理同一房间且不是自己发送的消息
            if (roomId === this.roomId && 
                fromPlayerId !== this.playerId && 
                newPlayer.id !== this.playerId) {
                
                console.log('收到postMessage玩家加入通知:', newPlayer);
                if (this.callbacks.onPlayerJoin) {
                    this.callbacks.onPlayerJoin(newPlayer);
                }
            }
        }
    }

    // 同步房间状态
    syncRoomState() {
        if (this.roomId && this.playerId) {
            const room = this.globalRooms.get(this.roomId);
            if (room && room.players.has(this.playerId)) {
                // 更新当前玩家的最后活跃时间
                const player = room.players.get(this.playerId);
                player.lastActive = Date.now();
                this.saveRoomsToStorage();
            }
        }
        
        // 清理超时的玩家（超过30秒未活跃）
        const now = Date.now();
        let hasChanges = false;
        
        for (let [roomId, room] of this.globalRooms) {
            for (let [playerId, player] of room.players) {
                if (now - player.lastActive > 30000) { // 30秒超时
                    console.log(`清理超时玩家: ${player.username}`);
                    room.players.delete(playerId);
                    hasChanges = true;
                }
            }
            
            // 删除空房间
            if (room.players.size === 0) {
                this.globalRooms.delete(roomId);
                hasChanges = true;
            }
        }
        
        if (hasChanges) {
            this.saveRoomsToStorage();
        }
    }

    // 连接到WebSocket服务器
    connect(username, gameMode = 'pvp') {
        try {
            // 在没有真实服务器的情况下，我们使用模拟模式
            this.simulateConnection(username, gameMode);
            return true;
        } catch (error) {
            console.error('WebSocket connection failed:', error);
            if (this.callbacks.onError) {
                this.callbacks.onError('连接失败: ' + error.message);
            }
            return false;
        }
    }

    // 连接到多人游戏
    connectToMultiplayer(username, gameMode = 'multiplayer') {
        console.log(`🎮 WebSocketManager: 开始连接多人游戏`, { username, gameMode });
        
        // 生成玩家ID
        this.playerId = this.generatePlayerId();
        console.log(`👤 WebSocketManager: 生成玩家ID: ${this.playerId}`);
        
        // 查找或创建全局唯一房间
        let targetRoom = null;
        const globalRoomId = `global_${gameMode}_room`;
        console.log(`🏠 WebSocketManager: 查找房间: ${globalRoomId}`);
        
        // 首先尝试从现有房间中找到全局房间
        for (let [roomId, room] of this.globalRooms) {
            if (room.gameMode === gameMode) {
                targetRoom = room;
                this.roomId = roomId;
                console.log(`✅ WebSocketManager: 找到现有房间: ${roomId}, 当前玩家数: ${room.players.size}`);
                break;
            }
        }
        
        // 如果没有找到房间，创建全局唯一房间
        if (!targetRoom) {
            this.roomId = globalRoomId;
            targetRoom = {
                id: this.roomId,
                gameMode: gameMode,
                players: new Map(),
                maxPlayers: 8,
                createdAt: Date.now()
            };
            this.globalRooms.set(this.roomId, targetRoom);
            console.log(`🏗️ WebSocketManager: 创建新房间: ${this.roomId}`);
        }
        
        // 创建玩家对象
        const playerData = {
            id: this.playerId,
            username: username,
            position: { x: Math.random() * 10 - 5, y: 2, z: Math.random() * 10 - 5 },
            rotation: { x: 0, y: Math.random() * Math.PI * 2, z: 0 },
            health: 100,
            isActive: true,
            joinedAt: Date.now(),
            lastActive: Date.now()
        };
        
        console.log(`👤 WebSocketManager: 创建玩家数据`, playerData);
        
        // 将玩家添加到房间
        targetRoom.players.set(this.playerId, playerData);
        console.log(`➕ WebSocketManager: 玩家已添加到房间，房间玩家数: ${targetRoom.players.size}`);
        
        // 添加到优化管理器
        if (this.playerManager && this.playerManager.handlePlayerJoin) {
            try {
                // 先设置roomId，然后调用handlePlayerJoin
                this.playerManager.webSocketManager = this;
                const addedPlayer = this.playerManager.handlePlayerJoin(playerData);
                console.log('✅ WebSocketManager: 玩家已添加到优化管理器:', addedPlayer);
            } catch (error) {
                console.error('❌ WebSocketManager: 添加玩家到优化管理器失败:', error);
            }
        }
        
        // 添加到本地存储（保持向后兼容）
        this.players.set(this.playerId, playerData);
        
        // 保存到localStorage
        this.saveRoomsToStorage();
        console.log(`💾 WebSocketManager: 房间数据已保存到localStorage`);
        
        // 保存当前玩家信息
        localStorage.setItem(this.playerStorageKey, JSON.stringify({
            playerId: this.playerId,
            roomId: this.roomId,
            username: username
        }));
        
        this.isConnected = true;
        
        console.log(`✅ WebSocketManager: 成功连接到房间 ${this.roomId}，玩家ID: ${this.playerId}, 房间人数: ${targetRoom.players.size}`);
        console.log('📊 WebSocketManager: 当前房间玩家列表:', Array.from(targetRoom.players.values()).map(p => ({ id: p.id, username: p.username })));
        
        // 触发连接成功回调
        if (this.callbacks.onConnect) {
            const connectData = {
                playerId: this.playerId,
                roomId: this.roomId,
                username: username,
                roomPlayers: Array.from(targetRoom.players.values())
            };
            console.log(`📡 WebSocketManager: 触发onConnect回调`, connectData);
            this.callbacks.onConnect(connectData);
        }
        
        // 将房间内现有玩家信息发送给新玩家（除了自己）
        console.log(`👥 WebSocketManager: 通知新玩家现有玩家信息`);
        for (let [existingPlayerId, existingPlayer] of targetRoom.players) {
            if (existingPlayerId !== this.playerId) {
                console.log('📢 WebSocketManager: 通知新玩家现有玩家:', existingPlayer);
                if (this.callbacks.onPlayerJoin && existingPlayer) {
                    this.callbacks.onPlayerJoin(existingPlayer);
                }
            }
        }
        
        // 通知现有玩家有新玩家加入
        console.log(`📡 WebSocketManager: 通知现有玩家新用户加入`);
        this.notifyExistingPlayersOfNewJoin(playerData);
        
        // 广播房间更新
        this.broadcastRoomUpdate();
        
        // 验证玩家数据是否正确添加
        setTimeout(() => {
            const status = this.getConnectionStatus();
            console.log('🔍 WebSocketManager: 连接后状态验证:', status);
        }, 100);
        
        return true;
    }

    // 模拟WebSocket连接（用于演示）
    simulateConnection(username, gameMode) {
        this.isConnected = true;
        this.playerId = this.generatePlayerId();
        
        // 查找或创建全局唯一房间
        let targetRoom = null;
        const globalRoomId = `global_${gameMode}_room`;
        
        // 首先尝试从现有房间中找到全局房间
        for (let [roomId, room] of this.globalRooms) {
            if (room.gameMode === gameMode) {
                targetRoom = room;
                this.roomId = roomId;
                console.log(`找到现有房间: ${roomId}, 当前玩家数: ${room.players.size}`);
                break;
            }
        }
        
        // 如果没有找到房间，创建全局唯一房间
        if (!targetRoom) {
            this.roomId = globalRoomId;
            targetRoom = {
                id: this.roomId,
                gameMode: gameMode,
                players: new Map(),
                maxPlayers: 8,
                createdAt: Date.now()
            };
            this.globalRooms.set(this.roomId, targetRoom);
            console.log(`创建全局房间: ${this.roomId}`);
        }
        
        // 将当前玩家加入房间
        const playerInfo = {
            id: this.playerId,
            username: username,
            position: { x: Math.random() * 10 - 5, y: 2, z: Math.random() * 10 - 5 },
            rotation: { x: 0, y: Math.random() * Math.PI * 2, z: 0 },
            health: 100,
            joinedAt: Date.now(),
            lastActive: Date.now() // 添加最后活跃时间
        };
        
        targetRoom.players.set(this.playerId, playerInfo);
        
        // 使用优化管理器添加玩家
        if (this.playerManager && this.playerManager.addPlayer) {
            this.playerManager.addPlayer(playerInfo, this.roomId);
        }
        
        console.log(`模拟连接成功 - 玩家ID: ${this.playerId}, 房间ID: ${this.roomId}, 房间人数: ${targetRoom.players.size}`);
        console.log('当前房间玩家列表:', Array.from(targetRoom.players.values()));
        
        // 保存到localStorage
        this.saveRoomsToStorage();
        
        if (this.callbacks.onConnect) {
            this.callbacks.onConnect({
                playerId: this.playerId,
                roomId: this.roomId,
                username: username,
                roomPlayers: Array.from(targetRoom.players.values())
            });
        }
        
        // 将房间内现有玩家信息发送给新玩家（除了自己）
        for (let [existingPlayerId, existingPlayer] of targetRoom.players) {
            if (existingPlayerId !== this.playerId) {
                console.log('通知新玩家现有玩家:', existingPlayer);
                if (this.callbacks.onPlayerJoin) {
                    this.callbacks.onPlayerJoin(existingPlayer);
                }
            }
        }
    }

    // 真实WebSocket连接实现
    connectToRealServer(username, gameMode = 'pvp') {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            console.log('Already connected to server');
            return;
        }

        try {
            this.socket = new WebSocket(this.serverUrl);
            
            this.socket.onopen = () => {
                console.log('Connected to WebSocket server');
                this.isConnected = true;
                this.reconnectAttempts = 0;
                
                // 发送加入游戏请求
                this.send({
                    type: 'join_game',
                    username: username,
                    gameMode: gameMode
                });
            };

            this.socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleMessage(data);
                } catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            };

            this.socket.onclose = () => {
                console.log('WebSocket connection closed');
                this.isConnected = false;
                
                if (this.callbacks.onDisconnect) {
                    this.callbacks.onDisconnect();
                }
                
                // 尝试重连
                this.attemptReconnect(username, gameMode);
            };

            this.socket.onerror = (error) => {
                console.error('WebSocket error:', error);
                if (this.callbacks.onError) {
                    this.callbacks.onError('连接错误');
                }
            };

        } catch (error) {
            console.error('Failed to create WebSocket connection:', error);
            if (this.callbacks.onError) {
                this.callbacks.onError('无法连接到服务器');
            }
        }
    }

    // 处理WebSocket消息
    handleMessage(data) {
        switch (data.type) {
            case 'player_joined':
                this.handlePlayerJoin(data);
                break;
            case 'player_left':
                this.handlePlayerLeave(data);
                break;
            case 'player_update':
                this.handlePlayerUpdate(data);
                break;
            case 'player_shoot':
                this.handlePlayerShoot(data);
                break;
            case 'player_hit':
                this.handlePlayerHit(data);
                break;
            case 'game_start':
                this.handleGameStart(data);
                break;
            case 'game_end':
                this.handleGameEnd(data);
                break;
            case 'room_info':
                this.handleRoomInfo(data);
                break;
            default:
                console.log('Unknown message type:', data.type);
        }
    }

    // 发送消息到服务器
    send(data) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(data));
        } else {
            console.warn('WebSocket not connected, cannot send message');
        }
    }

    // 通知房间内其他玩家
    notifyRoomPlayers(eventType, data) {
        const room = this.globalRooms.get(this.roomId);
        if (!room) return;
        
        console.log(`通知房间 ${this.roomId} 内其他玩家:`, eventType, data);
        
        // 模拟向房间内其他玩家发送消息
        for (let [playerId, player] of room.players) {
            if (playerId !== this.playerId) {
                // 在真实环境中，这里会通过WebSocket发送消息
                // 现在我们通过全局事件系统模拟
                setTimeout(() => {
                    console.log(`发送事件给玩家 ${playerId}:`, eventType);
                    window.dispatchEvent(new CustomEvent('multiplayerEvent', {
                        detail: {
                            type: eventType,
                            data: data,
                            targetPlayerId: playerId,
                            fromPlayerId: this.playerId
                        }
                    }));
                }, 50); // 减少延迟
            }
        }
        
        // 同时发送广播事件（不指定targetPlayerId）
        setTimeout(() => {
            console.log(`广播房间事件:`, eventType);
            window.dispatchEvent(new CustomEvent('multiplayerEvent', {
                detail: {
                    type: 'roomUpdate',
                    data: {
                        roomId: this.roomId,
                        playerCount: room.players.size,
                        players: Array.from(room.players.values())
                    },
                    fromPlayerId: this.playerId
                }
            }));
        }, 100);
    }

    // 发送玩家位置更新
    sendPlayerUpdate(playerData) {
        const updateData = {
            type: 'player_update',
            playerId: this.playerId,
            position: playerData.position,
            rotation: playerData.rotation,
            health: playerData.health,
            timestamp: Date.now()
        };

        if (this.isConnected) {
            // 使用优化管理器批量更新
            if (this.playerManager && this.playerManager.batchUpdatePlayers) {
                this.playerManager.batchUpdatePlayers([{
                    playerId: this.playerId,
                    position: playerData.position,
                    rotation: playerData.rotation,
                    health: playerData.health
                }]);
            }
            
            // 更新全局房间中的玩家信息（保持向后兼容）
            const room = this.globalRooms.get(this.roomId);
            if (room && room.players.has(this.playerId)) {
                const player = room.players.get(this.playerId);
                Object.assign(player, {
                    position: playerData.position,
                    rotation: playerData.rotation,
                    health: playerData.health
                });
            }
            
            // 通知其他玩家
            this.notifyRoomPlayers('playerUpdate', updateData);
        }
    }

    // 发送射击事件
    sendPlayerShoot(shootData) {
        const shootEvent = {
            type: 'player_shoot',
            playerId: this.playerId,
            position: shootData.position,
            direction: shootData.direction,
            timestamp: Date.now()
        };

        if (this.isConnected) {
            this.send(shootEvent);
        }
    }

    // 发送玩家受击事件
    sendPlayerHit(hitData) {
        const hitEvent = {
            type: 'player_hit',
            shooterId: hitData.shooterId,
            targetId: hitData.targetId,
            damage: hitData.damage,
            timestamp: Date.now()
        };

        if (this.isConnected) {
            this.send(hitEvent);
        }
    }

    // 处理玩家加入
    handlePlayerJoin(data) {
        this.players.set(data.playerId, {
            id: data.playerId,
            username: data.username,
            position: data.position || { x: 0, y: 2, z: 0 },
            rotation: data.rotation || { x: 0, y: 0, z: 0 },
            health: data.health || 100
        });

        if (this.callbacks.onPlayerJoin) {
            this.callbacks.onPlayerJoin(data);
        }
    }

    // 处理玩家离开
    handlePlayerLeave(data) {
        this.players.delete(data.playerId);
        
        if (this.callbacks.onPlayerLeave) {
            this.callbacks.onPlayerLeave(data);
        }
    }

    // 处理玩家更新
    handlePlayerUpdate(data) {
        if (this.players.has(data.playerId)) {
            const player = this.players.get(data.playerId);
            Object.assign(player, data);
            
            if (this.callbacks.onPlayerUpdate) {
                this.callbacks.onPlayerUpdate(data);
            }
        }
    }

    // 处理玩家射击
    handlePlayerShoot(data) {
        if (this.callbacks.onPlayerShoot) {
            this.callbacks.onPlayerShoot(data);
        }
    }

    // 处理玩家受击
    handlePlayerHit(data) {
        if (this.callbacks.onPlayerHit) {
            this.callbacks.onPlayerHit(data);
        }
    }

    // 处理游戏开始
    handleGameStart(data) {
        if (this.callbacks.onGameStart) {
            this.callbacks.onGameStart(data);
        }
    }

    // 处理游戏结束
    handleGameEnd(data) {
        if (this.callbacks.onGameEnd) {
            this.callbacks.onGameEnd(data);
        }
    }

    // 处理房间信息
    handleRoomInfo(data) {
        this.roomId = data.roomId;
        this.playerId = data.playerId;
        
        if (this.callbacks.onConnect) {
            this.callbacks.onConnect(data);
        }
    }

    // 设置回调函数
    setCallback(eventName, callback) {
        if (this.callbacks.hasOwnProperty(eventName)) {
            this.callbacks[eventName] = callback;
        }
    }

    // 获取所有玩家
    getPlayers() {
        return Array.from(this.players.values());
    }

    // 获取特定玩家
    getPlayer(playerId) {
        return this.players.get(playerId);
    }

    // 断开连接
    disconnect() {
        if (this.socket) {
            this.socket.close();
        }
        
        // 从优化管理器中移除玩家
        if (this.playerManager && this.playerManager.removePlayer && this.playerId) {
            this.playerManager.removePlayer(this.playerId, this.roomId);
        }
        
        // 从localStorage中移除玩家（保持向后兼容）
        if (this.roomId && this.playerId) {
            const room = this.globalRooms.get(this.roomId);
            if (room) {
                room.players.delete(this.playerId);
                
                // 如果房间为空，删除房间
                if (room.players.size === 0) {
                    this.globalRooms.delete(this.roomId);
                    console.log(`房间 ${this.roomId} 已删除（无玩家）`);
                }
                
                // 保存到localStorage
                this.saveRoomsToStorage();
            }
        }
        
        // 清理定时器
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }
        
        // 移除事件监听器
        window.removeEventListener('storage', this.handleStorageChange.bind(this));
        
        // 销毁优化管理器
        if (this.playerManager) {
            this.playerManager.destroy();
        }
        
        this.isConnected = false;
        this.players.clear();
    }

    // 尝试重连
    attemptReconnect(username, gameMode) {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
            
            setTimeout(() => {
                this.connectToRealServer(username, gameMode);
            }, this.reconnectDelay * this.reconnectAttempts);
        } else {
            console.log('重连失败，已达到最大尝试次数');
            if (this.callbacks.onError) {
                this.callbacks.onError('无法连接到服务器，请检查网络连接');
            }
        }
    }

    // 生成玩家ID
    generatePlayerId() {
        return 'player_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    // 模拟玩家加入（用于演示）
    simulatePlayerJoin(username) {
        const playerId = this.generatePlayerId();
        this.handlePlayerJoin({
            playerId: playerId,
            username: username,
            position: { x: Math.random() * 10 - 5, y: 2, z: Math.random() * 10 - 5 },
            rotation: { x: 0, y: Math.random() * Math.PI * 2, z: 0 },
            health: 100
        });
    }

    // 通知现有玩家有新玩家加入
    notifyExistingPlayersOfNewJoin(newPlayerData) {
        console.log('通知现有玩家新用户加入:', newPlayerData);
        
        // 通过localStorage事件通知其他WebSocketManager实例
        const notificationData = {
            type: 'PLAYER_JOIN_NOTIFICATION',
            roomId: this.roomId,
            newPlayer: newPlayerData,
            timestamp: Date.now()
        };
        
        // 触发storage事件
        localStorage.setItem('playerJoinNotification', JSON.stringify(notificationData));
        
        // 立即删除，确保每次都能触发事件
        setTimeout(() => {
            localStorage.removeItem('playerJoinNotification');
        }, 100);
        
        // 使用postMessage作为备用通知机制
        window.postMessage({
            type: 'PLAYER_JOIN_NOTIFICATION',
            roomId: this.roomId,
            newPlayer: newPlayerData,
            fromPlayerId: this.playerId
        }, '*');
    }

    // 广播房间状态更新到所有窗口
    broadcastRoomUpdate() {
        const rooms = [];
        for (let [roomId, room] of this.globalRooms) {
            rooms.push({
                id: roomId,
                gameMode: room.gameMode,
                players: Array.from(room.players.values()),
                maxPlayers: room.maxPlayers,
                createdAt: room.createdAt
            });
        }
        
        // 向所有窗口广播房间更新
        window.postMessage({
            type: 'ROOM_UPDATE',
            rooms: rooms
        }, '*');
        
        console.log('广播房间状态更新:', rooms);
    }

    // 获取连接状态
    getConnectionStatus() {
        const room = this.globalRooms.get(this.roomId);
        
        // 优先从优化管理器获取玩家数据
        let roomPlayers = [];
        if (this.playerManager && this.playerManager.getRoomPlayers && this.roomId) {
            try {
                const playerData = this.playerManager.getRoomPlayers(this.roomId);
                roomPlayers = playerData || [];
                console.log('从优化管理器获取玩家数据:', roomPlayers);
            } catch (error) {
                console.warn('从优化管理器获取玩家数据失败:', error);
            }
        }
        
        // 如果优化管理器没有数据，回退到传统方式
        if (roomPlayers.length === 0 && room && room.players) {
            roomPlayers = Array.from(room.players.values());
            console.log('使用传统方式获取玩家数据:', roomPlayers);
        }
        
        return {
            isConnected: this.isConnected,
            playerId: this.playerId,
            roomId: this.roomId,
            playerCount: roomPlayers.length || (room ? room.players.size : 0),
            maxPlayers: room ? room.maxPlayers : 0,
            roomPlayers: roomPlayers
        };
    }

    // 获取所有房间信息（用于调试）
    getAllRooms() {
        const rooms = [];
        for (let [roomId, room] of this.globalRooms) {
            rooms.push({
                id: roomId,
                gameMode: room.gameMode,
                playerCount: room.players.size,
                maxPlayers: room.maxPlayers,
                players: Array.from(room.players.values()).map(p => ({
                    id: p.id,
                    username: p.username,
                    health: p.health
                }))
            });
        }
        return rooms;
    }
}