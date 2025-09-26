function StartScreen({ onStart }) {
    return (
        <div data-name="start-screen" className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50">
            <div data-name="start-content" className="text-center bg-white p-8 rounded-lg shadow-xl transform animate-fadeIn">
                <h1 data-name="game-title" className="text-4xl font-bold mb-6 text-blue-600">射击游戏</h1>
                <div data-name="controls-info" className="mb-8 text-left">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">游戏控制：</h2>
                    <ul className="space-y-2 text-gray-600">
                        <li><span className="font-bold">WASD</span> - 移动</li>
                        <li><span className="font-bold">鼠标</span> - 瞄准</li>
                        <li><span className="font-bold">左键</span> - 射击</li>
                        <li><span className="font-bold">右键</span> - 瞄准模式</li>
                        <li><span className="font-bold">G</span> - 投掷手榴弹</li>
                        <li><span className="font-bold">F</span> - 呼叫导弹</li>
                        <li><span className="font-bold">空格</span> - 跳跃</li>
                        <li><span className="font-bold">Shift</span> - 冲刺</li>
                    </ul>
                </div>
                <button 
                    data-name="start-button" 
                    onClick={onStart}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200 ease-in-out transform hover:scale-105"
                >
                    开始游戏
                </button>
            </div>
        </div>
    );
}
