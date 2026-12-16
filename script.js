const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = 1100;
const H = 600;

const paddleWidth = 10;
const paddleHeight = 55;

const goalHeight = 130;
const goalTop = (H - goalHeight) / 2;
const goalBottom = goalTop + goalHeight;

const winningScore = 5;
const winningRounds = 2;

const score1Text = document.getElementById("score1");
const score2Text = document.getElementById("score2");

const rounds1Text = document.getElementById("rounds1");
const rounds2Text = document.getElementById("rounds2");

const message = document.getElementById("message");

const modeSelect = document.getElementById("mode");
const gameModeSelect = document.getElementById("gameMode");
const difficultySelect = document.getElementById("difficulty");

let player1 = {
    x: 25,
    y: H / 2 - paddleHeight / 2,
    score: 0,
    rounds: 0
};

let player2 = {
    x: W - 35,
    y: H / 2 - paddleHeight / 2,
    score: 0,
    rounds: 0
};

let ball = {
    x: W / 2,
    y: H / 2,
    dx: 5,
    dy: 3,
    radius: 9
};

let keys = {};

let running = false;
let paused = false;
let gameOver = false;

// KEYBOARD

document.addEventListener("keydown", function(e) {

    keys[e.key.toLowerCase()] = true;

    if (["ArrowUp", "ArrowDown", " "].includes(e.key)) {
        e.preventDefault();
    }

});

document.addEventListener("keyup", function(e) {
    keys[e.key.toLowerCase()] = false;
});

// DRAW PADDLES

function drawPaddle(paddle) {

    ctx.fillStyle = "#00eaff";

    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00eaff";

    ctx.fillRect(
        paddle.x,
        paddle.y,
        paddleWidth,
        paddleHeight
    );

    ctx.shadowBlur = 0;

}

// DRAW BALL

function drawBall() {

    ctx.beginPath();

    ctx.arc(
        ball.x,
        ball.y,
        ball.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "white";
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#00eaff";

    ctx.fill();

    ctx.shadowBlur = 0;

}

// DRAW GOALS

function drawGoals() {

    ctx.fillStyle = "#00ff99";

    ctx.shadowBlur = 15;
    ctx.shadowColor = "#00ff99";

    ctx.fillRect(0, goalTop, 5, goalHeight);
    ctx.fillRect(W - 5, goalTop, 5, goalHeight);

    ctx.shadowBlur = 0;

}

// CENTER LINE

function drawCenterLine() {

    ctx.setLineDash([10, 12]);

    ctx.strokeStyle = "#52617d";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();

    ctx.setLineDash([]);

}

// DRAW GAME

function drawGame() {

    ctx.clearRect(0, 0, W, H);

    drawCenterLine();
    drawGoals();

    drawPaddle(player1);
    drawPaddle(player2);

    drawBall();

}

// RESET BALL

function resetBall(direction) {

    ball.x = W / 2;
    ball.y = H / 2;

    let speed = gameModeSelect.value === "speed" ? 7 : 5;

    ball.dx = speed * direction;

    ball.dy = Math.random() > 0.5 ? 3 : -3;

}

// MOVE PLAYERS

function movePlayers() {

    // PLAYER 1

    if (keys["w"]) player1.y -= 8;
    if (keys["s"]) player1.y += 8;

    // PLAYER 2

    if (modeSelect.value === "two") {

        if (keys["arrowup"]) player2.y -= 8;
        if (keys["arrowdown"]) player2.y += 8;

    } else {

        let aiSpeed = 4;

        if (difficultySelect.value === "easy") aiSpeed = 3;
        if (difficultySelect.value === "medium") aiSpeed = 5;
        if (difficultySelect.value === "hard") aiSpeed = 8;

        let target = ball.y - paddleHeight / 2;

        if (player2.y < target) player2.y += aiSpeed;
        if (player2.y > target) player2.y -= aiSpeed;

    }

    // FIELD BOUNDARIES

    player1.y = Math.max(
        0,
        Math.min(H - paddleHeight, player1.y)
    );

    player2.y = Math.max(
        0,
        Math.min(H - paddleHeight, player2.y)
    );

}

// CRAZY BOUNCE

function applyCrazyBounce() {

    if (gameModeSelect.value === "crazy") {

        ball.dy += (Math.random() - 0.5) * 6;

    }

    ball.dy = Math.max(-9, Math.min(9, ball.dy));

}

// BALL MOVEMENT

function moveBall() {

    ball.x += ball.dx;
    ball.y += ball.dy;

    // TOP AND BOTTOM WALLS

    if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.dy = Math.abs(ball.dy);
    }

    if (ball.y + ball.radius >= H) {
        ball.y = H - ball.radius;
        ball.dy = -Math.abs(ball.dy);
    }

    // PLAYER 1 COLLISION

    if (
        ball.dx < 0 &&
        ball.x - ball.radius <= player1.x + paddleWidth &&
        ball.x + ball.radius >= player1.x &&
        ball.y + ball.radius >= player1.y &&
        ball.y - ball.radius <= player1.y + paddleHeight
    ) {

        ball.dx = Math.abs(ball.dx) * 1.05;

        ball.dy +=
            (ball.y - (player1.y + paddleHeight / 2)) * 0.08;

        applyCrazyBounce();

    }

    // PLAYER 2 COLLISION

    if (
        ball.dx > 0 &&
        ball.x + ball.radius >= player2.x &&
        ball.x - ball.radius <= player2.x + paddleWidth &&
        ball.y + ball.radius >= player2.y &&
        ball.y - ball.radius <= player2.y + paddleHeight
    ) {

        ball.dx = -Math.abs(ball.dx) * 1.05;

        ball.dy +=
            (ball.y - (player2.y + paddleHeight / 2)) * 0.08;

        applyCrazyBounce();

    }

    // SPEED RUSH

    if (gameModeSelect.value === "speed") {

        let currentSpeed = Math.hypot(ball.dx, ball.dy);

        if (currentSpeed < 12) {
            ball.dx *= 1.001;
            ball.dy *= 1.001;
        }

    }

    // LEFT GOAL

    if (ball.x - ball.radius <= 0) {

        if (
            ball.y >= goalTop &&
            ball.y <= goalBottom
        ) {

            player2.score++;
            updateScore();
            checkRoundWinner();

            if (!gameOver) resetBall(1);

        } else {

            ball.x = ball.radius;
            ball.dx = Math.abs(ball.dx);

        }

    }

    // RIGHT GOAL

    if (ball.x + ball.radius >= W) {

        if (
            ball.y >= goalTop &&
            ball.y <= goalBottom
        ) {

            player1.score++;
            updateScore();
            checkRoundWinner();

            if (!gameOver) resetBall(-1);

        } else {

            ball.x = W - ball.radius;
            ball.dx = -Math.abs(ball.dx);

        }

    }

}

// UPDATE SCORE

function updateScore() {

    score1Text.textContent = player1.score;
    score2Text.textContent = player2.score;

    rounds1Text.textContent = player1.rounds;
    rounds2Text.textContent = player2.rounds;

}

// CHECK ROUND WINNER

function checkRoundWinner() {

    if (player1.score >= winningScore) {

        player1.rounds++;
        finishRound(1);

    } else if (player2.score >= winningScore) {

        player2.rounds++;
        finishRound(2);

    }

}

// FINISH ROUND

function finishRound(winner) {

    player1.score = 0;
    player2.score = 0;

    updateScore();

    running = false;

    if (player1.rounds >= winningRounds) {

        message.textContent = "PLAYER 1 WINS THE MATCH! 🏆";
        gameOver = true;

    } else if (player2.rounds >= winningRounds) {

        message.textContent =
            modeSelect.value === "ai"
            ? "COMPUTER WINS THE MATCH!"
            : "PLAYER 2 WINS THE MATCH! 🏆";

        gameOver = true;

    } else {

        message.textContent =
            `PLAYER ${winner} WINS THE ROUND!`;

        resetBall(winner === 1 ? 1 : -1);

    }

}

// GAME LOOP

function gameLoop() {

    if (running && !paused) {

        movePlayers();
        moveBall();

    }

    drawGame();

    requestAnimationFrame(gameLoop);

}

// START GAME

function startGame() {

    if (gameOver) {
        restartGame();
    }

    running = true;
    paused = false;

    message.textContent = "GAME ON!";

}

// PAUSE GAME

function pauseGame() {

    if (!running) return;

    paused = !paused;

    message.textContent = paused ? "PAUSED" : "GAME ON!";

}

// RESTART GAME

function restartGame() {

    player1.score = 0;
    player2.score = 0;

    player1.rounds = 0;
    player2.rounds = 0;

    player1.y = H / 2 - paddleHeight / 2;
    player2.y = H / 2 - paddleHeight / 2;

    updateScore();

    resetBall(1);

    running = false;
    paused = false;
    gameOver = false;

    message.textContent = "READY TO PLAY?";

    drawGame();

}

// BUTTONS

document.getElementById("start")
.addEventListener("click", startGame);

document.getElementById("pause")
.addEventListener("click", pauseGame);

document.getElementById("restart")
.addEventListener("click", restartGame);

// SETTINGS

modeSelect.addEventListener("change", restartGame);

gameModeSelect.addEventListener("change", restartGame);

difficultySelect.addEventListener("change", restartGame);

// INITIALIZE

resetBall(1);
drawGame();
gameLoop();