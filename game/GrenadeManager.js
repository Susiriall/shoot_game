class GrenadeManager {
    constructor(scene) {
        this.scene = scene;
        this.grenades = [];
        this.explosionEffects = [];
        this.onKill = null;
        this.explosionRadius = 25;
    }

    setKillCallback(callback) {
        this.onKill = callback;
    }

    throwGrenade(position, direction) {
        const grenade = new Grenade(this.scene, position, direction);
        this.grenades.push(grenade);
    }

    update(enemyManager, onExplosion = null) {
        this.grenades = this.grenades.filter(grenade => {
            const shouldExplode = grenade.update();
            if (shouldExplode) {
                const explosionPosition = grenade.position.clone();
                grenade.explode();
                
                const explosionEffect = new ExplosionEffect(this.scene, explosionPosition, this.explosionRadius);
                this.explosionEffects.push(explosionEffect);
                
                const killResult = enemyManager.handleGrenadeExplosion(explosionPosition, this.explosionRadius);
                const killCount = killResult.count;
                
                if (killCount > 0 && this.onKill) {
                    // Pass additional score if a giant was killed
                    const extraScore = killResult.giantKilled ? 10 : 1;
                    this.onKill(killCount, extraScore);
                }

                if (onExplosion) {
                    onExplosion(explosionPosition);
                }
                
                return false;
            }
            return true;
        });

        this.explosionEffects = this.explosionEffects.filter(effect => {
            return effect.update();
        });
    }

    reset() {
        // Remove all existing grenades and explosion effects
        this.grenades.forEach(grenade => {
            grenade.explode();
        });
        this.grenades = [];

        this.explosionEffects.forEach(effect => {
            effect.remove();
        });
        this.explosionEffects = [];
    }
}
