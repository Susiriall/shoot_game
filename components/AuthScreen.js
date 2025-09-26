function AuthScreen({ onAuthenticated, userManager }) {
    const [currentView, setCurrentView] = React.useState('welcome'); // 'welcome', 'login', 'register'
    const [username, setUsername] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [confirmPassword, setConfirmPassword] = React.useState('');
    const [message, setMessage] = React.useState('');
    const [isLoading, setIsLoading] = React.useState(false);

    // 设置body类名以控制鼠标样式
    React.useEffect(() => {
        document.body.className = 'auth-screen';
        
        // 检查自动登录
        if (userManager) {
            const autoLoginResult = userManager.autoLogin();
            if (autoLoginResult.success) {
                onAuthenticated(autoLoginResult.user);
            }
        }
        
        // 清理函数
        return () => {
            document.body.className = '';
        };
    }, [userManager, onAuthenticated]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage('');

        try {
            const result = userManager.login(username, password);
            if (result.success) {
                setMessage('登录成功！');
                setTimeout(() => {
                    onAuthenticated(result.user);
                }, 500);
            } else {
                setMessage(result.message);
            }
        } catch (error) {
            setMessage('登录失败，请重试');
            console.error('Login error:', error);
        }

        setIsLoading(false);
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage('');

        try {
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
                        onAuthenticated(loginResult.user);
                    }
                }, 1000);
            } else {
                setMessage(result.message);
            }
        } catch (error) {
            setMessage('注册失败，请重试');
            console.error('Register error:', error);
        }

        setIsLoading(false);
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
                onAuthenticated(loginResult.user);
            }
        }
    };

    const resetForm = () => {
        setUsername('');
        setPassword('');
        setConfirmPassword('');
        setMessage('');
    };

    const goToView = (view) => {
        setCurrentView(view);
        resetForm();
    };

    // 欢迎界面
    if (currentView === 'welcome') {
        return (
            <div 
                className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 z-50 auth-screen"
                style={{ cursor: 'default' }}
            >
                <div className="absolute inset-0 bg-black bg-opacity-40"></div>
                
                {/* 背景装饰 */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-20 right-20 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
                    <div className="absolute bottom-20 left-20 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
                </div>

                <div 
                    className="relative bg-white bg-opacity-10 backdrop-blur-lg p-12 rounded-3xl shadow-2xl border border-white border-opacity-20 w-full max-w-lg mx-4 text-center"
                    style={{ cursor: 'default' }}
                >
                    {/* 游戏标题 */}
                    <div className="mb-12">
                        <div className="w-24 h-24 bg-gradient-to-r from-yellow-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                            <i className="fas fa-crosshairs text-white text-4xl"></i>
                        </div>
                        <h1 className="text-5xl font-bold text-white mb-4 bg-gradient-to-r from-yellow-400 to-red-500 bg-clip-text text-transparent">
                            射击大师
                        </h1>
                        <p className="text-xl text-gray-300">
                            欢迎来到终极射击体验
                        </p>
                    </div>

                    {/* 功能介绍 */}
                    <div className="mb-10 space-y-4">
                        <div className="flex items-center justify-center text-gray-300">
                            <i className="fas fa-user-friends w-6 mr-3 text-blue-400"></i>
                            <span>多人在线对战</span>
                        </div>
                        <div className="flex items-center justify-center text-gray-300">
                            <i className="fas fa-trophy w-6 mr-3 text-yellow-400"></i>
                            <span>全球排行榜</span>
                        </div>
                        <div className="flex items-center justify-center text-gray-300">
                            <i className="fas fa-chart-line w-6 mr-3 text-green-400"></i>
                            <span>技能提升系统</span>
                        </div>
                    </div>

                    {/* 操作按钮 */}
                    <div className="space-y-4">
                        <button
                            onClick={() => goToView('login')}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
                        >
                            <i className="fas fa-sign-in-alt mr-3"></i>
                            登录账号
                        </button>
                        
                        <button
                            onClick={() => goToView('register')}
                            className="w-full bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
                        >
                            <i className="fas fa-user-plus mr-3"></i>
                            注册新账号
                        </button>
                        
                        <button
                            onClick={handleGuestLogin}
                            className="w-full bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white font-bold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
                        >
                            <i className="fas fa-user-secret mr-3"></i>
                            游客体验
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // 登录界面
    if (currentView === 'login') {
        return (
            <div 
                className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900 z-50 auth-screen"
                style={{ cursor: 'default' }}
            >
                <div className="absolute inset-0 bg-black bg-opacity-40"></div>
                
                {/* 背景装饰 */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
                </div>

                <div 
                    className="relative bg-white bg-opacity-10 backdrop-blur-lg p-8 rounded-2xl shadow-2xl border border-white border-opacity-20 w-full max-w-md mx-4"
                    style={{ cursor: 'default' }}
                >
                    {/* 返回按钮 */}
                    <button
                        onClick={() => goToView('welcome')}
                        className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors duration-200"
                    >
                        <i className="fas fa-arrow-left text-xl"></i>
                    </button>

                    {/* 标题 */}
                    <div className="text-center mb-8 mt-4">
                        <h2 className="text-3xl font-bold text-white mb-2">
                            <i className="fas fa-sign-in-alt mr-3"></i>
                            登录账号
                        </h2>
                        <p className="text-gray-300">欢迎回来，射击大师！</p>
                    </div>

                    {/* 登录表单 */}
                    <form onSubmit={handleLogin} className="space-y-6">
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

                        {/* 登录按钮 */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                        >
                            {isLoading ? (
                                <div className="flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                    登录中...
                                </div>
                            ) : (
                                <>
                                    <i className="fas fa-sign-in-alt mr-2"></i>
                                    登录
                                </>
                            )}
                        </button>
                    </form>

                    {/* 切换到注册 */}
                    <div className="mt-6 text-center">
                        <button
                            onClick={() => goToView('register')}
                            disabled={isLoading}
                            className="text-gray-300 hover:text-white transition-colors duration-200 disabled:opacity-50"
                        >
                            没有账号？点击注册
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // 注册界面
    if (currentView === 'register') {
        return (
            <div 
                className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-green-900 via-teal-900 to-blue-900 z-50 auth-screen"
                style={{ cursor: 'default' }}
            >
                <div className="absolute inset-0 bg-black bg-opacity-40"></div>
                
                {/* 背景装饰 */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-green-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-teal-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
                </div>

                <div 
                    className="relative bg-white bg-opacity-10 backdrop-blur-lg p-8 rounded-2xl shadow-2xl border border-white border-opacity-20 w-full max-w-md mx-4"
                    style={{ cursor: 'default' }}
                >
                    {/* 返回按钮 */}
                    <button
                        onClick={() => goToView('welcome')}
                        className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors duration-200"
                    >
                        <i className="fas fa-arrow-left text-xl"></i>
                    </button>

                    {/* 标题 */}
                    <div className="text-center mb-8 mt-4">
                        <h2 className="text-3xl font-bold text-white mb-2">
                            <i className="fas fa-user-plus mr-3"></i>
                            注册账号
                        </h2>
                        <p className="text-gray-300">加入射击大师的世界！</p>
                    </div>

                    {/* 注册表单 */}
                    <form onSubmit={handleRegister} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                <i className="fas fa-user mr-2"></i>
                                用户名
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border border-gray-300 border-opacity-30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                                placeholder="请输入用户名（至少3个字符）"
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
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border border-gray-300 border-opacity-30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                                placeholder="请输入密码（至少6个字符）"
                                required
                                minLength="6"
                                disabled={isLoading}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                <i className="fas fa-lock mr-2"></i>
                                确认密码
                            </label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full px-4 py-3 bg-white bg-opacity-10 border border-gray-300 border-opacity-30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                                placeholder="请再次输入密码"
                                required
                                minLength="6"
                                disabled={isLoading}
                            />
                        </div>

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

                        {/* 注册按钮 */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                        >
                            {isLoading ? (
                                <div className="flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                    注册中...
                                </div>
                            ) : (
                                <>
                                    <i className="fas fa-user-plus mr-2"></i>
                                    注册
                                </>
                            )}
                        </button>
                    </form>

                    {/* 切换到登录 */}
                    <div className="mt-6 text-center">
                        <button
                            onClick={() => goToView('login')}
                            disabled={isLoading}
                            className="text-gray-300 hover:text-white transition-colors duration-200 disabled:opacity-50"
                        >
                            已有账号？点击登录
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}