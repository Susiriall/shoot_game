function Leaderboard({ userManager, onClose, currentUser }) {
    const [leaderboardData, setLeaderboardData] = React.useState([]);
    const [sortBy, setSortBy] = React.useState('bestScore');
    const [isLoading, setIsLoading] = React.useState(true);

    // 设置body类名以控制鼠标样式
    React.useEffect(() => {
        document.body.className = 'leaderboard';
        
        // 清理函数
        return () => {
            document.body.className = '';
        };
    }, []);

    React.useEffect(() => {
        loadLeaderboard();
    }, [sortBy]);

    const loadLeaderboard = () => {
        setIsLoading(true);
        try {
            const data = userManager.getLeaderboard(sortBy, 20);
            setLeaderboardData(data);
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
        }
        setIsLoading(false);
    };

    const getSortOptions = () => [
        { value: 'bestScore', label: '最高分数', icon: 'fa-trophy' },
        { value: 'totalScore', label: '总分数', icon: 'fa-chart-line' },
        { value: 'kills', label: '击杀数', icon: 'fa-crosshairs' },
        { value: 'kdr', label: 'K/D比率', icon: 'fa-target' },
        { value: 'wins', label: '胜利次数', icon: 'fa-medal' },
        { value: 'gamesPlayed', label: '游戏场次', icon: 'fa-gamepad' }
    ];

    const getRankIcon = (rank) => {
        switch (rank) {
            case 1: return { icon: 'fa-crown', color: 'text-yellow-400' };
            case 2: return { icon: 'fa-medal', color: 'text-gray-300' };
            case 3: return { icon: 'fa-award', color: 'text-orange-400' };
            default: return { icon: 'fa-hashtag', color: 'text-gray-400' };
        }
    };

    const getCurrentUserRank = () => {
        if (!currentUser) return null;
        const userRank = leaderboardData.find(player => player.username === currentUser.username);
        return userRank ? userRank.rank : null;
    };

    return (
        <div 
            className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50 leaderboard"
            style={{ cursor: 'default' }} // 确保显示默认鼠标指针
        >
            <div className="bg-gradient-to-br from-gray-900 to-blue-900 rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden border border-gray-700">
                {/* 头部 */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <i className="fas fa-trophy text-yellow-400 text-3xl mr-4"></i>
                            <div>
                                <h2 className="text-3xl font-bold text-white">排行榜</h2>
                                <p className="text-blue-100">全球玩家排名</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-white hover:text-gray-300 transition-colors duration-200 text-2xl"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                {/* 排序选项 */}
                <div className="p-6 bg-gray-800 border-b border-gray-700">
                    <div className="flex flex-wrap gap-2">
                        {getSortOptions().map(option => (
                            <button
                                key={option.value}
                                onClick={() => setSortBy(option.value)}
                                className={`px-4 py-2 rounded-lg transition-all duration-200 flex items-center ${
                                    sortBy === option.value
                                        ? 'bg-blue-600 text-white shadow-lg'
                                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                }`}
                            >
                                <i className={`fas ${option.icon} mr-2`}></i>
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* 当前用户排名 */}
                {currentUser && getCurrentUserRank() && (
                    <div className="p-4 bg-gradient-to-r from-green-800 to-blue-800 border-b border-gray-700">
                        <div className="flex items-center justify-center">
                            <i className="fas fa-user text-green-400 mr-3"></i>
                            <span className="text-white font-semibold">
                                你的排名: #{getCurrentUserRank()}
                            </span>
                        </div>
                    </div>
                )}

                {/* 排行榜内容 */}
                <div className="flex-1 overflow-y-auto" style={{ maxHeight: '60vh' }}>
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                            <span className="text-gray-400 ml-4">加载中...</span>
                        </div>
                    ) : leaderboardData.length === 0 ? (
                        <div className="text-center py-12">
                            <i className="fas fa-users text-gray-500 text-4xl mb-4"></i>
                            <p className="text-gray-400">暂无排行数据</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-700">
                            {leaderboardData.map((player, index) => {
                                const rankInfo = getRankIcon(player.rank);
                                const isCurrentUser = currentUser && player.username === currentUser.username;
                                
                                return (
                                    <div
                                        key={player.username}
                                        className={`p-4 transition-colors duration-200 ${
                                            isCurrentUser 
                                                ? 'bg-gradient-to-r from-blue-900 to-purple-900 border-l-4 border-blue-500' 
                                                : 'hover:bg-gray-800'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            {/* 排名和用户信息 */}
                                            <div className="flex items-center space-x-4">
                                                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gray-700">
                                                    <i className={`fas ${rankInfo.icon} ${rankInfo.color} text-xl`}></i>
                                                </div>
                                                <div>
                                                    <div className="flex items-center">
                                                        <span className="text-white font-semibold text-lg">
                                                            {player.username}
                                                        </span>
                                                        {isCurrentUser && (
                                                            <span className="ml-2 px-2 py-1 bg-blue-600 text-white text-xs rounded-full">
                                                                你
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-gray-400 text-sm">
                                                        排名 #{player.rank}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* 统计数据 */}
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                                                <div>
                                                    <div className="text-yellow-400 font-bold text-lg">
                                                        {player.bestScore.toLocaleString()}
                                                    </div>
                                                    <div className="text-gray-400 text-xs">最高分</div>
                                                </div>
                                                <div>
                                                    <div className="text-blue-400 font-bold text-lg">
                                                        {player.totalScore.toLocaleString()}
                                                    </div>
                                                    <div className="text-gray-400 text-xs">总分</div>
                                                </div>
                                                <div>
                                                    <div className="text-red-400 font-bold text-lg">
                                                        {player.kills}
                                                    </div>
                                                    <div className="text-gray-400 text-xs">击杀</div>
                                                </div>
                                                <div>
                                                    <div className="text-green-400 font-bold text-lg">
                                                        {player.kdr}
                                                    </div>
                                                    <div className="text-gray-400 text-xs">K/D</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* 详细统计（仅对前三名显示） */}
                                        {player.rank <= 3 && (
                                            <div className="mt-3 pt-3 border-t border-gray-700">
                                                <div className="grid grid-cols-3 gap-4 text-center text-sm">
                                                    <div>
                                                        <span className="text-green-400">{player.wins}</span>
                                                        <span className="text-gray-400"> 胜利</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-red-400">{player.losses}</span>
                                                        <span className="text-gray-400"> 失败</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-blue-400">{player.gamesPlayed}</span>
                                                        <span className="text-gray-400"> 场次</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* 底部 */}
                <div className="p-4 bg-gray-800 border-t border-gray-700">
                    <div className="flex items-center justify-between">
                        <div className="text-gray-400 text-sm">
                            <i className="fas fa-info-circle mr-2"></i>
                            数据实时更新
                        </div>
                        <button
                            onClick={loadLeaderboard}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
                        >
                            <i className="fas fa-sync-alt mr-2"></i>
                            刷新
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}