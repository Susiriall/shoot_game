class ConfettiEffect {
    constructor(scene, position, particleCount = 100, isGiantKill = false) {
        this.scene = scene;
        this.position = position.clone();
        this.particles = [];
        this.lifetime = isGiantKill ? 3000 : 2000; // Longer effect for giant kills
        this.startTime = Date.now();
        this.isGiantKill = isGiantKill;
        this.createConfetti(particleCount);
    }

    createConfetti(particleCount) {
        // Create confetti particles
        const colors = [
            0xff0000, // Red
            0x00ff00, // Green
            0x0000ff, // Blue
            0xffff00, // Yellow
            0xff00ff, // Magenta
            0x00ffff, // Cyan
            0xff8800, // Orange
            0x8800ff  // Purple
        ];
        
        // For giant kills, add gold and silver colors
        if (this.isGiantKill) {
            colors.push(0xffd700); // Gold
            colors.push(0xc0c0c0); // Silver
            colors.push(0xffd700); // More gold for emphasis
            colors.push(0xffd700); // More gold for emphasis
        }

        // Create different shaped geometries for particles
        const geometries = [
            new THREE.BoxGeometry(0.1, 0.1, 0.02),   // Square
            new THREE.CircleGeometry(0.05, 6),       // Hexagon
            new THREE.CircleGeometry(0.05, 3),       // Triangle
            new THREE.RingGeometry(0.03, 0.05, 8)    // Ring
        ];
        
        // Add star geometry for giant kills
        if (this.isGiantKill) {
            // Create a star shape
            const starPoints = [];
            const outerRadius = 0.1;
            const innerRadius = 0.04;
            const numPoints = 5;
            
            for (let i = 0; i < numPoints * 2; i++) {
                const radius = i % 2 === 0 ? outerRadius : innerRadius;
                const angle = (i / numPoints) * Math.PI;
                starPoints.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
            }
            
            const starShape = new THREE.Shape(starPoints);
            const starGeometry = new THREE.ShapeGeometry(starShape);
            geometries.push(starGeometry);
        }

        for (let i = 0; i < particleCount; i++) {
            const color = colors[Math.floor(Math.random() * colors.length)];
            const geometry = geometries[Math.floor(Math.random() * geometries.length)];
            
            const material = new THREE.MeshBasicMaterial({
                color: color,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.8
            });
            
            const particle = new THREE.Mesh(geometry, material);
            particle.position.copy(this.position);
            
            // Random direction with upward bias
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI / 2; // Mostly upward
            const speed = Math.random() * 0.3 + 0.1;
            
            // For giant kills, some particles move faster
            const speedMultiplier = this.isGiantKill && Math.random() > 0.7 ? 2 : 1;
            
            particle.velocity = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).multiplyScalar(speed * speedMultiplier);

            // Random rotation speed
            particle.rotationSpeed = new THREE.Vector3(
                Math.random() * 0.2 - 0.1,
                Math.random() * 0.2 - 0.1,
                Math.random() * 0.2 - 0.1
            );
            
            // For giant kills, make some particles larger
            if (this.isGiantKill && Math.random() > 0.7) {
                const scale = Math.random() * 2 + 1.5;
                particle.scale.set(scale, scale, scale);
            }
            
            this.particles.push(particle);
            this.scene.add(particle);
        }
        
        // Add special light flash effect for giant kills
        if (this.isGiantKill) {
            const flashLight = new THREE.PointLight(0xffd700, 3, 20);
            flashLight.position.copy(this.position);
            flashLight.isFlashLight = true; // Mark it as a flash light for special handling
            this.scene.add(flashLight);
            this.particles.push(flashLight);
        }
    }

    update() {
        const elapsed = Date.now() - this.startTime;
        const progress = elapsed / this.lifetime;

        if (progress >= 1) {
            this.remove();
            return false;
        }

        // Update particles
        this.particles.forEach(particle => {
            // Special handling for flash light
            if (particle.isFlashLight) {
                // Flash light fades quickly
                if (progress < 0.2) {
                    particle.intensity = 3 * (1 - progress * 5);
                } else {
                    particle.intensity = 0;
                }
                return;
            }
            
            // Update position
            particle.position.add(particle.velocity);
            
            // Add gravity effect
            particle.velocity.y -= 0.005;
            
            // Add some random horizontal drift
            particle.velocity.x += (Math.random() - 0.5) * 0.01;
            particle.velocity.z += (Math.random() - 0.5) * 0.01;
            
            // Update rotation
            particle.rotation.x += particle.rotationSpeed.x;
            particle.rotation.y += particle.rotationSpeed.y;
            particle.rotation.z += particle.rotationSpeed.z;
            
            // For giant kills, add pulsating effect to gold particles
            if (this.isGiantKill && particle.material && particle.material.color.getHex() === 0xffd700) {
                const pulseRate = Math.sin(elapsed * 0.01) * 0.5 + 0.5;
                particle.material.opacity = 0.5 + pulseRate * 0.5;
                
                // Also add slight scale pulsing
                const scaleChange = 1 + pulseRate * 0.2;
                particle.scale.set(scaleChange, scaleChange, scaleChange);
            }
            
            // Fade out
            if (progress > 0.7) {
                const fadeOutProgress = (progress - 0.7) / 0.3;
                if (particle.material) {
                    particle.material.opacity = 0.8 * (1 - fadeOutProgress);
                }
            }
        });

        return true;
    }

    remove() {
        this.particles.forEach(particle => {
            this.scene.remove(particle);
            if (particle.geometry) {
                particle.geometry.dispose();
            }
            if (particle.material) {
                particle.material.dispose();
            }
        });
        this.particles = [];
    }
}
