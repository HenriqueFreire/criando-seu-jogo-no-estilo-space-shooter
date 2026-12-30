(() => {
    const BEST_KEY = 'dio_space_shooter_dom_best';
    const ALIEN_SPRITES = ['./img/monster-1.png', './img/monster-2.png', './img/monster-3.png'];

    const playArea = document.getElementById('main-play-area');
    const player = document.querySelector('.player-shooter');
    const elScore = document.getElementById('score');
    const elBest = document.getElementById('best-score');
    const elLives = document.getElementById('lives');
    const elFinalScore = document.getElementById('final-score');
    const overlayStart = document.getElementById('overlay-start');
    const overlayGameOver = document.getElementById('overlay-gameover');
    const startButton = document.getElementById('start-button');
    const restartButton = document.getElementById('restart-button');

    let isRunning = false;
    let score = 0;
    let lives = 3;
    let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
    let alienInterval = null;
    let activeTimers = new Set();

    elBest.textContent = String(bestScore);

    const trackInterval = (fn, ms) => {
        const id = setInterval(fn, ms);
        activeTimers.add(id);
        return id;
    };

    const stopInterval = (id) => {
        clearInterval(id);
        activeTimers.delete(id);
    };

    const updateHud = () => {
        elScore.textContent = String(score);
        elLives.textContent = String(lives);
        elBest.textContent = String(bestScore);
    };

    const moveUp = () => {
        const top = parseInt(getComputedStyle(player).top, 10);
        if (top > 12) {
            player.style.top = `${Math.max(12, top - 34)}px`;
        }
    };

    const moveDown = () => {
        const top = parseInt(getComputedStyle(player).top, 10);
        const maxTop = playArea.clientHeight - player.offsetHeight - 12;
        if (top < maxTop) {
            player.style.top = `${Math.min(maxTop, top + 34)}px`;
        }
    };

    const createLaserElement = () => {
        const x = parseInt(getComputedStyle(player).left, 10);
        const y = parseInt(getComputedStyle(player).top, 10);
        const laser = document.createElement('img');
        laser.src = './img/shoot.png';
        laser.className = 'laser';
        laser.style.left = `${x + 48}px`;
        laser.style.top = `${y + 13}px`;
        return laser;
    };

    const checkLaserCollision = (laser, alien) => {
        const lRect = laser.getBoundingClientRect();
        const aRect = alien.getBoundingClientRect();
        return (
            lRect.right >= aRect.left &&
            lRect.left <= aRect.right &&
            lRect.bottom >= aRect.top &&
            lRect.top <= aRect.bottom
        );
    };

    const fireLaser = () => {
        const laser = createLaserElement();
        playArea.appendChild(laser);

        const moveId = trackInterval(() => {
            if (!isRunning) {
                stopInterval(moveId);
                laser.remove();
                return;
            }

            const x = parseInt(laser.style.left, 10);
            const aliens = Array.from(document.querySelectorAll('.alien:not(.dead-alien)'));

            for (const alien of aliens) {
                if (checkLaserCollision(laser, alien)) {
                    alien.src = './img/explosion.png';
                    alien.classList.add('dead-alien');
                    score += 10;
                    if (score > bestScore) {
                        bestScore = score;
                        localStorage.setItem(BEST_KEY, String(bestScore));
                    }
                    updateHud();
                    laser.remove();
                    stopInterval(moveId);
                    setTimeout(() => alien.remove(), 350);
                    return;
                }
            }

            if (x > playArea.clientWidth + 40) {
                stopInterval(moveId);
                laser.remove();
            } else {
                laser.style.left = `${x + 12}px`;
            }
        }, 16);
    };

    const createAlien = () => {
        if (!isRunning) return;
        const alien = document.createElement('img');
        alien.src = ALIEN_SPRITES[Math.floor(Math.random() * ALIEN_SPRITES.length)];
        alien.className = 'alien';
        alien.style.left = `${playArea.clientWidth + 10}px`;
        const maxY = Math.max(20, playArea.clientHeight - 78);
        alien.style.top = `${Math.floor(Math.random() * maxY) + 10}px`;
        playArea.appendChild(alien);

        const moveId = trackInterval(() => {
            if (!isRunning) {
                stopInterval(moveId);
                alien.remove();
                return;
            }
            if (alien.classList.contains('dead-alien')) {
                stopInterval(moveId);
                return;
            }

            const x = parseInt(alien.style.left, 10);
            if (x <= 18) {
                stopInterval(moveId);
                alien.remove();
                lives -= 1;
                updateHud();
                if (lives <= 0) {
                    gameOver();
                }
            } else {
                alien.style.left = `${x - 4}px`;
            }
        }, 26);
    };

    const onKeyDown = (event) => {
        if (!isRunning) return;
        if (event.code === 'ArrowUp' || event.code === 'KeyW') {
            event.preventDefault();
            moveUp();
        } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
            event.preventDefault();
            moveDown();
        } else if (event.code === 'Space') {
            event.preventDefault();
            fireLaser();
        }
    };

    const cleanupEntities = () => {
        activeTimers.forEach((id) => clearInterval(id));
        activeTimers.clear();
        if (alienInterval) {
            clearInterval(alienInterval);
            alienInterval = null;
        }
        document.querySelectorAll('.alien, .laser').forEach((el) => el.remove());
    };

    const gameOver = () => {
        isRunning = false;
        cleanupEntities();
        elFinalScore.textContent = String(score);
        overlayGameOver.classList.remove('hidden');
    };

    const startGame = () => {
        cleanupEntities();
        score = 0;
        lives = 3;
        player.style.top = '230px';
        isRunning = true;
        updateHud();
        overlayStart.classList.add('hidden');
        overlayGameOver.classList.add('hidden');

        createAlien();
        alienInterval = setInterval(createAlien, 1850);
    };

    window.addEventListener('keydown', onKeyDown);
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', startGame);
})();
