class SoundManager {
    constructor() {
        this.sounds = {};
        this.soundBuffers = new Map(); // 用于存储音频缓冲区
        this.isMuted = false;
        this.loadSounds();
    }

    async loadSounds() {
        // 定义所有音效的URL
        const soundUrls = {
            gunfire: 'sounds/gun-gunshot-01.mp3',
            grenadeThrow: 'sounds/drop-metal-1.mp3',
            explosion: 'sounds/explosion-01.mp3',
            killSound: 'sounds/mixkit-winning-chimes-2015.mp3',
            missileLaunch: 'sounds/mixkit-cinematic-transition-swoosh-heartbeat-trailer-488.mp3'
        };

        // 首先尝试使用预加载的音频元素
        for (const [name, url] of Object.entries(soundUrls)) {
            const preloadedElement = document.getElementById(`preload-${name}`);
            if (preloadedElement) {
                // 如果预加载元素存在，使用它创建一个音频缓冲区
                this.sounds[name] = preloadedElement;
                try {
                    const response = await fetch(url);
                    const arrayBuffer = await response.arrayBuffer();
                    this.soundBuffers.set(name, arrayBuffer);
                    console.log(`Cached sound: ${name}`);
                } catch (error) {
                    console.error(`Failed to cache sound ${name}:`, error);
                }
            } else {
                console.warn(`Preloaded element not found for: ${name}`);
                // 如果预加载元素不存在，创建新的音频元素
                const audio = new Audio();
                audio.src = url;
                audio.preload = 'auto';
                this.sounds[name] = audio;
                
                // 尝试加载和缓存音频数据
                try {
                    const response = await fetch(url);
                    const arrayBuffer = await response.arrayBuffer();
                    this.soundBuffers.set(name, arrayBuffer);
                    console.log(`Cached sound: ${name}`);
                } catch (error) {
                    console.error(`Failed to cache sound ${name}:`, error);
                }
            }
        }

        // 确保所有音频已预加载
        const loadPromises = Object.values(this.sounds).map(audio => {
            return new Promise((resolve) => {
                if (audio.readyState >= 2) { // HAVE_CURRENT_DATA or better
                    resolve();
                } else {
                    audio.addEventListener('canplaythrough', resolve, { once: true });
                    audio.load();
                }
            });
        });

        try {
            await Promise.all(loadPromises);
            console.log('All sounds loaded successfully');
        } catch (error) {
            console.error('Error loading sounds:', error);
        }
    }

    async createAudioFromBuffer(name) {
        if (!this.soundBuffers.has(name)) {
            console.error(`No cached buffer found for sound: ${name}`);
            return null;
        }

        try {
            // 创建新的音频元素
            const audio = new Audio();
            // 创建Blob从缓存的ArrayBuffer
            const blob = new Blob([this.soundBuffers.get(name)], { type: 'audio/mpeg' });
            // 创建URL
            const url = URL.createObjectURL(blob);
            audio.src = url;
            
            // 当音频播放完毕时释放URL
            audio.addEventListener('ended', () => {
                URL.revokeObjectURL(url);
            }, { once: true });

            return audio;
        } catch (error) {
            console.error(`Error creating audio from buffer for ${name}:`, error);
            return null;
        }
    }

    async playSound(name, volume = 1.0) {
        try {
            if (this.isMuted) return;

            let audio;
            if (this.soundBuffers.has(name)) {
                // 从缓存创建新的音频实例
                audio = await this.createAudioFromBuffer(name);
                if (!audio) {
                    console.error(`Failed to create audio from buffer for ${name}`);
                    return;
                }
            } else {
                // 如果没有缓存，使用原始音频元素的克隆
                audio = this.sounds[name]?.cloneNode();
                if (!audio) {
                    console.error(`No sound found for: ${name}`);
                    return;
                }
            }

            audio.volume = volume;
            
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    if (name === 'killSound' || name === 'missileLaunch') {
                        console.log(`${name} played successfully`);
                    }
                }).catch(error => {
                    console.warn(`Error playing sound ${name}:`, error);
                    
                    // 特殊处理击杀和导弹发射音效
                    if (name === 'killSound' || name === 'missileLaunch') {
                        // 尝试使用备用方法播放
                        const backupAudio = new Audio(this.sounds[name].src);
                        backupAudio.volume = volume;
                        backupAudio.play().catch(e => console.error(`Backup ${name} play failed:`, e));
                    }
                });
            }
        } catch (error) {
            console.error(`Error in playSound for ${name}:`, error);
        }
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        return this.isMuted;
    }

    getMuteState() {
        return this.isMuted;
    }
}
