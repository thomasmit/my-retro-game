// Game Configuration
const config = {
    gravity: 0.5,
    jumpPower: 12,
    playerSpeed: 5,
    friction: 0.8,
    canvasWidth: 800,
    canvasHeight: 600
};

// Canvas Setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game State
let gameState = {
    score: 0,
    lives: 3,
    isGameOver: false,
    isWin: false,
    camera: { x: 0, y: 0 },
    highScore: 0,
    hasTriggeredConfetti: false
};

// Particle systems
let particles = [];

// Trail particle timing
let lastTrailTime = 0;

// TrailParticle - follows player movement with 1 second lifetime
class TrailParticle extends Particle {
    constructor(x, y) {
        super(x, y, '#790ECB');  // Kiro purple
        this.maxLife = 1.0;       // 1 second lifetime
        this.decay = 0.016;       // ~60 frames at 60 FPS (1.0 / 60)
        this.vx = 0;              // Trail particles don't move horizontally
        this.vy = 0;              // Trail particles don't move vertically
        this.size = Math.random() * 3 + 1;  // Smaller size for trail effect
    }
}

// ExplosionParticle - radiates from collision point
class ExplosionParticle extends Particle {
    constructor(x, y, angle) {
        super(x, y, '#FF6600');  // Orange color
        this.maxLife = 0.8;       // 0.8 second lifetime
        this.decay = 0.0208;      // ~48 frames at 60 FPS (0.8 / 48 ≈ 0.0167, adjusted for visibility)
        
        // Calculate velocity (50-200 px/s)
        this.velocity = 50 + Math.random() * 150;
        this.angle = angle;
        
        // Calculate per-frame velocity components
        // Divide by 60 to convert from px/s to px/frame at 60 FPS
        this.vx = Math.cos(angle) * this.velocity / 60;
        this.vy = Math.sin(angle) * this.velocity / 60;
        
        this.size = Math.random() * 3 + 2;  // Slightly larger for explosion effect
    }
}

class Confetti {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = Math.random() * -10 - 5;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.3;
        this.life = 1.0;
        this.decay = 0.01;
        this.size = Math.random() * 8 + 4;
        // Kiro brand palette colors
        this.colors = ['#790ECB', '#9a3ee0', '#b56ee8', '#d09ef0', '#FF00FF', '#00FFFF', '#FFA500'];
        this.color = this.colors[Math.floor(Math.random() * this.colors.length)];
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2; // gravity
        this.vx *= 0.99; // air resistance
        this.rotation += this.rotationSpeed;
        this.life -= this.decay;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

// ScoreManager - Manages game score persistence using LocalStorage
const ScoreManager = {
    // In-memory fallback storage when LocalStorage is unavailable
    memoryStorage: {},
    
    // Save current game session
    saveSession(score, lives, completed) {
        if (!this.isValidScore(score)) {
            console.warn('Invalid score value:', score);
            return false;
        }
        
        const session = {
            score: score,
            timestamp: Date.now(),
            lives: lives,
            completed: completed
        };
        
        try {
            // Get existing history
            const history = this.getGameHistory();
            history.push(session);
            
            // Save to LocalStorage
            localStorage.setItem('kiroWorldGameHistory', JSON.stringify(history));
            return true;
        } catch (e) {
            console.warn('Failed to save game session:', e);
            // Fallback to in-memory storage
            if (!this.memoryStorage.gameHistory) {
                this.memoryStorage.gameHistory = [];
            }
            this.memoryStorage.gameHistory.push(session);
            return false;
        }
    },
    
    // Load high score from storage
    loadHighScore() {
        try {
            const saved = localStorage.getItem('kiroWorldHighScore');
            if (saved) {
                const score = parseInt(saved);
                return this.isValidScore(score) ? score : 0;
            }
            return 0;
        } catch (e) {
            console.warn('Failed to load high score:', e);
            // Fallback to in-memory storage
            return this.memoryStorage.highScore || 0;
        }
    },
    
    // Update high score if current score exceeds it
    updateHighScore(currentScore) {
        if (!this.isValidScore(currentScore)) {
            console.warn('Invalid score value:', currentScore);
            return false;
        }
        
        const currentHighScore = this.loadHighScore();
        
        if (currentScore > currentHighScore) {
            try {
                localStorage.setItem('kiroWorldHighScore', currentScore.toString());
                return true;
            } catch (e) {
                console.warn('Failed to update high score:', e);
                // Fallback to in-memory storage
                this.memoryStorage.highScore = currentScore;
                return false;
            }
        }
        
        return false;
    },
    
    // Get game history
    getGameHistory() {
        try {
            const data = localStorage.getItem('kiroWorldGameHistory');
            if (data) {
                const history = JSON.parse(data);
                // Validate that it's an array
                return Array.isArray(history) ? history : [];
            }
            return [];
        } catch (e) {
            console.warn('Failed to load game history:', e);
            // Clear corrupted data
            try {
                localStorage.removeItem('kiroWorldGameHistory');
            } catch (clearError) {
                console.warn('Failed to clear corrupted data:', clearError);
            }
            // Return in-memory fallback
            return this.memoryStorage.gameHistory || [];
        }
    },
    
    // Validate score data
    isValidScore(score) {
        return typeof score === 'number' && 
               !isNaN(score) && 
               isFinite(score) && 
               score >= 0;
    }
};

// Load high score from localStorage (backward compatibility)
function loadHighScore() {
    const score = ScoreManager.loadHighScore();
    gameState.highScore = score;
}

// Save high score to localStorage (backward compatibility)
function saveHighScore() {
    ScoreManager.updateHighScore(gameState.highScore);
}

// Initialize high score on load
loadHighScore();

// Player Object
const player = {
    x: 100,
    y: 500,
    width: 50,
    height: 50,
    velocityX: 0,
    velocityY: 0,
    isOnGround: false,
    image: new Image(),
    legAngle: 0,
    legSpeed: 0.3,
    isMoving: false,
    standingOnPlatform: null
};

// Load Kiro logo
player.image.src = 'kiro-logo.png';
player.image.onerror = function() {
    console.error('Failed to load kiro-logo.png from:', player.image.src);
};

// Level Design - Platforms with movement properties
const platforms = [
    // Ground level - static
    { x: 0, y: 550, width: 400, height: 50, baseY: 550, moveSpeed: 0, moveRange: 0 },
    { x: 500, y: 550, width: 400, height: 50, baseY: 550, moveSpeed: 0, moveRange: 0 },
    { x: 1000, y: 550, width: 400, height: 50, baseY: 550, moveSpeed: 0, moveRange: 0 },
    { x: 1500, y: 550, width: 400, height: 50, baseY: 550, moveSpeed: 0, moveRange: 0 },
    { x: 2000, y: 550, width: 600, height: 50, baseY: 550, moveSpeed: 0, moveRange: 0 },
    
    // Mid-level platforms - moving
    { x: 300, y: 480, width: 150, height: 20, baseY: 480, moveSpeed: 0.02, moveRange: 30 },
    { x: 600, y: 420, width: 150, height: 20, baseY: 420, moveSpeed: 0.025, moveRange: 40 },
    { x: 900, y: 480, width: 150, height: 20, baseY: 480, moveSpeed: 0.02, moveRange: 30 },
    { x: 1200, y: 420, width: 150, height: 20, baseY: 420, moveSpeed: 0.03, moveRange: 35 },
    { x: 1500, y: 480, width: 150, height: 20, baseY: 480, moveSpeed: 0.025, moveRange: 40 },
    { x: 1800, y: 420, width: 150, height: 20, baseY: 420, moveSpeed: 0.02, moveRange: 30 },
    
    // High platforms - moving faster
    { x: 450, y: 350, width: 120, height: 20, baseY: 350, moveSpeed: 0.035, moveRange: 50 },
    { x: 750, y: 300, width: 120, height: 20, baseY: 300, moveSpeed: 0.04, moveRange: 45 },
    { x: 1050, y: 350, width: 120, height: 20, baseY: 350, moveSpeed: 0.035, moveRange: 50 },
    { x: 1350, y: 300, width: 120, height: 20, baseY: 300, moveSpeed: 0.04, moveRange: 45 },
    { x: 1650, y: 350, width: 120, height: 20, baseY: 350, moveSpeed: 0.035, moveRange: 50 },
    
    // Final platform - slight movement
    { x: 2300, y: 480, width: 200, height: 20, baseY: 480, moveSpeed: 0.015, moveRange: 20 }
];

// Animation time for platform movement
let platformTime = 0;

// Collectibles - Different fruits with different scores
const collectibles = [
    { x: 350, y: 440, width: 25, height: 30, collected: false, type: 'apple', score: 50 },
    { x: 650, y: 380, width: 25, height: 30, collected: false, type: 'orange', score: 75 },
    { x: 950, y: 440, width: 25, height: 30, collected: false, type: 'strawberry', score: 100 },
    { x: 1250, y: 380, width: 25, height: 30, collected: false, type: 'kiwi', score: 150 },
    { x: 500, y: 310, width: 25, height: 30, collected: false, type: 'banana', score: 125 },
    { x: 800, y: 260, width: 25, height: 30, collected: false, type: 'grape', score: 200 },
    { x: 1100, y: 310, width: 25, height: 30, collected: false, type: 'apple', score: 50 },
    { x: 1550, y: 440, width: 25, height: 30, collected: false, type: 'orange', score: 75 },
    { x: 1850, y: 380, width: 25, height: 30, collected: false, type: 'kiwi', score: 150 },
    { x: 2400, y: 440, width: 25, height: 30, collected: false, type: 'grape', score: 200 }
];

// Particle class for sparkles
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4 - 2;
        this.life = 1.0;
        this.decay = 0.02;
        this.size = Math.random() * 4 + 2;
        this.color = color;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.1; // gravity
        this.life -= this.decay;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // Add sparkle effect
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(this.x - this.size / 3, this.y - this.size / 3, this.size / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}



// Create sparkle effect
function createSparkles(x, y, color, count = 5) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// Create confetti effect
function createConfetti() {
    // Generate between 30-50 confetti pieces
    const count = 30 + Math.floor(Math.random() * 21); // 30 to 50
    for (let i = 0; i < count; i++) {
        confetti.push(new Confetti(
            config.canvasWidth / 2,
            config.canvasHeight / 2
        ));
    }
}

// Create explosion effect at collision point
function createExplosion(x, y) {
    // Generate 8-15 particles
    const particleCount = 8 + Math.floor(Math.random() * 8);  // Random between 8 and 15

    // Calculate angle step for even distribution around 360 degrees
    const angleStep = (Math.PI * 2) / particleCount;

    // Create particles radiating in circular pattern
    for (let i = 0; i < particleCount; i++) {
        const angle = i * angleStep;
        particles.push(new ExplosionParticle(x, y, angle));
    }
}


// Generate trail particles behind moving player
function generateTrailParticles(timestamp) {
    const TRAIL_INTERVAL = 50 + Math.random() * 50;  // 50-100ms interval
    
    if (timestamp - lastTrailTime > TRAIL_INTERVAL) {
        // Check if player is moving
        if (player.velocityX !== 0 || player.velocityY !== 0) {
            // Create trail particle at player center position
            particles.push(new TrailParticle(
                player.x + player.width / 2,
                player.y + player.height / 2
            ));
            lastTrailTime = timestamp;
        }
    }
}
// ProximityTracker - Tracks which obstacles have triggered sparkles
const ProximityTracker = {
    triggeredObstacles: new Set(),  // Track obstacles by unique ID (e.g., "x,y" coordinates)

    // Check proximity between player and obstacles
    checkProximity(player, obstacles) {
        obstacles.forEach(obstacle => {
            // Calculate distance between player center and obstacle center
            const playerCenterX = player.x + player.width / 2;
            const playerCenterY = player.y + player.height / 2;
            const obstacleCenterX = obstacle.x + obstacle.width / 2;
            const obstacleCenterY = obstacle.y + obstacle.height / 2;

            const distance = Math.sqrt(
                Math.pow(playerCenterX - obstacleCenterX, 2) +
                Math.pow(playerCenterY - obstacleCenterY, 2)
            );

            // Create unique ID for obstacle using coordinates
            const obstacleId = `${obstacle.x},${obstacle.y}`;

            // Trigger sparkles if within 30 pixels and not already triggered
            if (distance < 30 && !this.triggeredObstacles.has(obstacleId)) {
                // Check that player is not colliding with the obstacle
                if (!checkCollision(player, obstacle)) {
                    createSparkles(playerCenterX, playerCenterY, '#790ECB');
                    this.triggeredObstacles.add(obstacleId);
                }
            }

            // Reset trigger when player moves more than 50 pixels away
            if (distance > 50) {
                this.triggeredObstacles.delete(obstacleId);
            }
        });
    }
};


// Update particles
function updateParticles() {
    particles = particles.filter(p => {
        p.update();
        return p.life > 0;
    });
    
    confetti = confetti.filter(c => {
        c.update();
        // Remove confetti that has fallen below canvas or has no life remaining
        return c.life > 0 && c.y <= config.canvasHeight;
    });
}
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
});
window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Update platform positions
function updatePlatforms() {
    // Store old positions for player movement
    platforms.forEach(platform => {
        platform.oldY = platform.y;
    });
    
    platformTime += 1; // Increment time
    
    platforms.forEach(platform => {
        if (platform.moveSpeed > 0) {
            platform.y = platform.baseY + Math.sin(platformTime * platform.moveSpeed) * platform.moveRange;
        }
    });
    
    // Move player with platform if standing on it
    if (player.standingOnPlatform && player.isOnGround) {
        const deltaY = player.standingOnPlatform.y - player.standingOnPlatform.oldY;
        player.y += deltaY;
    }
}

// Player Update
function updatePlayer() {
    if (gameState.isGameOver || gameState.isWin) return;
    
    // Horizontal movement
    player.isMoving = false;
    if (keys['ArrowLeft'] || keys['a']) {
        player.velocityX = -config.playerSpeed;
        player.isMoving = true;
    } else if (keys['ArrowRight'] || keys['d']) {
        player.velocityX = config.playerSpeed;
        player.isMoving = true;
    } else {
        player.velocityX *= config.friction;
    }
    
    // Animate legs when moving on ground
    if (player.isMoving && player.isOnGround) {
        player.legAngle += player.legSpeed;
    } else {
        player.legAngle = 0;
    }
    
    // Jumping
    if ((keys['ArrowUp'] || keys['w'] || keys[' ']) && player.isOnGround) {
        player.velocityY = -config.jumpPower;
        player.isOnGround = false;
    }
    
    // Apply gravity
    player.velocityY += config.gravity;
    
    // Move horizontally and check collisions
    player.x += player.velocityX;
    platforms.forEach(platform => {
        if (checkCollision(player, platform)) {
            if (player.velocityX > 0) {
                // Collision from right side - create explosion at contact point
                const explosionX = platform.x;
                const explosionY = player.y + player.height / 2;
                createExplosion(explosionX, explosionY);
                player.x = platform.x - player.width;
            } else if (player.velocityX < 0) {
                // Collision from left side - create explosion at contact point
                const explosionX = platform.x + platform.width;
                const explosionY = player.y + player.height / 2;
                createExplosion(explosionX, explosionY);
                player.x = platform.x + platform.width;
            }
            player.velocityX = 0;
        }
    });
    
    // Move vertically and check collisions
    player.y += player.velocityY;
    player.isOnGround = false;
    player.standingOnPlatform = null;
    
    platforms.forEach(platform => {
        if (checkCollision(player, platform)) {
            if (player.velocityY >= 0) {
                // Falling down - land on platform
                const playerBottom = player.y + player.height;
                const platformTop = platform.y;
                
                // Only land if coming from above
                if (playerBottom - player.velocityY <= platformTop + 10) {
                    player.y = platform.y - player.height;
                    player.velocityY = 0;
                    player.isOnGround = true;
                    player.standingOnPlatform = platform;
                }
            } else if (player.velocityY < 0) {
                // Jumping up - hit ceiling - create explosion at contact point
                const explosionX = player.x + player.width / 2;
                const explosionY = platform.y + platform.height;
                createExplosion(explosionX, explosionY);
                player.y = platform.y + platform.height;
                player.velocityY = 0;
            }
        }
    });
    
    // Check for falling off the world
    if (player.y > config.canvasHeight + 100) {
        loseLife();
    }
    
    // Update camera to follow player
    updateCamera();
    
    // Check collectibles
    checkCollectibles();
    
    // Check win condition
    if (player.x > 2400) {
        gameState.isWin = true;
        // Save game session when player wins
        ScoreManager.saveSession(gameState.score, gameState.lives, true);
        // Update high score if current score is higher
        if (gameState.score > gameState.highScore) {
            gameState.highScore = gameState.score;
            ScoreManager.updateHighScore(gameState.highScore);
            updateUI();
        }
        showMessage('You Win! Press R to restart', 'win');
        // Create confetti celebration
        createConfetti();
    }
}

// Collision Detection - AABB (Axis-Aligned Bounding Box)
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Check if player is standing on a platform
function isOnPlatform(player, platform) {
    return player.x < platform.x + platform.width &&
           player.x + player.width > platform.x &&
           player.y + player.height >= platform.y &&
           player.y + player.height <= platform.y + 10;
}

// Camera Update
function updateCamera() {
    gameState.camera.x = player.x - config.canvasWidth / 3;
    gameState.camera.x = Math.max(0, gameState.camera.x);
}

// Check Collectibles
function checkCollectibles() {
    collectibles.forEach(item => {
        if (!item.collected && checkCollision(player, item)) {
            item.collected = true;
            gameState.score += item.score;

            // Create sparkles at fruit position
            const sparkleColors = {
                'apple': '#FF3333',
                'orange': '#FF8800',
                'strawberry': '#FF0000',
                'kiwi': '#9ACD32',
                'banana': '#FFE135',
                'grape': '#6F2DA8'
            };
            createSparkles(item.x + item.width / 2, item.y + item.height / 2, sparkleColors[item.type]);

            // Check if score exceeds high score
            if (gameState.score > gameState.highScore) {
                // Trigger confetti only once per high score threshold
                if (!gameState.hasTriggeredConfetti) {
                    createConfetti();
                    gameState.hasTriggeredConfetti = true;
                }

                // Update high score and reset flag for next threshold
                gameState.highScore = gameState.score;
                saveHighScore();
                gameState.hasTriggeredConfetti = false;
            }

            updateUI();
        }
    });
}

// Lose Life
function loseLife() {
    gameState.lives--;
    updateUI();
    
    if (gameState.lives <= 0) {
        gameState.isGameOver = true;
        // Save game session when game is over
        ScoreManager.saveSession(gameState.score, gameState.lives, false);
        // Update high score if current score is higher
        if (gameState.score > gameState.highScore) {
            gameState.highScore = gameState.score;
            ScoreManager.updateHighScore(gameState.highScore);
            updateUI();
        }
        showMessage('Game Over! Press R to restart', 'lose');
    } else {
        // Reset player position
        player.x = 100;
        player.y = 500;
        player.velocityX = 0;
        player.velocityY = 0;
        gameState.camera.x = 0;
    }
}

// Update UI
function updateUI() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('lives').textContent = gameState.lives;
    document.getElementById('highScore').textContent = gameState.highScore;
}

// Show Message
function showMessage(text, className) {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = className;
}

// Restart Game
function restartGame() {
    gameState = {
        score: 0,
        lives: 3,
        isGameOver: false,
        isWin: false,
        camera: { x: 0, y: 0 },
        highScore: gameState.highScore,
        hasTriggeredConfetti: false
    };

    player.x = 100;
    player.y = 500;
    player.velocityX = 0;
    player.velocityY = 0;
    player.isOnGround = false;

    collectibles.forEach(item => item.collected = false);

    updateUI();
    showMessage('', '');
}

// Listen for restart
window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
        if (gameState.isGameOver || gameState.isWin) {
            restartGame();
        }
    }
});

// Render Function
function render() {
    // Draw gothic castle background
    drawGothicBackground();
    
    // Save context for camera
    ctx.save();
    ctx.translate(-gameState.camera.x, 0);
    
    // Draw platforms
    ctx.fillStyle = '#790ECB';
    platforms.forEach(platform => {
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        // Add border for depth
        ctx.strokeStyle = '#9a3ee0';
        ctx.lineWidth = 2;
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
    });
    
    // Draw collectibles as different fruits
    collectibles.forEach(item => {
        if (!item.collected) {
            const centerX = item.x + item.width / 2;
            const centerY = item.y + item.height / 2;
            
            switch(item.type) {
                case 'strawberry':
                    // Draw strawberry body
                    ctx.fillStyle = '#FF0000';
                    ctx.beginPath();
                    ctx.moveTo(centerX, item.y + 5);
                    ctx.quadraticCurveTo(centerX - item.width / 2, centerY, centerX, item.y + item.height);
                    ctx.quadraticCurveTo(centerX + item.width / 2, centerY, centerX, item.y + 5);
                    ctx.fill();
                    
                    // Draw strawberry leaves
                    ctx.fillStyle = '#00AA00';
                    ctx.beginPath();
                    ctx.moveTo(centerX - 8, item.y + 5);
                    ctx.lineTo(centerX - 4, item.y);
                    ctx.lineTo(centerX, item.y + 5);
                    ctx.lineTo(centerX + 4, item.y);
                    ctx.lineTo(centerX + 8, item.y + 5);
                    ctx.lineTo(centerX, item.y + 8);
                    ctx.fill();
                    
                    // Draw seeds
                    ctx.fillStyle = '#FFFF00';
                    for (let i = 0; i < 5; i++) {
                        const seedX = centerX + (Math.random() - 0.5) * item.width * 0.6;
                        const seedY = item.y + 10 + Math.random() * (item.height - 15);
                        ctx.beginPath();
                        ctx.arc(seedX, seedY, 1.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    break;
                    
                case 'apple':
                    // Draw apple body
                    ctx.fillStyle = '#FF3333';
                    ctx.beginPath();
                    ctx.arc(centerX, centerY + 2, item.width / 2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Apple highlight
                    ctx.fillStyle = '#FF6666';
                    ctx.beginPath();
                    ctx.arc(centerX - 5, centerY - 2, 4, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Stem
                    ctx.strokeStyle = '#8B4513';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(centerX, item.y + 5);
                    ctx.lineTo(centerX + 2, item.y);
                    ctx.stroke();
                    
                    // Leaf
                    ctx.fillStyle = '#00AA00';
                    ctx.beginPath();
                    ctx.ellipse(centerX + 5, item.y + 2, 4, 2, Math.PI / 4, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                    
                case 'orange':
                    // Draw orange body
                    ctx.fillStyle = '#FF8800';
                    ctx.beginPath();
                    ctx.arc(centerX, centerY, item.width / 2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Orange texture
                    ctx.fillStyle = '#FF9933';
                    for (let i = 0; i < 8; i++) {
                        const angle = (i / 8) * Math.PI * 2;
                        const dotX = centerX + Math.cos(angle) * 6;
                        const dotY = centerY + Math.sin(angle) * 6;
                        ctx.beginPath();
                        ctx.arc(dotX, dotY, 1, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    
                    // Stem
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(centerX - 1, item.y + 3, 2, 4);
                    break;
                    
                case 'kiwi':
                    // Draw kiwi body
                    ctx.fillStyle = '#8B7355';
                    ctx.beginPath();
                    ctx.ellipse(centerX, centerY, item.width / 2, item.height / 2.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Kiwi fuzzy texture
                    ctx.strokeStyle = '#6B5335';
                    ctx.lineWidth = 1;
                    for (let i = 0; i < 12; i++) {
                        const angle = (i / 12) * Math.PI * 2;
                        const x1 = centerX + Math.cos(angle) * (item.width / 2 - 2);
                        const y1 = centerY + Math.sin(angle) * (item.height / 2.5 - 2);
                        const x2 = centerX + Math.cos(angle) * (item.width / 2 + 2);
                        const y2 = centerY + Math.sin(angle) * (item.height / 2.5 + 2);
                        ctx.beginPath();
                        ctx.moveTo(x1, y1);
                        ctx.lineTo(x2, y2);
                        ctx.stroke();
                    }
                    
                    // Inner green
                    ctx.fillStyle = '#9ACD32';
                    ctx.beginPath();
                    ctx.ellipse(centerX, centerY, item.width / 3, item.height / 3.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                    
                case 'banana':
                    // Draw banana
                    ctx.fillStyle = '#FFE135';
                    ctx.beginPath();
                    ctx.moveTo(centerX - 8, centerY - 5);
                    ctx.quadraticCurveTo(centerX - 10, centerY, centerX - 5, centerY + 8);
                    ctx.quadraticCurveTo(centerX, centerY + 10, centerX + 5, centerY + 8);
                    ctx.quadraticCurveTo(centerX + 10, centerY, centerX + 8, centerY - 5);
                    ctx.quadraticCurveTo(centerX, centerY - 8, centerX - 8, centerY - 5);
                    ctx.fill();
                    
                    // Banana spots
                    ctx.fillStyle = '#D4A017';
                    ctx.beginPath();
                    ctx.arc(centerX - 3, centerY + 2, 2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(centerX + 4, centerY - 1, 1.5, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Stem
                    ctx.strokeStyle = '#8B7355';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(centerX - 8, centerY - 5);
                    ctx.lineTo(centerX - 10, centerY - 8);
                    ctx.stroke();
                    break;
                    
                case 'grape':
                    // Draw grape cluster
                    ctx.fillStyle = '#6F2DA8';
                    const grapePositions = [
                        {x: 0, y: -6}, {x: -5, y: -3}, {x: 5, y: -3},
                        {x: -3, y: 2}, {x: 3, y: 2}, {x: 0, y: 7}
                    ];
                    grapePositions.forEach(pos => {
                        ctx.beginPath();
                        ctx.arc(centerX + pos.x, centerY + pos.y, 4, 0, Math.PI * 2);
                        ctx.fill();
                        
                        // Highlight
                        ctx.fillStyle = '#8B4DC8';
                        ctx.beginPath();
                        ctx.arc(centerX + pos.x - 1, centerY + pos.y - 1, 1.5, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillStyle = '#6F2DA8';
                    });
                    
                    // Stem
                    ctx.strokeStyle = '#8B7355';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(centerX, item.y + 5);
                    ctx.lineTo(centerX, item.y);
                    ctx.stroke();
                    break;
            }
            
            // Draw score value below fruit
            ctx.fillStyle = '#FFD700';
            ctx.font = '10px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText('+' + item.score, centerX, item.y + item.height + 12);
        }
    });
    
    // Draw player with animated legs
    ctx.save();
    
    // Draw body (Kiro logo)
    const bodyHeight = player.height * 0.7;
    if (player.image.complete && player.image.naturalWidth > 0) {
        ctx.drawImage(player.image, player.x, player.y, player.width, bodyHeight);
    } else {
        // Fallback if image not loaded
        ctx.fillStyle = '#790ECB';
        ctx.fillRect(player.x, player.y, player.width, bodyHeight);
    }
    
    // Draw animated legs
    const legWidth = 8;
    const legHeight = player.height * 0.35;
    const legY = player.y + bodyHeight;
    const leftLegX = player.x + player.width * 0.3;
    const rightLegX = player.x + player.width * 0.7 - legWidth;
    
    // Calculate leg positions based on animation
    const leftLegOffset = Math.sin(player.legAngle) * 8;
    const rightLegOffset = Math.sin(player.legAngle + Math.PI) * 8;
    
    // Left leg
    ctx.fillStyle = '#9a3ee0';
    ctx.fillRect(leftLegX + leftLegOffset, legY, legWidth, legHeight);
    
    // Right leg
    ctx.fillRect(rightLegX + rightLegOffset, legY, legWidth, legHeight);
    
    // Add feet
    ctx.fillStyle = '#790ECB';
    ctx.fillRect(leftLegX + leftLegOffset - 2, legY + legHeight - 4, legWidth + 4, 4);
    ctx.fillRect(rightLegX + rightLegOffset - 2, legY + legHeight - 4, legWidth + 4, 4);
    
    ctx.restore();
    
    // Draw finish line
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(2500, 400, 20, 200);
    ctx.fillStyle = 'white';
    ctx.font = '20px Courier New';
    ctx.fillText('FINISH', 2460, 390);
    
    ctx.restore();
    
    // Draw particles (sparkles and confetti) - not affected by camera
    particles.forEach(p => p.draw(ctx));
    confetti.forEach(c => c.draw(ctx));
}

// Draw Gothic Castle Background
function drawGothicBackground() {
    // Sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, config.canvasHeight);
    gradient.addColorStop(0, '#1a0a2e');
    gradient.addColorStop(0.5, '#2d1b4e');
    gradient.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, config.canvasWidth, config.canvasHeight);
    
    // Moon
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.arc(650, 100, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.arc(665, 95, 15, 0, Math.PI * 2);
    ctx.fill();
    
    // Stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 50; i++) {
        const x = (i * 137) % config.canvasWidth;
        const y = (i * 73) % 300;
        ctx.fillRect(x, y, 2, 2);
    }
    
    // Castle silhouette in background
    ctx.fillStyle = '#0d0520';
    
    // Main castle body
    ctx.fillRect(50, 350, 200, 250);
    
    // Castle towers
    ctx.fillRect(30, 300, 50, 300);
    ctx.fillRect(220, 300, 50, 300);
    
    // Tower tops
    ctx.beginPath();
    ctx.moveTo(30, 300);
    ctx.lineTo(55, 250);
    ctx.lineTo(80, 300);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(220, 300);
    ctx.lineTo(245, 250);
    ctx.lineTo(270, 300);
    ctx.fill();
    
    // Windows
    ctx.fillStyle = '#790ECB';
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 4; j++) {
            ctx.fillRect(80 + i * 40, 380 + j * 50, 20, 30);
        }
    }
    
    // Tower windows
    ctx.fillRect(45, 350, 20, 30);
    ctx.fillRect(45, 420, 20, 30);
    ctx.fillRect(235, 350, 20, 30);
    ctx.fillRect(235, 420, 20, 30);
    
    // Gate
    ctx.fillStyle = '#050210';
    ctx.fillRect(120, 520, 60, 80);
    ctx.strokeStyle = '#790ECB';
    ctx.lineWidth = 3;
    ctx.strokeRect(120, 520, 60, 80);
}

// Game Loop
function gameLoop(timestamp = 0) {
    updatePlatforms();
    updatePlayer();
    generateTrailParticles(timestamp);
    ProximityTracker.checkProximity(player, platforms);
    updateParticles();
    render();
    requestAnimationFrame(gameLoop);
}

// Start the game
gameLoop();
