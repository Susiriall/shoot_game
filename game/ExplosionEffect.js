class ExplosionEffect {
    constructor(scene, position, radius) {
        this.scene = scene;
        this.position = position.clone();
        this.radius = radius;
        this.particles = [];
        this.lifetime = 1000; // 1 second
        this.startTime = Date.now();
        this.createExplosion();
    }

    createExplosion() {
        // Create explosion light
        this.light = new THREE.PointLight(0xff7700, 5, this.radius * 2);
        this.light.position.copy(this.position);
        this.scene.add(this.light);

        // Create shockwave
        const shockwaveGeometry = new THREE.RingGeometry(0.1, 0.2, 32);
        const shockwaveMaterial = new THREE.MeshBasicMaterial({
            color: 0xff7700,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        this.shockwave = new THREE.Mesh(shockwaveGeometry, shockwaveMaterial);
        this.shockwave.position.copy(this.position);
        this.shockwave.rotation.x = -Math.PI / 2;
        this.scene.add(this.shockwave);

        // Create particles
        const particleCount = 50;
        const particleGeometry = new THREE.SphereGeometry(0.1, 4, 4);
        const particleMaterial = new THREE.MeshBasicMaterial({
            color: 0xff4400,
            transparent: true
        });

        for (let i = 0; i < particleCount; i++) {
            const particle = new THREE.Mesh(particleGeometry, particleMaterial.clone());
            particle.position.copy(this.position);
            
            // Random direction
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = Math.random() * 0.5 + 0.5;
            
            particle.velocity = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).multiplyScalar(speed);

            this.particles.push(particle);
            this.scene.add(particle);
        }

        // Create smoke particles
        const smokeCount = 20;
        const smokeGeometry = new THREE.SphereGeometry(0.3, 8, 8);
        const smokeMaterial = new THREE.MeshBasicMaterial({
            color: 0x666666,
            transparent: true,
            opacity: 0.4
        });

        for (let i = 0; i < smokeCount; i++) {
            const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial.clone());
            smoke.position.copy(this.position);
            
            const theta = Math.random() * Math.PI * 2;
            const speed = Math.random() * 0.2 + 0.1;
            
            smoke.velocity = new THREE.Vector3(
                Math.cos(theta),
                Math.random() * 0.2 + 0.1,
                Math.sin(theta)
            ).multiplyScalar(speed);

            smoke.scale.setScalar(0.1);
            this.particles.push(smoke);
            this.scene.add(smoke);
        }

        // Create fire sphere
        const fireGeometry = new THREE.SphereGeometry(this.radius / 2, 32, 32);
        const fireMaterial = new THREE.MeshBasicMaterial({
            color: 0xff3300,
            transparent: true,
            opacity: 0.8
        });
        this.fire = new THREE.Mesh(fireGeometry, fireMaterial);
        this.fire.position.copy(this.position);
        this.fire.scale.setScalar(0.1);
        this.scene.add(this.fire);
    }

    update() {
        const elapsed = Date.now() - this.startTime;
        const progress = elapsed / this.lifetime;

        if (progress >= 1) {
            this.remove();
            return false;
        }

        // Update shockwave
        const shockwaveScale = Math.min(progress * 10, 1) * this.radius;
        this.shockwave.scale.set(shockwaveScale, shockwaveScale, shockwaveScale);
        this.shockwave.material.opacity = Math.max(0, 0.8 - progress);

        // Update fire sphere
        const fireScale = Math.min(progress * 4, 1) * 2;
        this.fire.scale.setScalar(fireScale);
        this.fire.material.opacity = Math.max(0, 0.8 - progress * 2);

        // Update light intensity
        this.light.intensity = Math.max(0, 5 - progress * 10);

        // Update particles
        this.particles.forEach(particle => {
            particle.position.add(particle.velocity);
            particle.velocity.y -= 0.01; // Gravity
            particle.material.opacity = Math.max(0, 1 - progress * 2);
            
            // Scale up smoke particles over time
            if (particle.geometry.parameters.radius === 0.3) {
                particle.scale.addScalar(0.05);
            }
        });

        return true;
    }

    remove() {
        this.scene.remove(this.light);
        this.scene.remove(this.shockwave);
        this.scene.remove(this.fire);
        this.particles.forEach(particle => {
            this.scene.remove(particle);
        });
    }
}
