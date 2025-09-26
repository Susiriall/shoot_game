class Grenade {
    constructor(scene, position, direction) {
        this.scene = scene;
        this.position = position.clone();
        this.direction = direction.clone();
        this.velocity = new THREE.Vector3();
        this.gravity = -0.01;
        this.bounceCount = 0;
        this.maxBounces = 3;
        this.explosionRadius = 10;
        this.throwSpeed = 0.5;
        this.createGrenade();
    }

    createGrenade() {
        // Create grenade body
        const bodyGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 8);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x44aa44 });
        this.mesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.mesh.rotation.x = Math.PI / 2;
        this.mesh.position.copy(this.position);
        this.scene.add(this.mesh);

        // Add grenade handle
        const handleGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.2);
        const handleMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
        const handle = new THREE.Mesh(handleGeometry, handleMaterial);
        handle.position.y = 0.2;
        this.mesh.add(handle);

        // Initial velocity
        this.velocity.copy(this.direction).multiplyScalar(this.throwSpeed);
        this.velocity.y = 0.2; // Add upward arc

        // Add subtle rotating motion
        this.rotationSpeed = new THREE.Vector3(
            Math.random() * 0.1,
            Math.random() * 0.1,
            Math.random() * 0.1
        );
    }

    update() {
        // Update position based on velocity
        this.position.add(this.velocity);
        this.mesh.position.copy(this.position);

        // Apply gravity
        this.velocity.y += this.gravity;

        // Add rotation
        this.mesh.rotation.x += this.rotationSpeed.x;
        this.mesh.rotation.y += this.rotationSpeed.y;
        this.mesh.rotation.z += this.rotationSpeed.z;

        // Ground collision check
        if (this.position.y <= 0.15) {
            this.position.y = 0.15;
            this.velocity.y = -this.velocity.y * 0.5;
            this.velocity.x *= 0.8;
            this.velocity.z *= 0.8;
            this.bounceCount++;
        }

        // Check if grenade should explode
        return this.bounceCount >= this.maxBounces;
    }

    explode() {
        // Simply remove the grenade mesh
        this.scene.remove(this.mesh);
    }
}
