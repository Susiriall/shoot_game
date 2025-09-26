class Enemy {
    constructor(scene, position, collisionSystem, isGiant = false) {
        this.scene = scene;
        this.speed = isGiant ? 0.02 : 0.03; // Giants move a bit slower
        this.isGiant = isGiant;
        this.health = isGiant ? 2000 : 100; // 20x health for giants
        this.maxHealth = this.health;
        this.collisionSystem = collisionSystem;
        this.isDamaged = false;
        this.createModel(position);
        this.createHealthBar();
    }

    createModel(position) {
        this.model = new THREE.Group();
        
        // Scale factor for giant enemies
        const scale = this.isGiant ? 10 : 1;
        
        // Color scheme - more realistic military colors
        const bodyColor = this.isGiant ? 0x2d4a2d : 0x4a6741; // Dark military green
        const skinColor = this.isGiant ? 0xd4a574 : 0xe6c2a6; // Realistic skin tone
        const clothColor = this.isGiant ? 0x1a1a1a : 0x2d2d2d; // Dark clothing
        
        // Body (torso) - more rectangular like Minecraft
        const bodyGeometry = new THREE.BoxGeometry(0.8, 1.2, 0.4);
        const bodyMaterial = new THREE.MeshStandardMaterial({ 
            color: bodyColor,
            roughness: 0.8,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 1.2;
        body.castShadow = true;
        body.receiveShadow = true;
        this.model.add(body);

        // Head - cubic like Minecraft
        const headGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
        const headMaterial = new THREE.MeshStandardMaterial({ 
            color: skinColor,
            roughness: 0.6,
            metalness: 0.0
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 2.2;
        head.castShadow = true;
        head.receiveShadow = true;
        this.model.add(head);

        // Eyes - simple white rectangles
        const eyeGeometry = new THREE.BoxGeometry(0.15, 0.15, 0.02);
        const eyeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xffffff,
            emissive: 0x222222
        });
        
        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.2, 2.3, 0.41);
        this.model.add(leftEye);
        
        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        rightEye.position.set(0.2, 2.3, 0.41);
        this.model.add(rightEye);

        // Arms - more proportional
        const armGeometry = new THREE.BoxGeometry(0.4, 1.2, 0.4);
        const armMaterial = new THREE.MeshStandardMaterial({ 
            color: clothColor,
            roughness: 0.7,
            metalness: 0.1
        });

        const leftArm = new THREE.Mesh(armGeometry, armMaterial);
        leftArm.position.set(-0.6, 1.2, 0);
        leftArm.castShadow = true;
        leftArm.receiveShadow = true;
        this.model.add(leftArm);

        const rightArm = new THREE.Mesh(armGeometry, armMaterial);
        rightArm.position.set(0.6, 1.2, 0);
        rightArm.castShadow = true;
        rightArm.receiveShadow = true;
        this.model.add(rightArm);

        // Legs - more proportional
        const legGeometry = new THREE.BoxGeometry(0.4, 1.2, 0.4);
        const legMaterial = new THREE.MeshStandardMaterial({ 
            color: clothColor,
            roughness: 0.8,
            metalness: 0.1
        });

        const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
        leftLeg.position.set(-0.2, 0.6, 0);
        leftLeg.castShadow = true;
        leftLeg.receiveShadow = true;
        this.model.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
        rightLeg.position.set(0.2, 0.6, 0);
        rightLeg.castShadow = true;
        rightLeg.receiveShadow = true;
        this.model.add(rightLeg);

        // Add tactical vest/armor details
        const vestGeometry = new THREE.BoxGeometry(0.85, 0.8, 0.45);
        const vestMaterial = new THREE.MeshStandardMaterial({ 
            color: this.isGiant ? 0x1a3d1a : 0x2d5a2d,
            roughness: 0.9,
            metalness: 0.3
        });
        const vest = new THREE.Mesh(vestGeometry, vestMaterial);
        vest.position.y = 1.4;
        vest.castShadow = true;
        vest.receiveShadow = true;
        this.model.add(vest);

        // Add helmet
        const helmetGeometry = new THREE.BoxGeometry(0.9, 0.6, 0.9);
        const helmetMaterial = new THREE.MeshStandardMaterial({ 
            color: this.isGiant ? 0x0d2818 : 0x1a4d2a,
            roughness: 0.7,
            metalness: 0.4
        });
        const helmet = new THREE.Mesh(helmetGeometry, helmetMaterial);
        helmet.position.y = 2.5;
        helmet.castShadow = true;
        helmet.receiveShadow = true;
        this.model.add(helmet);

        // Apply scale for giant enemies
        if (this.isGiant) {
            this.model.scale.set(scale, scale, scale);
        }

        this.model.position.copy(position);
        
        // Adjust y position for giants to keep them grounded
        if (this.isGiant) {
            this.model.position.y = 0;
        }
        
        this.scene.add(this.model);
    }

    createHealthBar() {
        // Create the health bar as a separate entity in the scene
        this.healthBarGroup = new THREE.Group();
        this.scene.add(this.healthBarGroup);
        
        // Health bar background - using horizontal orientation (width > height)
        const backgroundGeometry = new THREE.BoxGeometry(1.2, 0.15, 0.05);
        const backgroundMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
        this.healthBarBackground = new THREE.Mesh(backgroundGeometry, backgroundMaterial);
        this.healthBarGroup.add(this.healthBarBackground);
        
        // Health bar foreground - also horizontal
        const foregroundGeometry = new THREE.BoxGeometry(1.1, 0.1, 0.06);
        const foregroundMaterial = new THREE.MeshBasicMaterial({ 
            color: this.isGiant ? 0xff0000 : 0x00ff00 
        });
        this.healthBarForeground = new THREE.Mesh(foregroundGeometry, foregroundMaterial);
        this.healthBarForeground.position.z = 0.01; // Slightly in front of the background
        this.healthBarBackground.add(this.healthBarForeground);
        
        // For giants, make the health bar larger
        if (this.isGiant) {
            this.healthBarBackground.scale.set(5, 2, 1);
            this.healthBarForeground.scale.set(1, 1, 1);
        }
        
        // Hide health bar initially
        this.healthBarGroup.visible = false;
    }

    update(playerPosition) {
        const direction = new THREE.Vector3()
            .subVectors(playerPosition, this.model.position)
            .normalize();
        
        const newPosition = this.model.position.clone();
        newPosition.x += direction.x * this.speed;
        newPosition.z += direction.z * this.speed;

        const collisionResult = this.collisionSystem.checkCollision(newPosition);
        if (collisionResult.canMove) {
            this.model.position.copy(collisionResult.position);
        }
        
        this.model.lookAt(playerPosition);

        const time = Date.now() * 0.003;
        
        // Enhanced walking animation - animate arms and legs
        this.model.children.forEach((part, index) => {
            // Legs animation (indices 6 and 7 for left and right legs)
            if (index === 6 || index === 7) { // Left and right legs
                const legOffset = (index === 6) ? 0 : Math.PI; // Opposite phase for each leg
                part.rotation.x = Math.sin(time * 2 + legOffset) * 0.3;
                part.position.y = 0.6 + Math.abs(Math.sin(time * 2 + legOffset)) * 0.05;
            }
            
            // Arms animation (indices 4 and 5 for left and right arms)
            if (index === 4 || index === 5) { // Left and right arms
                const armOffset = (index === 4) ? Math.PI : 0; // Opposite to legs
                part.rotation.x = Math.sin(time * 2 + armOffset) * 0.2;
            }
            
            // Head bobbing animation (index 1 for head)
            if (index === 1) { // Head
                part.position.y = 2.2 + Math.sin(time * 4) * 0.02;
            }
            
            // Body slight sway (index 0 for body)
            if (index === 0) { // Body
                part.rotation.z = Math.sin(time * 1.5) * 0.05;
            }
        });

        // Update health bar position and orientation
        if (this.isDamaged) {
            // Position the health bar above the enemy's head
            const enemyPosition = this.model.position.clone();
            
            // Position the health bar above the head, higher for giants
            const heightOffset = this.isGiant ? 34 : 3.4;
            this.healthBarGroup.position.set(
                enemyPosition.x,
                enemyPosition.y + heightOffset,
                enemyPosition.z
            );
            
            // Make the health bar always face the player (billboard effect)
            this.healthBarBackground.lookAt(playerPosition);
            
            // Update health bar scale based on current health
            const healthPercentage = this.health / this.maxHealth;
            this.healthBarForeground.scale.x = healthPercentage;
            
            // Adjust position to keep the health bar anchored at one end as it scales
            this.healthBarForeground.position.x = (healthPercentage - 1) * 0.55;
            
            // Update health bar color based on remaining health
            if (healthPercentage > 0.6) {
                this.healthBarForeground.material.color.setHex(this.isGiant ? 0xff3300 : 0x00ff00); // Green/Orange
            } else if (healthPercentage > 0.3) {
                this.healthBarForeground.material.color.setHex(0xffff00); // Yellow
            } else {
                this.healthBarForeground.material.color.setHex(0xff0000); // Red
            }
        }
    }

    takeDamage(amount) {
        this.health -= amount;
        
        // Show health bar after being damaged
        if (!this.isDamaged && this.health < this.maxHealth) {
            this.isDamaged = true;
            this.healthBarGroup.visible = true;
        }
        
        return this.health <= 0;
    }

    remove() {
        // Remove both the model and the health bar from the scene
        this.scene.remove(this.model);
        this.scene.remove(this.healthBarGroup);
    }

    getPosition() {
        return this.model.position;
    }
    
    isGiantEnemy() {
        return this.isGiant;
    }
}
