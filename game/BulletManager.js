class BulletManager {
    constructor(scene) {
        this.scene = scene;
        this.bullets = [];
    }

    createBullet(position, direction) {
        const bullet = new Bullet(this.scene, position, direction);
        this.bullets.push(bullet);
    }

    update() {
        this.bullets = this.bullets.filter(bullet => bullet.update());
    }

    reset() {
        // Remove all existing bullets from the scene
        this.bullets.forEach(bullet => {
            bullet.remove();
        });
        this.bullets = [];
    }
}
