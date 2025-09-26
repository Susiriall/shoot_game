function GameOverlay({ isGameOver, onRestart, currentScore, totalScore }) {
    if (!isGameOver) return null;

    return (
        <div 
            data-name="game-over-overlay"
            className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50"
        >
            <div 
                data-name="game-over-card"
                className="text-center bg-white p-8 rounded-lg shadow-xl transform animate-fadeIn"
            >
                <h2 data-name="game-over-title" className="text-3xl font-bold mb-4 text-red-600">游戏结束</h2>
                <div data-name="score-display" className="mb-6">
                    <div className="text-xl mb-2">本局分数: <span className="font-bold text-blue-600">{currentScore}</span></div>
                    <div className="text-xl mb-4">总分数: <span className="font-bold text-green-600">{totalScore}</span></div>
                </div>
                <button 
                    data-name="restart-button"
                    onClick={onRestart}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition duration-200 ease-in-out transform hover:scale-105 cursor-pointer"
                    style={{ cursor: 'pointer' }} // Explicitly set cursor to pointer for button
                >
                    重新开始
                </button>
            </div>
        </div>
    );
}
