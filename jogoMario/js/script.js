// --- ELEMENTOS DO DOM ---
const mario = document.getElementById('mario');
const obstacle = document.getElementById('obstacle');
const powerup = document.getElementById('powerup');
const gameBoard = document.getElementById('board');
const levelUpMsg = document.getElementById('level-up-msg');

const clouds = document.getElementById('clouds');
const cloudsBack = document.getElementById('clouds-back');
const mountain = document.getElementById('mountain');
const bush = document.getElementById('bush');

const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const gameOverScreen = document.getElementById('game-over');

const scoreElement = document.getElementById('score-value');
const highScoreElement = document.getElementById('high-score-value');
const livesElement = document.getElementById('lives-value');
const levelElement = document.getElementById('level-value');

// --- ÁUDIOS ---
const audioJump = document.getElementById('audio-jump');
const audioGameOver = document.getElementById('audio-gameover');
const audioCoin = document.getElementById('audio-coin');
const audio1Up = document.getElementById('audio-1up');
const audioPowerDown = document.getElementById('audio-powerdown');

function playSound(audioEl) {
    if (audioEl) {
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {});
    }
}

// --- VARIÁVEIS DE JOGO ---
let score = 0;
let level = 1;
let lives = 3;
let highScore = localStorage.getItem('marioHighScore') || 0;
highScoreElement.innerHTML = Math.floor(highScore);

let isGameOver = false;
let isGameStarted = false;
let isPaused = false;
let isInvulnerable = false; // Após tomar dano
let hasStarPower = false;   // Pegou a estrela

let baseSpeed = 2.0; // Velocidade inicial do obstáculo
let loop;

// --- FUNÇÕES DE INÍCIO E PAUSA ---
window.startGame = (character) => {
    isGameStarted = true;
    startScreen.style.display = 'none'; 
    
    // Set character image
    if(character === 'luigi') {
        mario.src = './images/luigi.gif';
    } else {
        mario.src = './images/mario.gif'; // Seu arquivo original
    }

    // Inicia classes de animação
    obstacle.classList.add('animate-obstacle');
    powerup.classList.add('animate-powerup');
    clouds.classList.add('animate-clouds');
    cloudsBack.classList.add('animate-clouds-back');
    mountain.classList.add('animate-mountain');
    bush.classList.add('animate-bush');

    updateUI();
    loop = setInterval(gameLoop, 10); // Roda 100x por segundo
};

const togglePause = () => {
    if (isGameOver || !isGameStarted) return;
    isPaused = !isPaused;

    const elementsToPause = [obstacle, powerup, clouds, cloudsBack, mountain, bush, mario];

    if (isPaused) {
        pauseScreen.style.display = 'block';
        clearInterval(loop);
        elementsToPause.forEach(el => el.style.animationPlayState = 'paused');
    } else {
        pauseScreen.style.display = 'none';
        loop = setInterval(gameLoop, 10);
        elementsToPause.forEach(el => el.style.animationPlayState = 'running');
    }
}

// --- LÓGICA DE GERAÇÃO (SPAWN) ---
// Quando o obstáculo sai da tela, sorteamos o próximo!
obstacle.addEventListener('animationiteration', () => {
    let rand = Math.random();
    obstacle.style.display = 'block'; // Garante visibilidade
    
    if (rand < 0.4) {
        // Cano clássico (Chão)
        obstacle.src = './images/pipe.png';
        obstacle.style.width = '80px';
        obstacle.style.height = 'auto';
        obstacle.style.bottom = '0px';
    } else if (rand < 0.7) {
        // Goomba (Mais baixo, chão)
        obstacle.src = './images/goomba.gif';
        obstacle.style.width = '60px';
        obstacle.style.height = '60px';
        obstacle.style.bottom = '0px';
    } else {
        // Bullet Bill (Voador! Passa no alto)
        obstacle.src = './images/bullet.png';
        obstacle.style.width = '100px';
        obstacle.style.height = 'auto';
        obstacle.style.bottom = '110px'; 
    }
});

// Sorteio dos itens que voam (Moeda, Cogumelo, Estrela)
powerup.addEventListener('animationiteration', () => {
    let rand = Math.random();
    
    if (rand < 0.4) {
        powerup.style.display = 'block';
        powerup.src = './images/coin.png';
        powerup.dataset.type = 'coin';
        powerup.style.bottom = '150px';
    } else if (rand < 0.5) {
        powerup.style.display = 'block';
        powerup.src = './images/mushroom.png';
        powerup.dataset.type = 'mushroom';
        powerup.style.bottom = '80px'; // Mais baixo para pegar fácil
    } else if (rand < 0.55) {
        powerup.style.display = 'block';
        powerup.src = './images/star.png';
        powerup.dataset.type = 'star';
        powerup.style.bottom = '180px'; // Tem que pular alto
    } else {
        powerup.style.display = 'none'; // Não spawna nada
    }
});

// --- CONTROLES ---
const jump = (event) => {
    if (event && (event.key === 'p' || event.key === 'P' || event.key === 'Escape')) {
        togglePause(); return; 
    }
    if (isGameOver || isPaused || !isGameStarted) return;

    // Só pula se não estiver pulando
    if (!mario.classList.contains('jump')) {
        mario.classList.add('jump');
        playSound(audioJump);
        setTimeout(() => mario.classList.remove('jump'), 500);
    }
}

// --- SISTEMA DE COLISÃO INTELIGENTE (AABB) ---
function isColliding(el1, el2) {
    if (el1.style.display === 'none' || el2.style.display === 'none') return false;
    
    const rect1 = el1.getBoundingClientRect();
    const rect2 = el2.getBoundingClientRect();
    
    // Adiciona uma pequena margem (tolerância) para não ser tão punitivo
    const margin = 10; 

    return !(
        rect1.top > rect2.bottom - margin ||
        rect1.bottom < rect2.top + margin ||
        rect1.right < rect2.left + margin ||
        rect1.left > rect2.right - margin
    );
}

// --- EVENTOS DE DANO E POWERUP ---
function takeDamage() {
    if (isInvulnerable || hasStarPower) return;
    
    lives--;
    updateUI();
    playSound(audioPowerDown);

    if (lives <= 0) {
        triggerGameOver();
    } else {
        // Fica invulnerável por 2 segundos e pisca
        isInvulnerable = true;
        mario.classList.add('flash');
        setTimeout(() => {
            isInvulnerable = false;
            mario.classList.remove('flash');
        }, 2000);
    }
}

function triggerGameOver() {
    isGameOver = true;
    clearInterval(loop);

    // Para todas as animações na posição atual
    const elements = [obstacle, powerup, clouds, cloudsBack, mountain, bush];
    elements.forEach(el => {
        el.style.animation = 'none';
        el.style.right = `${window.innerWidth - el.getBoundingClientRect().right}px`; 
    });

    mario.style.animation = 'none';
    mario.style.bottom = `${window.innerHeight - mario.getBoundingClientRect().bottom}px`;
    mario.src = './images/game-over.png';
    mario.style.width = '75px';
    mario.style.marginLeft = '50px';
    mario.classList.remove('flash', 'star-power');

    gameOverScreen.style.display = 'block';
    playSound(audioGameOver);

    if (Math.floor(score) > highScore) {
        localStorage.setItem('marioHighScore', Math.floor(score));
    }
}

function activateStar() {
    hasStarPower = true;
    mario.classList.add('star-power');
    setTimeout(() => {
        hasStarPower = false;
        mario.classList.remove('star-power');
    }, 5000); // 5 segundos de invencibilidade
}

function updateUI() {
    // Transforma número de vidas em corações
    livesElement.innerHTML = '❤️'.repeat(lives);
    levelElement.innerHTML = level;
}

// --- LOOP PRINCIPAL DO JOGO ---
const gameLoop = () => {
    // 1. Verificar Colisão com Inimigo
    if (isColliding(mario, obstacle)) {
        if (hasStarPower) {
            // Destrói o inimigo
            obstacle.style.display = 'none';
            score += 50;
        } else {
            takeDamage();
        }
    }

    // 2. Verificar Colisão com Itens (Powerups)
    if (powerup.style.display !== 'none' && isColliding(mario, powerup)) {
        let type = powerup.dataset.type;
        powerup.style.display = 'none'; // Some após pegar
        
        if (type === 'coin') { score += 20; playSound(audioCoin); }
        if (type === 'mushroom') { if(lives < 5) lives++; updateUI(); playSound(audio1Up); }
        if (type === 'star') { activateStar(); }
    }

    // 3. Pontuação e Sistema de Níveis
    if (!isGameOver) {
        score += 0.1;
        let currentScore = Math.floor(score);
        scoreElement.innerHTML = currentScore;

        // Level Up a cada 100 pontos
        let newLevel = Math.floor(currentScore / 100) + 1;
        if (newLevel > level) {
            level = newLevel;
            updateUI();
            
            // Aumenta a velocidade
            let newSpeed = baseSpeed - (level * 0.15);
            if (newSpeed < 0.8) newSpeed = 0.8; // Limite de velocidade máxima
            obstacle.style.animationDuration = `${newSpeed}s`;

            // Mostra texto piscando de LEVEL UP
            levelUpMsg.style.opacity = '1';
            setTimeout(() => levelUpMsg.style.opacity = '0', 1500);
        }

        // Dia/Noite ciclando pelos levels
        if (level % 2 === 0) {
            gameBoard.classList.add('night-mode');
        } else {
            gameBoard.classList.remove('night-mode');
        }
    }
};

// Eventos de Pulo
document.addEventListener('keydown', jump); 
document.addEventListener('touchstart', jump); 

window.restart = () => { location.reload(); }