class Weapon {
    constructor(scene) {
        this.scene = scene;
        this.createWeaponModel();
        this.scene.add(this.model);
        
        // Weapon positioning for normal and aim modes
        this.normalPosition = new THREE.Vector3(0.3, -0.2, -1);
        this.aimPosition = new THREE.Vector3(0, -0.1, -0.5);
        this.positionTransitionSpeed = 0.1;
        
        // Recoil properties
        this.recoilAmount = 0.03;
        this.recoilRecovery = 0.1;
        this.currentRecoil = 0;
    }

    createWeaponModel() {
        this.model = new THREE.Group();

        // Main body (receiver)
        const bodyGeometry = new THREE.BoxGeometry(0.1, 0.15, 0.6);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.model.add(body);

        // Magazine
        const magGeometry = new THREE.BoxGeometry(0.08, 0.25, 0.08);
        const magMaterial = new THREE.MeshStandardMaterial({ color: 0x404040 });
        const magazine = new THREE.Mesh(magGeometry, magMaterial);
        magazine.position.y = -0.2;
        magazine.position.z = 0.1;
        this.model.add(magazine);

        // Barrel
        const barrelGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8);
        const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a2a });
        const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = 0.45;
        this.model.add(barrel);

        // Stock
        const stockGeometry = new THREE.BoxGeometry(0.08, 0.15, 0.3);
        const stockMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3520 });
        const stock = new THREE.Mesh(stockGeometry, stockMaterial);
        stock.position.z = -0.3;
        this.model.add(stock);

        // Handguard
        const handguardGeometry = new THREE.BoxGeometry(0.12, 0.08, 0.3);
        const handguardMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3520 });
        const handguard = new THREE.Mesh(handguardGeometry, handguardMaterial);
        handguard.position.z = 0.25;
        handguard.position.y = 0.02;
        this.model.add(handguard);

        // Front sight
        const sightGeometry = new THREE.BoxGeometry(0.03, 0.08, 0.03);
        const sightMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
        const frontSight = new THREE.Mesh(sightGeometry, sightMaterial);
        frontSight.position.z = 0.6;
        frontSight.position.y = 0.08;
        this.model.add(frontSight);

        // Pistol grip
        const gripGeometry = new THREE.BoxGeometry(0.08, 0.2, 0.08);
        const gripMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3520 });
        const grip = new THREE.Mesh(gripGeometry, gripMaterial);
        grip.position.y = -0.1;
        grip.position.z = -0.1;
        grip.rotation.x = Math.PI / 6;
        this.model.add(grip);
    }

    update(camera, isShooting = false) {
        // Position the weapon relative to the camera
        this.model.position.copy(camera.position);
        
        // Extract yaw and pitch from camera quaternion using a temporary Euler
        const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
        
        // Apply only pitch and yaw rotation, ignoring roll
        this.model.rotation.set(euler.x, euler.y, 0);
        
        // Determine if player is in aim mode
        const isAiming = camera.fov < 70; // Simple way to detect if FOV has been reduced for aiming
        
        // Choose target position based on aiming state
        const targetPosition = isAiming ? this.aimPosition : this.normalPosition;
        
        // Create a temporary vector for the current weapon offset
        const currentOffset = new THREE.Vector3(
            this.normalPosition.x,
            this.normalPosition.y,
            this.normalPosition.z
        );
        
        // Smoothly transition between normal and aim positions
        currentOffset.lerp(targetPosition, this.positionTransitionSpeed);
        
        // Apply recoil if shooting
        if (isShooting) {
            this.currentRecoil = this.recoilAmount;
        }
        
        // Recover from recoil
        if (this.currentRecoil > 0) {
            this.currentRecoil -= this.recoilRecovery;
            if (this.currentRecoil < 0) this.currentRecoil = 0;
        }
        
        // Apply recoil to position (pushes weapon back and up slightly)
        const recoilOffset = new THREE.Vector3(
            0,
            this.currentRecoil * 0.3,
            this.currentRecoil
        );
        
        // Apply the offset in camera's local space
        const offsetVector = currentOffset.clone();
        offsetVector.add(recoilOffset);
        offsetVector.applyQuaternion(camera.quaternion);
        this.model.position.add(offsetVector);
        
        // Add subtle breathing motion only to the vertical angle (reduced when aiming)
        const breathAmount = isAiming ? 0.005 : 0.01;
        const breathSpeed = 0.001;
        this.model.rotation.x += Math.sin(Date.now() * breathSpeed) * breathAmount;
    }

    applyRecoil() {
        this.currentRecoil = this.recoilAmount;
    }
}
