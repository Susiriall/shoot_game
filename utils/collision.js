class CollisionSystem {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.mapSize = 240;
        this.playerRadius = 1;
    }

    addObstacle(mesh) {
        if (mesh.geometry) {
            this.obstacles.push(mesh);
        }
    }

    checkCollision(position) {
        const newPosition = position.clone();
        
        // Check map boundaries
        const halfMapSize = this.mapSize / 2;
        newPosition.x = Math.max(-halfMapSize + this.playerRadius, 
                                Math.min(halfMapSize - this.playerRadius, newPosition.x));
        newPosition.z = Math.max(-halfMapSize + this.playerRadius, 
                                Math.min(halfMapSize - this.playerRadius, newPosition.z));
        
        // Check collision with obstacles
        for (let obstacle of this.obstacles) {
            if (this.isCollidingWithObstacle(newPosition, obstacle)) {
                // Find the closest non-colliding position
                const safePosition = this.findSafePosition(position, newPosition, obstacle);
                return {
                    canMove: false,
                    position: safePosition
                };
            }
        }
        
        return {
            canMove: true,
            position: newPosition
        };
    }
    
    isCollidingWithObstacle(position, obstacle) {
        // Get obstacle bounding box
        const box = new THREE.Box3().setFromObject(obstacle);
        
        // Expand the bounding box by player radius
        box.expandByScalar(this.playerRadius);
        
        // Check if position is inside the expanded box
        return box.containsPoint(position);
    }
    
    findSafePosition(oldPosition, newPosition, obstacle) {
        // Get obstacle bounding box
        const box = new THREE.Box3().setFromObject(obstacle);
        box.expandByScalar(this.playerRadius);
        
        // Calculate the closest point outside the box
        const safePosition = oldPosition.clone();
        
        // Check each axis and find the minimum distance to move out
        const distances = {
            x: Math.min(Math.abs(newPosition.x - box.min.x), Math.abs(newPosition.x - box.max.x)),
            z: Math.min(Math.abs(newPosition.z - box.min.z), Math.abs(newPosition.z - box.max.z))
        };
        
        // Move along the axis with minimum distance
        if (distances.x < distances.z) {
            safePosition.x = newPosition.x < box.getCenter(new THREE.Vector3()).x ? 
                            box.min.x - 0.1 : box.max.x + 0.1;
            safePosition.z = newPosition.z;
        } else {
            safePosition.z = newPosition.z < box.getCenter(new THREE.Vector3()).z ? 
                            box.min.z - 0.1 : box.max.z + 0.1;
            safePosition.x = newPosition.x;
        }
        
        return safePosition;
    }
    
    // Check collision for bullets and projectiles
    checkBulletCollision(startPosition, endPosition) {
        const direction = new THREE.Vector3().subVectors(endPosition, startPosition);
        const distance = direction.length();
        direction.normalize();
        
        const raycaster = new THREE.Raycaster(startPosition, direction, 0, distance);
        
        for (let obstacle of this.obstacles) {
            const intersects = raycaster.intersectObject(obstacle, true);
            if (intersects.length > 0) {
                return {
                    hit: true,
                    point: intersects[0].point,
                    distance: intersects[0].distance
                };
            }
        }
        
        return {
            hit: false,
            point: endPosition,
            distance: distance
        };
    }
}
