function MultiplayerLobby({ webSocketManager, onStartGame, onBack, currentUser }) {
    const [roomInfo, setRoomInfo] = React.useState(null);
    const [players, setPlayers] = React.useState([]);
    const [isReady, setIsReady] = React.useState(false);

    React.useEffect(() => {
        console.log('🔄 MultiplayerLobby: 组件初始化');
        console.log('📊 MultiplayerLobby: webSocketManager状态', webSocketManager);
        
        // 设置body类名以控制鼠标样式
        document.body.className = 'multiplayer-lobby';
        
        if (webSocketManager) {
            console.log('🔗 MultiplayerLobby: WebSocketManager存在，获取连接状态');
            const status = webSocketManager.getConnectionStatus();
            console.log('📊 MultiplayerLobby: 连接状态', status);
            
            setRoomInfo({
                roomId: status.roomId,
                playerCount: status.playerCount,
                maxPlayers: status.maxPlayers
            });
            setPlayers(status.roomPlayers || []);
            
            console.log('✅ MultiplayerLobby: 初始房间信息设置完成', {
                roomId: status.roomId,
                playerCount: status.playerCount,
                playersLength: status.roomPlayers?.length || 0
            });
        } else {
            console.warn('⚠️ MultiplayerLobby: WebSocketManager不存在');
        }

        // 监听多人游戏事件
        const handleMultiplayerEvent = (event) => {
            const { type, data, targetPlayerId, fromPlayerId } = event.detail;
            
            console.log('📡 MultiplayerLobby: 收到多人游戏事件', {
                type,
                data,
                targetPlayerId,
                fromPlayerId,
                currentPlayerId: webSocketManager?.playerId
            });
            
            // 只处理发给当前玩家的消息或广播消息
            if (targetPlayerId && targetPlayerId !== webSocketManager?.playerId) {
                console.log('🚫 MultiplayerLobby: 事件不是发给当前玩家，忽略');
                return;
            }
            
            console.log('✅ MultiplayerLobby: 处理事件:', type, data);
            
            switch (type) {
                case 'playerJoin':
                    console.log('👤 MultiplayerLobby: 处理玩家加入事件');
                    // 更新玩家列表
                    if (webSocketManager) {
                        const status = webSocketManager.getConnectionStatus();
                        console.log('📊 MultiplayerLobby: 玩家加入后的状态', status);
                        setRoomInfo({
                            roomId: status.roomId,
                            playerCount: status.playerCount,
                            maxPlayers: status.maxPlayers
                        });
                        setPlayers(status.roomPlayers || []);
                    }
                    break;
                    
                case 'playerLeave':
                    console.log('👋 MultiplayerLobby: 处理玩家离开事件');
                    // 更新玩家列表
                    if (webSocketManager) {
                        const status = webSocketManager.getConnectionStatus();
                        console.log('📊 MultiplayerLobby: 玩家离开后的状态', status);
                        setRoomInfo({
                            roomId: status.roomId,
                            playerCount: status.playerCount,
                            maxPlayers: status.maxPlayers
                        });
                        setPlayers(status.roomPlayers || []);
                    }
                    break;
                    
                case 'roomUpdate':
                    console.log('🏠 MultiplayerLobby: 处理房间更新事件');
                    // 房间状态更新
                    if (webSocketManager) {
                        const status = webSocketManager.getConnectionStatus();
                        console.log('📊 MultiplayerLobby: 房间更新后的状态', status);
                        setRoomInfo({
                            roomId: status.roomId,
                            playerCount: status.playerCount,
                            maxPlayers: status.maxPlayers
                        });
                        setPlayers(status.roomPlayers || []);
                    }
                    break;
            }
        };

        window.addEventListener('multiplayerEvent', handleMultiplayerEvent);

        // 监听房间更新（作为备用机制）
        const updateInterval = setInterval(() => {
            if (webSocketManager) {
                const status = webSocketManager.getConnectionStatus();
                console.log('🔄 MultiplayerLobby: 定期更新检查', {
                    isConnected: status.isConnected,
                    roomId: status.roomId,
                    playerCount: status.playerCount,
                    playersLength: status.roomPlayers?.length || 0
                });
                
                setRoomInfo(prevInfo => {
                    const newInfo = {
                        roomId: status.roomId,
                        playerCount: status.playerCount,
                        maxPlayers: status.maxPlayers
                    };
                    // 只有当信息真的改变时才更新
                    if (!prevInfo || 
                        prevInfo.roomId !== newInfo.roomId || 
                        prevInfo.playerCount !== newInfo.playerCount) {
                        console.log('📊 MultiplayerLobby: 房间信息更新', { prevInfo, newInfo });
                        return newInfo;
                    }
                    return prevInfo;
                });
                
                setPlayers(prevPlayers => {
                    const newPlayers = status.roomPlayers || [];
                    // 检查玩家列表是否有变化
                    if (prevPlayers.length !== newPlayers.length || 
                        !prevPlayers.every(p => newPlayers.some(np => np.id === p.id))) {
                        console.log('👥 MultiplayerLobby: 玩家列表更新', {
                            oldCount: prevPlayers.length,
                            newCount: newPlayers.length,
                            oldPlayers: prevPlayers.map(p => ({ id: p.id, username: p.username })),
                            newPlayers: newPlayers.map(p => ({ id: p.id, username: p.username }))
                        });
                        return newPlayers;
                    }
                    return prevPlayers;
                });
            } else {
                console.warn('⚠️ MultiplayerLobby: 定期更新时WebSocketManager不存在');
            }
        }, 1000); // 增加更新频率到1秒

        return () => {
            console.log('🧹 MultiplayerLobby: 组件清理');
            window.removeEventListener('multiplayerEvent', handleMultiplayerEvent);
            clearInterval(updateInterval);
            document.body.className = '';
        };
    }, [webSocketManager]);

    const handleReady = () => {
        setIsReady(!isReady);
        // 在真实环境中，这里会发送准备状态到服务器
    };

    const handleStartGame = () => {
        onStartGame();
    };

    return (
        <div 
            className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 z-50 multiplayer-lobby"
            style={{ cursor: 'default' }}
        >
            <div className="absolute inset-0 bg-black bg-opacity-40"></div>
            
            {/* 背景装饰 */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-20 left-20 w-64 h-64 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
                <div className="absolute bottom-20 right-20 w-64 h-64 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
            </div>

            <div 
                className="relative bg-white bg-opacity-10 backdrop-blur-lg p-8 rounded-2xl shadow-2xl border border-white border-opacity-20 w-full max-w-4xl mx-4"
                style={{ cursor: 'default' }}
            >
                {/* 头部 */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center">
                        <button
                            onClick={onBack}
                            className="text-gray-400 hover:text-white transition-colors duration-200 mr-4"
                        >
                            <i className="fas fa-arrow-left text-xl"></i>
                        </button>
                        <div>
                            <h2 className="text-3xl font-bold text-white">
                                <i className="fas fa-users mr-3"></i>
                                多人游戏大厅
                            </h2>
                            {roomInfo && (
                                <p className="text-gray-300">
                                    房间ID: {roomInfo.roomId} | 玩家: {roomInfo.playerCount}/{roomInfo.maxPlayers}
                                </p>
                            )}
                        </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                        <div className="text-right">
                            <div className="text-white font-semibold">{currentUser.username}</div>
                            <div className="text-gray-400 text-sm">当前玩家</div>
                        </div>
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                            <i className="fas fa-user text-white"></i>
                        </div>
                    </div>
                </div>

                {/* 玩家列表 */}
                <div className="mb-8">
                    <h3 className="text-xl font-semibold text-white mb-4">
                        <i className="fas fa-list mr-2"></i>
                        房间玩家 ({players.length})
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {players.map((player, index) => (
                            <div 
                                key={player.id}
                                className={`bg-white bg-opacity-5 backdrop-blur-sm p-4 rounded-lg border border-white border-opacity-10 ${
                                    player.username === currentUser.username ? 'ring-2 ring-blue-500' : ''
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${
                                            player.username === currentUser.username 
                                                ? 'bg-blue-500' 
                                                : 'bg-gray-600'
                                        }`}>
                                            <i className="fas fa-user text-white"></i>
                                        </div>
                                        <div>
                                            <div className="text-white font-medium">
                                                {player.username}
                                                {player.username === currentUser.username && (
                                                    <span className="ml-2 text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
                                                        你
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-gray-400 text-sm">
                                                血量: {player.health}/100
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="text-right">
                                        <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                                            player.health > 0 
                                                ? 'bg-green-500 bg-opacity-20 text-green-300' 
                                                : 'bg-red-500 bg-opacity-20 text-red-300'
                                        }`}>
                                            <div className={`w-2 h-2 rounded-full mr-1 ${
                                                player.health > 0 ? 'bg-green-400' : 'bg-red-400'
                                            }`}></div>
                                            {player.health > 0 ? '在线' : '离线'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        {/* 空位显示 */}
                        {roomInfo && Array.from({ length: roomInfo.maxPlayers - players.length }).map((_, index) => (
                            <div 
                                key={`empty-${index}`}
                                className="bg-white bg-opacity-5 backdrop-blur-sm p-4 rounded-lg border border-white border-opacity-10 border-dashed"
                            >
                                <div className="flex items-center justify-center h-16 text-gray-500">
                                    <i className="fas fa-user-plus mr-2"></i>
                                    等待玩家加入...
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 游戏信息 */}
                <div className="mb-8 bg-white bg-opacity-5 backdrop-blur-sm p-4 rounded-lg border border-white border-opacity-10">
                    <h4 className="text-lg font-semibold text-white mb-3">
                        <i className="fas fa-info-circle mr-2"></i>
                        游戏规则
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-300 text-sm">
                        <div className="space-y-2">
                            <div className="flex items-center">
                                <i className="fas fa-crosshairs w-4 mr-2 text-red-400"></i>
                                <span>玩家对战模式</span>
                            </div>
                            <div className="flex items-center">
                                <i className="fas fa-heart w-4 mr-2 text-green-400"></i>
                                <span>每人100血量</span>
                            </div>
                            <div className="flex items-center">
                                <i className="fas fa-trophy w-4 mr-2 text-yellow-400"></i>
                                <span>击杀获得分数</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center">
                                <i className="fas fa-clock w-4 mr-2 text-blue-400"></i>
                                <span>实时同步战斗</span>
                            </div>
                            <div className="flex items-center">
                                <i className="fas fa-users w-4 mr-2 text-purple-400"></i>
                                <span>最多8人同时游戏</span>
                            </div>
                            <div className="flex items-center">
                                <i className="fas fa-medal w-4 mr-2 text-orange-400"></i>
                                <span>排行榜记录战绩</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex justify-center space-x-4">
                    <button
                        onClick={handleStartGame}
                        disabled={players.length < 1}
                        className="bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white font-bold py-3 px-8 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
                    >
                        <i className="fas fa-play mr-2"></i>
                        开始游戏
                    </button>
                    
                    <button
                        onClick={onBack}
                        className="bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white font-bold py-3 px-8 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg"
                    >
                        <i className="fas fa-arrow-left mr-2"></i>
                        返回
                    </button>
                </div>

                {/* 提示信息 */}
                {players.length < 2 && (
                    <div className="mt-6 text-center">
                        <div className="inline-flex items-center px-4 py-2 bg-yellow-500 bg-opacity-20 text-yellow-300 rounded-lg border border-yellow-500 border-opacity-30">
                            <i className="fas fa-exclamation-triangle mr-2"></i>
                            等待更多玩家加入以获得更好的游戏体验
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}