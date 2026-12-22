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
        ctx.arc(-13, 1
