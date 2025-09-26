class Blimp {
    constructor(scene) {
        this.scene = scene;
        this.createBlimpModel();
        this.radius = 30; // Radius for flight path
        this.height = 30; // Height of flight
        this.speed = 0.002; // Movement speed
        this.angle = 0; // Current angle in radians
        this.centerPoint = new THREE.Vector3(0, 0, 0); // Center of the flight path
        
        // Define a consistent up vector to prevent flipping
        this.upVector = new THREE.Vector3(0, 1, 0);
        
        // Missile support properties
        this.missiles = [];
        this.missileReady = true;
        this.missileCooldown = 10000; // 10 seconds cooldown
        this.lastMissileTime = 0;
        this.missileSpeed = 0.8;
        this.missileExplosionRadius = 30; // Larger than grenade radius
        this.missileBaseDamage = 500; // Updated to 500 damage points
        
        // Enhanced missile flight properties
        this.missileParticles = [];
        this.missileParticleCount = 20;
        this.missileTrailLifetime = 60; // Frames that trail particles live
        
        // Clock for timing effects
        this.clock = new THREE.Clock();
    }

    createBlimpModel() {
        this.model = new THREE.Group();

        // Blimp body (elongated ellipsoid using SphereGeometry)
        const bodyGeometry = new THREE.SphereGeometry(3, 16, 12);
        bodyGeometry.scale(1, 0.7, 4); // Scale to make it elongated and larger
        const bodyMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x3366cc, 
            metalness: 0.3,
            roughness: 0.7 
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.model.add(body);

        // Gondola (cabin underneath) using BoxGeometry
        const gondolaGeometry = new THREE.BoxGeometry(1.2, 0.9, 3);
        const gondolaMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x666666,
            metalness: 0.5,
            roughness: 0.5 
        });
        const gondola = new THREE.Mesh(gondolaGeometry, gondolaMaterial);
        gondola.position.y = -2.2;
        this.model.add(gondola);

        // Tail fins
        const finGeometry = new THREE.BoxGeometry(0.15, 2.2, 1.5);
        const finMaterial = new THREE.MeshStandardMaterial({ color: 0x3366cc });
        
        // Vertical fin
        const verticalFin = new THREE.Mesh(finGeometry, finMaterial);
        verticalFin.position.set(0, 0, -6);
        verticalFin.rotation.y = Math.PI / 2;
        this.model.add(verticalFin);
        
        // Horizontal fins
        const horizontalFin = new THREE.Mesh(finGeometry, finMaterial);
        horizontalFin.position.set(0, 0, -6);
        horizontalFin.rotation.x = Math.PI / 2;
        this.model.add(horizontalFin);

        // Add model to scene
        this.scene.add(this.model);
    }

    update() {
        // Update angle for movement path
        this.angle += this.speed;
        
        // Calculate new position on oval path around center
        const x = Math.cos(this.angle) * this.radius;
        const z = Math.sin(this.angle) * this.radius;
        
        // Update blimp position
        this.model.position.set(x, this.height, z);
        
        // Calculate direction vector for movement (tangent to the oval)
        const direction = new THREE.Vector3(
            -Math.sin(this.angle),
            0,
            Math.cos(this.angle)
        );
        
        // Instead of using lookAt which can cause flipping,
        // we'll manually create a rotation matrix that maintains the up direction
        
        // Step 1: Create the forward direction (Z axis of the blimp - its nose)
        const forward = direction.normalize();
        
        // Step 2: Create the right vector by crossing the world up with forward
        const right = new THREE.Vector3().crossVectors(this.upVector, forward).normalize();
        
        // Step 3: Recalculate the true up vector to ensure orthogonality
        const up = new THREE.Vector3().crossVectors(forward, right).normalize();
        
        // Step 4: Create rotation matrix from these orthogonal vectors
        const rotationMatrix = new THREE.Matrix4().makeBasis(right, up, forward);
        
        // Apply the rotation to the blimp
        this.model.quaternion.setFromRotationMatrix(rotationMatrix);
        
        // Add gentle bobbing motion
        this.model.position.y += Math.sin(this.angle * 5) * 0.1;
        
        // Add slight tilting for more natural movement (but not enough to flip)
        // Apply tilt as a separate, controlled rotation around the local X axis
        const tiltAmount = Math.sin(this.angle * 3) * 0.05;
        const tiltQuaternion = new THREE.Quaternion().setFromAxisAngle(right, tiltAmount);
        this.model.quaternion.multiply(tiltQuaternion);
        
        // Update missiles
        this.updateMissiles();
        
        // Update missile particles
        this.updateMissileParticles();
        
        // Update missile cooldown status
        const currentTime = Date.now();
        if (!this.missileReady && currentTime - this.lastMissileTime > this.missileCooldown) {
            this.missileReady = true;
        }
    }
    
    updateMissiles() {
        // Update existing missiles
        this.missiles = this.missiles.filter(missile => {
            // Move missile toward target
            const distanceToTarget = missile.position.distanceTo(missile.targetPosition);
            
            if (distanceToTarget < 1) {
                // Missile has reached target, trigger explosion
                if (missile.onImpact) {
                    missile.onImpact(missile.targetPosition);
                }
                
                // Remove missile
                this.scene.remove(missile);
                if (missile.trail) {
                    this.scene.remove(missile.trail);
                }
                // Remove missile's glow and thruster effects
                if (missile.glow) {
                    this.scene.remove(missile.glow);
                }
                if (missile.thruster) {
                    this.scene.remove(missile.thruster);
                }
                return false;
            }
            
            // Calculate movement direction
            const moveDirection = new THREE.Vector3().subVectors(missile.targetPosition, missile.position).normalize();
            
            // Apply slight curve to trajectory for more interesting flight path
            // Add sine wave motion to X and Z axes
            const time = this.clock.getElapsedTime();
            const curveAmplitude = 0.02;
            const curveFrequency = 2.0;
            
            // Create wobble effect but keep general direction
            const wobble = new THREE.Vector3(
                Math.sin(time * curveFrequency) * curveAmplitude,
                0,
                Math.cos(time * curveFrequency) * curveAmplitude
            );
            
            // Adjust wobble to be perpendicular to movement direction
            wobble.sub(moveDirection.clone().multiplyScalar(wobble.dot(moveDirection)));
            
            // Add wobble to movement direction
            const adjustedDirection = moveDirection.clone().add(wobble).normalize();
            
            // Move missile
            missile.position.add(adjustedDirection.multiplyScalar(this.missileSpeed));
            
            // Update missile rotation to face direction of travel
            const cylinderDefaultDirection = new THREE.Vector3(0, 1, 0);
            missile.quaternion.setFromUnitVectors(cylinderDefaultDirection, adjustedDirection);
            
            // Update missile trail
            if (missile.trail) {
                // Create a curved trail with multiple segments
                const trailPoints = [];
                const trailSegments = 20;
                const trailLength = 8;
                
                for (let i = 0; i <= trailSegments; i++) {
                    const t = i / trailSegments;
                    const pos = missile.position.clone();
                    
                    // Move back along the path with slight curve
                    pos.sub(adjustedDirection.clone().multiplyScalar(t * trailLength));
                    
                    // Add some waviness to the trail
                    const waveAmp = 0.05 * (1 - t); // Amplitude decreases with distance
                    pos.y += Math.sin(time * 15 + t * 10) * waveAmp;
                    
                    trailPoints.push(pos);
                }
                
                missile.trail.geometry.setFromPoints(trailPoints);
                
                // Update trail color based on time
                const hue = (time * 0.1) % 1;
                missile.trail.material.color.setHSL(hue, 1, 0.5);
            }
            
            // Update glow effect
            if (missile.glow) {
                missile.glow.position.copy(missile.position);
                // Pulse the glow
                const glowScale = 1 + Math.sin(time * 10) * 0.2;
                missile.glow.scale.set(glowScale, glowScale, glowScale);
            }
            
            // Update thruster effect
            if (missile.thruster) {
                // Position thruster at back of missile
                const thrusterOffset = adjustedDirection.clone().multiplyScalar(-0.8);
                missile.thruster.position.copy(missile.position).add(thrusterOffset);
                
                // Randomly adjust thruster scale for flame effect
                const flameScale = 0.8 + Math.random() * 0.4;
                missile.thruster.scale.set(flameScale, flameScale, flameScale);
            }
            
            // Generate particles along missile path
            this.createMissileParticle(missile.position.clone(), adjustedDirection);
            
            return true;
        });
    }
    
    createMissileParticle(position, direction) {
        // Don't create too many particles
        if (this.missileParticles.length > 500) return;
        
        // Only create particles occasionally
        if (Math.random() > 0.3) return;
        
        // Create a small particle at the missile's position
        const particleGeometry = new THREE.SphereGeometry(0.1, 4, 4);
        const particleMaterial = new THREE.MeshBasicMaterial({
            color: new THREE.Color().setHSL(Math.random() * 0.1 + 0.05, 1, 0.7), // Orange-red range
            transparent: true,
            opacity: 0.8
        });
        
        const particle = new THREE.Mesh(particleGeometry, particleMaterial);
        
        // Position slightly behind missile
        const offset = direction.clone().multiplyScalar(-0.5);
        particle.position.copy(position).add(offset);
        
        // Add random velocity for particle spread
        const spread = 0.05;
        particle.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * spread,
            (Math.random() - 0.5) * spread,
            (Math.random() - 0.5) * spread
        );
        
        // Add lifetime counter
        particle.life = this.missileTrailLifetime;
        particle.maxLife = this.missileTrailLifetime;
        
        this.scene.add(particle);
        this.missileParticles.push(particle);
    }
    
    updateMissileParticles() {
        // Update existing particles
        this.missileParticles = this.missileParticles.filter(particle => {
            // Decrease life
            particle.life--;
            
            if (particle.life <= 0) {
                this.scene.remove(particle);
                if (particle.geometry) particle.geometry.dispose();
                if (particle.material) particle.material.dispose();
                return false;
            }
            
            // Update position
            particle.position.add(particle.velocity);
            
            // Slow down
            particle.velocity.multiplyScalar(0.95);
            
            // Update opacity based on remaining life
            const lifeRatio = particle.life / particle.maxLife;
            particle.material.opacity = lifeRatio * 0.8;
            
            // Expand slightly as it fades
            const scale = 1 + (1 - lifeRatio) * 2;
            particle.scale.set(scale, scale, scale);
            
            return true;
        });
    }
    
    fireMissile(enemies, onImpact = null) {
        // Check cooldown
        const currentTime = Date.now();
        if (!this.missileReady) {
            console.log("Missile not ready, cooldown remaining:", 
                Math.ceil((this.missileCooldown - (currentTime - this.lastMissileTime)) / 1000), "seconds");
            return false;
        }
        
        // Get blimp position
        const blimpPosition = this.model.position.clone();
        
        // Find target position - prioritize giant enemies
        let targetPosition = null;
        
        // First look for giant enemies
        const giantEnemies = enemies.filter(enemy => enemy.isGiantEnemy());
        if (giantEnemies.length > 0) {
            // Target random giant enemy
            const targetEnemy = giantEnemies[Math.floor(Math.random() * giantEnemies.length)];
            targetPosition = targetEnemy.getPosition().clone();
        } 
        // If no giants, target any enemy
        else if (enemies.length > 0) {
            const targetEnemy = enemies[Math.floor(Math.random() * enemies.length)];
            targetPosition = targetEnemy.getPosition().clone();
        } 
        // If no enemies, target random position on ground
        else {
            const randomAngle = Math.random() * Math.PI * 2;
            const randomRadius = Math.random() * 50;
            targetPosition = new THREE.Vector3(
                Math.cos(randomAngle) * randomRadius,
                0,
                Math.sin(randomAngle) * randomRadius
            );
        }
        
        // Create missile - enhanced model with detailed features
        const missileGroup = new THREE.Group();
        
        // Main body - cone-cylinder combo
        const bodyGeometry = new THREE.CylinderGeometry(0.2, 0.3, 1.2, 8);
        const bodyMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x333333,
            metalness: 0.8,
            roughness: 0.2
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        missileGroup.add(body);
        
        // Nose cone
        const coneGeometry = new THREE.ConeGeometry(0.2, 0.5, 8);
        const coneMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x444444,
            metalness: 0.9,
            roughness: 0.1
        });
        const cone = new THREE.Mesh(coneGeometry, coneMaterial);
        cone.position.y = 0.85; // Position at top of body
        missileGroup.add(cone);
        
        // Fins
        const finGeometry = new THREE.BoxGeometry(0.05, 0.3, 0.3);
        const finMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x555555,
            metalness: 0.7,
            roughness: 0.3
        });
        
        // Add 4 fins around the base
        for (let i = 0; i < 4; i++) {
            const fin = new THREE.Mesh(finGeometry, finMaterial);
            fin.position.y = -0.5; // At the bottom of the missile
            fin.position.x = Math.sin(i * Math.PI/2) * 0.3;
            fin.position.z = Math.cos(i * Math.PI/2) * 0.3;
            fin.rotation.y = i * Math.PI/2;
            missileGroup.add(fin);
        }
        
        // Emissive bands for visual interest
        const bandGeometry = new THREE.TorusGeometry(0.31, 0.05, 8, 16);
        const bandMaterial = new THREE.MeshStandardMaterial({
            color: 0xff3300,
            emissive: 0xff3300,
            emissiveIntensity: 0.5
        });
        
        // Add bands along missile body
        for (let i = 0; i < 3; i++) {
            const band = new THREE.Mesh(bandGeometry, bandMaterial);
            band.rotation.x = Math.PI / 2; // Align with body
            band.position.y = -0.3 + i * 0.3;
            band.scale.set(1, 1, 0.2); // Flatten to look like a band
            missileGroup.add(band);
        }
        
        // Position the missile
        missileGroup.position.copy(blimpPosition);
        missileGroup.targetPosition = targetPosition;
        missileGroup.onImpact = onImpact;
        
        // Set initial rotation
        const initialDirection = new THREE.Vector3().subVectors(targetPosition, blimpPosition).normalize();
        const cylinderDefaultDirection = new THREE.Vector3(0, 1, 0);
        missileGroup.quaternion.setFromUnitVectors(cylinderDefaultDirection, initialDirection);
        
        // Add missile trail
        const trailMaterial = new THREE.LineBasicMaterial({ 
            color: 0xff5500,
            opacity: 0.8,
            transparent: true,
            linewidth: 3 // Note: This may not work in all browsers due to WebGL limitations
        });
        
        const trailGeometry = new THREE.BufferGeometry();
        const trailPoints = [blimpPosition, blimpPosition]; // Will be updated in update method
        trailGeometry.setFromPoints(trailPoints);
        
        const trail = new THREE.Line(trailGeometry, trailMaterial);
        missileGroup.trail = trail;
        
        // Add glow effect
        const glowGeometry = new THREE.SphereGeometry(0.5, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xff5500,
            transparent: true,
            opacity: 0.4
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        missileGroup.glow = glow;
        
        // Add thruster effect
        const thrusterGeometry = new THREE.ConeGeometry(0.2, 0.8, 8);
        const thrusterMaterial = new THREE.MeshBasicMaterial({
            color: 0xff8800,
            transparent: true,
            opacity: 0.8
        });
        const thruster = new THREE.Mesh(thrusterGeometry, thrusterMaterial);
        thruster.rotation.x = Math.PI; // Point backward
        missileGroup.thruster = thruster;
        
        // Add to scene
        this.scene.add(missileGroup);
        this.scene.add(trail);
        this.scene.add(glow);
        this.scene.add(thruster);
        
        // Add launch effect
        this.createLaunchEffect(blimpPosition);
        
        // Add to missiles array
        this.missiles.push(missileGroup);
        
        // Set cooldown
        this.missileReady = false;
        this.lastMissileTime = currentTime;
        
        return true;
    }
    
    createLaunchEffect(position) {
        // Create a flash at launch position
        const flashGeometry = new THREE.SphereGeometry(1, 16, 16);
        const flashMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 1
        });
        
        const flash = new THREE.Mesh(flashGeometry, flashMaterial);
        flash.position.copy(position);
        flash.scale.set(0.1, 0.1, 0.1);
        this.scene.add(flash);
        
        // Animate the flash
        const flashAnimation = {
            scale: 0.1,
            opacity: 1,
            time: 0,
            duration: 20
        };
        
        const updateFlash = () => {
            flashAnimation.time++;
            
            if (flashAnimation.time >= flashAnimation.duration) {
                this.scene.remove(flash);
                if (flash.geometry) flash.geometry.dispose();
                if (flash.material) flash.material.dispose();
                return;
            }
            
            const progress = flashAnimation.time / flashAnimation.duration;
            const scale = 0.1 + progress * 3;
            flash.scale.set(scale, scale, scale);
            
            flash.material.opacity = 1 - progress;
            
            requestAnimationFrame(updateFlash);
        };
        
        updateFlash();
        
        // Create launch particles
        for (let i = 0; i < 50; i++) {
            const particleGeometry = new THREE.SphereGeometry(0.1, 4, 4);
            const particleMaterial = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(0.05 + Math.random() * 0.05, 1, 0.7), // Orange range
                transparent: true,
                opacity: 0.8
            });
            
            const particle = new THREE.Mesh(particleGeometry, particleMaterial);
            particle.position.copy(position);
            
            // Random direction with downward bias
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = Math.random() * 0.3 + 0.1;
            
            particle.velocity = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                -Math.abs(Math.cos(phi)), // Downward bias
                Math.sin(phi) * Math.sin(theta)
            ).multiplyScalar(speed);
            
            particle.life = 30 + Math.random() * 20;
            particle.maxLife = particle.life;
            
            this.scene.add(particle);
            this.missileParticles.push(particle);
        }
    }
    
    getMissileStatus() {
        if (this.missileReady) {
            return { ready: true };
        } else {
            const currentTime = Date.now();
            const remainingTime = Math.max(0, this.missileCooldown - (currentTime - this.lastMissileTime));
            const remainingSeconds = Math.ceil(remainingTime / 1000);
            return { 
                ready: false,
                cooldown: remainingSeconds
            };
        }
    }
}
