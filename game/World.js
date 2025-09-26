class World {
    constructor() {
        // Initialize scene
        this.scene = new THREE.Scene();

        // Initialize renderer
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x87CEEB, 1); // Brighter sky color
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // Append renderer to game container
        const container = document.getElementById('root');
        if (container) {
            container.appendChild(this.renderer.domElement);
        } else {
            document.body.appendChild(this.renderer.domElement);
        }

        // Initialize collision system
        this.collisionSystem = new CollisionSystem(this.scene);

        // Setup world components
        this.setupLighting();
        this.createEnvironment();
        this.createFactory();
        this.createMachinery();
        this.createDebris();

        // Handle window resize
        window.addEventListener('resize', () => {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setupLighting() {
        // Ambient light for general illumination (increased intensity)
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.scene.add(ambientLight);

        // Main directional light (brighter)
        const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
        mainLight.position.set(50, 100, 50);
        mainLight.castShadow = true;
        mainLight.shadow.mapSize.width = 2048;
        mainLight.shadow.mapSize.height = 2048;
        this.scene.add(mainLight);

        // Secondary directional light for fill
        const fillLight = new THREE.DirectionalLight(0xffffff, 0.5);
        fillLight.position.set(-50, 100, -50);
        this.scene.add(fillLight);

        // Add some spotlights for highlights
        const spotlights = [
            { pos: [20, 10, 20], color: 0xffffff, intensity: 1.0 },
            { pos: [-20, 10, -20], color: 0xffffff, intensity: 1.0 },
            { pos: [20, 10, -20], color: 0xffffff, intensity: 1.0 }
        ];

        spotlights.forEach(spot => {
            const spotlight = new THREE.SpotLight(spot.color, spot.intensity);
            spotlight.position.set(...spot.pos);
            spotlight.castShadow = true;
            spotlight.angle = Math.PI / 3;
            spotlight.penumbra = 0.3;
            this.scene.add(spotlight);
        });

        // Lighter fog
        this.scene.fog = new THREE.Fog(0xcccccc, 1, 150);
    }

    createEnvironment() {
        // Ground (expanded to 500x500)
        const groundGeometry = new THREE.PlaneGeometry(500, 500);
        const groundMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x888888,
            roughness: 0.8,
            metalness: 0.2
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Outer walls (expanded)
        const wallMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x999999,
            roughness: 0.7,
            metalness: 0.3
        });
        
        // Create perimeter walls - moved further out
        const walls = [
            { pos: [0, 10, -245], scale: [500, 20, 1] },
            { pos: [0, 10, 245], scale: [500, 20, 1] },
            { pos: [-245, 10, 0], scale: [1, 20, 500] },
            { pos: [245, 10, 0], scale: [1, 20, 500] }
        ];

        walls.forEach(wall => {
            const wallGeometry = new THREE.BoxGeometry(wall.scale[0], wall.scale[1], wall.scale[2]);
            const wallMesh = new THREE.Mesh(wallGeometry, wallMaterial);
            wallMesh.position.set(...wall.pos);
            wallMesh.castShadow = true;
            wallMesh.receiveShadow = true;
            this.scene.add(wallMesh);
            this.collisionSystem.addObstacle(wallMesh);
        });
    }

    createFactory() {
        // Create factory building structure (lighter color)
        const buildingMaterial = new THREE.MeshStandardMaterial({
            color: 0xaaaaaa,
            roughness: 0.9,
            metalness: 0.1
        });

        // Main factory halls - REMOVED THE CENTRAL BUILDING (index 0)
        const halls = [
            // Central building removed
            { pos: [-30, 5, -20], scale: [30, 10, 30] },
            { pos: [30, 5, 20], scale: [30, 10, 30] }
        ];

        // Create the buildings and add logos
        halls.forEach((hall, index) => {
            const geometry = new THREE.BoxGeometry(hall.scale[0], hall.scale[1], hall.scale[2]);
            const mesh = new THREE.Mesh(geometry, buildingMaterial);
            mesh.position.set(...hall.pos);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.scene.add(mesh);
            this.collisionSystem.addObstacle(mesh);

            // Add roof details
            const roofGeometry = new THREE.ConeGeometry(
                Math.min(hall.scale[0], hall.scale[2]) / 2,
                5,
                4
            );
            const roof = new THREE.Mesh(roofGeometry, buildingMaterial);
            roof.position.set(hall.pos[0], hall.pos[1] + hall.scale[1] / 2, hall.pos[2]);
            roof.castShadow = true;
            roof.receiveShadow = true;
            this.scene.add(roof);
            this.collisionSystem.addObstacle(roof);

            // Add logo to the building
            const logoName = index === 0 ? 'MoJuan' : 'TRAE';
            this.addLogoToBuilding(mesh, logoName, hall);
        });

        // Add windows
        const windowMaterial = new THREE.MeshStandardMaterial({
            color: 0x88ccff,
            roughness: 0.2,
            metalness: 0.8,
            transparent: true,
            opacity: 0.6
        });

        // Create windows on walls
        for (let x = -35; x <= 35; x += 10) {
            for (let y = 5; y <= 10; y += 5) {
                const windowGeometry = new THREE.PlaneGeometry(3, 2);
                const window1 = new THREE.Mesh(windowGeometry, windowMaterial);
                window1.position.set(x, y, 30.1);
                this.scene.add(window1);

                const window2 = new THREE.Mesh(windowGeometry, windowMaterial);
                window2.position.set(x, y, -30.1);
                window2.rotation.y = Math.PI;
                this.scene.add(window2);
            }
        }
    }

    addLogoToBuilding(building, logoType, hallData) {
        // Create canvas for texture
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext('2d');
        
        // Fill background color
        context.fillStyle = '#aaaaaa';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        // Set text properties
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        if (logoType === 'MoJuan') {
            // Draw MoJuan logo
            context.fillStyle = '#000000';
            context.font = 'bold 80px Arial';
            context.fillText('MoJuan', canvas.width / 2, canvas.height / 2);
            
            // Add a small icon or decoration
            context.beginPath();
            context.arc(canvas.width / 2, canvas.height / 2 + 60, 40, 0, Math.PI * 2);
            context.fillStyle = '#2563eb';
            context.fill();
        } else if (logoType === 'TRAE') {
            // Draw TRAE logo
            context.fillStyle = '#000000';
            context.font = 'bold 80px Arial';
            context.fillText('TRAE', canvas.width / 2, canvas.height / 2);
            
            // Add a small decoration
            context.fillStyle = '#ff0000';
            context.beginPath();
            context.moveTo(canvas.width / 2 - 80, canvas.height / 2 + 60);
            context.lineTo(canvas.width / 2 + 80, canvas.height / 2 + 60);
            context.lineTo(canvas.width / 2, canvas.height / 2 + 120);
            context.fill();
        }
        
        // Create texture from canvas
        const texture = new THREE.CanvasTexture(canvas);
        
        // Create material with the texture
        const logoMaterial = new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide
        });
        
        // Create logo plane and position it on the building wall
        const logoWidth = hallData.scale[0] * 0.8;
        const logoHeight = hallData.scale[1] * 0.6;
        const logoGeometry = new THREE.PlaneGeometry(logoWidth, logoHeight);
        const logo = new THREE.Mesh(logoGeometry, logoMaterial);
        
        // Position the logo on the front face of the building
        const xPos = hallData.pos[0];
        const yPos = hallData.pos[1] + (hallData.scale[1] * 0.2);
        const zPos = hallData.pos[2] + (hallData.scale[2] / 2) + 0.1;
        
        logo.position.set(xPos, yPos, zPos);
        
        // Add the logo to the scene
        this.scene.add(logo);
        
        // Add logo to the back side as well
        const backLogo = logo.clone();
        backLogo.position.z = hallData.pos[2] - (hallData.scale[2] / 2) - 0.1;
        backLogo.rotation.y = Math.PI;
        this.scene.add(backLogo);
    }

    createMachinery() {
        const metalMaterial = new THREE.MeshStandardMaterial({
            color: 0x999999,
            roughness: 0.6,
            metalness: 0.8
        });

        const rustMaterial = new THREE.MeshStandardMaterial({
            color: 0xA65D57,
            roughness: 0.9,
            metalness: 0.2
        });

        const machines = [
            { pos: [15, 2, 0], scale: [4, 4, 4], material: metalMaterial },
            { pos: [-15, 3, 10], scale: [6, 6, 3], material: rustMaterial },
            { pos: [0, 1.5, -20], scale: [8, 3, 3], material: metalMaterial },
            { pos: [20, 2, -15], scale: [3, 4, 3], material: rustMaterial }
        ];

        machines.forEach(machine => {
            const geometry = new THREE.BoxGeometry(...machine.scale);
            const mesh = new THREE.Mesh(geometry, machine.material);
            mesh.position.set(...machine.pos);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.scene.add(mesh);
            this.collisionSystem.addObstacle(mesh);
        });
    }

    createDebris() {
        const debrisMaterial = new THREE.MeshStandardMaterial({
            color: 0x777777,
            roughness: 0.9,
            metalness: 0.1
        });

        for (let i = 0; i < 50; i++) {
            const size = Math.random() * 2 + 0.5;
            const geometry = new THREE.BoxGeometry(size, size, size);
            const debris = new THREE.Mesh(geometry, debrisMaterial);
            
            debris.position.set(
                Math.random() * 160 - 80,
                size / 2,
                Math.random() * 160 - 80
            );
            
            debris.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            
            debris.castShadow = true;
            debris.receiveShadow = true;
            this.scene.add(debris);
        }
    }

    render(camera) {
        this.renderer.render(this.scene, camera);
    }

    getCollisionSystem() {
        return this.collisionSystem;
    }
}
