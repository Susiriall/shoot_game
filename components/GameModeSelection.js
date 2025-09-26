function GameModeSelection({ onSelectMode, currentUser, onLogout, onShowLeaderboard }) {
    const [selectedMode, setSelectedMode] = React.useState(null);
    const [isConnecting, setIsConnecting] = React.useState(false);

    // 设置body类名以控制鼠标样式
    React.useEffect(() => {
        document.body.className = 'menu-screen';
        
        // 清理函数
        return () => {
            document.body.className = '';
        };
    }, []);

    const handleModeSelect = async (mode) => {
        setSelectedMode(mode);
        setIsConnecting(true);

        try {
            // 模拟连接延迟
            await new Promise(resolve => setTimeout(resolve, 1000));
            onSelectMode(mode);
        } catch (error) {
            console.error('Failed to start game mode:', error);
            setIsConnecting(false);
            setSelectedMode(null);
        }
    };

    return (
        <div 
            className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 z-50 menu-screen"
            style={{ cursor: 'default' }} // 确保显示默认鼠标指针
        >
            <div className="absolute inset-0 bg-black bg-opacity-40"></div>
            
            {/* 背景装饰 */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-20 left-20 w-64 h-64 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
                <div className="absolute bottom-20 right-20 w-64 h-64 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
            </div>

            <div 
                className="relative w-full max-w-6xl mx-4"
                style={{ cursor: 'default' }} // 确保内容区域显示默认鼠标指针
            >
                {/* 用户信息栏 */}
                <div className="bg-white bg-opacity-10 backdrop-blur-lg rounded-2xl p-4 mb-6 border border-white border-opacity-20">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                                <i className="fas fa-user text-white text-xl"></i>
                            </div>
                            <div>
                                <h3 className="text-white font-semibold text-lg">{currentUser.username}</h3>
                                <p className="text-gray-300 text-sm">
                                    最高分数: {currentUser.bestScore} | 总分: {currentUser.totalScore}
                                </p>
                            </div>
                        </div>
                        <div className="flex space-x-3">
                            <button
                                onClick={onShowLeaderboard}
                                className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
                            >
                                <i className="fas fa-trophy mr-2"></i>
                                排行榜
                            </button>
                            <button
                                onClick={onLogout}
                                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
                            >
                                <i className="fas fa-sign-out-alt mr-2"></i>
                                退出登录
                            </button>
                        </div>
                    </div>
                </div>

                {/* 标题 */}
                <div className="text-center mb-12">
                    <h1 className="text-5xl font-bold text-white mb-4">
                        <i className="fas fa-crosshairs mr-4"></i>
                        选择游戏模式
                    </h1>
                    <p className="text-xl text-gray-300">
                        选择你的战斗方式
                    </p>
                </div>

                {/* 游戏模式选择 */}
                <div className="grid md:grid-cols-2 gap-8">
                    {/* 单人模式 */}
                    <div className="bg-white bg-opacity-10 backdrop-blur-lg rounded-2xl p-8 border border-white border-opacity-20 hover:bg-opacity-15 transition-all duration-300 transform hover:scale-105">
                        <div className="text-center mb-6">
                            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <i className="fas fa-user text-white text-3xl"></i>
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-2">单人模式</h2>
                            <p className="text-gray-300">对抗AI敌人，提升你的技能</p>
                        </div>

                        <div className="space-y-4 mb-8">
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-robot w-6 mr-3 text-green-400"></i>
                                <span>智能AI敌人</span>
                            </div>
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-chart-line w-6 mr-3 text-blue-400"></i>
                                <span>难度递增</span>
                            </div>
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-medal w-6 mr-3 text-yellow-400"></i>
                                <span>分数挑战</span>
                            </div>
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-clock w-6 mr-3 text-purple-400"></i>
                                <span>随时开始</span>
                            </div>
                        </div>

                        <button
                            onClick={() => handleModeSelect('singleplayer')}
                            disabled={isConnecting}
                            className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-bold py-4 px-6 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                        >
                            {isConnecting && selectedMode === 'singleplayer' ? (
                                <div className="flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                    启动中...
                                </div>
                            ) : (
                                <>
                                    <i className="fas fa-play mr-2"></i>
                                    开始单人游戏
                                </>
                            )}
                        </button>
                    </div>

                    {/* 多人对战模式 */}
                    <div className="bg-white bg-opacity-10 backdrop-blur-lg rounded-2xl p-8 border border-white border-opacity-20 hover:bg-opacity-15 transition-all duration-300 transform hover:scale-105">
                        <div className="text-center mb-6">
                            <div className="w-20 h-20 bg-gradient-to-r from-red-500 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <i className="fas fa-users text-white text-3xl"></i>
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-2">多人对战</h2>
                            <p className="text-gray-300">与其他玩家实时PvP战斗</p>
                        </div>

                        <div className="space-y-4 mb-8">
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-wifi w-6 mr-3 text-green-400"></i>
                                <span>实时在线对战</span>
                            </div>
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-crosshairs w-6 mr-3 text-red-400"></i>
                                <span>PvP射击战斗</span>
                            </div>
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-trophy w-6 mr-3 text-yellow-400"></i>
                                <span>竞技排名</span>
                            </div>
                            <div className="flex items-center text-gray-300">
                                <i className="fas fa-users-cog w-6 mr-3 text-purple-400"></i>
                                <span>最多8人房间</span>
                            </div>
                        </div>

                        <button
                            onClick={() => handleModeSelect('multiplayer')}
                            disabled={isConnecting}
                            className="w-full bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold py-4 px-6 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                        >
                            {isConnecting && selectedMode === 'multiplayer' ? (
                                <div className="flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                    连接中...
                                </div>
                            ) : (
                                <>
                                    <i className="fas fa-sword-cross mr-2"></i>
                                    加入对战
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* 游戏说明 */}
                <div className="mt-12 bg-white bg-opacity-5 backdrop-blur-lg rounded-2xl p-6 border border-white border-opacity-10">
                    <h3 className="text-white font-semibold text-xl mb-4 text-center">
                        <i className="fas fa-info-circle mr-2"></i>
                        游戏控制
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6 text-gray-300">
                        <div className="space-y-2">
                            <div className="flex items-center">
                                <kbd className="bg-gray-700 text-white px-2 py-1 rounded text-sm mr-3">WASD</kbd>
                                <span>移动</span>
                            </div>
                            <div className="flex items-center">
                                <kbd className="bg-gray-700 text-white px-2 py-1 rounded text-sm mr-3">鼠标</kbd>
                                <span>瞄准和射击</span>
                            </div>
                            <div className="flex items-center">
                                <kbd className="bg-gray-700 text-white px-2 py-1 rounded text-sm mr-3">右键</kbd>
                                <span>瞄准模式</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center">
                                <kbd className="bg-gray-700 text-white px-2 py-1 rounded text-sm mr-3">G</kbd>
                                <span>投掷手榴弹</span>
                            </div>
                            <div className="flex items-center">
                                <kbd className="bg-gray-700 text-white px-2 py-1 rounded text-sm mr-3">F</kbd>
                                <span>发射导弹</span>
                            </div>
                            <div className="flex items-center">
                                <kbd className="bg-gray-700 text-white px-2 py-1 rounded text-sm mr-3">Shift</kbd>
                                <span>冲刺</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}