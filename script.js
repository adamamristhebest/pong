// ========================================
// PONG PRO - COMPLETE GAME
// ========================================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const $ = id => document.getElementById(id);

// HTML ELEMENTS
const mode = $("mode");
const gameMode = $("gameMode");
const difficulty = $("difficulty");

const message = $("message");

const score1Text = $("score1");
const score2Text = $("score2");

const rounds1Text = $("rounds1");
const rounds2Text = $("rounds2");

const player2Controls = $("player2Controls");

// SETTINGS
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 55;
const BALL_SIZE = 12;

const WIN_POINTS = 5;
const WIN_ROUNDS = 2;

// PADDLES
const paddle1 = {
    x: 35,
    y: H / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    speed: 7
};

const paddle2 = {
    x: W - 45,
    y: H / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    speed: 7
};

// BALL
const ball = {
    x: W / 2,
    y: H / 2,
    size: BALL_SIZE,
    speedX: 5,
    speedY: 3
};

// SCORES
let score1 = 0;
let score2 = 0;

let rounds1 = 0;
let rounds2 = 0;

// GAME STATE
let running = false;
let paused = false;
let matchFinished = false;

// CONTROLS
const keys = {};
const activeTouches = new Map();

// ========================================
// SPEED SETTINGS
// ========================================

function getBaseSpeed() {

    switch (gameMode.value) {

        case "speed":
            return 9;

        case "super":
            return 15;

        case "crazy":
            return 7;

        case "gravity":
            return 6;

        case "random":
            return 7;

        default:
            return 5;
    }

}

// ========================================
// RESET BALL
// ========================================

function resetBall(direction = 1) {

    ball.x = W / 2;
    ball.y = H / 2;

    ball.speedX = getBaseSpeed() * direction;

    let verticalSpeed = 3;

    if (gameMode.value === "super") {
        verticalSpeed = 7;
    }

    if (gameMode.value === "random") {
        verticalSpeed = 3 + Math.random() * 5;
    }

    ball.speedY =
        (Math.random() < 0.5 ? -1 : 1) * verticalSpeed;

}

// ========================================
// RESET ROUND
// ========================================

function resetRound() {

    score1 = 0;
    score2 = 0;

    score1Text.textContent = 0;
    score2Text.textContent = 0;

    paddle1.y = H / 2 - PADDLE_HEIGHT / 2;
    paddle2.y = H / 2 - PADDLE_HEIGHT / 2;

    resetBall();

}

// ========================================
// START GAME
// ========================================

$("start").addEventListener("click", () => {

    if (matchFinished) {
        restartMatch();
    }

    running = true;
    paused = false;

    message.textContent = "GAME ON!";

});

// ========================================
// PAUSE GAME
// ========================================

$("pause").addEventListener("click", () => {

    if (!running) return;

    paused = !paused;

    message.textContent = paused ? "PAUSED" : "GAME ON!";

});

// ========================================
// RESTART MATCH
// ========================================

function restartMatch() {

    score1 = 0;
    score2 = 0;

    rounds1 = 0;
    rounds2 = 0;

    score1Text.textContent = 0;
    score2Text.textContent = 0;

    rounds1Text.textContent = 0;
    rounds2Text.textContent = 0;

    running = false;
    paused = false;
    matchFinished = false;

    resetRound();

    message.textContent = "READY TO PLAY?";

}

$("restart").addEventListener("click", restartMatch);

// ========================================
// KEYBOARD CONTROLS
// ========================================

document.addEventListener("keydown", e => {

    const key = e.key.toLowerCase();

    if (["arrowup", "arrowdown", " "].includes(key)) {
        e.preventDefault();
    }

    keys[key] = true;

});

document.addEventListener("keyup", e => {

    keys[e.key.toLowerCase()] = false;

});

window.addEventListener("blur", () => {

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

});

// ========================================
// PADDLE MOVEMENT
// ========================================

function clampPaddle(paddle) {

    paddle.y = Math.max(
        0,
        Math.min(H - paddle.height, paddle.y)
    );

}

function movePaddles() {

    // PLAYER 1
    if (keys["w"]) paddle1.y -= paddle1.speed;
    if (keys["s"]) paddle1.y += paddle1.speed;

    // PLAYER 2
    if (mode.value === "two") {

        if (keys["arrowup"]) paddle2.y -= paddle2.speed;
        if (keys["arrowdown"]) paddle2.y += paddle2.speed;

    } else {

        moveAI();

    }

    clampPaddle(paddle1);
    clampPaddle(paddle2);

}

// ========================================
// AI
// ========================================

function moveAI() {

    let speed;
    let error;

    if (difficulty.value === "easy") {
        speed = 3;
        error = 65;
    }

    else if (difficulty.value === "medium") {
        speed = 5;
        error = 25;
    }

    else {
        speed = 7;
        error = 5;
    }

    if (ball.speedX <= 0) return;

    const target =
        ball.y + ball.size / 2 +
        (Math.random() - 0.5) * error;

    const center = paddle2.y + PADDLE_HEIGHT / 2;

    if (center < target - 10) {
        paddle2.y += speed;
    }

    else if (center > target + 10) {
        paddle2.y -= speed;
    }

    clampPaddle(paddle2);

}

// ========================================
// BALL MOVEMENT
// ========================================

function moveBall() {

    ball.x += ball.speedX;
    ball.y += ball.speedY;

    // GRAVITY MODE
    if (gameMode.value === "gravity") {

        ball.speedY += 0.12;

        ball.speedY = Math.max(
            -12,
            Math.min(12, ball.speedY)
        );

    }

    // TOP WALL
    if (ball.y <= 0) {

        ball.y = 0;
        ball.speedY = Math.abs(ball.speedY);

    }

    // BOTTOM WALL
    if (ball.y + ball.size >= H) {

        ball.y = H - ball.size;
        ball.speedY = -Math.abs(ball.speedY);

    }

    // PLAYER 1 COLLISION
    if (
        ball.speedX < 0 &&
        ball.x <= paddle1.x + paddle1.width &&
        ball.x + ball.size >= paddle1.x &&
        ball.y + ball.size >= paddle1.y &&
        ball.y <= paddle1.y + paddle1.height
    ) {

        ball.x = paddle1.x + paddle1.width;

        bounceBall(paddle1, 1);

    }

    // PLAYER 2 COLLISION
    if (
        ball.speedX > 0 &&
        ball.x + ball.size >= paddle2.x &&
        ball.x <= paddle2.x + paddle2.width &&
        ball.y + ball.size >= paddle2.y &&
        ball.y <= paddle2.y + paddle2.height
    ) {

        ball.x = paddle2.x - ball.size;

        bounceBall(paddle2, -1);

    }

    // GOAL OPENING
    const goalTop = H / 2 - 65;
    const goalBottom = H / 2 + 65;

    const ballCenter = ball.y + ball.size / 2;

    const insideGoal =
        ballCenter >= goalTop &&
        ballCenter <= goalBottom;

    // LEFT WALL
    if (ball.x <= 0) {

        if (insideGoal) {

            score2++;

            updateScores();

            if (!checkRoundWinner()) {
                resetBall(1);
            }

        } else {

            ball.x = 0;
            ball.speedX = Math.abs(ball.speedX);

        }

    }

    // RIGHT WALL
    if (ball.x + ball.size >= W) {

        if (insideGoal) {

            score1++;

            updateScores();

            if (!checkRoundWinner()) {
                resetBall(-1);
            }

        } else {

            ball.x = W - ball.size;
            ball.speedX = -Math.abs(ball.speedX);

        }

    }

}

// ========================================
// BALL BOUNCE
// ========================================

function bounceBall(paddle, direction) {

    const center = paddle.y + paddle.height / 2;

    const hit =
        (ball.y + ball.size / 2 - center) /
        (paddle.height / 2);

    let verticalSpeed = hit * 7;

    if (gameMode.value === "crazy") {

        verticalSpeed += (Math.random() - 0.5) * 7;

    }

    let horizontalSpeed = getBaseSpeed();

    if (gameMode.value === "speed") {

        horizontalSpeed = Math.min(
            Math.abs(ball.speedX) * 1.08,
            16
        );

    }

    if (gameMode.value === "super") {

        horizontalSpeed = Math.min(
            Math.abs(ball.speedX) * 1.12,
            24
        );

    }

    if (gameMode.value === "random") {

        horizontalSpeed = 5 + Math.random() * 10;

        verticalSpeed += (Math.random() - 0.5) * 5;

    }

    ball.speedX = horizontalSpeed * direction;

    ball.speedY = Math.max(
        -12,
        Math.min(12, verticalSpeed)
    );

}

// ========================================
// UPDATE SCORES
// ========================================

function updateScores() {

    score1Text.textContent = score1;
    score2Text.textContent = score2;

}

// ========================================
// ROUND WINNER
// ========================================

function checkRoundWinner() {

    if (score1 < WIN_POINTS && score2 < WIN_POINTS) {
        return false;
    }

    running = false;

    if (score1 >= WIN_POINTS) {

        rounds1++;

        rounds1Text.textContent = rounds1;

        if (rounds1 >= WIN_ROUNDS) {

            finishMatch("PLAYER 1");

        } else {

            message.textContent = "PLAYER 1 WINS THE ROUND!";

            resetRound();

        }

    } else {

        rounds2++;

        rounds2Text.textContent = rounds2;

        const winner =
            mode.value === "ai" ? "AI" : "PLAYER 2";

        if (rounds2 >= WIN_ROUNDS) {

            finishMatch(winner);

        } else {

            message.textContent = winner + " WINS THE ROUND!";

            resetRound();

        }

    }

    return true;

}

// ========================================
// MATCH WINNER
// ========================================

function finishMatch(winner) {

    matchFinished = true;
    running = false;
    paused = false;

    message.textContent = winner + " WINS THE MATCH!";

}

// ========================================
// DRAW FIELD
// ========================================

function drawField() {

    ctx.fillStyle = "#080b18";
    ctx.fillRect(0, 0, W, H);

    // CENTER LINE
    ctx.setLineDash([12, 12]);

    ctx.strokeStyle = "#27304a";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();

    ctx.setLineDash([]);

    // GOALS
    ctx.strokeStyle = "#00eaff";
    ctx.lineWidth = 4;

    ctx.strokeRect(0, H / 2 - 65, 8, 130);

    ctx.strokeRect(
        W - 8,
        H / 2 - 65,
        8,
        130
    );

}

// ========================================
// DRAW PADDLES
// ========================================

function drawPaddles() {

    ctx.shadowBlur = 15;

    ctx.shadowColor = "#00eaff";
    ctx.fillStyle = "#00eaff";

    ctx.fillRect(
        paddle1.x,
        paddle1.y,
        paddle1.width,
        paddle1.height
    );

    ctx.shadowColor = "#ff00d4";
    ctx.fillStyle = "#ff00d4";

    ctx.fillRect(
        paddle2.x,
        paddle2.y,
        paddle2.width,
        paddle2.height
    );

    ctx.shadowBlur = 0;

}

// ========================================
// DRAW BALL
// ========================================

function drawBall() {

    ctx.shadowBlur = 20;
    ctx.shadowColor = "white";

    ctx.fillStyle = "white";

    ctx.fillRect(
        ball.x,
        ball.y,
        ball.size,
        ball.size
    );

    ctx.shadowBlur = 0;

}

// ========================================
// DRAW GAME
// ========================================

function drawGame() {

    drawField();
    drawPaddles();
    drawBall();

}

// ========================================
// MOBILE DRAG CONTROLS
// ========================================

canvas.addEventListener("pointerdown", e => {

    e.preventDefault();

    canvas.setPointerCapture(e.pointerId);

    activeTouches.set(e.pointerId, true);

    moveMobilePaddle(e);

});

canvas.addEventListener("pointermove", e => {

    if (activeTouches.has(e.pointerId)) {

        e.preventDefault();

        moveMobilePaddle(e);

    }

});

function releaseTouch(e) {

    activeTouches.delete(e.pointerId);

}

canvas.addEventListener("pointerup", releaseTouch);
canvas.addEventListener("pointercancel", releaseTouch);

function moveMobilePaddle(e) {

    const rect = canvas.getBoundingClientRect();

    const x = (e.clientX - rect.left) * W / rect.width;

    const y = (e.clientY - rect.top) * H / rect.height;

    const newY = Math.max(
        0,
        Math.min(H - PADDLE_HEIGHT, y - PADDLE_HEIGHT / 2)
    );

    if (x < W / 2) {

        paddle1.y = newY;

    }

    else if (mode.value === "two") {

        paddle2.y = newY;

    }

}

// ========================================
// MOBILE BUTTONS
// ========================================

function setupMobileButton(id, key) {

    const button = $(id);

    button.addEventListener("pointerdown", e => {

        e.preventDefault();

        keys[key] = true;

        button.setPointerCapture(e.pointerId);

    });

    function stop() {
        keys[key] = false;
    }

    button.addEventListener("pointerup", stop);
    button.addEventListener("pointercancel", stop);
    button.addEventListener("lostpointercapture", stop);
    button.addEventListener("pointerleave", stop);

}

setupMobileButton("p1up", "w");
setupMobileButton("p1down", "s");

setupMobileButton("p2up", "arrowup");
setupMobileButton("p2down", "arrowdown");

// ========================================
// SETTINGS
// ========================================

function updateMobileControls() {

    player2Controls.style.display =
        mode.value === "two" ? "block" : "none";

}

mode.addEventListener("change", updateMobileControls);

gameMode.addEventListener("change", () => {

    resetBall();

});

updateMobileControls();

// ========================================
// GAME LOOP
// ========================================

function gameLoop() {

    if (running && !paused) {

        movePaddles();
        moveBall();

    }

    drawGame();

    requestAnimationFrame(gameLoop);

}

// ========================================
// INITIALIZE
// ========================================

resetBall();

drawGame();

gameLoop();
