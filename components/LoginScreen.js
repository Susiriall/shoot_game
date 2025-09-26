function LoginScreen({ onLogin, onRegister, userManager }) {
    const [isLogin, setIsLogin] = React.useState(true);
    const [username, setUsername] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [confirmPassword, setConfirmPassword] = React.useState('');
    const [message, setMessage] = React.useState('');
    const [isLoading, setIsLoading] = React.useState(false);

    // 检查自动登录
    React.useEffect(() => {
        // 设置body类名以控制鼠标样式
        document.body.className = 'login-screen';
        
        if (userManager) {
            const autoLoginResult = userManager.autoLogin();
            if (autoLoginResult.success) {
                onLogin(autoLoginResult.user);
            }
        }
        
        // 清理函数
        return () => {
            document.body.className = '';
        };
    }, [userManager, onLogin]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage('');

        try {
            if (isLogin) {
                // 登录逻辑
                const result = userManager.login(username, password);
                if (result.success) {
                    setMessage('登录成功！');
                    setTimeout(() => {
                        onLogin(result.user);
                    }, 500);
                } else {
                    setMessage(result.message);
                }
            } else {
                // 注册逻辑
                if (password !== confirmPassword) {
                    setMessage('两次输入的密码不一致');
                    setIsLoading(false);
                    return;
                }

                const result = userManager.register(username, password);
                if (result.success) {
                    setMessage('注册成功！正在登录...');
                    // 注册成功后自动登录
                    setTimeout(() => {
                        const loginResult = userManager.login(username, password);
                        if (loginResult.success) {
                            onLogin(loginResult.user);
                        }
                    }, 1000);
                } else {
                    setMessage(result.message);
                }
            }
        } catch (error) {
            setMessage('操作失败，请重试');
            console.error('Login/Register error:', error);
        }

        setIsLoading(false);
    };

    const switchMode = () => {
        setIsLogin(!isLogin);
        setMessage('');
        setPassword('');
        setConfirmPassword('');
    };

    const handleGuestLogin = () => {
        // 游客登录，生成随机用户名
        const guestUsername = 'Guest_' + Math.random().toString(36).substr(2, 6);
        const guestPassword = 'guest123';
        
        // 自动注册游客账号
        const registerResult = userManager.register(guestUsername, guestPassword);
        if (registerResult.success) {
            const loginResult = userManager.login(guestUsername, guestPassword);
            if (loginResult.success) {
                onLogin(loginResult.user);
            }
        }
    };

    return (
        <div 
            className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 z-50 login-screen"
            style={{ cursor: 'default' }} // 确保显示默认鼠标指针
        >
            <div className="absolute inset-0 bg-black bg-opacity-30"></div>
            
            {/* 背景装饰 */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
            </div>

            <div 
                className="relative bg-white bg-opacity-10 backdrop-blur-lg p-8 rounded-2xl shadow-2xl border border-white border-opacity-20 w-full max-w-md mx-4"
                style={{ cursor: 'default' }} // 确保表单区域显示默认鼠标指针
            >
                {/* 标题 */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">
                        <i className="fas fa-crosshairs mr-3"></i>
                        射击游戏
                    </h1>
                    <p className="text-gray-300">
                        {isLogin ? '欢迎回来！' : '加入战斗！'}
                    </p>
                </div>

                {/* 登录/注册表单 */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            <i className="fas fa-user mr-2"></i>
                            用户名
                        </label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full px-4 py-3 bg-white bg-opacity-10 border border-gray-300 border-opacity-30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            placeholder="请输入用户名"
                            required
                            minLength="3"
                            disabled={isLoading}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            <i className="fas fa-lock mr-2"></i>
                            密码
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 bg-white bg-opacity-10 border border-gray-300 border-opacity-30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            placeholder="请输入密码"
                            required
                            minLength="6"
                            disabled={isLoading}
                        />
                    </div>

                    {!isLogin && (
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                <i className="fas fa-lock mr-2"></i>
                                确认密码
                            </label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border border-gray-300 border-opacity-30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                placeholder="请再次输入密码"
                                required
                                minLength="6"
                                disabled={isLoading}
                            />
                        </div>
                    )}

                    {/* 消息显示 */}
                    {message && (
                        <div className={`p-3 rounded-lg text-center text-sm ${
                            message.includes('成功') 
                                ? 'bg-green-500 bg-opacity-20 text-green-300 border border-green-500 border-opacity-30' 
                                : 'bg-red-500 bg-opacity-20 text-red-300 border border-red-500 border-opacity-30'
                        }`}>
                            {message}
                        </div>
                    )}

                    {/* 提交按钮 */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                        {isLoading ? (
                            <div className="flex items-center justify-center">
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                处理中...
                            </div>
                        ) : (
                            <>
                                <i className={`fas ${isLogin ? 'fa-sign-in-alt' : 'fa-user-plus'} mr-2`}></i>
                                {isLogin ? '登录' : '注册'}
                            </>
                        )}
                    </button>
                </form>

                {/* 切换模式 */}
                <div className="mt-6 text-center">
                    <button
                        onClick={switchMode}
                        disabled={isLoading}
                        className="text-gray-300 hover:text-white transition-colors duration-200 disabled:opacity-50"
                    >
                        {isLogin ? '没有账号？点击注册' : '已有账号？点击登录'}
                    </button>
                </div>

                {/* 游客登录 */}
                <div className="mt-4 text-center">
                    <button
                        onClick={handleGuestLogin}
                        disabled={isLoading}
                        className="text-gray-400 hover:text-gray-300 transition-colors duration-200 text-sm disabled:opacity-50"
                    >
                        <i className="fas fa-user-secret mr-2"></i>
                        游客登录
                    </button>
                </div>

                {/* 功能说明 */}
                <div className="mt-8 p-4 bg-black bg-opacity-20 rounded-lg">
                    <h3 className="text-white font-semibold mb-2 text-center">
                        <i className="fas fa-gamepad mr-2"></i>
                        游戏模式
                    </h3>
                    <div className="space-y-2 text-sm text-gray-300">
                        <div className="flex items-center">
                            <i className="fas fa-user w-4 mr-2"></i>
                            <span>单人模式：对抗AI敌人</span>
                        </div>
                        <div className="flex items-center">
                            <i className="fas fa-users w-4 mr-2"></i>
                            <span>多人对战：与其他玩家PvP</span>
                        </div>
                        <div className="flex items-center">
                            <i className="fas fa-trophy w-4 mr-2"></i>
                            <span>排行榜：查看全球排名</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}