// ============================================================
// game.js - 游戏主循环、星空、初始化、输入处理
// ============================================================

// ============================================================
// 背景：星云（预渲染）+ 三层视差星空（闪烁 + 星芒）
// ============================================================
const STAR_STRIDE = 6; // x, y, size, speed, layer, twinklePhase
const starsRaw = new Float32Array(STAR_COUNT * STAR_STRIDE);

for (let i = 0; i < STAR_COUNT; i++) {
    const idx = i * STAR_STRIDE;
    const layer = i % 3; // 0 远 / 1 中 / 2 近
    starsRaw[idx] = Math.random() * CANVAS_WIDTH;
    starsRaw[idx + 1] = Math.random() * CANVAS_HEIGHT;
    starsRaw[idx + 2] = [0.8, 1.4, 2.2][layer] * (0.7 + Math.random() * 0.6);
    starsRaw[idx + 3] = [0.35, 0.8, 1.7][layer] * (0.8 + Math.random() * 0.5);
    starsRaw[idx + 4] = layer;
    starsRaw[idx + 5] = Math.random() * Math.PI * 2;
}

function updateStars(dt) {
    for (let i = 0; i < starsRaw.length; i += STAR_STRIDE) {
        starsRaw[i + 1] += starsRaw[i + 3] * dt;
        if (starsRaw[i + 1] > CANVAS_HEIGHT + 4) {
            starsRaw[i + 1] = -4;
            starsRaw[i] = Math.random() * CANVAS_WIDTH;
        }
    }
}

// 星云背景：深空渐变 + 几团彩色光晕，色相随关卡变化，预渲染一次
let nebulaCanvas = null;
function renderNebula() {
    nebulaCanvas = document.createElement('canvas');
    nebulaCanvas.width = CANVAS_WIDTH;
    nebulaCanvas.height = CANVAS_HEIGHT;
    const g = nebulaCanvas.getContext('2d');
    const hue = 225 + levelColorOffset;
    const bg = g.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bg.addColorStop(0, `hsl(${hue}, 55%, 7%)`);
    bg.addColorStop(0.55, `hsl(${hue + 25}, 60%, 5%)`);
    bg.addColorStop(1, `hsl(${hue - 15}, 50%, 4%)`);
    g.fillStyle = bg;
    g.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    // 星云光晕（固定位置的伪随机团块）
    const clouds = [
        [130, 150, 230, 0], [470, 300, 260, 45], [240, 520, 280, -30],
        [500, 660, 220, 70], [90, 720, 200, 20]
    ];
    clouds.forEach(c => {
        const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], c[2]);
        gr.addColorStop(0, `hsla(${hue + c[3]}, 80%, 42%, 0.20)`);
        gr.addColorStop(0.6, `hsla(${hue + c[3]}, 75%, 32%, 0.09)`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    });
}
renderNebula();

// 后期层：暗角 + 轻微扫描线（预渲染，每帧盖在最上面）
const postCanvas = (() => {
    const c = document.createElement('canvas');
    c.width = CANVAS_WIDTH;
    c.height = CANVAS_HEIGHT;
    const g = c.getContext('2d');
    const v = g.createRadialGradient(
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.32,
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = v;
    g.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    g.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = 0; y < CANVAS_HEIGHT; y += 3) g.fillRect(0, y, CANVAS_WIDTH, 1);
    return c;
})();

function drawStars() {
    if (nebulaCanvas) ctx.drawImage(nebulaCanvas, 0, 0);
    const hue = 200 + levelColorOffset;
    for (let i = 0; i < starsRaw.length; i += STAR_STRIDE) {
        const x = starsRaw[i], y = starsRaw[i + 1];
        const size = starsRaw[i + 2], layer = starsRaw[i + 4];
        const twinkle = 0.65 + 0.35 * Math.sin(gameTime / 320 + starsRaw[i + 5]);
        ctx.globalAlpha = [0.45, 0.75, 1][layer] * twinkle;
        ctx.fillStyle = `hsl(${hue + layer * 18}, 70%, ${78 + layer * 7}%)`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
        // 近层星星加十字星芒
        if (layer === 2) {
            ctx.strokeStyle = ctx.fillStyle;
            ctx.lineWidth = 0.8;
            const r = size * 3.2 * twinkle;
            ctx.beginPath();
            ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
            ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
            ctx.stroke();
        }
    }
    ctx.globalAlpha = 1;
}

// ============================================================
// 得分飘字（+100 浮起淡出）
// ============================================================
let scorePopups = [];
function addScorePopup(x, y, text, color) {
    scorePopups.push({ x, y, text, color: color || '#fff', life: 1 });
}
function updateScorePopups(dt) {
    for (let i = scorePopups.length - 1; i >= 0; i--) {
        const p = scorePopups[i];
        p.y -= 0.9 * dt;
        p.life -= 0.018 * dt;
        if (p.life <= 0) scorePopups.splice(i, 1);
    }
}
function drawScorePopups() {
    if (!scorePopups.length) return;
    ctx.save();
    ctx.font = 'bold 17px "SF Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    scorePopups.forEach(p => {
        ctx.globalAlpha = Math.max(p.life, 0);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fillText(p.text, p.x, p.y);
    });
    ctx.restore();
}

// HUD 得分滚动显示
let displayedScore = 0;
function updateScoreDisplay() {
    if (displayedScore !== score) {
        const diff = score - displayedScore;
        displayedScore += Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) / 9));
        if (Math.abs(score - displayedScore) < 1) displayedScore = score;
        scoreEl.textContent = displayedScore;
    }
}

function resize() {
    const container = document.getElementById('game-container');
    const width = window.innerWidth;
    const height = window.innerHeight;
    const scale = Math.min(width / 600, height / 800) * 0.95; // 0.95 to leave small margin
    container.style.transform = `scale(${scale})`;
}

window.addEventListener('resize', resize);
window.addEventListener('load', resize);

// Game Instances
let player = new Player();
let projectiles = [];
let enemyProjectiles = [];
let enemies = [];
let particles = [];
let powerUps = [];
let formationOffsetX = 0;
let formationDirection = 1;
let enemyMoveDown = false;
let boss = null;

let isChallengeStage = false;
let challengeEnemiesDefeated = 0;
let challengeEnemiesTotal = 0;
let challengePerfectTime = 0;

// Level Title Animation
let levelTitleTimer = 0;
const LEVEL_TITLE_DURATION = 2000; // ms

function initEnemies() {
    enemies = [];
    boss = null;

    // Trigger level title animation
    levelTitleTimer = LEVEL_TITLE_DURATION;

    // Update star/nebula color for this level
    levelColorOffset = (level - 1) * LEVEL_COLOR_OFFSET_PER_LEVEL;
    renderNebula();

    if (level % 5 === 0) {
        // Boss Level
        boss = new Boss();
        isChallengeStage = false;
        return;
    }

    isChallengeStage = (level % 3 === 0);
    challengeEnemiesDefeated = 0;
    challengeEnemiesTotal = 0;

    formationOffsetX = 0;
    formationDirection = 1;

    const rows = ENEMY_FORMATION_ROWS;
    const cols = ENEMY_FORMATION_COLS;
    const spacingX = ENEMY_FORMATION_SPACING_X;
    const spacingY = ENEMY_FORMATION_SPACING_Y;
    const offsetX = (CANVAS_WIDTH - (cols - 1) * spacingX) / 2;

    const totalEnemies = rows * cols;
    let numElites = 0;

    // Calculate how many elites to spawn
    if (level > 5) {
        // Starts with 2 elites at level 6, adds 2 per level, capped at totalEnemies
        numElites = Math.min((level - 6) * 2, totalEnemies);
    }

    // Build flat array of base types
    let typeArray = new Array(totalEnemies).fill(1); // Default to Drone (1)
    for (let i = 0; i < cols; i++) {
        typeArray[i] = level === 1 ? 2 : 3; // First row: Commander (3) starting from Level 2, otherwise Interceptor
        typeArray[cols + i] = 2; // Second row: Interceptor (2)
    }

    // Replace random spots with Elites (4)
    // We shuffle a list of indices, take the first 'numElites', and overwrite their type
    let indices = Array.from({ length: totalEnemies }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    for (let i = 0; i < numElites; i++) {
        typeArray[indices[i]] = 4; // Overwrite randomly chosen spot with Elite
    }

    let i = 0;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            let type = typeArray[i++];

            const targetX = offsetX + c * spacingX;
            const targetY = ENEMY_FORMATION_OFFSET_Y_START + r * spacingY;
            let e = new Enemy(targetX, targetY, type);

            e.state = isChallengeStage ? 'challenge_flyby' : 'entering';
            e.entryTimer = 0;

            const spawnSide = c < cols / 2 ? -1 : 1;
            e.spawnX = spawnSide === -1 ? -50 : CANVAS_WIDTH + 50;
            e.spawnY = ENEMY_ENTRY_SPAWN_OFFSET_Y + (Math.random() * 50);

            e.x = e.spawnX;
            e.y = e.spawnY;

            const pairIndex = spawnSide === -1 ? (cols / 2 - 1 - c) : (c - cols / 2);
            e.entryDelay = (ENEMY_ENTRY_DELAY_BASE + pairIndex * ENEMY_ENTRY_DELAY_PAIR_BONUS + r * ENEMY_ENTRY_DELAY_ROW_BONUS) * 16.67;

            if (isChallengeStage) {
                e.bombProb = 0;
                e.diveProb = 0;
            }

            enemies.push(e);
        }
    }

    if (isChallengeStage) {
        challengeEnemiesTotal = enemies.length;
    }

    // Drop a random power-up at the start of the level
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const dropX = Math.random() * (CANVAS_WIDTH - 60) + 30;
    powerUps.push(new PowerUp(dropX, -20, type));
}

function update(dt) {
    if (!gameActive) return;

    // Buff updates
    if (player.dualShotTimer > gameTime) {
        buffDualEl.classList.add('visible');
        const remaining = Math.ceil((player.dualShotTimer - gameTime) / 1000);
        if (uiCache.timeDual !== remaining) {
            uiCache.timeDual = remaining;
            timeDualEl.textContent = remaining;
        }
    } else { buffDualEl.classList.remove('visible'); }

    if (player.rapidFireTimer > gameTime) {
        buffRapidEl.classList.add('visible');
        const remaining = Math.ceil((player.rapidFireTimer - gameTime) / 1000);
        if (uiCache.timeRapid !== remaining) {
            uiCache.timeRapid = remaining;
            timeRapidEl.textContent = remaining;
        }
    } else { buffRapidEl.classList.remove('visible'); }

    if (player.shieldLevel > 0) {
        buffShieldEl.classList.add('visible');
        statusShieldEl.textContent = player.shieldLevel + ' 层';
    }
    else { buffShieldEl.classList.remove('visible'); }

    // Handle Input State
    if (pressedKeys['ArrowLeft']) player.dx = -player.speed;
    else if (pressedKeys['ArrowRight']) player.dx = player.speed;
    else player.dx = 0;

    if (pressedKeys[' '] || isDragging) {
        player.fire(gameTime);
    }

    player.update(dt);

    for (let i = projectiles.length - 1; i >= 0; i--) {
        projectiles[i].update(dt);
        if (projectiles[i].y < 0) {
            recycleProjectile(projectiles[i]);
            projectiles.splice(i, 1);
        }
    }

    for (let i = powerUps.length - 1; i >= 0; i--) {
        powerUps[i].update(dt);
        if (powerUps[i].y > CANVAS_HEIGHT) powerUps.splice(i, 1);
    }

    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
        enemyProjectiles[i].update(dt);
        const ep = enemyProjectiles[i];
        if (ep.y > CANVAS_HEIGHT + 30 || ep.y < -40 || ep.x < -40 || ep.x > CANVAS_WIDTH + 40) {
            recycleEnemyProjectile(enemyProjectiles[i]);
            enemyProjectiles.splice(i, 1);
        }
    }

    let hitWall = false;
    for (let idx = enemies.length - 1; idx >= 0; idx--) {
        let e = enemies[idx];
        e.update(dt);
        if (e.markedForDeletion) {
            enemies.splice(idx, 1);
        } else if (e.state === 'formation' && !e.isDiving) {
            if (e.startX + formationOffsetX + e.width > CANVAS_WIDTH && formationDirection === 1) hitWall = true;
            if (e.startX + formationOffsetX < 0 && formationDirection === -1) hitWall = true;
        }
    }

    if (hitWall) {
        formationDirection *= -1;
        enemies.forEach(e => {
            e.startY += 10;
        });
    }

    formationOffsetX += formationDirection * 30 * dt / 16.67;

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update(dt);
        if (particles[i].life <= 0) {
            recycleParticle(particles[i]);
            particles.splice(i, 1);
        }
    }

    for (let i = trails.length - 1; i >= 0; i--) {
        trails[i].update(dt);
        if (trails[i].alpha <= 0) {
            recycleTrail(trails[i]);
            trails.splice(i, 1);
        }
    }

    if (shakeDuration > 0) {
        shakeDuration -= dt;
    }

    if (levelTitleTimer > 0) {
        levelTitleTimer -= dt * 16.67;
    }
    updateStars(dt);
    updateScorePopups(dt);
    updateScoreDisplay();
    handleCollisions();

    // Update Boss
    if (boss) {
        boss.update(dt);
        if (boss.state === 'dead') {
            createExplosion(boss.x, boss.y + boss.yOffset, '#ffaa00', 4);
            createExplosion(boss.x - 50, boss.y + boss.yOffset, '#ff5533', 2.5);
            createExplosion(boss.x + 50, boss.y + boss.yOffset, '#ff5533', 2.5);
            shakeDuration = 18;
            shakeMagnitude = 7;
            addScorePopup(boss.x, boss.y - 40, '+' + SCORE_BOSS_KILL, '#ffd34d');
            score += SCORE_BOSS_KILL;
            if (score > highScore) {
                highScore = score;
                try {
                    localStorage.setItem('galaga-high-score', highScore);
                } catch (e) {
                    console.warn('localStorage not available, high score not saved');
                }
                highScoreEl.textContent = highScore;
            }
            boss = null;
            level++;
            levelEl.textContent = level;
            initEnemies();
        }
    }

    if (!boss && enemies.length === 0) {
        if (isChallengeStage && challengeEnemiesDefeated === challengeEnemiesTotal && challengeEnemiesTotal > 0) {
            score += SCORE_CHALLENGE_PERFECT;
            challengePerfectTime = gameTime + 3000;
        }
        level++;
        levelEl.textContent = level;
        initEnemies();
    }
}

function draw() {
    // Reset transform before clearing
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    if (shakeDuration > 0) {
        const dx = (Math.random() - 0.5) * shakeMagnitude;
        const dy = (Math.random() - 0.5) * shakeMagnitude;
        ctx.translate(dx, dy);
    }

    drawStars();
    trails.forEach(t => t.draw());

    player.draw();
    projectiles.forEach(p => p.draw());
    enemyProjectiles.forEach(ep => ep.draw());
    powerUps.forEach(pu => pu.draw());
    enemies.forEach(e => e.draw());
    if (boss) boss.draw();
    particles.forEach(p => p.draw());
    drawScorePopups();

    ctx.restore();

    // 后期层：暗角 + 扫描线
    ctx.drawImage(postCanvas, 0, 0);

    // Draw Boss Warning
    if (boss && boss.state === 'entering') {
        ctx.save();
        ctx.fillStyle = '#ff0000';
        ctx.font = 'bold 50px Inter';
        ctx.textAlign = 'center';
        ctx.globalAlpha = 0.5 + Math.sin(gameTime / 150) * 0.5; // fast pulse
        ctx.fillText('警告', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        ctx.font = '30px Inter';
        ctx.fillText('探测到巨型能量源 · ' + boss.variant.name, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
        ctx.restore();
    }

    // Draw Challenge Stage HUD overlays
    if (challengePerfectTime > gameTime) {
        ctx.save();
        ctx.fillStyle = '#00ff00';
        ctx.font = 'bold 40px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('PERFECT!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        ctx.font = '20px Inter';
        ctx.fillText('+10000', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
        ctx.restore();
    } else if (isChallengeStage && enemies.length > 0) {
        ctx.save();
        ctx.fillStyle = '#00d4ff';
        ctx.font = 'bold 30px Inter';
        ctx.textAlign = 'center';
        ctx.globalAlpha = 0.5 + Math.sin(gameTime / 200) * 0.2;
        ctx.fillText('奖励关卡', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 100);
        ctx.restore();
    }

    // Draw Level Entry Title
    if (levelTitleTimer > 0 && (!boss || boss.state !== 'entering')) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let alpha = 1;
        if (levelTitleTimer < LEVEL_TITLE_DURATION / 2) {
            alpha = levelTitleTimer / (LEVEL_TITLE_DURATION / 2);
        }
        ctx.globalAlpha = alpha;

        let textColor = '#00d4ff';
        let levelText = `第 ${level} 关`;

        ctx.fillStyle = textColor;
        ctx.shadowBlur = 20;
        ctx.shadowColor = textColor;

        let scale = 1 + (1 - levelTitleTimer / LEVEL_TITLE_DURATION) * 0.5;
        ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);
        ctx.scale(scale, scale);

        ctx.font = 'bold 50px Inter';
        ctx.fillText(levelText, 0, 0);
        ctx.restore();
    }
}

function gameLoop() {
    if (!gameActive) return;
    const now = performance.now();
    let dt = (now - lastTime) / (1000 / 60);
    if (dt > 2) dt = 2;
    lastTime = now;

    gameTime += dt * (1000 / 60); // Update unified game time

    try {
        update(dt);
        draw();
        animationId = requestAnimationFrame(gameLoop);
    } catch (e) {
        console.error("Game Loop Crashed:", e);
        gameActive = false;
        alert("游戏运行中发生严重错误，已中断: " + e.message + "\n请查看控制台获取详细信息。");
    }
}

function startGame() {
    // Try to init audio, but don't stop the game if it fails
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } else if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    } catch (e) {
        console.warn("Audio Context init blocked or not supported:", e);
    }

    try {
        gameActive = true;
        score = 0;
        displayedScore = 0;
        scorePopups = [];
        level = 1;
        scoreEl.textContent = score;
        levelEl.textContent = level;
        initEnemies();
        player = new Player();
        projectiles = [];
        enemyProjectiles = [];
        powerUps = [];
        particles = [];
        overlay.classList.add('hidden');
        lastTime = performance.now();
        gameTime = 0; // Reset game time
        lastFireTime = 0; // Reset firing cooldown time
        gameLoop();
    } catch (e) {
        console.error("Game Start Logic Error:", e);
        alert("无法启动游戏核心逻辑: " + e.message);
    }
}

function gameOver() {
    gameActive = false;
    cancelAnimationFrame(animationId);
    overlay.classList.remove('hidden');
    overlayTitle.textContent = '游戏结束';
    startBtn.textContent = '重新开始';
}

// ============================================================
// 输入控制 (键盘 / 触屏 / 鼠标)
// ============================================================

window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
        pressedKeys[e.key] = true;
        if (e.key === ' ') e.preventDefault();
    }
});

window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
        pressedKeys[e.key] = false;
    }
});

// Touch Controls
canvas.addEventListener('touchstart', e => {
    if (!gameActive) return;
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top) * scaleY;

    if (x >= player.x && x <= player.x + player.width &&
        y >= player.y && y <= player.y + player.height) {
        // Handled by update loop
    }

    touchX = x;
    isDragging = true;
}, { passive: false });

canvas.addEventListener('touchmove', e => {
    if (!gameActive || !isDragging) return;
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const x = (touch.clientX - rect.left) * scaleX;

    const deltaX = x - touchX;
    player.x += deltaX;

    if (player.x < 0) player.x = 0;
    if (player.x + player.width > CANVAS_WIDTH) player.x = CANVAS_WIDTH - player.width;

    // Handled by update loop

    touchX = x;
}, { passive: false });

canvas.addEventListener('touchend', () => {
    isDragging = false;
    touchX = null;
});

// Mouse Controls
canvas.addEventListener('mousedown', e => {
    if (!gameActive) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (x >= player.x && x <= player.x + player.width &&
        y >= player.y && y <= player.y + player.height) {
        // Handled by update loop
    }

    touchX = x;
    isDragging = true;
});

window.addEventListener('mousemove', e => {
    if (!gameActive || !isDragging) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scaleX;

    const deltaX = x - touchX;
    player.x += deltaX;

    if (player.x < 0) player.x = 0;
    if (player.x + player.width > CANVAS_WIDTH) player.x = CANVAS_WIDTH - player.width;

    // Handled by update loop

    touchX = x;
});

window.addEventListener('mouseup', () => {
    isDragging = false;
    touchX = null;
});

startBtn.addEventListener('click', () => {
    resize();
    startGame();
});

// 开始界面敌机图鉴：把代码绘制的精灵画进图鉴小画布
(function fillGallery() {
    const items = [
        ['gallery-drone', enemyImg],
        ['gallery-interceptor', interceptorImg],
        ['gallery-commander', commanderImg],
        ['gallery-elite', eliteImg],
        ['gallery-boss', enemyBossImg],
        ['gallery-player', playerImg]
    ];
    items.forEach(([id, sprite]) => {
        const c = document.getElementById(id);
        if (!c || !sprite) return;
        const g = c.getContext('2d');
        // 敌机在游戏里是倒着飞的，图鉴里也倒过来展示
        if (id !== 'gallery-player') {
            g.translate(c.width / 2, c.height / 2);
            g.rotate(Math.PI);
            g.translate(-c.width / 2, -c.height / 2);
        }
        g.drawImage(sprite, 0, 0, c.width, c.height);
    });
})();
