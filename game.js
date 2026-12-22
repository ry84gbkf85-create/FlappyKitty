const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Responsive Scaling
function resizeCanvas() {
    const container = document.getElementById("game-container");
    if (!container) return;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// Web Audio API for Retro-Kawaii Sounds (no external assets needed)
const AudioEngine = {
    ctx: null,
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
    },
    playJump() {
        try {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = "triangle";
            osc.frequency.setValueAtTime(450, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.12);
            gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.13);
        } catch (err) {}
    },
    playCollect() {
        try {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = "sine";
            osc.frequency.setValueAtTime(750, this.ctx.currentTime);
            osc.frequency.setValueAtTime(1200, this.ctx.currentTime + 0.08);
            gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.25);
        } catch (err) {}
    },
    playHit() {
        try {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(300, this.ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(80, this.ctx.currentTime + 0.3);
            gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.3);
        } catch (err) {}
    },
    playPoint() {
        try {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.type = "sine";
            osc.frequency.setValueAtTime(900, this.ctx.currentTime);
            osc.frequency.setValueAtTime(1400, this.ctx.currentTime + 0.08);
            gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.2);
        } catch (err) {}
    }
};

// Game States
const STATE_MENU = 0;
const STATE_PLAYING = 1;
const STATE_GAMEOVER = 2;
let gameState = STATE_MENU;

// Physics Constants
const GRAVITY = 0.45;
const FLAP_FORCE = -7.5;
const PIPE_SPEED = 2.4;
const PIPE_SPAWN_INTERVAL = 110;
const GAP_SIZE = 150;

// Variables
let score = 0;
let highScore = Number(localStorage.getItem("flappy_kitty_high")) || 0;
let frameCount = 0;
let particles = [];
let pipes = [];
let items = [];

// Kitty Object (Authentic Hello Kitty Style)
const kitty = {
    x: 85,
    y: 250,
    radius: 22,
    velocity: 0,
    angle: 0,
    wingAngle: 0,
    wingDir: 1,

    reset() {
        this.y = canvas.height * 0.4;
        this.velocity = 0;
        this.angle = 0;
    },

    flap() {
        this.velocity = FLAP_FORCE;
        AudioEngine.playJump();
        for (let i = 0; i < 6; i++) {
            particles.push(new Particle(this.x - 12, this.y + 4, "#ffb6c1"));
        }
    },

    update() {
        this.velocity += GRAVITY;
        this.y += this.velocity;

        // Wing flutter animation
        this.wingAngle += 0.28 * this.wingDir;
        if (Math.abs(this.wingAngle) > 0.65) this.wingDir *= -1;

        // Subtle tilt when flapping/falling
        this.angle = Math.min(Math.max(this.velocity * 0.035, -0.25), 0.5);

        if (this.y + this.radius > canvas.height - 75) {
            this.y = canvas.height - 75 - this.radius;
            gameOver();
        }
        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.velocity = 0;
        }
    },

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // --- Tiny Angel Wings (Behind Kitty) ---
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = 2;

        // Left (Back) Wing
        ctx.save();
        ctx.translate(-16, 2);
        ctx.rotate(this.wingAngle);
        ctx.beginPath();
        ctx.ellipse(0, -8, 14, 8, -Math.PI / 5, 0, Math.PI * 2);
        ctx.ellipse(-2, 0, 10, 6, -Math.PI / 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // --- Body / Clothes (Classic Blue Overalls with Yellow Buttons) ---
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(-6, 21, 5, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(5, 21, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Blue Overalls
        ctx.fillStyle = "#2d78cd";
        ctx.beginPath();
        ctx.roundRect(-12, 5, 24, 15, 6);
        ctx.fill();
        ctx.stroke();

        // Red/Pink shirt sleeves
        ctx.fillStyle = "#ff4170";
        ctx.beginPath();
        ctx.arc(-11, 10, 4.5, 0, Math.PI * 2);
        ctx.arc(11, 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tiny white hands
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-13, 11, 3.5, 0, Math.PI * 2);
        ctx.arc(13, 11, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Two yellow buttons on overalls
        ctx.fillStyle = "#ffda00";
        ctx.beginPath();
        ctx.arc(-5, 12, 1.8, 0, Math.PI * 2);
        ctx.arc(5, 12, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // --- Hello Kitty Head (Iconic Horizontal Oval) ---
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = 2.5;

        // Ears
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.quadraticCurveTo(-23, -15, -17, -23);
        ctx.quadraticCurveTo(-11, -21, -8, -12);
        ctx.moveTo(8, -12);
        ctx.quadraticCurveTo(11, -21, 17, -23);
        ctx.quadraticCurveTo(23, -15, 18, -4);
        ctx.fill();
        ctx.stroke();

        // Head Oval
        ctx.beginPath();
        ctx.ellipse(0, -3, 23, 16.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // --- Eyes ---
        ctx.fillStyle = "#222222";
        ctx.beginPath();
        ctx.ellipse(-10.5, -3.5, 1.8, 2.8, 0, 0, Math.PI * 2);
        ctx.ellipse(10.5, -3.5, 1.8, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- Nose ---
        ctx.fillStyle = "#ffcc00";
        ctx.beginPath();
        ctx.ellipse(0, 0.5, 2.2, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.stroke();

        // --- Authentic Whiskers ---
        ctx.strokeStyle = "#222222";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-16, -3.5); ctx.lineTo(-24, -4.5);
        ctx.moveTo(-17, 0);   ctx.lineTo(-25, 0);
        ctx.moveTo(-16, 3.5); ctx.lineTo(-23, 4.5);
        ctx.moveTo(16, -3.5);  ctx.lineTo(24, -4.5);
        ctx.moveTo(17, 0);    ctx.lineTo(25, 0);
        ctx.moveTo(16, 3.5);  ctx.lineTo(23, 4.5);
        ctx.stroke();

        // --- Signature Hello Kitty Red Bow ---
        ctx.fillStyle = "#ff1e42";
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = 2.2;

        ctx.save();
        ctx.translate(-13, -16);
        ctx.rotate(-0.15);

        const knotRadius = 4.2;
        ctx.beginPath();
        ctx.ellipse(-7.5, 0, 7.5, 6, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(7.5, 0, 7.5, 6, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, knotRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#b3001a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-4, -1); ctx.quadraticCurveTo(-6, 0, -8, -1);
        ctx.moveTo(4, -1);  ctx.quadraticCurveTo(6, 0, 8, -1);
        ctx.stroke();

        ctx.restore();

        // Tiny cute pink blush under eyes
        ctx.fillStyle = "rgba(255, 140, 175, 0.4)";
        ctx.beginPath();
        ctx.ellipse(-10.5, 2.5, 3.5, 1.5, 0, 0, Math.PI * 2);
        ctx.ellipse(10.5, 2.5, 3.5, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
};

// Particles (Sparkles / Heart Trail)
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.7) * 2 - 1;
        this.vy = (Math.random() - 0.5) * 2;
        this.size = Math.random() * 5 + 3;
        this.alpha = 1;
        this.color = color || ["#fff", "#ffb6c1", "#ff69b4", "#ffe4e1"][Math.floor(Math.random() * 4)];
        this.isHeart = Math.random() > 0.6;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= 0.025;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        if (this.isHeart) {
            ctx.font = `${this.size * 1.8}px serif`;
            ctx.fillText("🌸", this.x, this.y);
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

// Obstacles (Candy-striped pastel towers)
class Pipe {
    constructor(x) {
        this.x = x;
        this.width = 65;
        this.gapY = Math.random() * (canvas.height - GAP_SIZE - 240) + 90;
        this.scored = false;

        if (Math.random() > 0.45) {
            items.push({
                x: this.x + this.width / 2,
                y: this.gapY + GAP_SIZE / 2,
                radius: 12,
                collected: false
            });
        }
    }

    update() {
        this.x -= PIPE_SPEED;
    }

    draw() {
        ctx.save();

        const drawSinglePipe = (x, y, h, isTop) => {
            const grad = ctx.createLinearGradient(x, 0, x + this.width, 0);
            grad.addColorStop(0, "#ffb3c6");
            grad.addColorStop(0.3, "#fff0f3");
            grad.addColorStop(0.7, "#ff99b6");
            grad.addColorStop(1, "#e66085");

            ctx.fillStyle = grad;
            ctx.lineWidth = 3;
            ctx.strokeStyle = "#5c2a3a";

            ctx.fillRect(x, y, this.width, h);
            ctx.strokeRect(x, y, this.width, h);

            ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
            ctx.lineWidth = 6;
            for (let sy = y; sy < y + h; sy += 25) {
                ctx.beginPath();
                ctx.moveTo(x, sy);
                ctx.lineTo(x + this.width, sy + 15);
                ctx.stroke();
            }

            const lipH = 26;
            const lipW = this.width + 10;
            const lipX = x - 5;
            const lipY = isTop ? y + h - lipH : y;

            ctx.fillStyle = "#ff6b91";
            ctx.fillRect(lipX, lipY, lipW, lipH);
            ctx.strokeStyle = "#5c2a3a";
            ctx.lineWidth = 3;
            ctx.strokeRect(lipX, lipY, lipW, lipH);

            ctx.font = "14px serif";
            ctx.fillText("🎀", lipX + lipW / 2 - 7, lipY + 17);
        };

        drawSinglePipe(this.x, 0, this.gapY, true);
        drawSinglePipe(this.x, this.gapY + GAP_SIZE, canvas.height - (this.gapY + GAP_SIZE) - 70, false);

        ctx.restore();
    }

    checkCollision(k) {
        if (k.x + k.radius - 3 > this.x && k.x - k.radius + 3 < this.x + this.width) {
            if (k.y - k.radius + 4 < this.gapY || k.y + k.radius - 4 > this.gapY + GAP_SIZE) {
                return true;
            }
        }
        return false;
    }
}

// Background Parallax Graphics
const Background = {
    clouds: [
        { x: 50, y: 60, scale: 0.9, speed: 0.2 },
        { x: 220, y: 110, scale: 1.2, speed: 0.35 },
        { x: 380, y: 40, scale: 0.7, speed: 0.15 }
    ],
    hills: [
        { offset: 0, speed: 0.5, color: "#ffccd8" },
        { offset: 0, speed: 0.9, color: "#ffa6bc" }
    ],

    update() {
        this.clouds.forEach(c => {
            c.x -= c.speed;
            if (c.x < -100) c.x = canvas.width + 50;
        });
        this.hills.forEach(h => {
            h.offset = (h.offset + h.speed) % canvas.width;
        });
    },

    draw() {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        skyGrad.addColorStop(0, "#c2f0ff");
        skyGrad.addColorStop(0.3, "#e2f7ff");
        skyGrad.addColorStop(0.65, "#ffe3ee");
        skyGrad.addColorStop(1, "#ffccd8");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        ctx.strokeStyle = "rgba(255, 153, 194, 0.2)";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(100, 220, 180, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 230, 150, 0.25)";
        ctx.beginPath();
        ctx.arc(100, 220, 170, Math.PI, 0);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        this.clouds.forEach(c => {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.scale(c.scale, c.scale);
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.arc(16, -6, 20, 0, Math.PI * 2);
            ctx.arc(36, 2, 16, 0, Math.PI * 2);
            ctx.arc(18, 10, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        ctx.fillStyle = this.hills[0].color;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);
        for (let x = 0; x <= canvas.width; x += 10) {
            const h = Math.sin((x + this.hills[0].offset) * 0.005) * 20 + canvas.height * 0.83;
            ctx.lineTo(x, h);
        }
        ctx.lineTo(canvas.width, canvas.height);
        ctx.fill();

        ctx.fillStyle = this.hills[1].color;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);
        for (let x = 0; x <= canvas.width; x += 10) {
            const h = Math.sin((x + this.hills[1].offset) * 0.01) * 25 + canvas.height * 0.87;
            ctx.lineTo(x, h);
        }
        ctx.lineTo(canvas.width, canvas.height);
        ctx.fill();

        ctx.font = "16px serif";
        for (let i = 0; i < canvas.width; i += 120) {
            const x = (i - this.hills[1].offset + canvas.width * 2) % (canvas.width + 60) - 30;
            ctx.fillText("🌸", x, canvas.height - 85);
            ctx.fillText("🍄", x + 50, canvas.height - 80);
        }
    },

    drawGround() {
        const groundY = canvas.height - 70;
        ctx.fillStyle = "#ff7da4";
        ctx.fillRect(0, groundY, canvas.width, 70);

        ctx.fillStyle = "#5c2a3a";
        ctx.fillRect(0, groundY, canvas.width, 4);

        ctx.fillStyle = "#fff0f4";
        for (let x = 0; x < canvas.width; x += 20) {
            ctx.beginPath();
            ctx.arc(x, groundY + 4, 6, 0, Math.PI, true);
            ctx.fill();
        }
    }
};

// Start Game
function startGame() {
    gameState = STATE_PLAYING;
    score = 0;
    pipes = [];
    items = [];
    particles = [];
    frameCount = 0;
    kitty.reset();

    document.getElementById("start-screen").classList.add("hidden");
    document.getElementById("gameover-screen").classList.add("hidden");
    document.getElementById("hud").classList.remove("hidden");
    updateHUD();
}

// Game Over
function gameOver() {
    if (gameState === STATE_GAMEOVER) return;
    gameState = STATE_GAMEOVER;
    AudioEngine.playHit();

    if (score > highScore) {
        highScore = score;
        localStorage.setItem("flappy_kitty_high", highScore);
    }

    document.getElementById("final-score").innerText = score;
    document.getElementById("high-score").innerText = highScore;
    document.getElementById("gameover-screen").classList.remove("hidden");
    document.getElementById("hud").classList.add("hidden");
}

function updateHUD() {
    document.getElementById("score-display").innerText = `🎀 Score: ${score}`;
    document.getElementById("best-display").innerText = `⭐ Best: ${highScore}`;
}

// User Input (Touches & Clicks)
function handleAction(e) {
    if (e.target && e.target.tagName === "BUTTON") return;
    if (gameState === STATE_PLAYING) {
        e.preventDefault();
        kitty.flap();
    }
}

window.addEventListener("touchstart", handleAction, { passive: false });
window.addEventListener("mousedown", handleAction);
window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") {
        if (gameState === STATE_PLAYING) {
            e.preventDefault();
            kitty.flap();
        }
    }
});

function bindStartButton() {
    const startBtn = document.getElementById("start-btn");
    const restartBtn = document.getElementById("restart-btn");

    const triggerStart = (e) => {
        e.preventDefault();
        e.stopPropagation();
        startGame();
    };

    if (startBtn) {
        startBtn.addEventListener("click", triggerStart);
        startBtn.addEventListener("touchend", triggerStart, { passive: false });
    }
    if (restartBtn) {
        restartBtn.addEventListener("click", triggerStart);
        restartBtn.addEventListener("touchend", triggerStart, { passive: false });
    }
}

// Game Loop
function loop() {
    frameCount++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    Background.update();
    Background.draw();

    if (gameState === STATE_PLAYING) {
        kitty.update();

        if (frameCount % 4 === 0) {
            particles.push(new Particle(kitty.x - 12, kitty.y + (Math.random() * 10 - 5)));
        }

        if (frameCount % PIPE_SPAWN_INTERVAL === 0) {
            pipes.push(new Pipe(canvas.width + 50));
        }

        for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i];
            p.update();
            p.draw();

            if (p.checkCollision(kitty)) {
                gameOver();
            }

            if (!p.scored && p.x + p.width < kitty.x) {
                p.scored = true;
                score++;
                AudioEngine.playPoint();
                updateHUD();
            }

            if (p.x + p.width < -50) {
                pipes.splice(i, 1);
            }
        }

        for (let i = items.length - 1; i >= 0; i--) {
            const item = items[i];
            item.x -= PIPE_SPEED;

            ctx.save();
            ctx.font = "22px serif";
            ctx.fillText("🍓", item.x - 11, item.y + 7);
            ctx.restore();

            const dist = Math.hypot(kitty.x - item.x, kitty.y - item.y);
            if (dist < kitty.radius + item.radius) {
                score += 2;
                AudioEngine.playCollect();
                updateHUD();

                for (let j = 0; j < 8; j++) {
                    particles.push(new Particle(item.x, item.y, "#ff4070"));
                }
                items.splice(i, 1);
                continue;
            }

            if (item.x < -50) {
                items.splice(i, 1);
            }
        }
    } else {
        kitty.y = canvas.height * 0.45 + Math.sin(frameCount * 0.05) * 12;
        kitty.wingAngle += 0.25 * kitty.wingDir;
        if (Math.abs(kitty.wingAngle) > 0.6) kitty.wingDir *= -1;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw();
        if (particles[i].alpha <= 0) {
            particles.splice(i, 1);
        }
    }

    kitty.draw();
    Background.drawGround();

    requestAnimationFrame(loop);
}

bindStartButton();
loop();
