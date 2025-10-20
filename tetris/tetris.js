// Canvas setup
const canvas = document.getElementById('tetris');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-piece');
const nextCtx = nextCanvas.getContext('2d');

// Scale factor for drawing
const scale = 20;
const rows = 20;
const cols = 12;

// Game state
let board = Array(rows).fill(null).map(() => Array(cols).fill(0));
let currentPiece = null;
let nextPiece = null;
let gameRunning = false;
let gamePaused = false;
let score = 0;
let level = 1;
let lines = 0;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

// Tetromino shapes
const pieces = {
    I: {
        shape: [
            [0, 0, 0, 0],
            [1, 1, 1, 1],
            [0, 0, 0, 0],
            [0, 0, 0, 0]
        ],
        color: '#00f0f0'
    },
    J: {
        shape: [
            [1, 0, 0],
            [1, 1, 1],
            [0, 0, 0]
        ],
        color: '#0000f0'
    },
    L: {
        shape: [
            [0, 0, 1],
            [1, 1, 1],
            [0, 0, 0]
        ],
        color: '#f0a000'
    },
    O: {
        shape: [
            [1, 1],
            [1, 1]
        ],
        color: '#f0f000'
    },
    S: {
        shape: [
            [0, 1, 1],
            [1, 1, 0],
            [0, 0, 0]
        ],
        color: '#00f000'
    },
    T: {
        shape: [
            [0, 1, 0],
            [1, 1, 1],
            [0, 0, 0]
        ],
        color: '#a000f0'
    },
    Z: {
        shape: [
            [1, 1, 0],
            [0, 1, 1],
            [0, 0, 0]
        ],
        color: '#f00000'
    }
};

// Get random piece
function getRandomPiece() {
    const pieceTypes = Object.keys(pieces);
    const randomType = pieceTypes[Math.floor(Math.random() * pieceTypes.length)];
    const piece = pieces[randomType];

    return {
        shape: piece.shape,
        color: piece.color,
        x: Math.floor(cols / 2) - Math.floor(piece.shape[0].length / 2),
        y: 0
    };
}

// Draw a single block
function drawBlock(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, scale, scale);

    // Add border for 3D effect
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x * scale, y * scale, scale, scale);

    // Add highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x * scale, y * scale, scale * 0.3, scale * 0.3);
}

// Draw the game board
function drawBoard() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            ctx.strokeRect(x * scale, y * scale, scale, scale);

            if (board[y][x]) {
                drawBlock(ctx, x, y, board[y][x]);
            }
        }
    }
}

// Draw current piece
function drawPiece(piece) {
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                drawBlock(ctx, piece.x + x, piece.y + y, piece.color);
            }
        }
    }
}

// Draw ghost piece (preview of where piece will land)
function drawGhost(piece) {
    let ghostY = piece.y;
    while (!checkCollision({ ...piece, y: ghostY + 1 })) {
        ghostY++;
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                ctx.fillRect((piece.x + x) * scale, (ghostY + y) * scale, scale, scale);
            }
        }
    }
}

// Draw next piece preview
function drawNextPiece() {
    nextCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (!nextPiece) return;

    const offsetX = (5 - nextPiece.shape[0].length) / 2;
    const offsetY = (5 - nextPiece.shape.length) / 2;

    for (let y = 0; y < nextPiece.shape.length; y++) {
        for (let x = 0; x < nextPiece.shape[y].length; x++) {
            if (nextPiece.shape[y][x]) {
                drawBlock(nextCtx, offsetX + x, offsetY + y, nextPiece.color);
            }
        }
    }
}

// Check collision
function checkCollision(piece) {
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const newX = piece.x + x;
                const newY = piece.y + y;

                // Check boundaries
                if (newX < 0 || newX >= cols || newY >= rows) {
                    return true;
                }

                // Check collision with placed pieces
                if (newY >= 0 && board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    return false;
}

// Merge piece to board
function mergePiece(piece) {
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const boardY = piece.y + y;
                const boardX = piece.x + x;

                if (boardY >= 0) {
                    board[boardY][boardX] = piece.color;
                }
            }
        }
    }
}

// Rotate piece
function rotate(piece) {
    const rotated = {
        ...piece,
        shape: piece.shape[0].map((_, i) =>
            piece.shape.map(row => row[i]).reverse()
        )
    };

    // Wall kick
    if (checkCollision(rotated)) {
        rotated.x++;
        if (checkCollision(rotated)) {
            rotated.x -= 2;
            if (checkCollision(rotated)) {
                rotated.x++;
                return piece; // Can't rotate
            }
        }
    }

    return rotated;
}

// Move piece
function movePiece(dir) {
    if (!currentPiece || !gameRunning || gamePaused) return;

    currentPiece.x += dir;
    if (checkCollision(currentPiece)) {
        currentPiece.x -= dir;
    }
}

// Drop piece one row
function dropPiece() {
    if (!currentPiece || !gameRunning || gamePaused) return;

    currentPiece.y++;
    if (checkCollision(currentPiece)) {
        currentPiece.y--;
        mergePiece(currentPiece);
        clearLines();
        spawnPiece();
        return true;
    }
    return false;
}

// Hard drop
function hardDrop() {
    if (!currentPiece || !gameRunning || gamePaused) return;

    while (!dropPiece()) {
        score += 2;
    }
    updateScore();
}

// Rotate current piece
function rotatePiece() {
    if (!currentPiece || !gameRunning || gamePaused) return;
    currentPiece = rotate(currentPiece);
}

// Clear completed lines
function clearLines() {
    let linesCleared = 0;

    for (let y = rows - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(cols).fill(0));
            linesCleared++;
            y++; // Check the same row again
        }
    }

    if (linesCleared > 0) {
        lines += linesCleared;

        // Scoring: 100, 300, 500, 800 for 1, 2, 3, 4 lines
        const points = [0, 100, 300, 500, 800][linesCleared];
        score += points * level;

        // Level up every 10 lines
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);

        updateScore();
    }
}

// Spawn new piece
function spawnPiece() {
    currentPiece = nextPiece || getRandomPiece();
    nextPiece = getRandomPiece();

    drawNextPiece();

    if (checkCollision(currentPiece)) {
        gameOver();
    }
}

// Update score display
function updateScore() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// Game over
function gameOver() {
    gameRunning = false;
    document.getElementById('final-score').textContent = score;
    document.getElementById('game-over').classList.add('show');
    document.getElementById('start-btn').classList.remove('hidden');
    document.getElementById('pause-btn').classList.add('hidden');
}

// Reset game
function resetGame() {
    board = Array(rows).fill(null).map(() => Array(cols).fill(0));
    currentPiece = null;
    nextPiece = null;
    score = 0;
    level = 1;
    lines = 0;
    dropCounter = 0;
    dropInterval = 1000;
    gamePaused = false;

    updateScore();
    document.getElementById('game-over').classList.remove('show');
}

// Start game
function startGame() {
    resetGame();
    gameRunning = true;
    spawnPiece();
    document.getElementById('start-btn').classList.add('hidden');
    document.getElementById('pause-btn').classList.remove('hidden');
    requestAnimationFrame(gameLoop);
}

// Pause game
function togglePause() {
    if (!gameRunning) return;

    gamePaused = !gamePaused;
    const pauseBtn = document.getElementById('pause-btn');
    pauseBtn.textContent = gamePaused ? 'Resume' : 'Pause';

    if (!gamePaused) {
        requestAnimationFrame(gameLoop);
    }
}

// Game loop
function gameLoop(time = 0) {
    if (!gameRunning || gamePaused) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        dropPiece();
        dropCounter = 0;
    }

    // Draw everything
    drawBoard();
    if (currentPiece) {
        drawGhost(currentPiece);
        drawPiece(currentPiece);
    }

    requestAnimationFrame(gameLoop);
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;

    switch(e.key) {
        case 'ArrowLeft':
            movePiece(-1);
            break;
        case 'ArrowRight':
            movePiece(1);
            break;
        case 'ArrowDown':
            if (dropPiece()) {
                score += 1;
                updateScore();
            }
            dropCounter = 0;
            break;
        case 'ArrowUp':
            rotatePiece();
            break;
        case ' ':
            e.preventDefault();
            hardDrop();
            break;
        case 'p':
        case 'P':
            togglePause();
            break;
    }
});

// Button controls
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('pause-btn').addEventListener('click', togglePause);
document.getElementById('restart-btn').addEventListener('click', startGame);

// Mobile controls
document.getElementById('mobile-left').addEventListener('click', () => movePiece(-1));
document.getElementById('mobile-right').addEventListener('click', () => movePiece(1));
document.getElementById('mobile-down').addEventListener('click', () => {
    if (dropPiece()) {
        score += 1;
        updateScore();
    }
    dropCounter = 0;
});
document.getElementById('mobile-rotate').addEventListener('click', rotatePiece);
document.getElementById('mobile-drop').addEventListener('click', hardDrop);

// Touch support for mobile buttons
const mobileButtons = document.querySelectorAll('.mobile-btn');
mobileButtons.forEach(btn => {
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        btn.click();
    });
});

// Initial draw
drawBoard();
drawNextPiece();
