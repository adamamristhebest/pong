const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const paddleWidth = 10;
const paddleHeight = 55;
const paddleSpeed = 9;

const goalHeight = 130;

const serveDelay = 1500;
const powerCooldown = 20000;
const matchDuration = 60000;

let keys = {};

let running = false;
let paused = false;

let animationId;
let serveTimer;

let currentMode = "classic";
let difficulty = "medium";
let playMode = "ai";

let waitingForServe = false;
let goldenGoal = false;

let timeRemaining = matchDuration;
let lastFrameTime = null;

let tournamentRound = 1;
let tournamentActive = false;

let winStreak = 0;

let ballTrail = [];

const player1 = {
    x: 35,
    y: H / 2 - paddleHeight / 2,
    score: 0,
    dashReady: 0,
    dashEnd: 0
};

const player2 = {
    x: W - 45,
    y: H / 2 - paddleHeight / 2,
    score: 0,
    dashReady: 0,
    dashEnd: 0
};

const ball = {
    x: W / 2,
    y: H / 2,
    size: 12,
    speedX: 5,
    speedY: 3
};

const power = {
    1: { readyAt: 0 },
    2: { readyAt: 0 }
};

// SMALL CIRCULAR OBSTACLES

const obstacles = [
    {
        x: W / 2,
        y: 145,
        radius: 12
    },
    {
        x: W / 2,
        y: 355,
        radius: 12
    }
];

function getHighScore(player) {
    return Number(
        localStorage.getItem(`pongProHighScore${player}`)
    ) || 0;
}

function updateHighScores() {

    const high1 = Math.max(getHighScore(1), player1.score);
    const high2 = Math.max(getHighScore(2), player2.score);

    localStorage.setItem("pongProHighScore1", high1);
    localStorage.setItem("pongProHighScore2", high2);

    document.getElementById("highScore1").textContent = high1;
    document.getElementById("highScore2").textContent = high2;
}

function updateScore() {

    document.getElementById("score1").textContent = player1.score;
    document.getElementById("score2").textContent = player2.score;

}

function updateTimer() {

    const seconds = Math.max(0, Math.ceil(timeRemaining / 1000));

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = String(seconds % 60).padStart(2, "0");

    document.getElementById("timer").textContent =
        `${minutes}:${remainingSeconds}`;

}

function resetBall(direction = 1) {

    ball.x = W / 2 - ball.size / 2;
    ball.y = H / 2 - ball.size / 2;

    let speed = 5;

    if (currentMode === "speed") speed = 9;
    if (currentMode === "super") speed = 15;
    if (currentMode === "crazy") speed = 7;
    if (currentMode === "gravity") speed = 6;
    if (currentMode === "random") speed = 7;

    ball.speedX = speed * direction;
    ball.speedY = Math.random() * 4 - 2;

    if (Math.abs(ball.speedY) < 1) {
        ball.speedY = 2;
    }

    ballTrail = [];

}

function updatePowerUI() {

    const now = Date.now();

    [1, 2].forEach(player => {

        const remaining = Math.max(
            0,
            power[player].readyAt - now
        );

        const seconds = Math.ceil(remaining / 1000);

        const buttons = [
            document.getElementById(`p${player}Power`),
            document.getElementById(`p${player}PowerMobile`)
        ];

        buttons.forEach(button => {

            if (!button) return;

            button.disabled =
                remaining > 0 ||
                !running ||
                paused ||
                waitingForServe;

            const status = button.querySelector("small");

            if (status) {
                status.textContent = remaining ? `${seconds}s` : "READY";
            } else {
                button.textContent =
                    remaining ? `ABILITY ${seconds}s` :
                    player === 1 ? "TELEPORT" : "POWER";
            }

        });

        document.getElementById(
            `p${player}PowerStatus`
        ).textContent = remaining ? `${seconds}s` : "READY";

    });

}

function updateDashUI() {

    const now = Date.now();

    [1, 2].forEach(player => {

        const p = player === 1 ? player1 : player2;

        const buttons = [
            document.getElementById(`p${player}DashMobile`)
        ];

        buttons.forEach(button => {

            if (!button) return;

            const remaining = Math.max(0, p.dashReady - now);

            button.disabled = remaining > 0 || !running || paused;

            button.textContent = remaining > 0
                ? `DASH ${Math.ceil(remaining / 1000)}s`
                : "DASH";

        });

    });

}

function resetGame() {

    clearTimeout(serveTimer);

    waitingForServe = false;
    goldenGoal = false;

    player1.score = 0;
    player2.score = 0;

    player1.y = H / 2 - paddleHeight / 2;
    player2.y = H / 2 - paddleHeight / 2;

    player1.dashReady = 0;
    player2.dashReady = 0;

    player1.dashEnd = 0;
    player2.dashEnd = 0;

    power[1].readyAt = 0;
    power[2].readyAt = 0;

    timeRemaining = matchDuration;
    lastFrameTime = null;

    currentMode = document.getElementById("gameMode").value;
    difficulty = document.getElementById("difficulty").value;
    playMode = document.getElementById("mode").value;

    resetBall(Math.random() > 0.5 ? 1 : -1);

    updateScore();
    updateHighScores();
    updateTimer();

    updatePowerUI();
    updateDashUI();

    document.getElementById("message").textContent =
        "1 MINUTE — HIGHEST SCORE WINS!";

}

function activateTeleport() {

    if (!running || paused || waitingForServe) return;

    if (Date.now() < power[1].readyAt) return;

    // Ball must be moving toward player 1.

    if (ball.speedX >= 0) {

        document.getElementById("message").textContent =
            "TELEPORT ONLY WORKS WHEN THE BALL APPROACHES YOUR GOAL!";

        return;

    }

    const distance = player1.x - ball.x;

    // Only activate when the ball is approaching.

    if (distance > 300) {

        document.getElementById("message").textContent =
            "BALL IS TOO FAR AWAY!";

        return;

    }

    player1.y = Math.max(
        0,
        Math.min(
            H - paddleHeight,
            ball.y + ball.size / 2 - paddleHeight / 2
        )
    );

    power[1].readyAt = Date.now() + powerCooldown;

    document.getElementById("message").textContent =
        "PLAYER 1 TELEPORTED!";

    updatePowerUI();

}

function activatePowerShot() {

    if (!running || paused || waitingForServe) return;

    if (Date.now() < power[2].readyAt) return;

    // Ball must move toward player 1.

    if (ball.speedX >= 0) {

        document.getElementById("message").textContent =
            "HIT THE BALL TOWARD YOUR OPPONENT FIRST!";

        return;

    }

    ball.speedX *= 2.5;
    ball.speedY *= 2.2;

    ball.speedX = Math.max(-30, Math.min(30, ball.speedX));
    ball.speedY = Math.max(-20, Math.min(20, ball.speedY));

    power[2].readyAt = Date.now() + powerCooldown;

    document.getElementById("message").textContent =
        "PLAYER 2 POWER SHOT!";

    updatePowerUI();

}

function activateDash(player) {

    if (!running || paused) return;

    const p = player === 1 ? player1 : player2;

    if (Date.now() < p.dashReady) return;

    p.dashEnd = Date.now() + 650;
    p.dashReady = Date.now() + 4000;

    updateDashUI();

}

function scorePoint(player) {

    if (waitingForServe || !running) return;

    if (player === 1) {
        player1.score++;
    } else {
        player2.score++;
    }

    updateScore();

    if (goldenGoal) {

        finishMatch(player);
        return;

    }

    ball.x = W / 2 - ball.size / 2;
    ball.y = H / 2 - ball.size / 2;

    ball.speedX = 0;
    ball.speedY = 0;

    waitingForServe = true;

    document.getElementById("message").textContent =
        "GOAL! GET READY...";

    updatePowerUI();

    serveTimer = setTimeout(() => {

        if (!running) return;

        waitingForServe = false;

        resetBall(player === 1 ? -1 : 1);

        document.getElementById("message").textContent =
            goldenGoal ? "GOLDEN GOAL!" : "KEEP PLAYING!";

        updatePowerUI();

    }, serveDelay);

}

function finishMatch(winner) {

    running = false;

    clearTimeout(serveTimer);

    updateHighScores();

    if (winner === 1) {

        document.getElementById("message").textContent =
            "PLAYER 1 WINS!";

        if (playMode === "tournament") {

            tournamentRound++;

            if (tournamentRound > 4) {

                document.getElementById("message").textContent =
                    "🏆 TOURNAMENT CHAMPION!";

                tournamentActive = false;

            } else {

                document.getElementById("message").textContent =
                    `ROUND ${tournamentRound - 1} WON! PRESS START FOR ROUND ${tournamentRound}`;

            }

        }

    } else {

        document.getElementById("message").textContent =
            playMode === "tournament"
                ? "TOURNAMENT OVER! YOU WERE ELIMINATED."
                : "PLAYER 2 WINS!";

        if (playMode === "tournament") {
            tournamentActive = false;
        }

    }

    if (winner === 1) {
        winStreak++;
    } else {
        winStreak = 0;
    }

    updatePowerUI();

    draw();

}

function endTimer() {

    timeRemaining = 0;

    updateTimer();

    if (player1.score > player2.score) {

        finishMatch(1);

    } else if (player2.score > player1.score) {

        finishMatch(2);

    } else {

        goldenGoal = true;

        document.getElementById("message").textContent =
            "GOLDEN GOAL! NEXT TEAM TO SCORE WINS!";

    }

}

function movePlayers() {

    const now = Date.now();

    const speed1 = now < player1.dashEnd ? 15 : paddleSpeed;
    const speed2 = now < player2.dashEnd ? 15 : paddleSpeed;

    if (keys["w"] || keys["W"]) {
        player1.y -= speed1;
    }

    if (keys["s"] || keys["S"]) {
        player1.y += speed1;
    }

    if (playMode === "two") {

        if (keys["ArrowUp"]) {
            player2.y -= speed2;
        }

        if (keys["ArrowDown"]) {
            player2.y += speed2;
        }

    } else if (ball.speedX > 0) {

        const target = ball.y - paddleHeight / 2;

        let aiSpeed = 4;

        if (difficulty === "easy") aiSpeed = 2.5;
        if (difficulty === "hard") aiSpeed = 5.5;

        if (playMode === "tournament") {
            aiSpeed = Math.min(7, 3.5 + tournamentRound);
        }

        if (player2.y < target) {
            player2.y += aiSpeed;
        } else if (player2.y > target) {
            player2.y -= aiSpeed;
        }

    }

    player1.y = Math.max(
        0,
        Math.min(H - paddleHeight, player1.y)
    );

    player2.y = Math.max(
        0,
        Math.min(H - paddleHeight, player2.y)
    );

}

function handlePaddleCollision(paddle, isLeft) {

    const incoming = isLeft
        ? ball.speedX < 0
        : ball.speedX > 0;

    const overlaps =
        ball.x + ball.size >= paddle.x &&
        ball.x <= paddle.x + paddleWidth &&
        ball.y + ball.size >= paddle.y &&
        ball.y <= paddle.y + paddleHeight;

    if (!incoming || !overlaps) return;

    ball.x = isLeft
        ? paddle.x + paddleWidth
        : paddle.x - ball.size;

    ball.speedX = isLeft
        ? Math.abs(ball.speedX)
        : -Math.abs(ball.speedX);

    const hitPosition =
        ball.y + ball.size / 2 -
        (paddle.y + paddleHeight / 2);

    ball.speedY = hitPosition * 0.18;

    if (currentMode === "speed") {
        ball.speedX *= 1.08;
    }

    if (currentMode === "super") {
        ball.speedX *= 1.12;
    }

    if (currentMode === "crazy") {
        ball.speedY += (Math.random() - 0.5) * 8;
    }

    if (currentMode === "random") {
        ball.speedX = Math.sign(ball.speedX) * (5 + Math.random() * 5);
        ball.speedY += (Math.random() - 0.5) * 5;
    }

}

function handleCircleCollision(obstacle) {

    const cx = ball.x + ball.size / 2;
    const cy = ball.y + ball.size / 2;

    const dx = cx - obstacle.x;
    const dy = cy - obstacle.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    const minDistance = obstacle.radius + ball.size / 2;

    if (distance >= minDistance || distance === 0) return;

    const nx = dx / distance;
    const ny = dy / distance;

    const dot = ball.speedX * nx + ball.speedY * ny;

    if (dot < 0) {

        ball.speedX -= 2 * dot * nx;
        ball.speedY -= 2 * dot * ny;

    }

    const overlap = minDistance - distance;

    ball.x += nx * overlap;
    ball.y += ny * overlap;

}

function moveBall() {

    if (waitingForServe) return;

    ballTrail.push({
        x: ball.x + ball.size / 2,
        y: ball.y + ball.size / 2
    });

    if (ballTrail.length > 16) {
        ballTrail.shift();
    }

    ball.x += ball.speedX;
    ball.y += ball.speedY;

    if (currentMode === "gravity") {
        ball.speedY += 0.12;
        ball.speedY = Math.max(-12, Math.min(12, ball.speedY));
    }

    if (ball.y <= 0 || ball.y + ball.size >= H) {

        ball.y = Math.max(0, Math.min(H - ball.size, ball.y));

        ball.speedY *= -1;

    }

    handlePaddleCollision(player1, true);
    handlePaddleCollision(player2, false);

    obstacles.forEach(handleCircleCollision);

    const centerY = ball.y + ball.size / 2;

    const goalTop = H / 2 - goalHeight / 2;
    const goalBottom = H / 2 + goalHeight / 2;

    if (ball.x <= 0) {

        if (centerY >= goalTop && centerY <= goalBottom) {

            scorePoint(2);

        } else {

            ball.x = 0;
            ball.speedX = Math.abs(ball.speedX);

        }

    }

    if (ball.x + ball.size >= W) {

        if (centerY >= goalTop && centerY <= goalBottom) {

            scorePoint(1);

        } else {

            ball.x = W - ball.size;
            ball.speedX = -Math.abs(ball.speedX);

        }

    }

}

function draw() {

    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = "#080d1c";
    ctx.fillRect(0, 0, W, H);

    // CENTRE LINE

    ctx.strokeStyle = "#26344f";
    ctx.setLineDash([10, 10]);

    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();

    ctx.setLineDash([]);

    // GOALS

    ctx.strokeStyle = "#00eaff";
    ctx.lineWidth = 3;

    ctx.strokeRect(
        0,
        H / 2 - goalHeight / 2,
        8,
        goalHeight
    );

    ctx.strokeRect(
        W - 8,
        H / 2 - goalHeight / 2,
        8,
        goalHeight
    );

    // CIRCULAR OBSTACLES

    obstacles.forEach(obstacle => {

        ctx.fillStyle = "#263b64";

        ctx.beginPath();

        ctx.arc(
            obstacle.x,
            obstacle.y,
            obstacle.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;

        ctx.stroke();

    });

    // PLAYER 1

    ctx.fillStyle = "#00eaff";

    ctx.fillRect(
        player1.x,
        player1.y,
        paddleWidth,
        paddleHeight
    );

    // PLAYER 2

    ctx.fillStyle = "#ff3864";

    ctx.fillRect(
        player2.x,
        player2.y,
        paddleWidth,
        paddleHeight
    );

    // BALL TRAIL

    ballTrail.forEach((point, index) => {

        const opacity =
            (index + 1) / (ballTrail.length * 2.2);

        ctx.fillStyle = `rgba(0,234,255,${opacity})`;

        ctx.beginPath();

        ctx.arc(
            point.x,
            point.y,
            Math.max(2, (index + 1) / 3),
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

    // BALL

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(
        ball.x + ball.size / 2,
        ball.y + ball.size / 2,
        ball.size / 2,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // GOLDEN GOAL EFFECT

    if (goldenGoal) {

        ctx.fillStyle = "#ffd166";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";

        ctx.fillText("GOLDEN GOAL!", W / 2, 35);

    }

}

function gameLoop() {

    if (!running || paused) return;

    const now = performance.now();

    if (lastFrameTime !== null) {

        timeRemaining -= now - lastFrameTime;

    }

    lastFrameTime = now;

    if (timeRemaining <= 0 && !goldenGoal) {

        endTimer();

        if (!running) return;

    }

    updateTimer();

    movePlayers();
    moveBall();

    draw();

    updatePowerUI();
    updateDashUI();

    animationId = requestAnimationFrame(gameLoop);

}

// KEYBOARD

document.addEventListener("keydown", event => {

    keys[event.key] = true;

    if (event.repeat) return;

    const key = event.key.toLowerCase();

    if (key === "e") activateTeleport();
    if (key === "l") activatePowerShot();

    if (key === "q") activateDash(1);
    if (key === "o") activateDash(2);

    if (["ArrowUp", "ArrowDown", " "].includes(event.key)) {
        event.preventDefault();
    }

});

document.addEventListener("keyup", event => {

    keys[event.key] = false;

});

// MOBILE MOVEMENT

function setupMobileButton(id, key) {

    const button = document.getElementById(id);

    if (!button) return;

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        keys[key] = true;

        button.setPointerCapture(event.pointerId);

    });

    function release() {
        keys[key] = false;
    }

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);

}

setupMobileButton("p1up", "w");
setupMobileButton("p1down", "s");
setupMobileButton("p2up", "ArrowUp");
setupMobileButton("p2down", "ArrowDown");

// MOBILE ABILITIES

document.getElementById("p1Power").addEventListener(
    "click",
    activateTeleport
);

document.getElementById("p1PowerMobile").addEventListener(
    "click",
    activateTeleport
);

document.getElementById("p2Power").addEventListener(
    "click",
    activatePowerShot
);

document.getElementById("p2PowerMobile").addEventListener(
    "click",
    activatePowerShot
);

document.getElementById("p1DashMobile").addEventListener(
    "click",
    () => activateDash(1)
);

document.getElementById("p2DashMobile").addEventListener(
    "click",
    () => activateDash(2)
);

// TOUCH SCREEN

canvas.addEventListener("pointermove", event => {

    if (event.pointerType === "mouse") return;

    const rect = canvas.getBoundingClientRect();

    const y = (event.clientY - rect.top) * H / rect.height;

    if (event.clientX < rect.left + rect.width / 2) {

        player1.y = Math.max(
            0,
            Math.min(H - paddleHeight, y - paddleHeight / 2)
        );

    } else if (playMode === "two") {

        player2.y = Math.max(
            0,
            Math.min(H - paddleHeight, y - paddleHeight / 2)
        );

    }

});

// MODE SETTINGS

document.getElementById("mode").addEventListener("change", () => {

    playMode = document.getElementById("mode").value;

    document.getElementById("player2Controls").style.display =
        playMode === "two" ? "block" : "none";

    document.getElementById("difficulty").style.display =
        playMode === "two" ? "none" : "inline-block";

    const tournamentInfo = document.getElementById("tournamentInfo");

    tournamentInfo.style.display =
        playMode === "tournament" ? "block" : "none";

    tournamentRound = 1;
    tournamentActive = false;

});

// START

document.getElementById("start").addEventListener("click", () => {

    if (!running) {

        if (playMode === "tournament" && !tournamentActive) {

            tournamentRound = 1;
            tournamentActive = true;

        }

        resetGame();

        running = true;
        paused = false;

        document.getElementById("tournamentInfo").textContent =
            `ROUND ${tournamentRound} / 4`;

        lastFrameTime = null;

        gameLoop();

    } else if (paused) {

        paused = false;
        lastFrameTime = null;

        gameLoop();

    }

    updatePowerUI();

});

// PAUSE

document.getElementById("pause").addEventListener("click", () => {

    if (!running) return;

    paused = !paused;

    lastFrameTime = null;

    if (!paused) {
        gameLoop();
    }

    updatePowerUI();

});

// RESTART

document.getElementById("restart").addEventListener("click", () => {

    running = false;
    paused = false;

    clearTimeout(serveTimer);

    cancelAnimationFrame(animationId);

    if (playMode === "tournament") {
        tournamentRound = 1;
        tournamentActive = false;
    }

    resetGame();

    draw();

});

// INITIALIZE

document.getElementById("player2Controls").style.display = "none";

resetGame();

draw();
