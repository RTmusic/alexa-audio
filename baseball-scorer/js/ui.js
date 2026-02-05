/**
 * Baseball Scorer - UI Update Functions
 * Handles all DOM updates and rendering
 */

// Update all UI elements
function updateUI() {
    updateScoreboard();
    updateGameStatus();
    updateCountDisplay();
    updateRunnerDisplay();
    updateAtBatInfo();
    updateLineupDisplays();
    updateBoxScores();
    updateStatistics();
    updatePlayLog();
}

// Update the main scoreboard
function updateScoreboard() {
    // Update team names
    document.getElementById('awayTeamName').textContent = gameState.teams.away.name;
    document.getElementById('homeTeamName').textContent = gameState.teams.home.name;
    document.getElementById('awayTeamInput').value = gameState.teams.away.name;
    document.getElementById('homeTeamInput').value = gameState.teams.home.name;

    // Update inning scores
    for (let i = 1; i <= 9; i++) {
        const awayCell = document.getElementById(`away-${i}`);
        const homeCell = document.getElementById(`home-${i}`);

        const awayRuns = gameState.teams.away.inningRuns[i - 1];
        const homeRuns = gameState.teams.home.inningRuns[i - 1];

        awayCell.textContent = awayRuns !== null ? awayRuns : '-';
        homeCell.textContent = homeRuns !== null ? homeRuns : '-';

        // Highlight current inning
        const isCurrentInning = gameState.inning === i;
        awayCell.classList.toggle('current-inning', isCurrentInning && gameState.isTopInning);
        homeCell.classList.toggle('current-inning', isCurrentInning && !gameState.isTopInning);
    }

    // Update totals
    document.getElementById('awayRuns').textContent = gameState.teams.away.runs;
    document.getElementById('awayHits').textContent = gameState.teams.away.hits;
    document.getElementById('awayErrors').textContent = gameState.teams.away.errors;

    document.getElementById('homeRuns').textContent = gameState.teams.home.runs;
    document.getElementById('homeHits').textContent = gameState.teams.home.hits;
    document.getElementById('homeErrors').textContent = gameState.teams.home.errors;
}

// Update game status display
function updateGameStatus() {
    document.getElementById('currentInning').textContent = gameState.inning;
    document.getElementById('inningHalf').textContent = gameState.isTopInning ? '▲' : '▼';
    document.getElementById('inningHalf').title = gameState.isTopInning ? 'Top of inning' : 'Bottom of inning';
}

// Update ball/strike/out count display
function updateCountDisplay() {
    // Update ball count
    const ballDots = document.querySelectorAll('#ballCount .dot');
    ballDots.forEach((dot, index) => {
        dot.classList.toggle('active', index < gameState.balls);
    });

    // Update strike count
    const strikeDots = document.querySelectorAll('#strikeCount .dot');
    strikeDots.forEach((dot, index) => {
        dot.classList.toggle('active', index < gameState.strikes);
    });

    // Update out count
    const outDots = document.querySelectorAll('#outCount .dot');
    outDots.forEach((dot, index) => {
        dot.classList.toggle('active', index < gameState.outs);
    });
}

// Update runner display on field
function updateRunnerDisplay() {
    const runnerFirst = document.getElementById('runner-first');
    const runnerSecond = document.getElementById('runner-second');
    const runnerThird = document.getElementById('runner-third');

    runnerFirst.classList.toggle('hidden', !gameState.runners.first);
    runnerSecond.classList.toggle('hidden', !gameState.runners.second);
    runnerThird.classList.toggle('hidden', !gameState.runners.third);

    // Update checkboxes
    document.getElementById('runner1st').checked = !!gameState.runners.first;
    document.getElementById('runner2nd').checked = !!gameState.runners.second;
    document.getElementById('runner3rd').checked = !!gameState.runners.third;

    // Highlight bases with runners
    document.getElementById('firstBase').style.fill = gameState.runners.first ? '#ffd700' : 'white';
    document.getElementById('secondBase').style.fill = gameState.runners.second ? '#ffd700' : 'white';
    document.getElementById('thirdBase').style.fill = gameState.runners.third ? '#ffd700' : 'white';
}

// Update at-bat information
function updateAtBatInfo() {
    const batter = gameState.getCurrentBatter();
    const pitcher = gameState.getCurrentPitcher();

    document.getElementById('currentBatter').textContent = batter
        ? `${batter.name} (#${batter.number || '-'})`
        : '-';

    document.getElementById('currentPitcher').textContent = pitcher
        ? `${pitcher.name} (#${pitcher.number || '-'})`
        : '-';
}

// Update lineup displays in Teams tab
function updateLineupDisplays() {
    updateLineup('away');
    updateLineup('home');
}

function updateLineup(teamKey) {
    const container = document.getElementById(`${teamKey}Lineup`);
    const team = gameState.teams[teamKey];

    container.innerHTML = '';

    team.players.forEach((player, index) => {
        const row = document.createElement('div');
        row.className = 'player-row';

        // Highlight current batter
        const isBatting = (teamKey === 'away' && gameState.isTopInning) ||
            (teamKey === 'home' && !gameState.isTopInning);
        if (isBatting && index === team.currentBatterIndex) {
            row.classList.add('current-batter');
        }

        row.innerHTML = `
            <span class="order-col">${index + 1}</span>
            <input type="text" class="name-input name-col" value="${player.name}"
                onchange="gameState.updatePlayer('${teamKey}', ${player.id}, 'name', this.value)">
            <input type="text" class="number-input number-col" value="${player.number || ''}"
                onchange="gameState.updatePlayer('${teamKey}', ${player.id}, 'number', this.value)">
            <select class="position-col" onchange="gameState.updatePlayer('${teamKey}', ${player.id}, 'position', this.value)">
                <option value="P" ${player.position === 'P' ? 'selected' : ''}>P</option>
                <option value="C" ${player.position === 'C' ? 'selected' : ''}>C</option>
                <option value="1B" ${player.position === '1B' ? 'selected' : ''}>1B</option>
                <option value="2B" ${player.position === '2B' ? 'selected' : ''}>2B</option>
                <option value="3B" ${player.position === '3B' ? 'selected' : ''}>3B</option>
                <option value="SS" ${player.position === 'SS' ? 'selected' : ''}>SS</option>
                <option value="LF" ${player.position === 'LF' ? 'selected' : ''}>LF</option>
                <option value="CF" ${player.position === 'CF' ? 'selected' : ''}>CF</option>
                <option value="RF" ${player.position === 'RF' ? 'selected' : ''}>RF</option>
                <option value="DH" ${player.position === 'DH' ? 'selected' : ''}>DH</option>
            </select>
            <span class="actions-col">
                <button class="btn-remove" onclick="gameState.removePlayer('${teamKey}', ${player.id})">X</button>
            </span>
        `;

        container.appendChild(row);
    });
}

// Update box scores
function updateBoxScores() {
    updateTeamBoxScore('away');
    updateTeamBoxScore('home');
    updatePitchingBoxScore();

    // Update header names
    document.getElementById('boxScoreAwayName').textContent = gameState.teams.away.name;
    document.getElementById('boxScoreHomeName').textContent = gameState.teams.home.name;
}

function updateTeamBoxScore(teamKey) {
    const container = document.getElementById(`${teamKey}BoxScore`);
    const team = gameState.teams[teamKey];

    container.innerHTML = '';

    team.players.forEach(player => {
        const avg = player.stats.atBats > 0
            ? (player.stats.hits / player.stats.atBats).toFixed(3)
            : '.000';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${player.name}</td>
            <td>${player.position}</td>
            <td>${player.stats.atBats}</td>
            <td>${player.stats.runs}</td>
            <td>${player.stats.hits}</td>
            <td>${player.stats.rbi}</td>
            <td>${player.stats.walks}</td>
            <td>${player.stats.strikeouts}</td>
            <td>${avg}</td>
        `;
        container.appendChild(row);
    });

    // Add totals row if there are players
    if (team.players.length > 0) {
        const totals = team.players.reduce((acc, p) => ({
            ab: acc.ab + p.stats.atBats,
            r: acc.r + p.stats.runs,
            h: acc.h + p.stats.hits,
            rbi: acc.rbi + p.stats.rbi,
            bb: acc.bb + p.stats.walks,
            so: acc.so + p.stats.strikeouts
        }), { ab: 0, r: 0, h: 0, rbi: 0, bb: 0, so: 0 });

        const teamAvg = totals.ab > 0 ? (totals.h / totals.ab).toFixed(3) : '.000';

        const totalRow = document.createElement('tr');
        totalRow.style.fontWeight = 'bold';
        totalRow.style.backgroundColor = '#e2e8f0';
        totalRow.innerHTML = `
            <td>Totals</td>
            <td>-</td>
            <td>${totals.ab}</td>
            <td>${totals.r}</td>
            <td>${totals.h}</td>
            <td>${totals.rbi}</td>
            <td>${totals.bb}</td>
            <td>${totals.so}</td>
            <td>${teamAvg}</td>
        `;
        container.appendChild(totalRow);
    }
}

function updatePitchingBoxScore() {
    const container = document.getElementById('pitchingBoxScore');
    container.innerHTML = '';

    // Get all pitchers from both teams
    const pitchers = [
        ...gameState.teams.away.players.filter(p => p.position === 'P').map(p => ({ ...p, team: gameState.teams.away.name })),
        ...gameState.teams.home.players.filter(p => p.position === 'P').map(p => ({ ...p, team: gameState.teams.home.name }))
    ];

    pitchers.forEach(pitcher => {
        if (pitcher.pitchingStats) {
            const ip = pitcher.pitchingStats.inningsPitched.toFixed(1);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${pitcher.name}</td>
                <td>${pitcher.team}</td>
                <td>${ip}</td>
                <td>${pitcher.pitchingStats.hits}</td>
                <td>${pitcher.pitchingStats.runs}</td>
                <td>${pitcher.pitchingStats.earnedRuns}</td>
                <td>${pitcher.pitchingStats.walks}</td>
                <td>${pitcher.pitchingStats.strikeouts}</td>
                <td>${pitcher.pitchingStats.pitches}</td>
            `;
            container.appendChild(row);
        }
    });
}

// Update statistics
function updateStatistics() {
    document.getElementById('totalPitches').textContent = gameState.stats.totalPitches;
    document.getElementById('totalAtBats').textContent = gameState.stats.totalAtBats;
    document.getElementById('totalHits').textContent = gameState.stats.totalHits;
    document.getElementById('totalStrikeouts').textContent = gameState.stats.totalStrikeouts;
    document.getElementById('totalWalks').textContent = gameState.stats.totalWalks;
    document.getElementById('totalErrors').textContent = gameState.stats.totalErrors;

    // Update pitch distribution chart
    const totalPitches = gameState.stats.balls + gameState.stats.strikes + gameState.stats.fouls + gameState.stats.inPlay;
    const maxHeight = 150;

    if (totalPitches > 0) {
        const ballsHeight = (gameState.stats.balls / totalPitches) * maxHeight;
        const strikesHeight = (gameState.stats.strikes / totalPitches) * maxHeight;
        const foulsHeight = (gameState.stats.fouls / totalPitches) * maxHeight;
        const inplayHeight = (gameState.stats.inPlay / totalPitches) * maxHeight;

        document.getElementById('ballsBar').style.height = `${ballsHeight}px`;
        document.getElementById('strikesBar').style.height = `${strikesHeight}px`;
        document.getElementById('foulsBar').style.height = `${foulsHeight}px`;
        document.getElementById('inplayBar').style.height = `${inplayHeight}px`;
    }

    document.getElementById('ballsValue').textContent = gameState.stats.balls;
    document.getElementById('strikesValue').textContent = gameState.stats.strikes;
    document.getElementById('foulsValue').textContent = gameState.stats.fouls;
    document.getElementById('inplayValue').textContent = gameState.stats.inPlay;
}

// Update play log
function updatePlayLog() {
    const container = document.getElementById('playLog');
    container.innerHTML = '';

    gameState.playLog.forEach(entry => {
        const div = document.createElement('div');
        div.className = `play-entry ${entry.type}`;

        div.innerHTML = `
            <span class="play-time">${entry.time}</span>
            <span class="play-inning">${entry.half} ${entry.inning}</span>
            <div class="play-description">${entry.description}</div>
            <div class="play-score">${gameState.teams.away.name} ${entry.score.away} - ${gameState.teams.home.name} ${entry.score.home}</div>
        `;

        container.appendChild(div);
    });
}

// Tab switching
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
}

// Modal functions
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Add player modal
function addPlayer(teamKey) {
    document.getElementById('playerTeam').value = teamKey;
    document.getElementById('playerName').value = '';
    document.getElementById('playerNumber').value = '';
    document.getElementById('playerPosition').value = 'P';
    openModal('addPlayerModal');
}

function savePlayer() {
    const teamKey = document.getElementById('playerTeam').value;
    const name = document.getElementById('playerName').value.trim();
    const number = document.getElementById('playerNumber').value.trim();
    const position = document.getElementById('playerPosition').value;

    if (!name) {
        alert('Please enter a player name.');
        return;
    }

    gameState.addPlayer(teamKey, { name, number, position });
    closeModal('addPlayerModal');
}

// Save game
function saveGame() {
    const gameName = document.getElementById('saveGameName').value.trim();
    if (!gameName) {
        alert('Please enter a name for the game.');
        return;
    }

    const gameData = gameState.exportGame();
    gameData.name = gameName;

    // Get existing saved games
    let savedGames = JSON.parse(localStorage.getItem('baseballSavedGames') || '[]');

    // Check if game with same name exists
    const existingIndex = savedGames.findIndex(g => g.name === gameName);
    if (existingIndex > -1) {
        savedGames[existingIndex] = gameData;
    } else {
        savedGames.push(gameData);
    }

    localStorage.setItem('baseballSavedGames', JSON.stringify(savedGames));

    alert('Game saved successfully!');
    closeModal('saveGameModal');
}

// Load game modal
function showLoadGameModal() {
    const savedGames = JSON.parse(localStorage.getItem('baseballSavedGames') || '[]');
    const container = document.getElementById('savedGamesList');

    if (savedGames.length === 0) {
        container.innerHTML = '<p style="padding: 1rem; text-align: center; color: #718096;">No saved games found.</p>';
    } else {
        container.innerHTML = savedGames.map((game, index) => `
            <div class="saved-game-item" onclick="loadGame(${index})">
                <div class="saved-game-info">
                    <div class="saved-game-name">${game.name}</div>
                    <div class="saved-game-date">${new Date(game.savedAt).toLocaleString()}</div>
                    <div class="saved-game-score">${game.teams.away.name} ${game.teams.away.runs} - ${game.teams.home.name} ${game.teams.home.runs}</div>
                </div>
                <div class="saved-game-actions">
                    <button class="btn btn-small btn-danger" onclick="event.stopPropagation(); deleteGame(${index})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    openModal('loadGameModal');
}

function loadGame(index) {
    const savedGames = JSON.parse(localStorage.getItem('baseballSavedGames') || '[]');
    if (savedGames[index]) {
        gameState.importGame(savedGames[index]);
        closeModal('loadGameModal');
    }
}

function deleteGame(index) {
    if (confirm('Are you sure you want to delete this saved game?')) {
        let savedGames = JSON.parse(localStorage.getItem('baseballSavedGames') || '[]');
        savedGames.splice(index, 1);
        localStorage.setItem('baseballSavedGames', JSON.stringify(savedGames));
        showLoadGameModal(); // Refresh the list
    }
}

// Export play log
function exportPlayLog() {
    const log = gameState.playLog.map(entry =>
        `${entry.time} - ${entry.half} ${entry.inning}: ${entry.description} (${gameState.teams.away.name} ${entry.score.away} - ${gameState.teams.home.name} ${entry.score.home})`
    ).join('\n');

    const blob = new Blob([log], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-log-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}
