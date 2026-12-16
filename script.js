const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const paddleWidth = 10;
const paddleHeight = 55;
const paddleSpeed = 9;

let player1 = {
    x: 35,
    y: H / 2 - paddleHeight / 2,
    score: 0,
    rounds: 0
};

let player2 = {
    x: W - 45,
    y: H / 2 - paddleHeight / 2,
    score: 0,
    rounds: 0
};

let ball = {
    x: W / 2,
    y: H / 2,
    size: 12,
    speedX: 5,
    speedY: 3
};

let keys = {};
let running = false;
let paused = false;
let animationId;

let currentMode = "classic";
let difficulty = "medium";

const goalHeight = 130;
const winningScore = 5;
const winningRounds = 2;

let waitingForServe = false;
let serveTimer = null;
const serveDelay = 1500;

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
    ball.speedY = (Math.random() * 4) - 2;

    if (Math.abs(ball.speedY) < 1) {
        ball.speedY = 2;
    }
}

function resetGame() {
    clearTimeout(serveTimer);
    waitingForServe = false;

    player1.score = 0;
    player2.score = 0;
    player1.rounds = 0;
    player2.rounds = 0;

    player1.y = H / 2 - paddleHeight / 2;
    player2.y = H / 2 - paddleHeight / 2;

    currentMode = document.getElementById("gameMode").value;
    difficulty = document.getElementById("difficulty").value;

    resetBall(Math.random() > 0.5 ? 1 : -1);

    updateScore();

    document.getElementById("message").textContent =
        "First to 5 points wins a round!";
}

function updateScore() {
    document.getElementById("score1").textContent = player1.score;
    document.getElementById("score2").textContent = player2.score;

    document.getElementById("rounds1").textContent = player1.rounds;
    document.getElementById("rounds2").textContent = player2.rounds;
}

function scorePoint(player) {
    if (waitingForServe || !running) return;

    if (player === 1) {
        player1.score++;
    } else {
        player2.score++;
    }

    let roundFinished = false;

    if (player1.score >= winningScore || player2.score >= winningScore) {
        if (player1.score > player2.score) {
            player1.rounds++;
        } else {
            player2.rounds++;
        }

        player1.score = 0;
        player2.score = 0;

        roundFinished = true;

        if (player1.rounds >= winningRounds || player2.rounds >= winningRounds) {
            running = false;

            document.getElementById("message").textContent =
                player1.rounds >= winningRounds
                    ? "PLAYER 1 WINS THE MATCH!"
                    : "PLAYER 2 WINS THE MATCH!";

            updateScore();
            draw();
            return;
        }
    }

    updateScore();

    // Keep the ball in the centre
    ball.x = W / 2 - ball.size / 2;
    ball.y = H / 2 - ball.size / 2;

    ball.speedX = 0;
    ball.speedY = 0;

    waitingForServe = true;

    if (roundFinished) {
        document.getElementById("message").textContent =
            "ROUND OVER! Next round starting...";
    } else {
        document.getElementById("message").textContent =
            "GOAL! Get ready...";
    }

    // Launch after 1.5 seconds
    serveTimer = setTimeout(() => {
        if (!running) return;

        waitingForServe = false;

        resetBall(player === 1 ? -1 : 1);

        document.getElementById("message").textContent =
            "First to 5 points wins a round!";
    }, serveDelay);
}

function movePlayers() {
    if (keys["w"] || keys["W"]) {
        player1.y -= paddleSpeed;
    }

    if (keys["s"] || keys["S"]) {
        player1.y += paddleSpeed;
    }

    const mode = document.getElementById("mode").value;

    if (mode === "two") {
        if (keys["ArrowUp"]) player2.y -= paddleSpeed;
        if (keys["ArrowDown"]) player2.y += paddleSpeed;
    } else {
        let target = ball.y - paddleHeight / 2;
        let aiSpeed = 4;

        if (difficulty === "easy") aiSpeed = 2.5;
        if (difficulty === "hard") aiSpeed = 5.5;

        if (ball.speedX > 0) {
            if (player2.y < target) {
                player2.y += aiSpeed;
            } else if (player2.y > target) {
                player2.y -= aiSpeed;
            }
        }
    }

    player1.y = Math.max(0, Math.min(H - paddleHeight, player1.y));
    player2.y = Math.max(0, Math.min(H - paddleHeight, player2.y));
}

function moveBall() {
    if (waitingForServe) return;

    ball.x += ball.speedX;
    ball.y += ball.speedY;

    if (currentMode === "gravity") {
        ball.speedY += 0.12;
        ball.speedY = Math.max(-12, Math.min(12, ball.speedY));
    }

    if (ball.y <= 0 || ball.y + ball.size >= H) {
        ball.speedY *= -1;
    }

    // Player 1 collision
    if (
        ball.speedX < 0 &&
        ball.x <= player1.x + paddleWidth &&
        ball.x + ball.size >= player1.x &&
        ball.y + ball.size >= player1.y &&
        ball.y <= player1.y + paddleHeight
    ) {
        ball.x = player1.x + paddleWidth;
        ball.speedX = Math.abs(ball.speedX);

        let hitPosition =
            (ball.y + ball.size / 2) -
            (player1.y + paddleHeight / 2);

        ball.speedY = hitPosition * 0.18;

        if (currentMode === "speed") {
            ball.speedX = Math.min(ball.speedX * 1.08, 16);
        }

        if (currentMode === "super") {
            ball.speedX = Math.min(ball.speedX * 1.12, 24);
        }

        if (currentMode === "crazy") {
            ball.speedY += (Math.random() - 0.5) * 8;
        }

        if (currentMode === "random") {
            ball.speedX = 5 + Math.random() * 5;
            ball.speedY += (Math.random() - 0.5) * 5;
        }
    }

    // Player 2 collision
    if (
        ball.speedX > 0 &&
        ball.x + ball.size >= player2.x &&
        ball.x <= player2.x + paddleWidth &&
        ball.y + ball.size >= player2.y &&
        ball.y <= player2.y + paddleHeight
    ) {
        ball.x = player2.x - ball.size;
        ball.speedX = -Math.abs(ball.speedX);

        let hitPosition =
            (ball.y + ball.size / 2) -
            (player2.y + paddleHeight / 2);

        ball.speedY = hitPosition * 0.18;

        if (currentMode === "speed") {
            ball.speedX = -Math.min(Math.abs(ball.speedX) * 1.08, 16);
        }

        if (currentMode === "super") {
            ball.speedX = -Math.min(Math.abs(ball.speedX) * 1.12, 24);
        }

        if (currentMode === "crazy") {
            ball.speedY += (Math.random() - 0.5) * 8;
        }

        if (currentMode === "random") {
            ball.speedX = -(5 + Math.random() * 5);
            ball.speedY += (Math.random() - 0.5) * 5;
        }
    }

    // Goal detection and back-wall bounce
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

    // Centre line
    ctx.strokeStyle = "#26344f";
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Goals
    ctx.strokeStyle = "#00eaff";
    ctx.lineWidth = 3;

    ctx.strokeRect(0, H / 2 - goalHeight / 2, 8, goalHeight);
    ctx.strokeRect(W - 8, H / 2 - goalHeight / 2, 8, goalHeight);

    // Players
    ctx.fillStyle = "#00eaff";
    ctx.fillRect(player1.x, player1.y, paddleWidth, paddleHeight);

    ctx.fillStyle = "#ff3864";
    ctx.fillRect(player2.x, player2.y, paddleWidth, paddleHeight);

    // Ball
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
}

function gameLoop() {
    if (!running || paused) return;

    movePlayers();
    moveBall();
    draw();

    animationId = requestAnimationFrame(gameLoop);
}

// Keyboard controls
document.addEventListener("keydown", (event) => {
    keys[event.key] = true;

    if (["ArrowUp", "ArrowDown", " "].includes(event.key)) {
        event.preventDefault();
    }
});

document.addEventListener("keyup", (event) => {
    keys[event.key] = false;
});

// Mobile drag controls
canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") return;

    const rect = canvas.getBoundingClientRect();
    const scaleY = H / rect.height;
    const y = (event.clientY - rect.top) * scaleY;

    const mode = document.getElementById("mode").value;

    if (event.clientX < rect.left + rect.width / 2) {
        player1.y = Math.max(
            0,
            Math.min(H - paddleHeight, y - paddleHeight / 2)
        );
    } else if (mode === "two") {
        player2.y = Math.max(
            0,
            Math.min(H - paddleHeight, y - paddleHeight / 2)
        );
    }
});

// Mobile buttons
function setupMobileButton(id, key) {
    const button = document.getElementById(id);
    if (!button) return;

    button.addEventListener("pointerdown", (event) => {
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

// Player 2 mobile controls
document.getElementById("mode").addEventListener("change", () => {
    const controls = document.getElementById("player2Controls");

    if (controls) {
        controls.style.display =
            document.getElementById("mode").value === "two"
                ? "flex"
                : "none";
    }
});

// Start
document.getElementById("start").addEventListener("click", () => {
    if (!running) {
        resetGame();
        running = true;
        paused = false;
        gameLoop();
    } else if (paused) {
        paused = false;
        gameLoop();
    }
});

// Pause
document.getElementById("pause").addEventListener("click", () => {
    paused = !paused;

    if (!paused && running) {
        gameLoop();
    }
});

// Restart
document.getElementById("restart").addEventListener("click", () => {
    running = false;
    paused = false;

    clearTimeout(serveTimer);
    waitingForServe = false;

    cancelAnimationFrame(animationId);

    resetGame();
    draw();
});

// Initial setup
resetGame();
draw();
