class PointerLockManager {
    constructor() {
        this.isLocked = false;
        this.onLockChange = this.onLockChange.bind(this);
        this.onLockError = this.onLockError.bind(this);
        
        // Add event listeners
        document.addEventListener('pointerlockchange', this.onLockChange);
        document.addEventListener('pointerlockerror', this.onLockError);
    }
    
    onLockChange() {
        this.isLocked = document.pointerLockElement !== null;
        
        // Update body class based on lock state
        if (this.isLocked) {
            // 清除所有其他类名，只保留game-active
            document.body.className = 'game-active';
        } else {
            // 清除game-active类名，添加game-over
            document.body.classList.remove('game-active');
            document.body.classList.add('game-over');
        }
    }
    
    onLockError(event) {
        console.warn('Pointer lock error:', event);
        // 不要抛出错误，只是记录警告
    }
    
    lock(element) {
        if (!this.isLocked && element) {
            try {
                element.requestPointerLock();
            } catch (error) {
                console.warn('Failed to request pointer lock:', error);
            }
        }
    }
    
    unlock() {
        if (this.isLocked) {
            try {
                document.exitPointerLock();
            } catch (error) {
                console.warn('Failed to exit pointer lock:', error);
            }
        }
    }
    
    cleanup() {
        document.removeEventListener('pointerlockchange', this.onLockChange);
        document.removeEventListener('pointerlockerror', this.onLockError);
        
        // Make sure pointer is unlocked
        this.unlock();
    }
}
