// ============================================================
// effects.js - Particle（多类型爆炸粒子）, Trail, PowerUp
// ============================================================

class Particle {
    // type: dot 圆点 / spark 火花线 / ring 冲击波环 / flash 闪光 / debris 碎片
    constructor(x, y, color, scale = 1, type = 'dot') {
        this.reset(x, y, color, scale, type);
    }

    reset(x, y, color, scale = 1, type = 'dot') {
        this.x = x;
        this.y = y;
        this.color = color;
        this.type = type;
        this.scale = scale;
        this.life = 1.0;
        const angle = Math.random() * Math.PI * 2;
        if (type === 'ring') {
            this.radius = 4 * scale;
            this.maxRadius = 46 * scale;
            this.speedX = 0;
            this.speedY = 0;
            this.decay = 0.045;
        } else if (type === 'flash') {
            this.radius = 34 * scale;
            this.speedX = 0;
            this.speedY = 0;
            this.decay = 0.09;
        } else if (type === 'spark') {
            const speed = (4 + Math.random() * 7) * scale;
            this.speedX = Math.cos(angle) * speed;
            this.speedY = Math.sin(angle) * speed;
            this.size = (5 + Math.random() * 7) * scale;
            this.decay = 0.03 + Math.random() * 0.02;
        } else if (type === 'debris') {
            const speed = (1.5 + Math.random() * 3.5) * scale;
            this.speedX = Math.cos(angle) * speed;
            this.speedY = Math.sin(angle) * speed - 1;
            this.size = (2 + Math.random() * 3.5) * scale;
            this.angle = Math.random() * Math.PI;
            this.spin = (Math.random() - 0.5) * 0.4;
            this.decay = 0.016 + Math.random() * 0.012;
        } else {
            this.speedX = (Math.random() - 0.5) * PARTICLE_BASE_SPEED * scale;
            this.speedY = (Math.random() - 0.5) * PARTICLE_BASE_SPEED * scale;
            this.size = (Math.random() * 3 + 1) * scale;
            this.decay = PARTICLE_BASE_LIFE_DECAY;
        }
    }

    update(dt) {
        this.x += this.speedX * dt;
        this.y += this.speedY * dt;
        if (this.type === 'ring') {
            this.radius += (this.maxRadius - this.radius) * 0.16 * dt;
        } else if (this.type === 'debris') {
            this.speedY += 0.12 * dt; // 碎片带一点重力
            this.angle += this.spin * dt;
        } else if (this.type === 'spark' || this.type === 'dot') {
            this.speedX *= Math.pow(0.94, dt);
            this.speedY *= Math.pow(0.94, dt);
        }
        this.life -= this.decay * dt;
    }

    draw() {
        if (this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(this.life, 0);
        if (this.type === 'flash') {
            ctx.globalCompositeOperation = 'lighter';
            const r = this.radius * (1.6 - this.life * 0.6);
            const gr = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
            gr.addColorStop(0, 'rgba(255,255,240,0.95)');
            gr.addColorStop(0.4, this.color);
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gr;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'ring') {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 2.5 * this.life + 0.5;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.stroke();
        } else if (this.type === 'spark') {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 1.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x - this.speedX * this.size * 0.22,
                       this.y - this.speedY * this.size * 0.22);
            ctx.stroke();
        } else if (this.type === 'debris') {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
        } else {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

class Trail {
    constructor(x, y, color, size) {
        this.reset(x, y, color, size);
    }

    reset(x, y, color, size) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = size;
        this.alpha = 0.5;
    }

    update(dt) {
        this.size *= (1 - TRAIL_BASE_SIZE_DECAY * dt);
        this.alpha -= TRAIL_BASE_ALPHA_DECAY * dt;
    }

    draw() {
        if (this.alpha <= 0) return;
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = prevAlpha;
    }
}

// 道具：发光胶囊 + 图标 + 旋转光环（全部代码绘制）
const POWERUP_STYLE = {
    'D': { color: '#00ff73', label: '双排' },
    'S': { color: '#00d4ff', label: '护盾' },
    'R': { color: '#ff00ff', label: '极速' }
};

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'D': Dual, 'S': Shield, 'R': Rapid
        this.width = POWERUP_WIDTH;
        this.height = POWERUP_HEIGHT;
        this.speed = POWERUP_SPEED;
        this.bobPhase = Math.random() * Math.PI * 2;
    }

    draw() {
        const style = POWERUP_STYLE[this.type];
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 + Math.sin(gameTime / 260 + this.bobPhase) * 3;
        ctx.save();
        ctx.translate(cx, cy);

        // 外层辉光
        ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
        gr.addColorStop(0, style.color + '55');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        // 旋转光环（虚线圆环）
        ctx.save();
        ctx.rotate(gameTime / 700);
        ctx.strokeStyle = style.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 胶囊本体
        const body = ctx.createLinearGradient(0, -15, 0, 15);
        body.addColorStop(0, '#2a2f3a');
        body.addColorStop(1, '#0c0f16');
        ctx.fillStyle = body;
        ctx.strokeStyle = style.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 图标
        ctx.strokeStyle = '#fff';
        ctx.fillStyle = '#fff';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (this.type === 'D') {
            // 双排子弹
            [-4.5, 4.5].forEach(x => {
                ctx.beginPath();
                ctx.moveTo(x, 6);
                ctx.lineTo(x, -4);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(x - 2.5, -2);
                ctx.lineTo(x, -7);
                ctx.lineTo(x + 2.5, -2);
                ctx.stroke();
            });
        } else if (this.type === 'S') {
            // 盾牌
            ctx.beginPath();
            ctx.moveTo(0, -8);
            ctx.quadraticCurveTo(7, -6, 7, -2);
            ctx.quadraticCurveTo(7, 5, 0, 8.5);
            ctx.quadraticCurveTo(-7, 5, -7, -2);
            ctx.quadraticCurveTo(-7, -6, 0, -8);
            ctx.stroke();
        } else {
            // 闪电
            ctx.beginPath();
            ctx.moveTo(2.5, -8.5);
            ctx.lineTo(-4, 1);
            ctx.lineTo(0.5, 1);
            ctx.lineTo(-2.5, 8.5);
            ctx.lineTo(4.5, -1.5);
            ctx.lineTo(0, -1.5);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    update(dt) {
        this.y += this.speed * dt;
    }
}
