function App() {
    const [gameState, setGameState] = React.useState({
        health: 100,
        ammo: Infinity,
        grenades: 6,
        kills: 0,
        isAiming: false,
        isMuted: false,
        score: 0,
        isGameOver: false,
        isGameStarted: false,
        // 新增用户系统状态
        isAuthenticated: false, // 改名为更清晰的认证状态
        currentUser: null,
        gameMode: null, // 'singleplayer' or 'multiplayer'
        showModeSelection: false,
        showLeaderboard: false,
        showMultiplayerLobby: false, // 新增多人游戏大厅状态
        multiplayerPlayers: new Map() // 存储其他玩家
    });

    const gameManagersRef = React.useRef({
        world: null,
        player: null,
        enemyManager: null,
        bulletManager: null,
        grenadeManager: null,
        weapon: null,
        soundManager: null,
        blimp: null,
        scoreManager: null,
        confettiEffects: [],
        animationId: null,
        isInitialized: false,
        clickHandler: null,
        lastShotTime: 0,
        pointerLockManager: null,
        // 新增管理器
        userManager: new UserManager(),
        webSocketManager: null
    });

    // 用户认证处理
    const handleAuthenticated = (user) => {
        setGameState(prevState => ({
            ...prevState,
            isAuthenticated: true,
            currentUser: user,
            showModeSelection: true
        }));
    };

    // 用户登出处理
    const handleLogout = () => {
        gameManagersRef.current.userManager.logout();
        
        // 断开WebSocket连接
        if (gameManagersRef.current.webSocketManager) {
            gameManagersRef.current.webSocketManager.disconnect();
            gameManagersRef.current.webSocketManager = null;
        }
        
        setGameState(prevState => ({
            ...prevState,
            isAuthenticated: false,
            currentUser: null,
            showModeSelection: false,
            showLeaderboard: false,
            gameMode: null,
            isGameStarted: false,
            isGameOver: false
        }));
    };

    // 游戏模式选择处理
    const handleModeSelection = (mode) => {
        setGameState(prevState => ({
            ...prevState,
            gameMode: mode,
            showModeSelection: false
        }));
        
        if (mode === 'multiplayer') {
            // 显示多人游戏大厅而不是直接开始游戏
            setGameState(prevState => ({
                ...prevState,
                showMultiplayerLobby: true
            }));
            initializeMultiplayer();
        } else {
            setGameState(prevState => ({
                ...prevState,
                isGameStarted: true
            }));
            initializeGame();
        }
    };

    // 从多人大厅开始游戏
    const handleStartMultiplayerGame = () => {
        console.log('🎮 App: 开始多人游戏');
        
        // 发送游戏开始请求到服务器
        if (gameManagersRef.current.webSocketManager && gameManagersRef.current.webSocketManager.sendGameStart) {
            gameManagersRef.current.webSocketManager.sendGameStart();
        } else {
            // 本地模式直接开始
            setGameState(prevState => ({
                ...prevState,
                showMultiplayerLobby: false,
                isGameStarted: true
            }));
            initializeGame('multiplayer');
        }
    };

    // 从多人大厅返回模式选择
    const handleBackFromLobby = () => {
        // 断开WebSocket连接
        if (gameManagersRef.current.webSocketManager) {
            gameManagersRef.current.webSocketManager.disconnect();
            gameManagersRef.current.webSocketManager = null;
        }
        
        setGameState(prevState => ({
            ...prevState,
            showMultiplayerLobby: false,
            showModeSelection: true,
            gameMode: null
        }));
    };

    // 显示排行榜
    const handleShowLeaderboard = () => {
        setGameState(prevState => ({
            ...prevState,
            showLeaderboard: true
        }));
    };

    // 隐藏排行榜
    const handleHideLeaderboard = () => {
        setGameState(prevState => ({
            ...prevState,
            showLeaderboard: false
        }));
    };

    // 初始化多人游戏
    const initializeMultiplayer = () => {
        console.log('🎮 App: 初始化多人游戏');
        
        // 检查是否有真实的WebSocket服务器管理器
        let webSocketManager;
        if (window.RealTimeWebSocketManager) {
            console.log('🌐 App: 使用真实WebSocket服务器');
            webSocketManager = new RealTimeWebSocketManager();
        } else {
            console.log('🏠 App: 使用本地WebSocket管理器');
            webSocketManager = new WebSocketManager();
        }
        
        gameManagersRef.current.webSocketManager = webSocketManager;
        
        // 设置全局事件监听器来处理跨实例通信
        const handleMultiplayerEvent = (event) => {
            const { type, data, targetPlayerId, fromPlayerId } = event.detail;
            
            // 只处理发给当前玩家的消息或广播消息
            if (targetPlayerId && targetPlayerId !== webSocketManager.playerId) return;
            
            console.log('App收到多人游戏事件:', type, data);
            
            switch (type) {
                case 'playerJoin':
                    if (gameManagersRef.current.world && gameManagersRef.current.world.scene) {
                        const multiplayerPlayer = new MultiplayerPlayer(gameManagersRef.current.world.scene, data);
                        setGameState(prevState => {
                            const newPlayers = new Map(prevState.multiplayerPlayers);
                            newPlayers.set(data.id, multiplayerPlayer);
                            return {
                                ...prevState,
                                multiplayerPlayers: newPlayers
                            };
                        });
        
        webSocketManager.setCallback('onError', (error) => {
            console.error('❌ App: WebSocket连接错误:', error);
        });
                    }
                    break;
                    
                case 'playerLeave':
                    setGameState(prevState => {
                        const newPlayers = new Map(prevState.multiplayerPlayers);
                        const player = newPlayers.get(data.playerId);
                        if (player) {
                            player.destroy();
                            newPlayers.delete(data.playerId);
                        }
                        return {
                            ...prevState,
                            multiplayerPlayers: newPlayers
                        };
                    });
                    break;
                    
                case 'playerUpdate':
                    setGameState(prevState => {
                        const player = prevState.multiplayerPlayers.get(data.playerId);
                        if (player) {
                            player.updatePlayerData(data);
                        }
                        return prevState;
                    });
                    break;
                    
                case 'roomUpdate':
                    // 房间更新事件，可以用于同步房间状态
                    console.log('房间状态更新:', data);
                    break;
            }
        };
        
        window.addEventListener('multiplayerEvent', handleMultiplayerEvent);
        
        // 设置WebSocket回调
        webSocketManager.setCallback('onConnect', (data) => {
            console.log('✅ App: 连接到多人游戏服务器成功:', data);
            console.log('👥 App: 房间玩家列表:', data.roomPlayers);
            // 连接成功后不立即初始化游戏，等待在大厅中手动开始
        });
        
        webSocketManager.setCallback('onPlayerJoin', (playerData) => {
            console.log('👤 App: 玩家加入:', playerData);
            
            // 只有在游戏已经开始时才创建玩家模型
            if (gameState.isGameStarted && gameManagersRef.current.world && gameManagersRef.current.world.scene) {
                console.log('🎭 App: 游戏中玩家加入，创建3D模型:', playerData.username);
                const multiplayerPlayer = new MultiplayerPlayer(gameManagersRef.current.world.scene, playerData);
                setGameState(prevState => {
                    const newPlayers = new Map(prevState.multiplayerPlayers);
                    newPlayers.set(playerData.id, multiplayerPlayer);
                    console.log('➕ App: 添加多人游戏玩家到状态:', playerData.username);
                    return {
                        ...prevState,
                        multiplayerPlayers: newPlayers
                    };
                });
            } else {
                console.log('⏳ App: 游戏未开始，暂不创建玩家模型');
            }
        });
        
        webSocketManager.setCallback('onPlayerLeave', (playerData) => {
            console.log('👋 App: 玩家离开:', playerData);
            setGameState(prevState => {
                const newPlayers = new Map(prevState.multiplayerPlayers);
                const player = newPlayers.get(playerData.playerId);
                if (player) {
                    player.destroy();
                    newPlayers.delete(playerData.playerId);
                    console.log('➖ App: 从状态中移除玩家:', playerData.playerId);
                }
                return {
                    ...prevState,
                    multiplayerPlayers: newPlayers
                };
            });
        });
        
        webSocketManager.setCallback('onGameStart', (data) => {
            console.log('🎮 App: 收到游戏开始事件', data);
            
            // 先初始化游戏场景
            initializeGame('multiplayer');
            
            // 然后创建所有现有玩家的3D模型
            if (data.players && gameManagersRef.current.world && gameManagersRef.current.world.scene) {
                console.log('👥 App: 创建现有玩家模型', data.players);
                
                setGameState(prevState => {
                    const newPlayers = new Map();
                    
                    data.players.forEach(playerData => {
                        // 不为自己创建模型
                        if (playerData.id !== webSocketManager.playerId) {
                            console.log('🎭 App: 为玩家创建3D模型:', playerData.username);
                            const multiplayerPlayer = new MultiplayerPlayer(gameManagersRef.current.world.scene, playerData);
                            newPlayers.set(playerData.id, multiplayerPlayer);
                        }
                    });
                    
                    return {
                        ...prevState,
                        showMultiplayerLobby: false,
                        isGameStarted: true,
                        multiplayerPlayers: newPlayers
                    };
                });
            } else {
                // 如果没有玩家数据，只是开始游戏
                setGameState(prevState => ({
                    ...prevState,
                    showMultiplayerLobby: false,
                    isGameStarted: true
                }));
            }
        });
        
        webSocketManager.setCallback('onPlayerUpdate', (playerData) => {
            setGameState(prevState => {
                const player = prevState.multiplayerPlayers.get(playerData.playerId);
                if (player) {
                    player.updatePlayerData(playerData);
                }
                return prevState;
            });
        });
        
        webSocketManager.setCallback('onPlayerShoot', (shootData) => {
            const player = gameState.multiplayerPlayers.get(shootData.playerId);
            if (player) {
                player.showShootEffect(shootData);
            }
        });
        
        webSocketManager.setCallback('onPlayerHit', (hitData) => {
            if (hitData.targetId === webSocketManager.playerId) {
                // 当前玩家被击中
                const damage = hitData.damage || 25;
                const newHealth = Math.max(0, gameManagersRef.current.player.health - damage);
                gameManagersRef.current.player.health = newHealth;
                
                setGameState(prevState => ({
                    ...prevState,
                    health: newHealth
                }));
                
                if (newHealth <= 0) {
                    handleGameOver('loss');
                }
            } else {
                // 其他玩家被击中
                const player = gameState.multiplayerPlayers.get(hitData.targetId);
                if (player) {
                    player.showHitEffect();
                }
            }
        });
        
        // 连接到服务器
        const currentUser = gameManagersRef.current.userManager.getCurrentUser();
        console.log('🔗 App: 开始连接到多人游戏服务器', { username: currentUser.username });
        
        if (webSocketManager.connectToMultiplayer) {
            // 使用真实WebSocket服务器的异步连接
            webSocketManager.connectToMultiplayer(currentUser.username, 'multiplayer')
                .then(() => {
                    console.log('✅ App: 多人游戏连接成功');
                })
                .catch((error) => {
                    console.error('❌ App: 多人游戏连接失败:', error);
                });
        } else {
            // 使用本地WebSocket管理器的同步连接
            webSocketManager.connect(currentUser.username, 'multiplayer');
        }
        
        // 清理函数
        return () => {
            window.removeEventListener('multiplayerEvent', handleMultiplayerEvent);
        };
    };

    const handleToggleMute = () => {
        if (gameManagersRef.current.soundManager) {
            const newMuteState = gameManagersRef.current.soundManager.toggleMute();
            setGameState(prevState => ({
                ...prevState,
                isMuted: newMuteState
            }));
        }
    };

    const handleRestart = () => {
        // Reset game state but keep total score
        if (gameManagersRef.current.scoreManager) {
            gameManagersRef.current.scoreManager.resetCurrentScore();
        }
        
        setGameState(prevState => ({
            ...prevState,
            health: 100,
            grenades: 6,
            kills: 0,
            score: 0,
            isGameOver: false,
            isGameStarted: true
        }));
        
        // Reset game components
        if (gameManagersRef.current.enemyManager) {
            gameManagersRef.current.enemyManager.reset();
        }
        
        if (gameManagersRef.current.bulletManager) {
            gameManagersRef.current.bulletManager.reset();
        }
        
        if (gameManagersRef.current.grenadeManager) {
            gameManagersRef.current.grenadeManager.reset();
        }
        
        if (gameManagersRef.current.player) {
            gameManagersRef.current.player.health = 100;
            gameManagersRef.current.player.grenades = 6;
        }
        
        // Initialize pointer lock manager if needed
        if (!gameManagersRef.current.pointerLockManager) {
            gameManagersRef.current.pointerLockManager = new PointerLockManager();
        }
        
        // Restart game loop if it was stopped
        if (!gameManagersRef.current.animationId) {
            startGameLoop();
        }
    };

    const handleStartGame = () => {
        setGameState(prevState => ({
            ...prevState,
            isGameStarted: true
        }));
        initializeGame();
    };

    const initializeGame = (gameMode = 'singleplayer') => {
        if (gameManagersRef.current.isInitialized) {
            // Clean up existing game instance
            if (gameManagersRef.current.animationId) {
                cancelAnimationFrame(gameManagersRef.current.animationId);
            }
            // Clean up existing controls
            cleanupControls();
            // Remove existing click handler
            if (gameManagersRef.current.clickHandler) {
                document.removeEventListener('click', gameManagersRef.current.clickHandler);
            }
            // Clean up pointer lock manager
            if (gameManagersRef.current.pointerLockManager) {
                gameManagersRef.current.pointerLockManager.cleanup();
            }
        }

        const world = new World();
        const collisionSystem = world.getCollisionSystem();
        const player = new Player(collisionSystem);
        const weapon = new Weapon(world.scene);
        
        // 只在单人模式下创建敌人管理器
        let enemyManager = null;
        if (gameMode !== 'multiplayer') {
            enemyManager = new EnemyManager(world.scene, collisionSystem);
        }
        
        const bulletManager = new BulletManager(world.scene);
        const grenadeManager = new GrenadeManager(world.scene);
        const soundManager = new SoundManager();
        const blimp = new Blimp(world.scene);
        
        // 创建ScoreManager时传入userManager和gameMode
        const scoreManager = new ScoreManager(
            gameManagersRef.current.userManager, 
            gameMode
        );
        
        const pointerLockManager = new PointerLockManager();

        // Create new click handler (for initial click to lock pointer)
        const clickHandler = (event) => {
            if (!document.pointerLockElement) {
                const rootElement = document.getElementById('root');
                if (rootElement && pointerLockManager) {
                    try {
                        pointerLockManager.lock(rootElement);
                    } catch (error) {
                        console.error('Failed to acquire pointer lock:', error);
                    }
                }
                return;
            }
        };
        
        gameManagersRef.current.clickHandler = clickHandler;

        // Store managers in ref - 保留userManager和webSocketManager
        const existingUserManager = gameManagersRef.current.userManager;
        const existingWebSocketManager = gameManagersRef.current.webSocketManager;
        
        gameManagersRef.current = {
            world,
            player,
            enemyManager,
            bulletManager,
            grenadeManager,
            weapon,
            soundManager,
            blimp,
            scoreManager,
            pointerLockManager,
            confettiEffects: [],
            animationId: null,
            isInitialized: true,
            clickHandler,
            lastShotTime: 0,
            userManager: existingUserManager,
            webSocketManager: existingWebSocketManager
        };

        // Set up new controls
        setupControls();

        // 只在单人模式下设置敌人管理器回调
        if (enemyManager) {
            // Set up kill callback for grenades
            grenadeManager.setKillCallback((killCount, extraScore = 1) => {
                if (killCount > 0) {
                    console.log("Playing kill sound from grenade kill");
                    soundManager.playSound('killSound', 0.7);
                    
                    // Add score for grenade kills, with bonus for giants
                    const earnedPoints = killCount * 100 * extraScore;
                    const newScore = scoreManager.addScore(earnedPoints);
                    
                    setGameState(prevState => ({
                        ...prevState,
                        kills: prevState.kills + killCount,
                        score: newScore
                    }));
                }
            });

            enemyManager.setPlayerCollisionCallback((damageMultiplier = 1) => {
                const damage = 10 * damageMultiplier;
                const newHealth = Math.max(0, player.health - damage);
                player.health = newHealth;
                
                setGameState(prevState => ({
                    ...prevState,
                    health: newHealth
                }));
                
                // Check if player died
                if (newHealth <= 0) {
                    handleGameOver();
                }
            });
        }

        // Add click handler for pointer lock
        document.addEventListener('click', clickHandler);

        // Set up resize handler
        window.addEventListener('resize', handleResize);

        player.camera.aspect = window.innerWidth / window.innerHeight;
        player.camera.updateProjectionMatrix();

        startGameLoop();
    };

    const handleGameOver = () => {
        // Stop the game loop
        if (gameManagersRef.current.animationId) {
            cancelAnimationFrame(gameManagersRef.current.animationId);
            gameManagersRef.current.animationId = null;
        }
        
        // Finalize the score
        const { currentScore, totalScore } = gameManagersRef.current.scoreManager.finalizeScore();
        
        // Exit pointer lock
        if (gameManagersRef.current.pointerLockManager) {
            gameManagersRef.current.pointerLockManager.unlock();
        }
        
        // Show game over screen
        setGameState(prevState => ({
            ...prevState,
            isGameOver: true,
            health: 0,
            score: currentScore
        }));
    };

    // Function to handle shooting logic
    const handleShooting = () => {
        const {
            player,
            bulletManager,
            enemyManager,
            soundManager,
            scoreManager,
            world,
            webSocketManager
        } = gameManagersRef.current;
        
        if (player.shoot()) {
            console.log("Playing gunfire sound");
            soundManager.playSound('gunfire', 0.5);
            
            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(new THREE.Vector2(0, 0), player.camera);
            
            const bulletPosition = new THREE.Vector3();
            bulletPosition.copy(player.camera.position);
            const bulletDirection = new THREE.Vector3();
            raycaster.ray.direction.normalize();
            bulletDirection.copy(raycaster.ray.direction);
            
            bulletManager.createBullet(bulletPosition, bulletDirection);
            
            // 在多人模式下发送射击数据
            if (webSocketManager && gameState.gameMode === 'multiplayer') {
                const shootData = {
                    position: bulletPosition,
                    direction: bulletDirection,
                    timestamp: Date.now()
                };
                
                if (webSocketManager.sendPlayerShoot) {
                    webSocketManager.sendPlayerShoot(shootData);
                } else if (webSocketManager.sendShootData) {
                    webSocketManager.sendShootData(shootData);
                }
            }
            
            // 只在单人模式下处理敌人击中
            if (enemyManager) {
                const hitResult = enemyManager.handleShot(raycaster);
                if (hitResult.hit) {
                    console.log("Enemy hit! Playing kill sound");
                    soundManager.playSound('killSound', 0.7);
                    
                    // Add score for the kill, with multiplier for giants
                    const earnedPoints = 100 * (hitResult.scoreMultiplier || 1);
                    const newScore = scoreManager.addScore(earnedPoints);
                    
                    // Create special confetti effect for giant kills
                    if (hitResult.position) {
                        const isGiantKill = (hitResult.scoreMultiplier > 1);
                        const confettiEffect = new ConfettiEffect(
                            world.scene, 
                            hitResult.position,
                            isGiantKill ? 200 : 100,  // More particles for giants
                            isGiantKill              // Flag for special giant effect
                        );
                        gameManagersRef.current.confettiEffects.push(confettiEffect);
                    }
                    
                    // 直接尝试使用新的Audio对象播放击杀音效作为备份
                    try {
                        const backupKillSound = new Audio('sounds/mixkit-winning-chimes-2015.mp3');
                        backupKillSound.volume = 0.7;
                        backupKillSound.play().catch(e => console.warn('Backup kill sound failed:', e));
                    } catch (e) {
                        console.error('Error playing backup kill sound:', e);
                    }
                     setGameState(prevState => ({
                         ...prevState,
                         kills: prevState.kills + 1,
                         score: newScore
                     }));
                 }
             }
            
            // Update last shot time
            gameManagersRef.current.lastShotTime = Date.now();
            return true;
        }
        return false;
    };

    const handleResize = () => {
        const { player } = gameManagersRef.current;
        if (player) {
            player.camera.aspect = window.innerWidth / window.innerHeight;
            player.camera.updateProjectionMatrix();
        }
    };

    const startGameLoop = () => {
        let lastTime = 0;
        const {
            world,
            player,
            weapon,
            enemyManager,
            bulletManager,
            grenadeManager,
            soundManager,
            blimp,
            pointerLockManager,
            webSocketManager
        } = gameManagersRef.current;

        const animate = (currentTime) => {
            // Check if game is paused (pointer lock lost)
            if (!document.pointerLockElement) {
                gameManagersRef.current.animationId = requestAnimationFrame(animate);
                return;
            }

            // Check if player health is zero
            if (player.health <= 0) {
                handleGameOver();
                return;
            }
            
            player.update(controls);
            
            // Update aiming state in game state
            setGameState(prevState => {
                if (prevState.isAiming !== controls.aim) {
                    return { ...prevState, isAiming: controls.aim };
                }
                return prevState;
            });
            
            // Handle continuous shooting when left mouse button is held down
            if (controls.shoot && document.pointerLockElement) {
                // Check if enough time has passed since last shot (respects player's shooting cooldown)
                const currentTime = Date.now();
                if (currentTime - gameManagersRef.current.lastShotTime >= player.shootingCooldown) {
                    handleShooting();
                }
            }
            
            if (controls.grenade) {
                if (player.throwGrenade()) {
                    console.log("Playing grenade throw sound");
                    soundManager.playSound('grenadeThrow', 0.7);
                    const grenadePosition = player.camera.position.clone();
                    const grenadeDirection = new THREE.Vector3(0, 0, -1);
                    grenadeDirection.applyQuaternion(player.camera.quaternion);
                    grenadeManager.throwGrenade(grenadePosition, grenadeDirection);
                    
                    setGameState(prevState => ({
                        ...prevState,
                        grenades: player.grenades
                    }));
                }
                controls.grenade = false;
            }
            
            // Handle missile command
            if (controls.missile) {
                const missileStatus = blimp.getMissileStatus();
                if (missileStatus.ready) {
                    // Play missile launch sound
                    console.log("Playing missile launch sound");
                    soundManager.playSound('missileLaunch', 1.0);
                    
                    // Create an explosion effect at the target location
                    blimp.fireMissile(enemyManager.enemies, (position) => {
                        // Play explosion sound
                        soundManager.playSound('explosion', 1.0);
                        
                        // Create explosion effect
                        const missileEffect = new MissileEffect(world.scene, position, blimp.missileExplosionRadius);
                        gameManagersRef.current.confettiEffects.push(missileEffect);
                        
                        // Handle damage to enemies
                        const killResult = enemyManager.handleGrenadeExplosion(position, blimp.missileExplosionRadius);
                        const killCount = killResult.count;
                        
                        if (killCount > 0) {
                            console.log("Missile killed enemies:", killCount);
                            soundManager.playSound('killSound', 0.8);
                            
                            // Add score for missile kills with bonus for giants
                            const extraScore = killResult.giantKilled ? 10 : 1;
                            const earnedPoints = killCount * 150 * extraScore; // More points than grenade kills
                            const newScore = gameManagersRef.current.scoreManager.addScore(earnedPoints);
                            
                            setGameState(prevState => ({
                                ...prevState,
                                kills: prevState.kills + killCount,
                                score: newScore
                            }));
                        }
                    });
                }
                controls.missile = false;
            }

            weapon.update(player.camera);
            
            // 只在单人模式下更新敌人管理器
            if (enemyManager) {
                enemyManager.update(player.camera.position, currentTime);
            }
            
            bulletManager.update();
            
            // Update flying blimp
            blimp.update();
            
            // 手榴弹更新 - 在多人模式下传入null而不是enemyManager
            grenadeManager.update(enemyManager, (position) => {
                console.log("Playing explosion sound");
                soundManager.playSound('explosion', 0.8);
            });
            
            // Update confetti effects
            gameManagersRef.current.confettiEffects = gameManagersRef.current.confettiEffects.filter(effect => effect.update());
            
            // 在多人模式下发送玩家位置更新
            if (webSocketManager && gameState.gameMode === 'multiplayer') {
                const playerData = {
                    position: player.camera.position,
                    rotation: { 
                        x: player.pitchAngle, 
                        y: player.yawAngle, 
                        z: 0 
                    },
                    health: player.health
                };
                
                if (webSocketManager.sendPlayerUpdate) {
                    webSocketManager.sendPlayerUpdate(playerData);
                }
            }
            
            // 更新多人游戏玩家
            if (gameState.gameMode === 'multiplayer' && gameState.multiplayerPlayers) {
                gameState.multiplayerPlayers.forEach(multiplayerPlayer => {
                    if (multiplayerPlayer && multiplayerPlayer.update) {
                        multiplayerPlayer.update();
                    }
                });
            }
            
            // Update missile status in UI
            setGameState(prevState => {
                const missileStatus = blimp.getMissileStatus();
                if (JSON.stringify(prevState.missileStatus) !== JSON.stringify(missileStatus)) {
                    return { ...prevState, missileStatus };
                }
                return prevState;
            });
            
            world.render(player.camera);
            
            lastTime = currentTime;
            gameManagersRef.current.animationId = requestAnimationFrame(animate);
        };

        gameManagersRef.current.animationId = requestAnimationFrame(animate);
    };

    React.useEffect(() => {
        // 监听来自调试窗口的消息
        const handleMessage = (event) => {
            if (event.data.type === 'REQUEST_ROOM_DATA') {
                // 发送房间数据给调试窗口
                const rooms = [];
                if (window.globalGameRooms) {
                    for (let [roomId, room] of window.globalGameRooms) {
                        rooms.push({
                            id: roomId,
                            gameMode: room.gameMode,
                            players: Array.from(room.players.values()),
                            maxPlayers: room.maxPlayers,
                            createdAt: room.createdAt
                        });
                    }
                }
                event.source.postMessage({
                    type: 'ROOM_UPDATE',
                    rooms: rooms
                }, '*');
            }
        };

        window.addEventListener('message', handleMessage);

        // 清理函数
        return () => {
            // Clean up event listeners and game resources
            if (gameManagersRef.current.animationId) {
                cancelAnimationFrame(gameManagersRef.current.animationId);
            }
            if (gameManagersRef.current.clickHandler) {
                document.removeEventListener('click', gameManagersRef.current.clickHandler);
            }
            if (gameManagersRef.current.pointerLockManager) {
                gameManagersRef.current.pointerLockManager.cleanup();
            }
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('message', handleMessage);
            cleanupControls();
        };
    }, []);

    return (
        <div>
            {/* 认证界面 */}
            {!gameState.isAuthenticated && (
                <AuthScreen 
                    onAuthenticated={handleAuthenticated}
                    userManager={gameManagersRef.current.userManager}
                />
            )}
            
            {/* 游戏模式选择界面 */}
            {gameState.isAuthenticated && gameState.showModeSelection && (
                <GameModeSelection 
                    onSelectMode={handleModeSelection}
                    currentUser={gameState.currentUser}
                    onLogout={handleLogout}
                    onShowLeaderboard={handleShowLeaderboard}
                />
            )}
            
            {/* 多人游戏大厅 */}
            {gameState.showMultiplayerLobby && (
                <MultiplayerLobby 
                    webSocketManager={gameManagersRef.current.webSocketManager}
                    onStartGame={handleStartMultiplayerGame}
                    onBack={handleBackFromLobby}
                    currentUser={gameState.currentUser}
                />
            )}
            
            {/* 排行榜 */}
            {gameState.showLeaderboard && (
                <Leaderboard 
                    userManager={gameManagersRef.current.userManager}
                    onClose={handleHideLeaderboard}
                    currentUser={gameState.currentUser}
                />
            )}
            
            {/* 游戏界面 */}
            {gameState.isGameStarted && gameState.isAuthenticated && (
                <React.Fragment>
                    <GameUI 
                        health={gameState.health} 
                        ammo={gameState.ammo} 
                        kills={gameState.kills} 
                        grenades={gameState.grenades}
                        isAiming={gameState.isAiming}
                        isMuted={gameState.isMuted}
                        onToggleMute={handleToggleMute}
                        score={gameState.score}
                        missileStatus={gameState.missileStatus}
                    />
                    <GameOverlay 
                        isGameOver={gameState.isGameOver}
                        onRestart={handleRestart}
                        currentScore={gameState.score}
                        totalScore={gameManagersRef.current.scoreManager ? gameManagersRef.current.scoreManager.getTotalScore() : 0}
                    />
                </React.Fragment>
            )}
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
