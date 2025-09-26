class UserManager {
    constructor() {
        this.currentUser = null;
        this.users = this.loadUsers();
        this.isLoggedIn = false;
    }

    // 加载所有用户数据
    loadUsers() {
        try {
            const savedUsers = localStorage.getItem('csShooterUsers');
            return savedUsers ? JSON.parse(savedUsers) : {};
        } catch (error) {
            console.error('Failed to load users from localStorage:', error);
            return {};
        }
    }

    // 保存用户数据
    saveUsers() {
        try {
            localStorage.setItem('csShooterUsers', JSON.stringify(this.users));
        } catch (error) {
            console.error('Failed to save users to localStorage:', error);
        }
    }

    // 用户注册
    register(username, password) {
        if (!username || !password) {
            return { success: false, message: '用户名和密码不能为空' };
        }

        if (username.length < 3) {
            return { success: false, message: '用户名至少需要3个字符' };
        }

        if (password.length < 6) {
            return { success: false, message: '密码至少需要6个字符' };
        }

        if (this.users[username]) {
            return { success: false, message: '用户名已存在' };
        }

        // 创建新用户
        this.users[username] = {
            username: username,
            password: password, // 在实际应用中应该加密
            createdAt: new Date().toISOString(),
            totalScore: 0,
            bestScore: 0,
            gamesPlayed: 0,
            kills: 0,
            deaths: 0,
            wins: 0,
            losses: 0
        };

        this.saveUsers();
        return { success: true, message: '注册成功' };
    }

    // 用户登录
    login(username, password) {
        if (!username || !password) {
            return { success: false, message: '用户名和密码不能为空' };
        }

        const user = this.users[username];
        if (!user) {
            return { success: false, message: '用户不存在' };
        }

        if (user.password !== password) {
            return { success: false, message: '密码错误' };
        }

        this.currentUser = user;
        this.isLoggedIn = true;
        
        // 保存登录状态
        try {
            localStorage.setItem('csShooterCurrentUser', username);
        } catch (error) {
            console.error('Failed to save login state:', error);
        }

        return { success: true, message: '登录成功', user: user };
    }

    // 自动登录（检查之前的登录状态）
    autoLogin() {
        try {
            const savedUsername = localStorage.getItem('csShooterCurrentUser');
            if (savedUsername && this.users[savedUsername]) {
                this.currentUser = this.users[savedUsername];
                this.isLoggedIn = true;
                return { success: true, user: this.currentUser };
            }
        } catch (error) {
            console.error('Failed to auto login:', error);
        }
        return { success: false };
    }

    // 用户登出
    logout() {
        this.currentUser = null;
        this.isLoggedIn = false;
        
        try {
            localStorage.removeItem('csShooterCurrentUser');
        } catch (error) {
            console.error('Failed to clear login state:', error);
        }
    }

    // 获取当前用户
    getCurrentUser() {
        return this.currentUser;
    }

    // 检查是否已登录
    getIsLoggedIn() {
        return this.isLoggedIn;
    }

    // 更新用户统计数据
    updateUserStats(stats) {
        if (!this.currentUser) return;

        const username = this.currentUser.username;
        if (this.users[username]) {
            // 更新统计数据
            if (stats.score !== undefined) {
                this.users[username].totalScore += stats.score;
                if (stats.score > this.users[username].bestScore) {
                    this.users[username].bestScore = stats.score;
                }
            }
            
            if (stats.kills !== undefined) {
                this.users[username].kills += stats.kills;
            }
            
            if (stats.deaths !== undefined) {
                this.users[username].deaths += stats.deaths;
            }
            
            if (stats.gameResult !== undefined) {
                this.users[username].gamesPlayed += 1;
                if (stats.gameResult === 'win') {
                    this.users[username].wins += 1;
                } else if (stats.gameResult === 'loss') {
                    this.users[username].losses += 1;
                }
            }

            // 更新当前用户对象
            this.currentUser = this.users[username];
            this.saveUsers();
        }
    }

    // 获取排行榜数据
    getLeaderboard(sortBy = 'bestScore', limit = 10) {
        const userList = Object.values(this.users);
        
        // 根据指定字段排序
        userList.sort((a, b) => {
            if (sortBy === 'kdr') {
                const aKDR = a.deaths > 0 ? a.kills / a.deaths : a.kills;
                const bKDR = b.deaths > 0 ? b.kills / b.deaths : b.kills;
                return bKDR - aKDR;
            }
            return b[sortBy] - a[sortBy];
        });

        return userList.slice(0, limit).map((user, index) => ({
            rank: index + 1,
            username: user.username,
            bestScore: user.bestScore,
            totalScore: user.totalScore,
            kills: user.kills,
            deaths: user.deaths,
            kdr: user.deaths > 0 ? (user.kills / user.deaths).toFixed(2) : user.kills.toFixed(2),
            wins: user.wins,
            losses: user.losses,
            gamesPlayed: user.gamesPlayed
        }));
    }

    // 获取所有用户（用于多人游戏）
    getAllUsers() {
        return Object.values(this.users);
    }

    // 根据用户名获取用户
    getUserByUsername(username) {
        return this.users[username] || null;
    }
}