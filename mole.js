// ── State ──
let currMoleTile;
let currPlantTile;
let score       = 0;
let lives       = 3;
let combo       = 1;
let comboTimer  = null;
let gameOver    = false;
let timeLeft    = 60;
let moleInterval, plantInterval, countdownInterval;
let selectedDiff = "medium";
let muted        = false;

const diffSettings = {
    easy:   { moleSpeed: 1400, plantSpeed: 2800 },
    medium: { moleSpeed: 1000, plantSpeed: 2000 },
    hard:   { moleSpeed: 600,  plantSpeed: 1200 },
};

// ── Sounds ──
const whackSound = new Audio("./sounds/whack.mp3");
const ouchSound  = new Audio("./sounds/ouch.mp3");
const bgMusic    = new Audio("./sounds/bg-music.mp3");
bgMusic.loop     = true;
bgMusic.volume   = 0.3;

function playSound(sound) {
    if (muted) return;
    sound.currentTime = 0;
    sound.play().catch(() => {});
}

function toggleMute() {
    muted = !muted;
    bgMusic.muted = muted;
    document.getElementById("mute-btn").innerText = muted ? "🔇" : "🔊";
}

// ── High Score ──
function getHighScore() {
    return parseInt(localStorage.getItem("whackHighScore") || "0");
}

function saveHighScore(s) {
    if (s > getHighScore()) localStorage.setItem("whackHighScore", s);
}

function updateHighScoreUI() {
    const hs = getHighScore();
    document.getElementById("highscore").innerText        = hs;
    document.getElementById("overlay-highscore").innerText = hs;
}

// ── Difficulty selector ──
function selectDiff(diff) {
    selectedDiff = diff;
    document.querySelectorAll(".diff-btn").forEach(b => b.classList.remove("active"));
    document.getElementById("btn-" + diff).classList.add("active");
}

// ── Board setup (runs once) ──
window.onload = function () {
    for (let i = 0; i < 9; i++) {
        let tile = document.createElement("div");
        tile.id  = i.toString();
        tile.addEventListener("click", selectTile);
        document.getElementById("board").appendChild(tile);
    }
    updateHighScoreUI();
};

// ── Start Game ──
function startGame() {
    score    = 0;
    lives    = 3;
    combo    = 1;
    gameOver = false;
    timeLeft = 60;

    document.getElementById("score").innerText        = "0";
    document.getElementById("timer").innerText        = "60";
    document.getElementById("lives").innerText        = "❤️❤️❤️";
    document.getElementById("combo-display").innerText = "x1";
    document.getElementById("timer-box").classList.remove("warning");
    document.querySelectorAll("#board div").forEach(t => t.innerHTML = "");
    document.getElementById("overlay").style.display  = "none";

    updateHighScoreUI();

    clearInterval(moleInterval);
    clearInterval(plantInterval);
    clearInterval(countdownInterval);

    const { moleSpeed, plantSpeed } = diffSettings[selectedDiff];
    moleInterval     = setInterval(setMole,      moleSpeed);
    plantInterval    = setInterval(setPlant,     plantSpeed);
    countdownInterval = setInterval(tickTimer,   1000);

    bgMusic.currentTime = 0;
    if (!muted) bgMusic.play().catch(() => {});
}

// ── Timer ──
function tickTimer() {
    timeLeft--;
    document.getElementById("timer").innerText = timeLeft;
    if (timeLeft <= 10) document.getElementById("timer-box").classList.add("warning");
    if (timeLeft <= 0)  endGame(false);
}

// ── Random tile ──
function getRandomTile() {
    return Math.floor(Math.random() * 9).toString();
}

function setMole() {
    if (gameOver) return;
    if (currMoleTile) currMoleTile.innerHTML = ""; 

    let mole = document.createElement("img");
    mole.src = "./images/monty-mole.png";
    mole.classList.add("mole");

    let num = getRandomTile();
    // Prevent mole and plant from overlapping on the same tile
    if (currPlantTile && currPlantTile.id == num) return;

    currMoleTile = document.getElementById(num);
    currMoleTile.appendChild(mole);
}

function setPlant() {
    if (gameOver) return;
    if (currPlantTile) currPlantTile.innerHTML = ""; 

    let plant = document.createElement("img");
    plant.src = "./images/piranha-plant.png";
    plant.classList.add("plant");

    let num = getRandomTile();
    if (currMoleTile && currMoleTile.id == num) return;

    currPlantTile = document.getElementById(num);
    currPlantTile.appendChild(plant);
}

// ── Click tile ──
function selectTile() {
    if (gameOver) return;

    if (this == currMoleTile) {
        // ── Hit mole ──
        const points = 10 * combo;
        score += points;

        // combo logic
        combo++;
        clearTimeout(comboTimer);
        comboTimer = setTimeout(() => { combo = 1; }, 1500);

        // update UI
        document.getElementById("score").innerText         = score;
        document.getElementById("combo-display").innerText = "x" + combo;

        // score bounce animation
        const scoreEl = document.getElementById("score");
        scoreEl.classList.remove("score-animate");
        void scoreEl.offsetWidth;
        scoreEl.classList.add("score-animate");

        // hit effect star
        showEffect(this, "⭐");

        // floating score popup
        showScorePop(this, "+" + points);

        // combo banner
        if (combo > 2) showComboBanner("COMBO x" + (combo - 1) + "!");

        playSound(whackSound);
        currMoleTile.innerHTML = "";
        currMoleTile = null;

    } else if (this == currPlantTile) {
        // ── Hit plant ──
        lives--;
        combo = 1;
        document.getElementById("combo-display").innerText = "x1";
        showEffect(this, "💥");
        playSound(ouchSound);

        const lifeIcons = ["", "❤️", "❤️❤️", "❤️❤️❤️"];
        document.getElementById("lives").innerText = lifeIcons[lives] || "";

        currPlantTile.innerHTML = "";
        currPlantTile = null;

        if (lives <= 0) endGame(true);
    }
}

// ── End Game ──
function endGame(outOfLives) {
    gameOver = true;
    clearInterval(moleInterval);
    clearInterval(plantInterval);
    clearInterval(countdownInterval);
    bgMusic.pause();
    saveHighScore(score);
    updateHighScoreUI();

    // performance message
    let resultMsg = "";
    if      (score >= 150) resultMsg = "🏆 Amazing!";
    else if (score >= 100) resultMsg = "🎉 Great job!";
    else if (score >= 50)  resultMsg = "👍 Not bad!";
    else                   resultMsg = "💪 Keep practicing!";

    const reason = outOfLives ? "You ran out of lives!" : "Time's up!";

    document.getElementById("overlay-title").innerText = "Game Over!";
    document.getElementById("overlay-msg").innerHTML   =
        `<span id="result-msg">${resultMsg}</span><br>${reason}<br><br>Score: <b>${score}</b>`;
    document.getElementById("overlay-btn").innerText   = "🔄 Try Again";
    document.getElementById("overlay").style.display   = "flex";
}

// ── Hit effect (star / explosion emoji) ──
function showEffect(tile, emoji) {
    const el = document.createElement("div");
    el.className   = "hit-effect";
    el.innerText   = emoji;
    tile.appendChild(el);
    setTimeout(() => el.remove(), 500);
}

// ── Floating score popup ──
function showScorePop(tile, text) {
    const el = document.createElement("div");
    el.className = "score-pop";
    el.innerText = text;
    tile.appendChild(el);
    setTimeout(() => el.remove(), 800);
}

// ── Combo banner ──
let comboBannerTimer = null;
function showComboBanner(text) {
    let banner = document.getElementById("combo-banner");
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "combo-banner";
        document.body.appendChild(banner);
    }
    banner.innerText       = text;
    banner.style.display   = "block";
    banner.style.animation = "none";
    void banner.offsetWidth;
    banner.style.animation = "";
    clearTimeout(comboBannerTimer);
    comboBannerTimer = setTimeout(() => { banner.style.display = "none"; }, 1000);
}

function handleLogin() {
    const user = document.getElementById("username").value;
    const errorDiv = document.getElementById("login-error");

    if (user.length < 3) {
        errorDiv.innerText = "Username must be at least 3 characters!";
        return;
    }

    // Save username for the session
    sessionStorage.setItem("activeUser", user);
    
    // Animate out the login page
    const loginPage = document.getElementById("login-page");
    loginPage.style.transition = "opacity 0.5s ease, transform 0.5s ease";
    loginPage.style.opacity = "0";
    loginPage.style.transform = "scale(1.1)";
    
    setTimeout(() => {
        loginPage.style.display = "none";
        // Optionally update a "Welcome, [Name]" text in your game UI here
    }, 500);
}