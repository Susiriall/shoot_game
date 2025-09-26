class MultiplayerPlayer {
    constructor(scene, playerData) {
        this.scene = scene;
        this.playerId = playerData.id;
        this.username = playerData.username;
        this.health = playerData.health || 100;
        this.maxHealth = 100;
        
        // 位置和旋转
        this.position = new THREE.Vector3(
            playerData.position?.x || 0,
            playerData.position?.y || 2,
            playerData.position?.z || 0
        );
        this.rotation = new THREE.Euler(
            playerData.rotation?.x || 0,
            playerData.rotation?.y || 0,
            playerData.rotation?.z || 0
        );
        
        // 插值相关
        this.targetPosition = this.position.clone();
        this.targetRotation = this.rotation.clone();
        this.interpolationSpeed = 0.1;
        
        // 创建玩家模型
        this.createPlayerModel();
        this.createNameTag();
        this.createHealthBar();
        
        // 射击效果
        this.muzzleFlash = null;
        this.lastShotTime = 0;
        
        // 动画状态
        this.isMoving = false;
        this.lastUpdateTime = Date.now();
    }

    // 创建玩家3D模型
    createPlayerModel() {
        // 创建玩家组
        this.playerGroup = new THREE.Group();
        
        // 身体（圆柱体）- 黑色衣服
        const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.3, 1.5, 8);
        const bodyMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x1a1a1a // 深黑色衣服
        });
        this.body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.body.position.y = 0.75;
        this.playerGroup.add(this.body);
        
        // 头部（球体）
        const headGeometry = new THREE.SphereGeometry(0.25, 8, 6);
        const headMaterial = new THREE.MeshLambertMaterial({ 
            color: 0xffdbac 
        });
        this.head = new THREE.Mesh(headGeometry, headMaterial);
        this.head.position.y = 1.75;
        this.playerGroup.add(this.head);
        
        // 手臂（黑色）
        const armGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6);
        const armMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x1a1a1a // 黑色袖子
        });
        
        // 左臂
        this.leftArm = new THREE.Mesh(armGeometry, armMaterial);
        this.leftArm.position.set(-0.4, 1.2, 0);
        this.leftArm.rotation.z = Math.PI / 6;
        this.playerGroup.add(this.leftArm);
        
        // 右臂
        this.rightArm = new THREE.Mesh(armGeometry, armMaterial);
        this.rightArm.position.set(0.4, 1.2, 0);
        this.rightArm.rotation.z = -Math.PI / 6;
        this.playerGroup.add(this.rightArm);
        
        // 腿部（黑色裤子）
        const legGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6);
        const legMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x0d0d0d // 深黑色裤子
        });
        
        // 左腿
        this.leftLeg = new THREE.Mesh(legGeometry, legMaterial);
        this.leftLeg.position.set(-0.15, 0.4, 0);
        this.playerGroup.add(this.leftLeg);
        
        // 右腿
        this.rightLeg = new THREE.Mesh(legGeometry, legMaterial);
        this.rightLeg.position.set(0.15, 0.4, 0);
        this.playerGroup.add(this.rightLeg);
        
        // 武器（长方体）
        const weaponGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.8);
        const weaponMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x333333 
        });
        this.weapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
        this.weapon.position.set(0.4, 1.2, 0);
        this.weapon.rotation.z = Math.PI / 6;
        this.playerGroup.add(this.weapon);
        
        // 创建红色轮廓效果（敌对玩家标识）
        this.createEnemyOutline();
        
        // 设置初始位置和旋转
        this.playerGroup.position.copy(this.position);
        this.playerGroup.rotation.copy(this.rotation);
        
        // 添加到场景
        this.scene.add(this.playerGroup);
    }
    
    // 创建敌对玩家红色轮廓
    createEnemyOutline() {
        // 为每个身体部位创建红色轮廓
        const outlineMaterial = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            side: THREE.BackSide,
            transparent: true,
            opacity: 0.3
        });
        
        // 身体轮廓
        const bodyOutlineGeometry = new THREE.CylinderGeometry(0.32, 0.32, 1.52, 8);
        this.bodyOutline = new THREE.Mesh(bodyOutlineGeometry, outlineMaterial);
        this.bodyOutline.position.copy(this.body.position);
        this.playerGroup.add(this.bodyOutline);
        
        // 头部轮廓
        const headOutlineGeometry = new THREE.SphereGeometry(0.27, 8, 6);
        this.headOutline = new THREE.Mesh(headOutlineGeometry, outlineMaterial);
        this.headOutline.position.copy(this.head.position);
        this.playerGroup.add(this.headOutline);
        
        // 手臂轮廓
        const armOutlineGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.62, 6);
        
        this.leftArmOutline = new THREE.Mesh(armOutlineGeometry, outlineMaterial);
        this.leftArmOutline.position.copy(this.leftArm.position);
        this.leftArmOutline.rotation.copy(this.leftArm.rotation);
        this.playerGroup.add(this.leftArmOutline);
        
        this.rightArmOutline = new THREE.Mesh(armOutlineGeometry, outlineMaterial);
        this.rightArmOutline.position.copy(this.rightArm.position);
        this.rightArmOutline.rotation.copy(this.rightArm.rotation);
        this.playerGroup.add(this.rightArmOutline);
        
        // 腿部轮廓
        const legOutlineGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.82, 6);
        
        this.leftLegOutline = new THREE.Mesh(legOutlineGeometry, outlineMaterial);
        this.leftLegOutline.position.copy(this.leftLeg.position);
        this.playerGroup.add(this.leftLegOutline);
        
        this.rightLegOutline = new THREE.Mesh(legOutlineGeometry, outlineMaterial);
        this.rightLegOutline.position.copy(this.rightLeg.position);
        this.playerGroup.add(this.rightLegOutline);
    }

    // 创建玩家名称标签
    createNameTag() {
        // 创建画布
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        
        // 绘制背景
        context.fillStyle = 'rgba(0, 0, 0, 0.7)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制文字
        context.fillStyle = 'white';
        context.font = '24px Arial';
        context.textAlign = 'center';
        context.fillText(this.username, canvas.width / 2, canvas.height / 2 + 8);
        
        // 创建纹理和材质
        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ 
            map: texture,
            transparent: true
        });
        
        // 创建精灵
        this.nameTag = new THREE.Sprite(material);
        this.nameTag.position.set(0, 2.5, 0);
        this.nameTag.scale.set(2, 0.5, 1);
        this.playerGroup.add(this.nameTag);
    }

    // 创建血量条
    createHealthBar() {
        // 创建画布
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 128;
        canvas.height = 16;
        
        this.healthBarCanvas = canvas;
        this.healthBarContext = context;
        
        // 创建纹理和材质
        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ 
            map: texture,
            transparent: true
        });
        
        // 创建精灵
        this.healthBar = new THREE.Sprite(material);
        this.healthBar.position.set(0, 2.2, 0);
        this.healthBar.scale.set(1, 0.125, 1);
        this.playerGroup.add(this.healthBar);
        
        // 初始绘制
        this.updateHealthBar();
    }

    // 更新血量条
    updateHealthBar() {
        const context = this.healthBarContext;
        const canvas = this.healthBarCanvas;
        
        // 清除画布
        context.clearRect(0, 0, canvas.width, canvas.height);
        
        // 绘制背景
        context.fillStyle = 'rgba(0, 0, 0, 0.7)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制血量条
        const healthPercent = this.health / this.maxHealth;
        const barWidth = (canvas.width - 4) * healthPercent;
        
        // 根据血量设置颜色
        if (healthPercent > 0.6) {
            context.fillStyle = '#4CAF50'; // 绿色
        } else if (healthPercent > 0.3) {
            context.fillStyle = '#FF9800'; // 橙色
        } else {
            context.fillStyle = '#F44336'; // 红色
        }
        
        context.fillRect(2, 2, barWidth, canvas.height - 4);
        
        // 更新纹理
        this.healthBar.material.map.needsUpdate = true;
    }

    // 获取玩家颜色（基于ID生成）
    getPlayerColor() {
        const colors = [
            0x4CAF50, // 绿色
            0x2196F3, // 蓝色
            0xFF9800, // 橙色
            0x9C27B0, // 紫色
            0xF44336, // 红色
            0x00BCD4, // 青色
            0xFFEB3B, // 黄色
            0x795548  // 棕色
        ];
        
        // 基于玩家ID生成颜色索引
        let hash = 0;
        for (let i = 0; i < this.playerId.length; i++) {
            hash = this.playerId.charCodeAt(i) + ((hash << 5) - hash);
        }
        
        return colors[Math.abs(hash) % colors.length];
    }

    // 更新玩家数据
    updatePlayerData(playerData) {
        // 更新目标位置和旋转
        if (playerData.position) {
            this.targetPosition.set(
                playerData.position.x,
                playerData.position.y,
                playerData.position.z
            );
        }
        
        if (playerData.rotation) {
            this.targetRotation.set(
                playerData.rotation.x,
                playerData.rotation.y,
                playerData.rotation.z
            );
        }
        
        // 更新血量
        if (playerData.health !== undefined && playerData.health !== this.health) {
            this.health = Math.max(0, Math.min(this.maxHealth, playerData.health));
            this.updateHealthBar();
        }
        
        // 检查是否在移动
        const currentTime = Date.now();
        const timeDelta = currentTime - this.lastUpdateTime;
        if (timeDelta > 0) {
            const distance = this.position.distanceTo(this.targetPosition);
            this.isMoving = distance > 0.1;
        }
        this.lastUpdateTime = currentTime;
    }

    // 更新玩家（每帧调用）
    update() {
        // 位置插值
        this.position.lerp(this.targetPosition, this.interpolationSpeed);
        this.playerGroup.position.copy(this.position);
        
        // 旋转插值
        this.rotation.x += (this.targetRotation.x - this.rotation.x) * this.interpolationSpeed;
        this.rotation.y += (this.targetRotation.y - this.rotation.y) * this.interpolationSpeed;
        this.rotation.z += (this.targetRotation.z - this.rotation.z) * this.interpolationSpeed;
        this.playerGroup.rotation.copy(this.rotation);
        
        // 简单的行走动画
        if (this.isMoving) {
            const time = Date.now() * 0.01;
            this.body.rotation.x = Math.sin(time) * 0.1;
            this.head.position.y = 1.75 + Math.sin(time * 2) * 0.05;
        } else {
            this.body.rotation.x = 0;
            this.head.position.y = 1.75;
        }
        
        // 更新枪口闪光效果
        if (this.muzzleFlash && Date.now() - this.lastShotTime > 100) {
            this.hideMuzzleFlash();
        }
    }

    // 显示射击效果
    showShootEffect(shootData) {
        this.lastShotTime = Date.now();
        
        // 创建枪口闪光
        if (!this.muzzleFlash) {
            const flashGeometry = new THREE.SphereGeometry(0.1, 6, 4);
            const flashMaterial = new THREE.MeshBasicMaterial({ 
                color: 0xffff00,
                transparent: true,
                opacity: 0.8
            });
            this.muzzleFlash = new THREE.Mesh(flashGeometry, flashMaterial);
            this.weapon.add(this.muzzleFlash);
        }
        
        this.muzzleFlash.position.set(0, 0, 0.4);
        this.muzzleFlash.visible = true;
        
        // 武器后坐力动画
        this.weapon.position.z = -0.1;
        setTimeout(() => {
            if (this.weapon) {
                this.weapon.position.z = 0;
            }
        }, 50);
    }

    // 隐藏枪口闪光
    hideMuzzleFlash() {
        if (this.muzzleFlash) {
            this.muzzleFlash.visible = false;
        }
    }

    // 显示受击效果
    showHitEffect() {
        // 创建受击闪烁效果
        const originalColor = this.body.material.color.getHex();
        this.body.material.color.setHex(0xff0000);
        
        setTimeout(() => {
            if (this.body && this.body.material) {
                this.body.material.color.setHex(originalColor);
            }
        }, 200);
        
        // 轻微震动效果
        const originalY = this.playerGroup.position.y;
        this.playerGroup.position.y += 0.1;
        
        setTimeout(() => {
            if (this.playerGroup) {
                this.playerGroup.position.y = originalY;
            }
        }, 100);
    }

    // 设置玩家死亡状态
    setDead() {
        this.health = 0;
        this.updateHealthBar();
        
        // 倒下动画
        if (this.playerGroup) {
            this.playerGroup.rotation.z = Math.PI / 2;
            this.playerGroup.position.y = 0.5;
        }
    }

    // 复活玩家
    respawn(position) {
        this.health = this.maxHealth;
        this.updateHealthBar();
        
        if (position) {
            this.position.copy(position);
            this.targetPosition.copy(position);
        }
        
        // 重置状态
        if (this.playerGroup) {
            this.playerGroup.rotation.z = 0;
            this.playerGroup.position.y = this.position.y;
        }
    }

    // 获取玩家信息
    getPlayerInfo() {
        return {
            id: this.playerId,
            username: this.username,
            health: this.health,
            position: this.position.clone(),
            rotation: this.rotation.clone(),
            isAlive: this.health > 0
        };
    }

    // 销毁玩家对象
    destroy() {
        if (this.playerGroup) {
            // 移除所有子对象
            while (this.playerGroup.children.length > 0) {
                const child = this.playerGroup.children[0];
                this.playerGroup.remove(child);
                
                // 清理几何体和材质
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (child.material.map) child.material.map.dispose();
                    child.material.dispose();
                }
            }
            
            // 从场景中移除
            this.scene.remove(this.playerGroup);
            this.playerGroup = null;
        }
    }

    // 设置可见性
    setVisible(visible) {
        if (this.playerGroup) {
            this.playerGroup.visible = visible;
        }
    }

    // 获取玩家位置
    getPosition() {
        return this.position.clone();
    }

    // 获取玩家旋转
    getRotation() {
        return this.rotation.clone();
    }

    // 检查是否在指定范围内
    isInRange(position, range) {
        return this.position.distanceTo(position) <= range;
    }
}