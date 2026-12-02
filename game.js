// Coin Collector — rebuilt platforming, level layouts, and progression.
var game, player, platforms, badges, items, cursors, jumpButton;
var scoreText, timerText, bestTimeText, levelText, endMessage, endDetail, restartButton;
var chalksButton, mikeButton, titleText;
var menuObjects = [];
var levelPlatforms = [];

var currentLevel = 1;
var selectedCharacter = 'chalks';
var currentSelection = 0;
var difficultyMode = 'easy';
var currentScore = 0;
var coinsCollected = 0;
var starCollected = false;
var timeElapsed = 0;
var bestTimes = { easy: Infinity, medium: Infinity, hard: Infinity };
var gameOver = false;
var won = false;
var badgeCreated = false;
var jumpWasDown = false;
var restartKeyHandled = false;

var GAME_WIDTH = 800;
var GAME_HEIGHT = 600;
var GROUND_TOP = 568;
var PLATFORM_WIDTH = 192;
var PLATFORM_HEIGHT = 32;
var COIN_COUNT = 8;
var LEVEL_SCORE = 105;
var levelNames = ['Green Hills', 'Rolling Ruins', 'Crystal Cavern', 'Sky Temple'];

var LEVELS = [
    {
        name: 'Green Hills',
        platforms: [[40,485,'platform'],[245,405,'platform2'],[455,325,'platform'],[620,245,'platform2'],[440,165,'platform']],
        coins: [[0,0.16],[0,0.84],[1,0.16],[1,0.84],[2,0.16],[2,0.84],[3,0.16],[3,0.84]],
        hazards: [1,3],
        exitPlatform: 4
    },
    {
        name: 'Rolling Ruins',
        platforms: [[40,485,'platform2'],[245,405,'platform'],[455,325,'platform2'],[620,245,'platform'],[440,165,'platform2'],[225,245,'platform']],
        coins: [[0,0.16],[0,0.84],[1,0.16],[1,0.84],[2,0.16],[2,0.84],[3,0.16],[3,0.84]],
        hazards: [1,3,4],
        exitPlatform: 5
    },
    {
        name: 'Crystal Cavern',
        platforms: [[40,485,'platform'],[245,405,'platform2'],[455,325,'platform'],[620,245,'platform2'],[440,165,'platform'],[225,245,'platform2'],[40,325,'platform']],
        coins: [[0,0.16],[0,0.84],[1,0.16],[1,0.84],[2,0.16],[2,0.84],[3,0.16],[3,0.84]],
        hazards: [1,2,3,5],
        exitPlatform: 6
    },
    {
        name: 'Sky Temple',
        platforms: [[40,485,'platform2'],[245,405,'platform'],[455,325,'platform2'],[620,245,'platform'],[440,165,'platform2'],[225,245,'platform'],[40,325,'platform2'],[245,405,'platform']],
        coins: [[0,0.16],[0,0.84],[1,0.16],[1,0.84],[2,0.16],[2,0.84],[3,0.16],[3,0.84]],
        hazards: [1,2,3,4,6],
        exitPlatform: 7
    }
];

var DIFFICULTY = {
    easy:   { platformScale: 0.90, moveSpeed: 320, jumpSpeed: -435, hazardCount: 1, label: 'EASY' },
    medium: { platformScale: 0.74, moveSpeed: 300, jumpSpeed: -420, hazardCount: 2, label: 'MEDIUM' },
    hard:   { platformScale: 0.58, moveSpeed: 285, jumpSpeed: -405, hazardCount: 99, label: 'HARD' }
};

function loadBestTimes() {
    try {
        var saved = JSON.parse(localStorage.getItem('coinCollectorBestTimes') || '{}');
        ['easy', 'medium', 'hard'].forEach(function (mode) {
            var value = Number(saved[mode]);
            if (value > 0 && isFinite(value)) bestTimes[mode] = value;
        });
        if (bestTimes.easy === Infinity) {
            var oldBest = Number(localStorage.getItem('coinCollectorBestTime'));
            if (oldBest > 0 && isFinite(oldBest)) bestTimes.easy = oldBest;
        }
    } catch (error) {
        bestTimes = { easy: Infinity, medium: Infinity, hard: Infinity };
    }
}

function saveBestTime(seconds) {
    if (seconds >= bestTimes[difficultyMode]) return;
    bestTimes[difficultyMode] = seconds;
    try {
        localStorage.setItem('coinCollectorBestTimes', JSON.stringify(bestTimes));
    } catch (error) {
        // Local storage is optional; a blocked browser storage setting should not stop the game.
    }
}

function formatTime(seconds) {
    var total = Math.max(0, Math.floor(seconds));
    var mins = Math.floor(total / 60);
    var secs = total % 60;
    return mins > 0 ? mins + ':' + (secs < 10 ? '0' : '') + secs : total + 's';
}

function clearMenu() {
    menuObjects.forEach(function (object) {
        if (object && object.destroy) object.destroy();
    });
    menuObjects = [];
    game.input.keyboard.onDownCallback = null;
}

function addMenuText(x, y, value, style) {
    var object = game.add.text(x, y, value, style);
    object.anchor.set(0.5);
    menuObjects.push(object);
    return object;
}

function createCharacterSelect() {
    game.stage.backgroundColor = '#5db1ad';
    currentSelection = 0;
    clearMenu();

    addMenuText(GAME_WIDTH / 2, 105, 'COIN COLLECTOR', {
        font: 'bold 40px Arial', fill: 'white'
    });
    addMenuText(GAME_WIDTH / 2, 165, 'Choose your character', {
        font: 'bold 23px Arial', fill: '#eaf8f6'
    });

    chalksButton = addMenuText(GAME_WIDTH / 2, 270, 'CHALKS', {
        font: 'bold 30px Arial', fill: 'yellow'
    });
    mikeButton = addMenuText(GAME_WIDTH / 2, 370, 'MIKE THE FROG', {
        font: 'bold 30px Arial', fill: 'white'
    });
    addMenuText(GAME_WIDTH / 2, 490, 'Use ↑ / ↓ and ENTER, or click a character', {
        font: '18px Arial', fill: 'white'
    });

    chalksButton.inputEnabled = true;
    mikeButton.inputEnabled = true;
    chalksButton.events.onInputUp.add(function () { chooseCharacter('chalks'); });
    mikeButton.events.onInputUp.add(function () { chooseCharacter('mike'); });

    game.input.keyboard.onDownCallback = function () {
        if (game.input.keyboard.isDown(Phaser.Keyboard.UP)) currentSelection = 0;
        if (game.input.keyboard.isDown(Phaser.Keyboard.DOWN)) currentSelection = 1;
        if (game.input.keyboard.isDown(Phaser.Keyboard.ENTER)) {
            chooseCharacter(currentSelection === 0 ? 'chalks' : 'mike');
        }
        chalksButton.fill = currentSelection === 0 ? 'yellow' : 'white';
        mikeButton.fill = currentSelection === 1 ? 'yellow' : 'white';
    };
}

function chooseCharacter(character) {
    selectedCharacter = character;
    clearMenu();
    createDifficultySelect();
}

function createDifficultySelect() {
    game.stage.backgroundColor = '#5db1ad';
    currentSelection = 0;
    clearMenu();

    addMenuText(GAME_WIDTH / 2, 95, 'SELECT DIFFICULTY', {
        font: 'bold 34px Arial', fill: 'white'
    });
    var choices = [
        addMenuText(GAME_WIDTH / 2, 220, 'EASY  —  WIDE PLATFORMS', { font: 'bold 23px Arial', fill: 'yellow' }),
        addMenuText(GAME_WIDTH / 2, 315, 'MEDIUM  —  TIGHTER JUMPS', { font: 'bold 23px Arial', fill: 'white' }),
        addMenuText(GAME_WIDTH / 2, 410, 'HARD  —  NARROW PLATFORMS + MORE POISON', { font: 'bold 21px Arial', fill: 'white' })
    ];
    addMenuText(GAME_WIDTH / 2, 500, 'Hard is designed to be tough, but every route is beatable.', {
        font: '17px Arial', fill: '#eaf8f6'
    });

    function chooseDifficulty(index) {
        difficultyMode = ['easy', 'medium', 'hard'][index];
        clearMenu();
        currentLevel = 1;
        currentScore = 0;
        coinsCollected = 0;
        starCollected = false;
        timeElapsed = 0;
        startGame();
    }

    choices.forEach(function (choice, index) {
        choice.inputEnabled = true;
        choice.events.onInputUp.add(function () { chooseDifficulty(index); });
    });

    game.input.keyboard.onDownCallback = function () {
        if (game.input.keyboard.isDown(Phaser.Keyboard.UP)) currentSelection = Math.max(0, currentSelection - 1);
        if (game.input.keyboard.isDown(Phaser.Keyboard.DOWN)) currentSelection = Math.min(2, currentSelection + 1);
        if (game.input.keyboard.isDown(Phaser.Keyboard.ENTER)) chooseDifficulty(currentSelection);
        choices.forEach(function (choice, index) {
            choice.fill = index === currentSelection ? 'yellow' : 'white';
        });
    };
}

function startGame() {
    game.input.keyboard.onDownCallback = null;
    game.state.start('main');
}

var mainState = {
    preload: function () {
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
        jumpWasDown = false;
        restartKeyHandled = false;
        game.stage.backgroundColor = '#5db1ad';
        game.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);

        player = game.add.sprite(50, GROUND_TOP, selectedCharacter);
        player.animations.add('walk', [0, 1, 2, 3], 10, true);
        player.anchor.setTo(0.5, 1);
        game.physics.arcade.enable(player);
        if (selectedCharacter === 'chalks') {
            player.body.setSize(24, 30, 12, 32);
        } else {
            player.body.setSize(24, 28, 4, 4);
        }
        player.body.collideWorldBounds = true;
        player.body.gravity.y = 500;
        player.body.bounce.y = 0;

        cursors = game.input.keyboard.createCursorKeys();
        jumpButton = game.input.keyboard.addKey(Phaser.Keyboard.SPACEBAR);
        var aKey = game.input.keyboard.addKey(Phaser.Keyboard.A);
        var dKey = game.input.keyboard.addKey(Phaser.Keyboard.D);
        var wKey = game.input.keyboard.addKey(Phaser.Keyboard.W);
        mainState.aKey = aKey;
        mainState.dKey = dKey;
        mainState.wKey = wKey;

        platforms = game.add.physicsGroup();
        items = game.add.physicsGroup();
        badges = game.add.physicsGroup();

        addPlatforms();
        addItems();

        scoreText = game.add.text(16, 13, '', {
            font: 'bold 19px Arial', fill: 'white'
        });
        timerText = game.add.text(650, 13, '', {
            font: 'bold 19px Arial', fill: 'white'
        });
        levelText = game.add.text(GAME_WIDTH / 2, 15, '', {
            font: 'bold 18px Arial', fill: 'white'
        });
        levelText.anchor.set(0.5, 0);
        bestTimeText = game.add.text(GAME_WIDTH / 2, 42, '', {
            font: 'bold 16px Arial', fill: '#eaf8f6'
        });
        bestTimeText.anchor.set(0.5);

        endMessage = game.add.text(GAME_WIDTH / 2, 250, '', {
            font: 'bold 48px Arial', fill: 'white'
        });
        endMessage.anchor.set(0.5);
        endDetail = game.add.text(GAME_WIDTH / 2, 310, '', {
            font: 'bold 20px Arial', fill: 'white'
        });
        endDetail.anchor.set(0.5);
        restartButton = game.add.text(GAME_WIDTH / 2, 385, '', {
            font: 'bold 24px Arial', fill: 'yellow'
        });
        restartButton.anchor.set(0.5);
        restartButton.inputEnabled = true;
        restartButton.events.onInputUp.add(restartGame);
        restartButton.visible = false;

        updateHUD();
    },

    update: function () {
        if (gameOver || won) {
            var pressed = game.input.keyboard.isDown(Phaser.Keyboard.R) ||
                game.input.keyboard.isDown(Phaser.Keyboard.ENTER);
            if (pressed && !restartKeyHandled) {
                restartKeyHandled = true;
                restartGame();
            }
            if (!pressed) restartKeyHandled = false;
            return;
        }

        timeElapsed += game.time.physicsElapsed;
        game.physics.arcade.collide(player, platforms);

        game.physics.arcade.overlap(player, items, itemHandler);
        game.physics.arcade.overlap(player, badges, badgeHandler);

        if (gameOver || won) return;

        var moveLeft = cursors.left.isDown || mainState.aKey.isDown;
        var moveRight = cursors.right.isDown || mainState.dKey.isDown;
        player.body.velocity.x = 0;

        if (moveLeft) {
            player.body.velocity.x = -DIFFICULTY[difficultyMode].moveSpeed;
            player.scale.x = -1;
            player.animations.play('walk');
        } else if (moveRight) {
            player.body.velocity.x = DIFFICULTY[difficultyMode].moveSpeed;
            player.scale.x = 1;
            player.animations.play('walk');
        } else {
            player.animations.stop();
            player.frame = 0;
        }

        var jumpDown = jumpButton.isDown || cursors.up.isDown || mainState.wKey.isDown;
        var grounded = player.body.onFloor() || player.body.blocked.down || player.body.touching.down;
        if (jumpDown && !jumpWasDown && grounded) {
            player.body.velocity.y = DIFFICULTY[difficultyMode].jumpSpeed;
        }
        jumpWasDown = jumpDown;

        updateHUD();
    }
};

function updateHUD() {
    if (!scoreText || !timerText || !levelText || !bestTimeText) return;
    scoreText.text = 'COINS: ' + coinsCollected + '/' + COIN_COUNT;
    timerText.text = 'TIME: ' + formatTime(timeElapsed);
    levelText.text = 'WORLD ' + (currentLevel <= 2 ? '1' : '2') +
        '  •  ' + LEVELS[currentLevel - 1].name + '  •  LEVEL ' + currentLevel;
    var best = bestTimes[difficultyMode];
    bestTimeText.text = DIFFICULTY[difficultyMode].label + ' BEST: ' +
        (best === Infinity ? '--' : formatTime(best));
}

function addPlatforms() {
    levelPlatforms = [];
    var floorPositions = [0, 160, 320, 480, 640];
    floorPositions.forEach(function (x, index) {
        var floor = platforms.create(x, GROUND_TOP, index % 2 === 0 ? 'platform2' : 'platform');
        floor.body.setSize(PLATFORM_WIDTH, PLATFORM_HEIGHT, 0, 0);
        floor.body.immovable = true;
        floor.body.allowGravity = false;
    });

    var plan = LEVELS[currentLevel - 1];
    var scale = DIFFICULTY[difficultyMode].platformScale;
    plan.platforms.forEach(function (position) {
        var platform = platforms.create(position[0], position[1], position[2]);
        platform.scale.setTo(scale, 1);
        platform.body.setSize(PLATFORM_WIDTH * scale, PLATFORM_HEIGHT, 0, 0);
        platform.body.immovable = true;
        platform.body.allowGravity = false;
        levelPlatforms.push({
            sprite: platform,
            x: position[0],
            y: position[1],
            width: PLATFORM_WIDTH * scale,
            height: PLATFORM_HEIGHT
        });
    });
}

function addItems() {
    var plan = LEVELS[currentLevel - 1];

    plan.coins.forEach(function (placement) {
        var surface = levelPlatforms[placement[0]];
        var coinX = surface.x + surface.width * placement[1];
        var coinY = surface.y - 40;
        createItem(coinX, coinY, 'coin');
    });

    var exit = levelPlatforms[plan.exitPlatform];
    createItem(exit.x + exit.width * 0.30, exit.y - 34, 'star');

    var hazardLimit = Math.min(plan.hazards.length, DIFFICULTY[difficultyMode].hazardCount);
    plan.hazards.slice(0, hazardLimit).forEach(function (platformIndex) {
        var surface = levelPlatforms[platformIndex];
        var poisonX = surface.x + surface.width * 0.50;
        createItem(poisonX, surface.y - 18, 'poison');
    });
}

function createItem(x, y, key) {
    var item = items.create(x, y, key);
    item.anchor.set(0.5);
    item.animations.add('spin');
    item.animations.play('spin', 10, true);
    item.body.allowGravity = false;
    item.body.immovable = true;

    if (key === 'coin') {
        item.body.setSize(24, 30, 6, 7);
    } else if (key === 'poison') {
        item.body.setSize(24, 26, 4, 3);
    } else {
        item.body.setSize(24, 24, 4, 4);
    }
    return item;
}

function createBadge() {
    if (badgeCreated || gameOver || won) return;
    badgeCreated = true;
    var exit = levelPlatforms[LEVELS[currentLevel - 1].exitPlatform];
    var badge = badges.create(exit.x + exit.width * 0.76, exit.y - 38, 'badge');
    badge.anchor.set(0.5);
    badge.animations.add('spin');
    badge.animations.play('spin', 10, true);
    badge.body.allowGravity = false;
    badge.body.immovable = true;
    badge.body.setSize(30, 38, 6, 8);
}

function itemHandler(playerSprite, item) {
    if (gameOver || won || !item.alive) return;

    if (item.key === 'poison') {
        item.kill();
        endGame();
        return;
    }

    item.kill();
    if (item.key === 'coin') {
        coinsCollected++;
        currentScore += 10;
    } else if (item.key === 'star') {
        starCollected = true;
        currentScore += 25;
    }

    if (coinsCollected >= COIN_COUNT && starCollected && currentScore >= LEVEL_SCORE) {
        createBadge();
    }
    updateHUD();
}

function badgeHandler(playerSprite, badge) {
    if (gameOver || won || !badge.alive) return;
    badge.kill();

    if (currentLevel < LEVELS.length) {
        currentLevel++;
        currentScore = 0;
        coinsCollected = 0;
        starCollected = false;
        badgeCreated = false;
        resetLevel();
    } else {
        finishGame();
    }
}

function resetLevel() {
    items.removeAll(true);
    platforms.removeAll(true);
    badges.removeAll(true);
    player.reset(50, GROUND_TOP);
    player.body.gravity.y = 500;
    player.body.velocity.set(0, 0);
    player.body.enable = true;
    jumpWasDown = false;
    addPlatforms();
    addItems();
    updateHUD();
}

function endGame() {
    gameOver = true;
    player.body.velocity.set(0, 0);
    player.body.enable = false;
    endMessage.text = 'GAME OVER';
    endDetail.text = 'Poison caught you on level ' + currentLevel + '. Try again!';
    restartButton.text = 'RESTART GAME  •  PRESS R';
    restartButton.visible = true;
}

function finishGame() {
    won = true;
    player.body.velocity.set(0, 0);
    player.body.enable = false;
    var finalTime = Math.floor(timeElapsed);
    saveBestTime(finalTime);
    updateHUD();
    endMessage.text = 'YOU WIN!';
    endDetail.text = 'All 4 levels complete!  TIME: ' + formatTime(finalTime);
    restartButton.text = 'PLAY AGAIN  •  PRESS R';
    restartButton.visible = true;
}

function restartGame() {
    if (!gameOver && !won) return;
    currentLevel = 1;
    currentScore = 0;
    coinsCollected = 0;
    starCollected = false;
    timeElapsed = 0;
    gameOver = false;
    won = false;
    badgeCreated = false;
    game.state.start('main');
}

function validateLevelPlans() {
    var modes = ['easy', 'medium', 'hard'];
    LEVELS.forEach(function (plan, planIndex) {
        if (plan.coins.length !== COIN_COUNT) {
            throw new Error('Level ' + (planIndex + 1) + ' must contain exactly ' + COIN_COUNT + ' coins.');
        }
        if (plan.exitPlatform < 0 || plan.exitPlatform >= plan.platforms.length) {
            throw new Error('Level ' + (planIndex + 1) + ' has an invalid exit platform.');
        }
        plan.coins.forEach(function (coin) {
            if (coin[0] < 0 || coin[0] >= plan.platforms.length || coin[1] < 0.1 || coin[1] > 0.9) {
                throw new Error('Level ' + (planIndex + 1) + ' has a coin outside a valid platform.');
            }
        });
        plan.hazards.forEach(function (hazard) {
            if (hazard < 0 || hazard >= plan.platforms.length) {
                throw new Error('Level ' + (planIndex + 1) + ' has an invalid poison platform.');
            }
        });

        modes.forEach(function (mode) {
            var width = PLATFORM_WIDTH * DIFFICULTY[mode].platformScale;
            var surfaces = plan.platforms.map(function (p) {
                return { x: p[0], y: p[1], width: width, height: PLATFORM_HEIGHT };
            });
            surfaces.forEach(function (surface) {
                if (surface.x < 0 || surface.x + surface.width > GAME_WIDTH) {
                    throw new Error('Level ' + (planIndex + 1) + ' has a platform outside the game screen in ' + mode + '.');
                }
            });

            for (var i = 1; i < surfaces.length; i++) {
                var previous = surfaces[i - 1];
                var next = surfaces[i];
                var gap = 0;
                if (next.x > previous.x + previous.width) {
                    gap = next.x - (previous.x + previous.width);
                } else if (previous.x > next.x + next.width) {
                    gap = previous.x - (next.x + next.width);
                }
                var upwardRise = previous.y - next.y;
                var jumpHeight = Math.pow(Math.abs(DIFFICULTY[mode].jumpSpeed), 2) / (2 * 500);
                if (gap > 125 || upwardRise > jumpHeight - 12) {
                    throw new Error('Level ' + (planIndex + 1) + ' has a jump outside the tested range in ' + mode + '.');
                }
            }

            plan.coins.forEach(function (placement) {
                var surface = surfaces[placement[0]];
                var coinRect = {
                    left: surface.x + surface.width * placement[1] - 18,
                    right: surface.x + surface.width * placement[1] + 18,
                    top: surface.y - 62,
                    bottom: surface.y - 18
                };
                surfaces.forEach(function (other) {
                    var overlaps = coinRect.left < other.x + other.width &&
                        coinRect.right > other.x &&
                        coinRect.top < other.y + other.height &&
                        coinRect.bottom > other.y;
                    if (overlaps) {
                        throw new Error('Level ' + (planIndex + 1) + ' has a coin overlapping platform art in ' + mode + '.');
                    }
                });
            });

            var exit = surfaces[plan.exitPlatform];
            var starRect = {
                left: exit.x + exit.width * 0.30 - 16,
                right: exit.x + exit.width * 0.30 + 16,
                top: exit.y - 50,
                bottom: exit.y - 18
            };
            surfaces.forEach(function (other) {
                var overlaps = starRect.left < other.x + other.width &&
                    starRect.right > other.x &&
                    starRect.top < other.y + other.height &&
                    starRect.bottom > other.y;
                if (overlaps) {
                    throw new Error('Level ' + (planIndex + 1) + ' has a star overlapping platform art in ' + mode + '.');
                }
            });
        });
    });
}

window.onload = function () {
    validateLevelPlans();
    loadBestTimes();
    game = new Phaser.Game(GAME_WIDTH, GAME_HEIGHT, Phaser.AUTO, '');
    game.state.add('menu', { create: createCharacterSelect });
    game.state.add('main', mainState);
    game.state.start('menu');
    window.CoinCollectorConfig = { levels: LEVELS, difficulty: DIFFICULTY };
};
