class Bullet {
    constructor(scene, position, direction) {
        this.scene = scene;
        this.speed = 1;
        this.direction = direction;
        this.lifetime = 1000; // 1 second
        this.createTime = Date.now();
        this.createBullet(position);
    }

    createBullet(position) {
        const geometry = new THREE.SphereGeometry(0.05, 8, 8);
        const material = new THREE.MeshStandardMaterial({ 
            color: 0xffff00,
            emissive: 0xffff00,
            emissiveIntensity: 0.5
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(position);
        this.scene.add(this.mesh);
        
        // Create a glow effect without using a light source
        const glowGeometry = new THREE.SphereGeometry(0.08, 8, 8);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.4
        });
        this.glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
        this.mesh.add(this.glowMesh);
    }

    update() {
        this.mesh.position.x += this.direction.x * this.speed;
        this.mesh.position.y += this.direction.y * this.speed;
        this.mesh.position.z += this.direction.z * this.speed;

        // Check if bullet should be removed
        if (Date.now() - this.createTime > this.lifetime) {
            this.remove();
            return false;
        }
        return true;
    }

    remove() {
        if (this.glowMesh) {
            this.mesh.remove(this.glowMesh);
            this.glowMesh.geometry.dispose();
            this.glowMesh.material.dispose();
            this.glowMesh = null;
        }
        this.scene.remove(this.mesh);
        if (this.mesh.geometry) this.mesh.geometry.dispose();
        if (this.mesh.material) this.mesh.material.dispose();
    }

    getPosition() {
        return this.mesh.position;
    }
}
