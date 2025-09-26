const controls = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    mouseX: 0,
    mouseY: 0,
    grenade: false,
    jump: false,
    aim: false,
    sprint: false,
    shoot: false,  // Added to track left mouse button state for continuous firing
    missile: false  // Added for missile support
};

function resetControls() {
    controls.forward = false;
    controls.backward = false;
    controls.left = false;
    controls.right = false;
    controls.mouseX = 0;
    controls.mouseY = 0;
    controls.grenade = false;
    controls.jump = false;
    controls.aim = false;
    controls.sprint = false;
    controls.shoot = false;
    controls.missile = false;
}

function setupControls() {
    // Remove existing event listeners if any
    document.removeEventListener('keydown', handleKeyDown);
    document.removeEventListener('keyup', handleKeyUp);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mousedown', handleMouseDown);
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('contextmenu', handleContextMenu);

    // Add fresh event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('contextmenu', handleContextMenu);
}

function handleKeyDown(event) {
    // Don't process input if pointer is not locked (game is paused or over)
    if (!document.pointerLockElement) return;
    
    switch(event.code) {
        case 'KeyW': controls.forward = true; break;
        case 'KeyS': controls.backward = true; break;
        case 'KeyA': controls.left = true; break;
        case 'KeyD': controls.right = true; break;
        case 'KeyG': controls.grenade = true; break;
        case 'KeyF': controls.missile = true; break;
        case 'Space': controls.jump = true; break;
        case 'ShiftLeft': 
        case 'ShiftRight': 
            controls.sprint = true; 
            break;
    }
}

function handleKeyUp(event) {
    switch(event.code) {
        case 'KeyW': controls.forward = false; break;
        case 'KeyS': controls.backward = false; break;
        case 'KeyA': controls.left = false; break;
        case 'KeyD': controls.right = false; break;
        case 'KeyG': controls.grenade = false; break;
        case 'KeyF': controls.missile = false; break;
        case 'Space': controls.jump = false; break;
        case 'ShiftLeft': 
        case 'ShiftRight': 
            controls.sprint = false; 
            break;
    }
}

function handleMouseMove(event) {
    // Only process mouse movement when pointer is locked
    if (document.pointerLockElement) {
        controls.mouseX = event.movementX;
        controls.mouseY = event.movementY;
    }
}

function handleMouseDown(event) {
    if (document.pointerLockElement) {
        // Left mouse button = 0
        if (event.button === 0) {
            controls.shoot = true;
        }
        // Right mouse button = 2
        else if (event.button === 2) {
            controls.aim = true;
        }
    }
}

function handleMouseUp(event) {
    // Left mouse button = 0
    if (event.button === 0) {
        controls.shoot = false;
    }
    // Right mouse button = 2
    else if (event.button === 2) {
        controls.aim = false;
    }
}

// Prevent context menu from appearing on right-click
function handleContextMenu(event) {
    event.preventDefault();
}

function cleanupControls() {
    document.removeEventListener('keydown', handleKeyDown);
    document.removeEventListener('keyup', handleKeyUp);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mousedown', handleMouseDown);
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('contextmenu', handleContextMenu);
    resetControls();
}
