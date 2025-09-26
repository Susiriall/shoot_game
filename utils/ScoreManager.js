class ScoreManager {
    constructor(userManager = null, gameMode = 'singleplayer') {
        this.userManager = userManager;
        this.gameMode = gameMode; // 'singleplayer' or 'multiplayer'
        this.currentScore = 0;
        this.totalScore = this.loadTotalScore();
        this.sessionStats = {
            kills: 0,
            deaths: 0,
            hits: 0,
            shots: 0,
            startTime: Date.now()
        };
    }

    loadTotalScore() {
        try {
            if (this.userManager && this.userManager.getCurrentUser()) {
                // 多用户模式：从用户数据加载
                return this.userManager.getCurrentUser().totalScore || 0;
            } else {
                // 单用户模式：从localStorage加载
                const savedScore = localStorage.getItem('csShooterTotalScore');
                return savedScore ? parseInt(savedScore, 10) : 0;
            }
        } catch (error) {
            console.error('Failed to load total score:', error);
            return 0;
        }
    }

    saveTotalScore() {
        try {
            if (this.userManager && this.userManager.getCurrentUser()) {
                // 多用户模式：保存到用户数据
                this.userManager.updateUserStats({
                    score: this.currentScore,
                    kills: this.sessionStats.kills,
                    deaths: this.sessionStats.deaths
                });
            } else {
                // 单用户模式：保存到localStorage
                localStorage.setItem('csShooterTotalScore', this.totalScore.toString());
            }
        } catch (error) {
            console.error('Failed to save total score:', error);
        }
    }

    addScore(points) {
        this.currentScore += points;
        return this.currentScore;
    }

    // 添加PvP击杀分数
    addKillScore(targetPlayer = null) {
        let points = 100; // 基础击杀分数
        
        if (this.gameMode === 'multiplayer' && targetPlayer) {
            // PvP模式：根据目标玩家等级调整分数
            const targetLevel = this.calculatePlayerLevel(targetPlayer);
            const currentLevel = this.calculatePlayerLevel(this.userManager?.getCurrentUser());
            
            if (targetLevel > currentLevel) {
                points *= 1.5; // 击杀更高等级玩家获得额外分数
            }
        }
        
        this.sessionStats.kills++;
        this.currentScore += points;
        return points;
    }

    // 记录死亡
    addDeath() {
        this.sessionStats.deaths++;
        
        // 在PvP模式中，死亡会扣除一些分数
        if (this.gameMode === 'multiplayer') {
            const penalty = Math.min(50, this.currentScore * 0.1); // 最多扣除50分或当前分数的10%
            this.currentScore = Math.max(0, this.currentScore - penalty);
        }
    }

    // 记录射击统计
    recordShot(hit = false) {
        this.sessionStats.shots++;
        if (hit) {
            this.sessionStats.hits++;
        }
    }

    // 计算玩家等级（基于总分）
    calculatePlayerLevel(player) {
        if (!player) return 1;
        const totalScore = player.totalScore || 0;
        return Math.floor(totalScore / 1000) + 1; // 每1000分升一级
    }

    // 获取准确率
    getAccuracy() {
        if (this.sessionStats.shots === 0) return 0;
        return (this.sessionStats.hits / this.sessionStats.shots * 100).toFixed(1);
    }

    // 获取K/D比率
    getKDRatio() {
        if (this.sessionStats.deaths === 0) {
            return this.sessionStats.kills;
        }
        return (this.sessionStats.kills / this.sessionStats.deaths).toFixed(2);
    }

    // 获取游戏时长（分钟）
    getGameDuration() {
        return Math.floor((Date.now() - this.sessionStats.startTime) / 60000);
    }

    getScore() {
        return this.currentScore;
    }

    getTotalScore() {
        return this.totalScore;
    }

    resetCurrentScore() {
        this.currentScore = 0;
        this.sessionStats = {
            kills: 0,
            deaths: 0,
            hits: 0,
            shots: 0,
            startTime: Date.now()
        };
    }

    finalizeScore(gameResult = null) {
        this.totalScore += this.currentScore;
        
        // 更新用户统计
        if (this.userManager && this.userManager.getCurrentUser()) {
            const stats = {
                score: this.currentScore,
                kills: this.sessionStats.kills,
                deaths: this.sessionStats.deaths
            };
            
            // 添加游戏结果（仅在PvP模式中）
            if (this.gameMode === 'multiplayer' && gameResult) {
                stats.gameResult = gameResult; // 'win' or 'loss'
            }
            
            this.userManager.updateUserStats(stats);
        } else {
            this.saveTotalScore();
        }
        
        return {
            currentScore: this.currentScore,
            totalScore: this.totalScore,
            sessionStats: { ...this.sessionStats },
            accuracy: this.getAccuracy(),
            kdr: this.getKDRatio(),
            duration: this.getGameDuration()
        };
    }

    // 获取详细的游戏统计
    getDetailedStats() {
        return {
            currentScore: this.currentScore,
            totalScore: this.totalScore,
            kills: this.sessionStats.kills,
            deaths: this.sessionStats.deaths,
            hits: this.sessionStats.hits,
            shots: this.sessionStats.shots,
            accuracy: this.getAccuracy(),
            kdr: this.getKDRatio(),
            duration: this.getGameDuration(),
            level: this.calculatePlayerLevel(this.userManager?.getCurrentUser())
        };
    }

    // 设置游戏模式
    setGameMode(mode) {
        this.gameMode = mode;
    }

    // 获取游戏模式
    getGameMode() {
        return this.gameMode;
    }
}
