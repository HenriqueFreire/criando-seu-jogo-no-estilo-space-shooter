(() => {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const BEST_KEY = 'dio_space_shooter_canvas_best';

    const elScore = document.getElementById('hud-score');
    const elWave = document.getElementById('hud-wave');
    const elBest = document.getElementById('best-score');
    const elBars = Array.from(document.querySelectorAll('#shield-bars .bar'));

    const overlayStart = document.getElementById('overlay-start');
    const overlayPause = document.getElementById('overlay-pause');
    const overlayGameOver = document.getElementById('overlay-gameover');
    const elFinalScore = document.getElementById('final-score');
    const elFinalWave = document.getElementById('final-wave');
    const elFinalBest = document.getElementById('final-best');

    const btnStart = document.getElementById('btn-start');
    const btnResume = document.getElementById('btn-resume');
    const btnRestart = document.getElementById('btn-restart');
    const btnMute = document.getElementById('btn-mute');
    const btnPause = document.getElementById('btn-pause');

    const stars = Array.from({ length: 110 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.8 + 0.4,
        speed: Math.random() * 90 + 25,
        alpha: Math.random() * 0.6 + 0.3,
    }));

    const keys = { up: false, down: false, fire: false };
    let mode = 'start';
    let lastTime = 0;
    let score = 0;
    let wave = 1;
    let shields = 3;
    let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
    let shake = 0;

    let player = null;
    let lasers = [];
    let enemies = [];
    let particles = [];
    let popups = [];
    let spawnTimer = 0;

    elBest.textContent = String(bestScore);

    const updateHud = () => {
        elScore.textContent = String(score);
        elWave.textContent = String(wave);
        elBest.textContent = String(bestScore);
        elBars.forEach((b, i) => {
            b.classList.remove('active', 'warn', 'crit');
            if (i < shields) {
                b.classList.add(shields === 3 ? 'active' : shields === 2 ? 'warn' : 'crit');
            }
        });
    };

    const reset = () => {
        score = 0;
        wave = 1;
        shields = 3;
        shake = 0;
        player = { x: 64, y: H / 2 - 22, w: 62, h: 44, vy: 0, speed: 360, cooldown: 0, invuln: 0 };
        lasers = [];
        enemies = [];
        particles = [];
        popups = [];
        spawnTimer = 0.6;
        updateHud();
    };

    const startGame = () => {
        SpaceAudio.unlock();
        reset();
        mode = 'playing';
        overlayStart.classList.add('hidden');
        overlayPause.classList.add('hidden');
        overlayGameOver.classList.add('hidden');
        btnPause.disabled = false;
        btnPause.textContent = '⏸';
    };

    const togglePause = () => {
        if (mode === 'playing') {
            mode = 'paused';
            overlayPause.classList.remove('hidden');
            btnPause.textContent = '▶';
        } else if (mode === 'paused') {
            mode = 'playing';
            overlayPause.classList.add('hidden');
            btnPause.textContent = '⏸';
            lastTime = performance.now();
        }
    };

    const triggerGameOver = () => {
        mode = 'gameover';
        btnPause.disabled = true;
        SpaceAudio.gameOver();
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem(BEST_KEY, String(bestScore));
        }
        updateHud();
        elFinalScore.textContent = String(score);
        elFinalWave.textContent = String(wave);
        elFinalBest.textContent = String(bestScore);
        overlayGameOver.classList.remove('hidden');
    };

    const boom = (x, y, color, count = 18) => {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = Math.random() * 190 + 40;
            particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                r: Math.random() * 4 + 1.5,
                color: i % 3 === 0 ? '#fde047' : color,
                life: Math.random() * 0.35 + 0.2,
                maxLife: 0.55,
            });
        }
    };

    const popup = (x, y, text, color) => {
        popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    };

    const hitPlayer = () => {
        if (player.invuln > 0) return;
        shields -= 1;
        player.invuln = 1.25;
        shake = 10;
        SpaceAudio.hit();
        boom(player.x + player.w / 2, player.y + player.h / 2, '#ef4444', 20);
        updateHud();
        if (shields <= 0) triggerGameOver();
    };

    const spawnEnemy = () => {
        const types = [
            { kind: 'scout', w: 46, h: 36, hp: 1, speed: 175 + wave * 18, color: '#f43f5e', pts: 100 },
            { kind: 'saucer', w: 54, h: 34, hp: 1, speed: 145 + wave * 15, color: '#a855f7', pts: 150 },
            { kind: 'heavy', w: 62, h: 46, hp: 2, speed: 110 + wave * 12, color: '#f59e0b', pts: 250 },
        ];
        const t = types[Math.floor(Math.random() * (wave >= 2 ? 3 : 2))];
        enemies.push({
            ...t,
            x: W + 40,
            y: Math.random() * (H - 120) + 60,
            phase: Math.random() * Math.PI * 2,
        });
    };

    const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

    const update = (dt) => {
        for (const s of stars) {
            s.x -= s.speed * (mode === 'playing' ? 1 + wave * 0.12 : 0.35) * dt;
            if (s.x < -4) {
                s.x = W + 4;
                s.y = Math.random() * H;
            }
        }
        if (mode !== 'playing') return;

        if (shake > 0) shake = Math.max(0, shake - dt * 28);

        const dir = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
        player.vy = dir * player.speed;
        player.y = Math.max(56, Math.min(H - player.h - 20, player.y + player.vy * dt));
        if (player.cooldown > 0) player.cooldown -= dt;
        if (player.invuln > 0) player.invuln -= dt;

        if (keys.fire && player.cooldown <= 0) {
            lasers.push({ x: player.x + player.w, y: player.y + player.h / 2 - 3, w: 28, h: 6, speed: 820 });
            player.cooldown = 0.18;
            SpaceAudio.laser();
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnEnemy();
            spawnTimer = Math.max(0.55, 1.55 - wave * 0.12) + Math.random() * 0.35;
        }

        for (let i = lasers.length - 1; i >= 0; i--) {
            lasers[i].x += lasers[i].speed * dt;
            if (lasers[i].x > W + 40) lasers.splice(i, 1);
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            e.x -= e.speed * dt;
            e.phase += dt * 3.5;
            if (e.kind === 'saucer') e.y += Math.sin(e.phase) * 48 * dt;

            if (e.x + e.w < 0) {
                enemies.splice(i, 1);
                hitPlayer();
                continue;
            }
            if (overlap(player, e)) {
                boom(e.x + e.w / 2, e.y + e.h / 2, e.color, 20);
                enemies.splice(i, 1);
                hitPlayer();
                continue;
            }
            for (let j = lasers.length - 1; j >= 0; j--) {
                if (overlap(lasers[j], e)) {
                    lasers.splice(j, 1);
                    e.hp -= 1;
                    if (e.hp <= 0) {
                        boom(e.x + e.w / 2, e.y + e.h / 2, e.color, 22);
                        shake = Math.max(shake, 4);
                        SpaceAudio.explosion();
                        score += e.pts;
                        popup(e.x + e.w / 2, e.y, `+${e.pts}`, '#38bdf8');
                        const nextWave = Math.floor(score / 1200) + 1;
                        if (nextWave > wave) {
                            wave = nextWave;
                            SpaceAudio.wave();
                            popup(W / 2, 110, `ONDA ${wave}!`, '#a78bfa');
                        }
                        if (score > bestScore) {
                            bestScore = score;
                            localStorage.setItem(BEST_KEY, String(bestScore));
                        }
                        updateHud();
                        enemies.splice(i, 1);
                    } else {
                        boom(e.x, e.y + e.h / 2, '#fde047', 6);
                    }
                    break;
                }
            }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pp = popups[i];
            pp.y -= 36 * dt;
            pp.life -= dt;
            if (pp.life <= 0) popups.splice(i, 1);
        }
    };

    const drawBackground = () => {
        ctx.fillStyle = '#040610';
        ctx.fillRect(0, 0, W, H);

        const n1 = ctx.createRadialGradient(W * 0.25, H * 0.3, 40, W * 0.25, H * 0.3, 360);
        n1.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
        n1.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = n1;
        ctx.fillRect(0, 0, W, H);

        const n2 = ctx.createRadialGradient(W * 0.78, H * 0.72, 30, W * 0.78, H * 0.72, 320);
        n2.addColorStop(0, 'rgba(14, 165, 233, 0.18)');
        n2.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = n2;
        ctx.fillRect(0, 0, W, H);

        for (const s of stars) {
            ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    const drawPlayer = (p) => {
        if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0) return;
        ctx.save();
        ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
        ctx.rotate(Math.max(-0.18, Math.min(0.18, p.vy / 1600)));

        // Thruster
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        const fl = 14 + Math.random() * 10;
        ctx.beginPath();
        ctx.moveTo(-26, -6);
        ctx.lineTo(-26 - fl, 0);
        ctx.lineTo(-26, 6);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        // Wings
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(-22, -20);
        ctx.lineTo(14, -4);
        ctx.lineTo(-22, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-22, 20);
        ctx.lineTo(14, 4);
        ctx.lineTo(-22, 0);
        ctx.closePath();
        ctx.fill();

        // Body
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(31, 0);
        ctx.lineTo(-20, -11);
        ctx.lineTo(-28, 0);
        ctx.lineTo(-20, 11);
        ctx.closePath();
        ctx.fill();

        // Cockpit
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(6, 0, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    };

    const drawEnemy = (e) => {
        ctx.save();
        ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 10;

        if (e.kind === 'saucer') {
            ctx.beginPath();
            ctx.ellipse(0, 2, e.w / 2, e.h / 2.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = e.color;
            ctx.beginPath();
            ctx.arc(0, -4, 9, Math.PI, 0);
            ctx.fill();
        } else if (e.kind === 'heavy') {
            ctx.beginPath();
            ctx.moveTo(-28, 0);
            ctx.lineTo(-10, -20);
            ctx.lineTo(24, -14);
            ctx.lineTo(28, 0);
            ctx.lineTo(24, 14);
            ctx.lineTo(-10, 20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = e.hp > 1 ? '#fde047' : '#ef4444';
            ctx.fillRect(-10, -5, 16, 10);
        } else {
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(18, -16);
            ctx.lineTo(10, 0);
            ctx.lineTo(18, 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    };

    const render = () => {
        ctx.save();
        if (shake > 0) {
            ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
        }
        drawBackground();
        if (player) {
            for (const l of lasers) {
                ctx.save();
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 12;
                ctx.fillStyle = '#bae6fd';
                ctx.fillRect(l.x, l.y, l.w, l.h);
                ctx.restore();
            }
            for (const e of enemies) drawEnemy(e);
            drawPlayer(player);
            for (const p of particles) {
                ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
                ctx.fillStyle = pp.color;
                ctx.fillText(pp.text, pp.x, pp.y);
            }
            ctx.globalAlpha = 1;
        }
        ctx.restore();
    };

    const loop = (now) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
        lastTime = now;
        update(dt);
        render();
        requestAnimationFrame(loop);
    };

    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
        if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
        if (e.code === 'Space' || e.code === 'KeyF') keys.fire = true;
        if (e.code === 'KeyP' || e.code === 'Escape') {
            if (mode === 'playing' || mode === 'paused') togglePause();
        }
        if (e.code === 'KeyM') {
            btnMute.textContent = SpaceAudio.toggleMute() ? '🔇' : '🔊';
        }
        if (e.code === 'Enter' && (mode === 'start' || mode === 'gameover')) startGame();
    });
    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
        if (e.code === 'Space' || e.code === 'KeyF') keys.fire = false;
    });

    const bindHold = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener('pointerdown', (e) => { e.preventDefault(); SpaceAudio.unlock(); keys[key] = true; });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => el.addEventListener(ev, () => (keys[key] = false)));
    };
    bindHold('touch-up', 'up');
    bindHold('touch-down', 'down');
    bindHold('touch-fire', 'fire');

    btnStart.addEventListener('click', startGame);
    btnRestart.addEventListener('click', startGame);
    btnResume.addEventListener('click', togglePause);
    btnPause.addEventListener('click', togglePause);
    btnMute.addEventListener('click', () => {
        SpaceAudio.unlock();
        btnMute.textContent = SpaceAudio.toggleMute() ? '🔇' : '🔊';
    });

    reset();
    lastTime = performance.now();
    requestAnimationFrame(loop);
})();
