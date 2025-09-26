class EnemyManager {
    constructor(scene, collisionSystem) {
        this.scene = scene;
        this.enemies = [];
        this.spawnInterval = 3000;
        this.lastSpawnTime = 0;
        this.collisionSystem = collisionSystem;
        this.onPlayerCollision = null;
        this.giantProbability = 0.05; // 5% chance to spawn a giant
    }

    update(playerPosition, currentTime) {
        if (currentTime - this.lastSpawnTime > this.spawnInterval) {
            this.spawnEnemy();
            this.lastSpawnTime = currentTime;
        }

        this.enemies.forEach(enemy => {
            enemy.update(playerPosition);
        });

        const playerRadius = 1;
        this.enemies.forEach(enemy => {
            // Adjust collision radius for giant enemies
            const enemyRadius = enemy.isGiantEnemy() ? 10 : 1;
            const distance = enemy.getPosition().distanceTo(playerPosition);
            if (distance < playerRadius + enemyRadius) {
                if (this.onPlayerCollision) {
                    // Giants deal more damage
                    const damageMultiplier = enemy.isGiantEnemy() ? 3 : 1;
                    this.onPlayerCollision(damageMultiplier);
                }
            }
        });
    }

    spawnEnemy() {
        const angle = Math.random() * Math.PI * 2;
        const radius = 100;
        const position = new THREE.Vector3(
            Math.cos(angle) * radius,
            1,
            Math.sin(angle) * radius
        );
        
        // Determine if this should be a giant enemy (5% chance)
        const isGiant = Math.random() < this.giantProbability;
        
        const enemy = new Enemy(this.scene, position, this.collisionSystem, isGiant);
        this.enemies.push(enemy);
    }

    handleShot(raycaster) {
        let enemyKilled = false;
        let hitPosition = null;
        let scoreMultiplier = 1; // Default score multiplier
        
        this.enemies = this.enemies.filter(enemy => {
            let isHit = false;
            enemy.model.children.forEach(part => {
                const intersects = raycaster.intersectObject(part);
                if (intersects.length > 0) {
                    isHit = true;
                    hitPosition = intersects[0].point.clone();
                }
            });

            if (isHit) {
                const damage = 34; // Base damage
                const isDead = enemy.takeDamage(damage);
                if (isDead) {
                    // If it was a giant, increase the score multiplier
                    if (enemy.isGiantEnemy()) {
                        scoreMultiplier = 10;
                    }
                    enemy.remove();
                    enemyKilled = true;
                    return false;
                }
            }
            return true;
        });
        
        return {
            hit: enemyKilled,
            position: hitPosition,
            scoreMultiplier: scoreMultiplier
        };
    }

    handleGrenadeExplosion(position, radius) {
        let killedEnemies = 0;
        let giantKilled = false;
        const maxDamage = 500; // Updated to match missile's damage of 500

        this.enemies = this.enemies.filter(enemy => {
            const enemyPos = enemy.getPosition();
            const distance = enemyPos.distanceTo(position);
            
            if (distance <= radius) {
                const damageMultiplier = 1;
                const damage = maxDamage * damageMultiplier;
                
                const isDead = enemy.takeDamage(damage);
                if (isDead) {
                    if (enemy.isGiantEnemy()) {
                        giantKilled = true;
                    }
                    enemy.remove();
                    killedEnemies++;
                    return false;
                }
            }
            return true;
        });

        return {
            count: killedEnemies,
            giantKilled: giantKilled
        };
    }

    reset() {
        // Remove all existing enemies from the scene
        this.enemies.forEach(enemy => {
            enemy.remove();
        });
        this.enemies = [];
        this.lastSpawnTime = 0;
    }

    setPlayerCollisionCallback(callback) {
        this.onPlayerCollision = callback;
    }
}
