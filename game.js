// Coin Collector - gameplay
var game, player, platforms, badges, items, cursors, jumpButton;
var scoreText, timerText, bestTimeText, levelText, endMessage, endDetail, restartButton;
var timeElapsed = 0;
var currentScore = 0;
var winningScore = 105;
var currentLevel = 1;
var selectedCharacter = 'chalks';
var currentSelection = 0;
var difficultyMode = 'easy';
var bestTime = Infinity;
var gameOver = false;
var won = false;
var badgeCreated = false;
var restartKeyHandled = false;

var chalksButton, mikeButton, titleText;

var levelNames = [
    'Green Hills',
    'Green Hills',
    'Crystal Cavern',
    'Crystal Cavern'
];

function loadBestTime() {
    try {
        var saved = Number(localStorage.getItem('coinCollectorBestTime'));
        bestTime = saved > 0 ? saved : Infinity;
    } catch (error) {
        bestTime = Infinity;
    }
}

function saveBestTime(seconds) {
    if (seconds < bestTime) {
        bestTime = seconds;
        try {
            localStorage.setItem('coinCollectorBestTime', String(seconds));
        } catch (error) {
            // The game still works if browser storage is unavailable.
        }
    }
}

function formatTime(seconds) {
    var mins = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return mins > 0 ? mins + ':' + (secs < 10 ? '0' : '') + secs : String(secs) + 's';
}

function createCharacterSelect() {
    game.stage.backgroundColor = '#5db1ad';
    currentSelection = 0;

    titleText = game.add.text(game.world.centerX, 100, 'Select Your Character', {
        font: 'bold 32px Arial', fill: 'white'
    });
    titleText.anchor.set(0.5);

    chalksButton = game.add.text(game.world.centerX, 250, 'Choose Chalks', {
        font: 'bold 24px Arial', fill: 'yellow'
    });
    chalksButton.anchor.set(0.5);

    mikeButton = game.add.text(game.world.centerX, 350, 'Choose Mike the Frog', {
        font: 'bold 24px Arial', fill: 'white'
    });
    mikeButton.anchor.set(0.5);

    game.input.keyboard.onDownCallback = function () {
        if (game.input.keyboard.isDown(Phaser.Keyboard.UP)) currentSelection = 0;
        if (game.input.keyboard.isDown(Phaser.Keyboard.DOWN)) currentSelection = 1;
        if (game.input.keyboard.isDown(Phaser.Keyboard.ENTER)) {
            selectedCharacter = currentSelection === 0 ? 'chalks' : 'mike';
            clearCharacterSelect();
            createDifficultySelect();
        }
        chalksButton.fill = currentSelection === 0 ? 'yellow' : 'white';
        mikeButton.fill = currentSelection === 1 ? 'yellow' : 'white';
    };

    chalksButton.inputEnabled = true;
    chalksButton.events.onInputUp.add(function () {
        selectedCharacter = 'chalks';
        clearCharacterSelect();
        createDifficultySelect();
    });

    mikeButton.inputEnabled = true;
    mikeButton.events.onInputUp.add(function () {
        selectedCharacter = 'mike';
        clearCharacterSelect();
        createDifficultySelect();
    });
}

function clearCharacterSelect() {
    titleText.destroy();
    chalksButton.destroy();
    mikeButton.destroy();
}

function createDifficultySelect() {
    game.stage.backgroundColor = '#5db1ad';
    currentSelection = 0;

    var title = game.add.text(game.world.centerX, 100, 'Select Difficulty', {
        font: 'bold 32px Arial', fill: 'white'
    });
    title.anchor.set(0.5);

    var choices = [
        game.add.text(game.world.centerX, 250, 'Easy Mode', { font: 'bold 24px Arial', fill: 'yellow' }),
        game.add.text(game.world.centerX, 350, 'Medium Mode', { font: 'bold 24px Arial', fill: 'white' }),
        game.add.text(game.world.centerX, 450, 'Hard Mode', { font: 'bold 24px Arial', fill: 'white' })
    ];
    choices.forEach(function (choice) { choice.anchor.set(0.5); });

    function chooseDifficulty(index) {
        difficultyMode = ['easy', 'medium', 'hard'][index];
        game.input.keyboard.onDownCallback = null;
        title.destroy();
        choices.forEach(function (choice) { choice.destroy(); });
        currentLevel = 1;
        timeElapsed = 0;
        currentScore = 0;
        startGame();
    }

    game.input.keyboard.onDownCallback = function () {
        if (game.input.keyboard.isDown(Phaser.Keyboard.UP)) currentSelection = Math.max(0, currentSelection - 1);
        if (game.input.keyboard.isDown(Phaser.Keyboard.DOWN)) currentSelection = Math.min(2, currentSelection + 1);
        if (game.input.keyboard.isDown(Phaser.Keyboard.ENTER)) chooseDifficulty(currentSelection);
        choices.forEach(function (choice, index) {
            choice.fill = index === currentSelection ? 'yellow' : 'white';
        });
    };

    choices.forEach(function (choice, index) {
        choice.inputEnabled = true;
        choice.events.onInputUp.add(function () { chooseDifficulty(index); });
    });
}

function startGame() {
    game.input.keyboard.onDownCallback = null;
    game.state.start('main');
}

var mainState = {
    preload: function () {
        game.stage.backgroundColor = '#5db1ad';
        game.load.image('platform', 'platform_1.png');
        game.load.image('platform2', 'platform_2.png');
        game.load.spritesheet('chalks', 'chalkers.png', 48, 62);
        game.load.spritesheet('mike', 'mikethefrog.png', 32, 32);
        game.load.spritesheet('coin', 'coin.png', 36, 44);
        game.load.spritesheet('badge', 'badge.png', 42, 54);
        game.load.spritesheet('poison', 'poison.png', 32, 32);
        game.load.spritesheet('star', 'star.png', 32, 32);
    },

    create: function () {
        gameOver = false;
        won = false;
        badgeCreated = false;
        restartKeyHandled = false;
        game.stage.backgroundColor = '#5db1ad';

        player = game.add.sprite(50, 600, selectedCharacter);
        player.animations.add('walk');
        player.anchor.setTo(0.5, 1);
        game.physics.arcade.enable(player);

        // Give both characters the same gameplay-sized hitbox.
        if (selectedCharacter === 'chalks') {
            player.body.setSize(24, 30, 12, 30);
        } else {
            player.body.setSize(24, 30, 4, 1);
        }
        player.body.collideWorldBounds = true;
        player.body.gravity.y = 500;

        cursors = game.input.keyboard.createCursorKeys();
        jumpButton = game.input.keyboard.addKey(Phaser.Keyboard.SPACEBAR);

        badges = game.add.physicsGroup();
        addItems();
        addPlatforms();

        scoreText = game.add.text(16, 16, 'SCORE: 0', {
            font: 'bold 22px Arial', fill: 'white'
        });
        timerText = game.add.text(650, 16, 'TIME: 0s', {
            font: 'bold 22px Arial', fill: 'white'
        });
        levelText = game.add.text(game.world.centerX, 18, '', {
            font: 'bold 18px Arial', fill: 'white'
        });
        levelText.anchor.set(0.5, 0);
        updateLevelText();

        bestTimeText = game.add.text(game.world.centerX, 48, '', {
            font: 'bold 18px Arial', fill: 'white'
        });
        bestTimeText.anchor.set(0.5);
        updateBestTimeText();

        endMessage = game.add.text(game.world.centerX, 260, '', {
            font: 'bold 46px Arial', fill: 'white'
        });
        endMessage.anchor.set(0.5);
        endDetail = game.add.text(game.world.centerX, 310, '', {
            font: 'bold 20px Arial', fill: 'white'
        });
        endDetail.anchor.set(0.5);

        restartButton = game.add.text(game.world.centerX, 390, '', {
            font: 'bold 25px Arial', fill: 'yellow'
        });
        restartButton.anchor.set(0.5);
        restartButton.inputEnabled = true;
        restartButton.events.onInputUp.add(restartGame);
        restartButton.visible = false;
    },

    update: function () {
        if (gameOver || won) {
            var restartPressed = game.input.keyboard.isDown(Phaser.Keyboard.R) ||
                game.input.keyboard.isDown(Phaser.Keyboard.ENTER);
            if (restartPressed && !restartKeyHandled) {
                restartKeyHandled = true;
                restartGame();
            }
            if (!restartPressed) restartKeyHandled = false;
            return;
        }

        timeElapsed += game.time.physicsElapsed;
        scoreText.text = 'SCORE: ' + currentScore;
        timerText.text = 'TIME: ' + formatTime(Math.floor(timeElapsed));

        game.physics.arcade.collide(player, platforms);
        game.physics.arcade.overlap(player, items, itemHandler);
        game.physics.arcade.overlap(player, badges, badgeHandler);

        player.body.velocity.x = 0;
        if (cursors.left.isDown) {
            player.animations.play('walk', 10, true);
            player.body.velocity.x = -300;
            player.scale.x = -1;
        } else if (cursors.right.isDown) {
            player.animations.play('walk', 10, true);
            player.body.velocity.x = 300;
            player.scale.x = 1;
        } else {
            player.animations.stop();
        }

        if (jumpButton.isDown && (player.body.onFloor() || player.body.touching.down)) {
            player.body.velocity.y = -400;
        }
    }
};

function updateLevelText() {
    levelText.text = 'WORLD ' + (currentLevel <= 2 ? '1' : '2') +
        '  •  ' + levelNames[currentLevel - 1] + '  •  LEVEL ' + currentLevel;
}

function updateBestTimeText() {
    bestTimeText.text = 'BEST TIME: ' + (bestTime === Infinity ? '--' : formatTime(bestTime));
}

window.onload = function () {
    loadBestTime();
    game = new Phaser.Game(800, 600, Phaser.AUTO, '');
    game.state.add('menu', { create: createCharacterSelect });
    game.state.add('main', mainState);
    game.state.start('menu');
};

function addItems() {
    items = game.add.physicsGroup();

    var layouts = {
        1: {
            coins: [[375,400],[575,500],[225,500],[100,250],[575,150],[525,300],[650,250],[225,200]],
            poison: [[375,100],[370,500],[100,375]],
            star: [125,50]
        },
        2: {
            coins: [[150,450],[550,150],[100,50],[100,300],[700,500],[750,400],[450,300],[750,200]],
            poison: [[250,250],[200,450],[700,350]],
            star: [600,50]
        },
        3: {
            coins: [[100,500],[250,400],[400,300],[600,450],[700,300],[550,150],[300,150],[100,100]],
            poison: [[300,500],[500,350],[700,100]],
            star: [400,80]
        },
        4: {
            coins: [[100,500],[250,450],[400,400],[600,500],[700,350],[550,200],[350,200],[150,100]],
            poison: [[250,300],[500,450],[700,150]],
            star: [600,70]
        }
    };

    var layout = layouts[currentLevel];
    layout.coins.forEach(function (position) { createItem(position[0], position[1], 'coin'); });
    layout.poison.forEach(function (position) { createItem(position[0], position[1], 'poison'); });
    createItem(layout.star[0], layout.star[1], 'star');
}

function addPlatforms() {
    platforms = game.add.physicsGroup();

    var layouts = {
        1: [[450,550,'platform'],[100,550,'platform'],[300,450,'platform'],[250,150,'platform'],[50,300,'platform'],[150,250,'platform'],[650,300,'platform'],[550,200,'platform2'],[300,450,'platform2'],[400,350,'platform2'],[100,100,'platform2']],
        2: [[380,500,'platform2'],[600,400,'platform'],[510,100,'platform'],[200,300,'platform2'],[400,200,'platform2'],[50,350,'platform'],[325,350,'platform'],[750,250,'platform'],[100,100,'platform']],
        3: [[100,550,'platform'],[300,500,'platform2'],[500,450,'platform'],[700,400,'platform2'],[550,300,'platform'],[350,250,'platform2'],[150,200,'platform'],[400,100,'platform2']],
        4: [[100,550,'platform2'],[300,500,'platform'],[500,450,'platform2'],[700,400,'platform'],[550,300,'platform2'],[350,250,'platform'],[150,200,'platform2'],[400,100,'platform']]
    };

    layouts[currentLevel].forEach(function (platform) {
        platforms.create(platform[0], platform[1], platform[2]);
    });

    // Hard mode changes the platform layout slightly, not the number of required collectibles.
    if (difficultyMode === 'hard') {
        if (currentLevel === 1) platforms.create(600, 450, 'platform2');
        if (currentLevel === 2) platforms.create(150, 200, 'platform2');
        if (currentLevel === 3) platforms.create(250, 350, 'platform2');
        if (currentLevel === 4) platforms.create(600, 250, 'platform');
    }

    platforms.setAll('body.immovable', true);
}

function createItem(left, top, image) {
    var item = items.create(left, top, image);
    item.animations.add('spin');
    item.animations.play('spin', 10, true);
}

function createBadge() {
    if (badgeCreated || gameOver || won) return;
    badgeCreated = true;
    var badge = badges.create(750, 400, 'badge');
    badge.animations.add('spin');
    badge.animations.play('spin', 10, true);
}

function itemHandler(playerSprite, item) {
    if (gameOver || won) return;

    if (item.key === 'poison') {
        item.kill();
        endGame();
        return;
    }

    item.kill();
    if (item.key === 'coin') currentScore += 10;
    if (item.key === 'star') currentScore += 25;

    if (currentScore >= winningScore) createBadge();
}

function badgeHandler(playerSprite, badge) {
    if (gameOver || won) return;
    badge.kill();

    if (currentLevel < 4) {
        currentLevel++;
        currentScore = 0;
        badgeCreated = false;
        resetGame();
    } else {
        finishGame();
    }
}

function resetGame() {
    items.removeAll(true);
    platforms.removeAll(true);
    badges.removeAll(true);
    player.x = 50;
    player.y = 600;
    player.body.velocity.set(0, 0);
    player.body.touching.down = false;
    addItems();
    addPlatforms();
    updateLevelText();
}

function endGame() {
    gameOver = true;
    player.body.velocity.set(0, 0);
    player.body.enable = false;
    endMessage.text = 'GAME OVER';
    endDetail.text = 'You collected poison. Try the level again!';
    restartButton.text = 'RESTART GAME  •  PRESS R';
    restartButton.visible = true;
}

function finishGame() {
    won = true;
    player.body.velocity.set(0, 0);
    player.body.enable = false;
    var finalTime = Math.floor(timeElapsed);
    saveBestTime(finalTime);
    updateBestTimeText();
    endMessage.text = 'YOU WIN!';
    endDetail.text = 'All 4 levels complete!  TIME: ' + formatTime(finalTime);
    restartButton.text = 'PLAY AGAIN  •  PRESS R';
    restartButton.visible = true;
}

function restartGame() {
    if (!gameOver && !won) return;
    currentLevel = 1;
    currentScore = 0;
    timeElapsed = 0;
    gameOver = false;
    won = false;
    badgeCreated = false;
    game.state.start('main');
}
