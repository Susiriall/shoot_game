function GameUI({ health, ammo, kills, grenades, isAiming, isMuted, onToggleMute, score, missileStatus }) {
    return (
        <div id="game-container" className="game-container">
            <div className="game-overlay">
                <div className={`crosshair ${isAiming ? 'aim-mode' : ''}`}></div>
            </div>
            <div className="health-bar">生命值: {health}</div>
            <div className="ammo-counter">弹药: ∞</div>
            <div className="grenade-counter">手榴弹: {grenades}</div>
            <div className="kill-counter">击杀: {kills}</div>
            <div className="score-counter">分数: {score}</div>
            
            <div className="missile-status">
                {missileStatus && missileStatus.ready ? (
                    <div className="missile-ready">导弹准备就绪 (按F)</div>
                ) : (
                    <div className="missile-cooldown">导弹冷却中...</div>
                )}
            </div>
            
            <div className="play-guide">
                <p>游戏控制:</p>
                <ul>
                    <li>WASD - 移动</li>
                    <li>Shift - 冲刺</li>
                    <li>鼠标 - 瞄准</li>
                    <li>左键 - 射击</li>
                    <li>右键 - 瞄准模式</li>
                    <li>G - 投掷手榴弹</li>
                    <li>F - 呼叫导弹</li>
                    <li>空格 - 跳跃</li>
                </ul>
            </div>
            
            <button 
                className="mute-button" 
                onClick={onToggleMute}
                title={isMuted ? "取消静音" : "静音"}
            >
                <i className={`fas ${isMuted ? 'fa-volume-mute' : 'fa-volume-up'}`}></i>
            </button>
        </div>
    );
}
