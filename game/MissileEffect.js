class MissileEffect {
    constructor(scene, position, radius) {
        this.scene = scene;
        this.position = position.clone();
        this.radius = radius;
        this.particles = [];
        this.lifetime = 1500; // 1.5 seconds
        this.startTime = Date.now();
        this.createExplosion();
    }

    createExplosion() {
        // Create explosion light
        this.light = new THREE.PointLight(0xff5500, 8, this.radius * 3);
        this.light.position.copy(this.position);
        this.scene.add(this.light);

        // Create shockwave
        const shockwaveGeometry = new THREE.RingGeometry(0.1, 0.2, 32);
        const shockwaveMaterial = new THREE.MeshBasicMaterial({
            color: 0xff5500,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        this.shockwave = new THREE.Mesh(shockwaveGeometry, shockwaveMaterial);
        this.shockwave.position.copy(this.position);
        this.shockwave.rotation.x = -Math.PI / 2;
        this.scene.add(this.shockwave);

        // Create particles
        const particleCount = 100; // More particles for bigger explosion
        const particleGeometry = new THREE.SphereGeometry(0.2, 4, 4);
        const particleMaterial = new THREE.MeshBasicMaterial({
            color: 0xff3300,
            transparent: true
        });

        for (let i = 0; i < particleCount; i++) {
            const particle = new THREE.Mesh(particleGeometry, particleMaterial.clone());
            particle.position.copy(this.position);
            
            // Random direction
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = Math.random() * 0.8 + 0.5;
            
            particle.velocity = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).multiplyScalar(speed);

            this.particles.push(particle);
            this.scene.add(particle);
        }

        // Create smoke particles
        const smokeCount = 40;
        const smokeGeometry = new THREE.SphereGeometry(0.5, 8, 8);
        const smokeMaterial = new THREE.MeshBasicMaterial({
            color: 0x666666,
            transparent: true,
            opacity: 0.4
        });

        for (let i = 0; i < smokeCount; i++) {
            const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial.clone());
            smoke.position.copy(this.position);
            
            const theta = Math.random() * Math.PI * 2;
            const speed = Math.random() * 0.3 + 0.1;
            
            smoke.velocity = new THREE.Vector3(
                Math.cos(theta),
                Math.random() * 0.3 + 0.1,
                Math.sin(theta)
            ).multiplyScalar(speed);

            smoke.scale.setScalar(0.1);
            this.particles.push(smoke);
            this.scene.add(smoke);
        }

        // Create fire sphere
        const fireGeometry = new THREE.SphereGeometry(this.radius / 1.5, 32, 32);
        const fireMaterial = new THREE.MeshBasicMaterial({
            color: 0xff3300,
            transparent: true,
            opacity: 0.8
        });
        this.fire = new THREE.Mesh(fireGeometry, fireMaterial);
        this.fire.position.copy(this.position);
        this.fire.scale.setScalar(0.1);
        this.scene.add(this.fire);
        
        // Create secondary explosion ring
        const ringGeometry = new THREE.RingGeometry(0.5, 1, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0xff7700,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        this.explosionRing = new THREE.Mesh(ringGeometry, ringMaterial);
        this.explosionRing.position.copy(this.position);
        this.explosionRing.position.y += 0.1;
        this.explosionRing.rotation.x = -Math.PI / 2;
        this.scene.add(this.explosionRing);
    }

    update() {
        const elapsed = Date.now() - this.startTime;
        const progress = elapsed / this.lifetime;

        if (progress >= 1) {
            this.remove();
            return false;
        }

        // Update shockwave
        const shockwaveScale = Math.min(progress * 15, 1) * this.radius;
        this.shockwave.scale.set(shockwaveScale, shockwaveScale, shockwaveScale);
        this.shockwave.material.opacity = Math.max(0, 0.8 - progress * 1.2);

        // Update explosion ring
        const ringScale = Math.min(progress * 10, 1) * this.radius * 0.7;
        this.explosionRing.scale.set(ringScale, ringScale, ringScale);
        this.explosionRing.material.opacity = Math.max(0, 0.6 - progress * 1.5);
        this.explosionRing.position.y += 0.05;

        // Update fire sphere
        const fireScale = Math.min(progress * 6, 1) * 3;
        this.fire.scale.setScalar(fireScale);
        this.fire.material.opacity = Math.max(0, 0.8 - progress * 2);

        // Update light intensity
        this.light.intensity = Math.max(0, 8 - progress * 12);
        
        // Pulse the light for dramatic effect
        if (progress < 0.3) {
            this.light.intensity += Math.sin(progress * 50) * 3;
        }

        // Update particles
        this.particles.forEach(particle => {
            particle.position.add(particle.velocity);
            particle.velocity.y -= 0.01; // Gravity
            particle.material.opacity = Math.max(0, 1 - progress * 2);
            
            // Scale up smoke particles over time
            if (particle.geometry.parameters.radius === 0.5) {
                particle.scale.addScalar(0.08);
            }
        });

        return true;
    }

    remove() {
        this.scene.remove(this.light);
        this.scene.remove(this.shockwave);
        this.scene.remove(this.fire);
        this.scene.remove(this.explosionRing);
        
        this.particles.forEach(particle => {
            this.scene.remove(particle);
            if (particle.geometry) particle.geometry.dispose();
            if (particle.material) particle.material.dispose();
        });
        
        if (this.shockwave.geometry) this.shockwave.geometry.dispose();
        if (this.shockwave.material) this.shockwave.material.dispose();
        
        if (this.fire.geometry) this.fire.geometry.dispose();
        if (this.fire.material) this.fire.material.dispose();
        
        if (this.explosionRing.geometry) this.explosionRing.geometry.dispose();
        if (this.explosionRing.material) this.explosionRing.material.dispose();
    }
}
