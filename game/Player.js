class Player {
    constructor(collisionSystem) {
        this.health = 100;
        this.ammo = Infinity;
        this.grenades = 6;
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.y = 2;
        this.moveSpeed = 0.1;
        this.sprintSpeed = 0.2; // Sprint speed (2x normal speed)
        this.rotationSpeed = 0.002;
        this.collisionSystem = collisionSystem;
        this.lastShotTime = 0;
        this.shootingCooldown = 100; // 100ms between shots (10 shots per second)

        // Aiming properties
        this.isAiming = false;
        this.normalFOV = 75;
        this.aimFOV = 45;
        this.aimTransitionSpeed = 0.1;
        this.currentFOV = this.normalFOV;
        this.aimMoveSpeedMultiplier = 0.5; // Move slower when aiming

        // Jumping properties
        this.jumpForce = 0.15;
        this.gravity = 0.006;
        this.verticalVelocity = 0;
        this.isJumping = false;

        // Simplified rotation tracking
        this.yawAngle = 0; // Horizontal rotation (around Y axis)
        this.pitchAngle = 0; // Vertical rotation (around X axis)
        this.pitchMin = -Math.PI / 2 + 0.1; // Slightly above -90 degrees
        this.pitchMax = Math.PI / 2 - 0.1; // Slightly below 90 degrees
    }

    update(controls) {
        // Handle aiming state
        this.isAiming = controls.aim;
        
        // Smoothly transition FOV for aiming
        const targetFOV = this.isAiming ? this.aimFOV : this.normalFOV;
        this.currentFOV += (targetFOV - this.currentFOV) * this.aimTransitionSpeed;
        this.camera.fov = this.currentFOV;
        this.camera.updateProjectionMatrix();
        
        // Adjust rotation speed when aiming
        const currentRotationSpeed = this.isAiming ? this.rotationSpeed * 0.5 : this.rotationSpeed;
        
        // Handle mouse rotation - simplified approach
        if (controls.mouseX) {
            this.yawAngle -= controls.mouseX * currentRotationSpeed;
        }
        
        if (controls.mouseY) {
            this.pitchAngle -= controls.mouseY * currentRotationSpeed;
            // Clamp pitch to avoid flipping
            this.pitchAngle = Math.max(this.pitchMin, Math.min(this.pitchMax, this.pitchAngle));
        }
        
        // Reset mouse movement
        controls.mouseX = 0;
        controls.mouseY = 0;
        
        // Apply rotation to camera using quaternions
        this.camera.quaternion.setFromEuler(
            new THREE.Euler(this.pitchAngle, this.yawAngle, 0, 'YXZ')
        );
        
        // Calculate movement direction based on camera orientation
        let moveDirection = new THREE.Vector3();
        
        if (controls.forward || controls.backward || controls.left || controls.right) {
            // Get forward vector from camera (ignoring Y component for level movement)
            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
            forward.y = 0;
            forward.normalize();
            
            // Get right vector from forward
            const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
            right.y = 0;
            right.normalize();
            
            if (controls.forward) moveDirection.add(forward);
            if (controls.backward) moveDirection.sub(forward);
            if (controls.right) moveDirection.add(right);
            if (controls.left) moveDirection.sub(right);
            
            moveDirection.normalize();
            
            // Apply move speed with aiming modifier if needed
            let effectiveMoveSpeed = this.isAiming ? 
                this.moveSpeed * this.aimMoveSpeedMultiplier : 
                this.moveSpeed;
                
            // Apply sprint modifier if sprinting
            if (controls.sprint && !this.isAiming) { // Can't sprint while aiming
                effectiveMoveSpeed = this.sprintSpeed;
            }
                
            moveDirection.multiplyScalar(effectiveMoveSpeed);
        }
        
        // Calculate new position with collision detection
        const newPosition = new THREE.Vector3(
            this.camera.position.x + moveDirection.x,
            this.camera.position.y,
            this.camera.position.z + moveDirection.z
        );
        
        // Check collision and apply movement
        const collisionResult = this.collisionSystem.checkCollision(newPosition);
        this.camera.position.x = collisionResult.position.x;
        this.camera.position.z = collisionResult.position.z;

        // Handle jumping
        if (controls.jump && !this.isJumping) {
            this.verticalVelocity = this.jumpForce;
            this.isJumping = true;
        }

        // Apply gravity and update vertical position
        this.verticalVelocity -= this.gravity;
        this.camera.position.y += this.verticalVelocity;

        // Ground collision check
        if (this.camera.position.y <= 2) {
            this.camera.position.y = 2;
            this.verticalVelocity = 0;
            this.isJumping = false;
        }
    }

    shoot() {
        const currentTime = Date.now();
        if (currentTime - this.lastShotTime >= this.shootingCooldown) {
            this.lastShotTime = currentTime;
            return true;
        }
        return false;
    }

    throwGrenade() {
        if (this.grenades > 0) {
            this.grenades--;
            return true;
        }
        return false;
    }

    takeDamage(amount) {
        this.health -= amount;
        return this.health <= 0;
    }

    getPosition() {
        return this.camera.position;
    }
    
    isInAimMode() {
        return this.isAiming;
    }
}
