/**
 * Baseball Game State Manager
 * Handles all game logic, scoring, and state management
 */

class GameState {
    constructor() {
        this.initializeGame();
    }

    initializeGame() {
        // Team Information
        this.teams = {
            away: {
                name: 'Away',
                players: [],
                currentBatterIndex: 0,
                runs: 0,
                hits: 0,
                errors: 0,
                inningRuns: Array(9).fill(null)
            },
            home: {
                name: 'Home',
                players: [],
                currentBatterIndex: 0,
                runs: 0,
                hits: 0,
                errors: 0,
                inningRuns: Array(9).fill(null)
            }
        };

        // Game State
        this.inning = 1;
        this.isTopInning = true; // true = away batting (top), false = home batting (bottom)
        this.outs = 0;
        this.balls = 0;
        this.strikes = 0;

        // Runners on base (null = no runner, or player object)
        this.runners = {
            first: null,
            second: null,
            third: null
        };

        // Play log
        this.playLog = [];
        this.actionHistory = []; // For undo functionality

        // Statistics
        this.stats = {
            totalPitches: 0,
            balls: 0,
            strikes: 0,
            fouls: 0,
            inPlay: 0,
            totalAtBats: 0,
            totalHits: 0,
            totalStrikeouts: 0,
            totalWalks: 0,
            totalErrors: 0
        };

        // Game status
        this.gameStarted = false;
        this.gameEnded = false;
    }

    // Get current batting team
    getBattingTeam() {
        return this.isTopInning ? this.teams.away : this.teams.home;
    }

    // Get current fielding team
    getFieldingTeam() {
        return this.isTopInning ? this.teams.home : this.teams.away;
    }

    // Get current batter
    getCurrentBatter() {
        const team = this.getBattingTeam();
        if (team.players.length === 0) return null;
        return team.players[team.currentBatterIndex];
    }

    // Get current pitcher
    getCurrentPitcher() {
        const team = this.getFieldingTeam();
        const pitcher = team.players.find(p => p.position === 'P');
        return pitcher || (team.players.length > 0 ? team.players[0] : null);
    }

    // Update team name
    updateTeamName(teamKey, name) {
        this.teams[teamKey].name = name;
        updateUI();
    }

    // Add player to team
    addPlayer(teamKey, player) {
        const team = this.teams[teamKey];
        player.id = Date.now() + Math.random();
        player.stats = {
            atBats: 0,
            runs: 0,
            hits: 0,
            rbi: 0,
            walks: 0,
            strikeouts: 0,
            singles: 0,
            doubles: 0,
            triples: 0,
            homeRuns: 0
        };

        // Pitching stats (for pitchers)
        if (player.position === 'P') {
            player.pitchingStats = {
                inningsPitched: 0,
                hits: 0,
                runs: 0,
                earnedRuns: 0,
                walks: 0,
                strikeouts: 0,
                pitches: 0
            };
        }

        team.players.push(player);
        updateUI();
        return player;
    }

    // Remove player from team
    removePlayer(teamKey, playerId) {
        const team = this.teams[teamKey];
        const index = team.players.findIndex(p => p.id === playerId);
        if (index > -1) {
            team.players.splice(index, 1);
            // Adjust current batter index if needed
            if (team.currentBatterIndex >= team.players.length) {
                team.currentBatterIndex = 0;
            }
            updateUI();
        }
    }

    // Update player info
    updatePlayer(teamKey, playerId, field, value) {
        const team = this.teams[teamKey];
        const player = team.players.find(p => p.id === playerId);
        if (player) {
            player[field] = value;
            updateUI();
        }
    }

    // Record a pitch
    recordPitch(type) {
        this.saveStateForUndo();
        this.stats.totalPitches++;

        const pitcher = this.getCurrentPitcher();
        if (pitcher && pitcher.pitchingStats) {
            pitcher.pitchingStats.pitches++;
        }

        switch (type) {
            case 'ball':
                this.balls++;
                this.stats.balls++;
                if (this.balls >= 4) {
                    this.recordPlay('walk');
                    return;
                }
                break;
            case 'strike':
            case 'swinging':
                this.strikes++;
                this.stats.strikes++;
                if (this.strikes >= 3) {
                    this.recordOut('strikeout');
                    return;
                }
                break;
            case 'foul':
                this.stats.fouls++;
                if (this.strikes < 2) {
                    this.strikes++;
                    this.stats.strikes++;
                }
                break;
        }

        this.addPlayLogEntry(`Pitch: ${type}`, 'pitch');
        updateUI();
    }

    // Record a hit
    recordHit(type) {
        this.saveStateForUndo();
        const batter = this.getCurrentBatter();
        const battingTeam = this.getBattingTeam();

        if (!batter) {
            alert('Please add players to the lineup first.');
            return;
        }

        this.stats.inPlay++;
        this.stats.totalAtBats++;
        this.stats.totalHits++;
        battingTeam.hits++;
        batter.stats.atBats++;
        batter.stats.hits++;

        let runsScored = 0;
        let description = '';

        switch (type) {
            case 'single':
                batter.stats.singles++;
                runsScored = this.advanceRunnersOnHit(1);
                this.runners.first = batter;
                description = `${batter.name} singles`;
                break;
            case 'double':
                batter.stats.doubles++;
                runsScored = this.advanceRunnersOnHit(2);
                this.runners.second = batter;
                description = `${batter.name} doubles`;
                break;
            case 'triple':
                batter.stats.triples++;
                runsScored = this.advanceRunnersOnHit(3);
                this.runners.third = batter;
                description = `${batter.name} triples`;
                break;
            case 'homerun':
                batter.stats.homeRuns++;
                runsScored = this.advanceRunnersOnHit(4);
                runsScored++; // Batter scores too
                description = `${batter.name} homers`;
                break;
        }

        if (runsScored > 0) {
            this.scoreRuns(runsScored, batter);
            description += ` (${runsScored} RBI)`;
        }

        this.addPlayLogEntry(description, 'hit');
        this.resetCount();
        this.advanceBatter();
        updateUI();
    }

    // Advance runners based on hit type (returns runs scored)
    advanceRunnersOnHit(bases) {
        let runsScored = 0;

        if (bases >= 4) {
            // Home run - all runners score
            if (this.runners.third) runsScored++;
            if (this.runners.second) runsScored++;
            if (this.runners.first) runsScored++;
            this.runners = { first: null, second: null, third: null };
            return runsScored;
        }

        // For singles, doubles, triples
        const newRunners = { first: null, second: null, third: null };

        if (this.runners.third) {
            runsScored++;
        }

        if (this.runners.second) {
            if (bases >= 2) {
                runsScored++;
            } else {
                newRunners.third = this.runners.second;
            }
        }

        if (this.runners.first) {
            if (bases >= 3) {
                runsScored++;
            } else if (bases === 2) {
                newRunners.third = this.runners.first;
            } else {
                newRunners.second = this.runners.first;
            }
        }

        this.runners = newRunners;
        return runsScored;
    }

    // Record an out
    recordOut(type, additionalOuts = 0) {
        this.saveStateForUndo();
        const batter = this.getCurrentBatter();
        const battingTeam = this.getBattingTeam();
        const pitcher = this.getCurrentPitcher();

        if (!batter) {
            alert('Please add players to the lineup first.');
            return;
        }

        let outsToAdd = 1;
        let description = '';

        switch (type) {
            case 'strikeout':
                this.stats.totalStrikeouts++;
                batter.stats.strikeouts++;
                batter.stats.atBats++;
                if (pitcher && pitcher.pitchingStats) {
                    pitcher.pitchingStats.strikeouts++;
                }
                description = `${batter.name} strikes out`;
                break;
            case 'groundout':
                batter.stats.atBats++;
                description = `${batter.name} grounds out`;
                break;
            case 'flyout':
                batter.stats.atBats++;
                description = `${batter.name} flies out`;
                break;
            case 'lineout':
                batter.stats.atBats++;
                description = `${batter.name} lines out`;
                break;
            case 'popout':
                batter.stats.atBats++;
                description = `${batter.name} pops out`;
                break;
            case 'doubleplay':
                outsToAdd = 2;
                batter.stats.atBats++;
                // Remove lead runner
                if (this.runners.first) {
                    this.runners.first = null;
                } else if (this.runners.second) {
                    this.runners.second = null;
                } else if (this.runners.third) {
                    this.runners.third = null;
                }
                description = `${batter.name} grounds into double play`;
                break;
            case 'tripleplay':
                outsToAdd = 3;
                batter.stats.atBats++;
                this.runners = { first: null, second: null, third: null };
                description = `${batter.name} hits into triple play`;
                break;
        }

        this.stats.totalAtBats++;
        this.stats.inPlay++;
        this.outs += outsToAdd;

        // Update pitcher stats
        if (pitcher && pitcher.pitchingStats) {
            pitcher.pitchingStats.inningsPitched += outsToAdd / 3;
        }

        this.addPlayLogEntry(description, 'out');
        this.resetCount();

        if (this.outs >= 3) {
            this.endHalfInning();
        } else {
            this.advanceBatter();
        }

        updateUI();
    }

    // Record other plays
    recordPlay(type) {
        this.saveStateForUndo();
        const batter = this.getCurrentBatter();
        const battingTeam = this.getBattingTeam();
        const pitcher = this.getCurrentPitcher();

        if (!batter && ['walk', 'hbp', 'error', 'fc', 'sac'].includes(type)) {
            alert('Please add players to the lineup first.');
            return;
        }

        let description = '';

        switch (type) {
            case 'walk':
                this.stats.totalWalks++;
                batter.stats.walks++;
                if (pitcher && pitcher.pitchingStats) {
                    pitcher.pitchingStats.walks++;
                }
                // Advance runners if forced
                let runsScoredWalk = this.advanceRunnersForWalk();
                this.runners.first = batter;
                description = `${batter.name} walks`;
                if (runsScoredWalk > 0) {
                    this.scoreRuns(runsScoredWalk, batter);
                    description += ` (${runsScoredWalk} RBI)`;
                }
                this.resetCount();
                this.advanceBatter();
                break;

            case 'hbp':
                batter.stats.walks++; // HBP counts similar to walk
                let runsScoredHBP = this.advanceRunnersForWalk();
                this.runners.first = batter;
                description = `${batter.name} hit by pitch`;
                if (runsScoredHBP > 0) {
                    this.scoreRuns(runsScoredHBP, batter);
                    description += ` (${runsScoredHBP} RBI)`;
                }
                this.resetCount();
                this.advanceBatter();
                break;

            case 'error':
                this.stats.totalErrors++;
                const fieldingTeam = this.getFieldingTeam();
                fieldingTeam.errors++;
                description = `Error on the play`;
                // Runner advances, batter reaches
                this.advanceRunnersOnHit(1);
                this.runners.first = batter;
                this.resetCount();
                this.advanceBatter();
                break;

            case 'fc':
                batter.stats.atBats++;
                description = `${batter.name} reaches on fielder's choice`;
                // Usually an out is recorded on another runner
                if (this.runners.first) {
                    this.runners.first = null;
                    this.outs++;
                }
                this.runners.first = batter;
                this.resetCount();
                if (this.outs >= 3) {
                    this.endHalfInning();
                } else {
                    this.advanceBatter();
                }
                break;

            case 'sac':
                description = `${batter.name} sacrifice`;
                this.outs++;
                // Advance runners
                if (this.runners.third) {
                    this.scoreRuns(1, batter);
                    this.runners.third = null;
                    description += ' (1 RBI)';
                }
                if (this.runners.second) {
                    this.runners.third = this.runners.second;
                    this.runners.second = null;
                }
                if (this.runners.first) {
                    this.runners.second = this.runners.first;
                    this.runners.first = null;
                }
                this.resetCount();
                if (this.outs >= 3) {
                    this.endHalfInning();
                } else {
                    this.advanceBatter();
                }
                break;

            case 'sb':
                description = 'Stolen base';
                // Move the lead runner up one base
                if (this.runners.second && !this.runners.third) {
                    this.runners.third = this.runners.second;
                    this.runners.second = null;
                    description = `${this.runners.third.name} steals third`;
                } else if (this.runners.first && !this.runners.second) {
                    this.runners.second = this.runners.first;
                    this.runners.first = null;
                    description = `${this.runners.second.name} steals second`;
                }
                break;

            case 'cs':
                description = 'Caught stealing';
                this.outs++;
                // Remove the runner who was caught
                if (this.runners.first) {
                    description = `${this.runners.first.name} caught stealing`;
                    this.runners.first = null;
                } else if (this.runners.second) {
                    description = `${this.runners.second.name} caught stealing`;
                    this.runners.second = null;
                }
                if (this.outs >= 3) {
                    this.endHalfInning();
                }
                break;

            case 'wp':
                description = 'Wild pitch';
                this.advanceAllRunners();
                break;

            case 'pb':
                description = 'Passed ball';
                this.advanceAllRunners();
                break;

            case 'balk':
                description = 'Balk';
                this.advanceAllRunners();
                break;
        }

        this.addPlayLogEntry(description, type);
        updateUI();
    }

    // Advance runners for walk/HBP (forced advances)
    advanceRunnersForWalk() {
        let runsScored = 0;

        if (this.runners.first && this.runners.second && this.runners.third) {
            runsScored = 1;
            this.runners.third = this.runners.second;
            this.runners.second = this.runners.first;
        } else if (this.runners.first && this.runners.second) {
            this.runners.third = this.runners.second;
            this.runners.second = this.runners.first;
        } else if (this.runners.first) {
            this.runners.second = this.runners.first;
        }

        return runsScored;
    }

    // Advance all runners one base (wild pitch, passed ball, balk)
    advanceAllRunners() {
        let runsScored = 0;

        if (this.runners.third) {
            runsScored++;
            this.runners.third.stats.runs++;
        }

        this.runners.third = this.runners.second;
        this.runners.second = this.runners.first;
        this.runners.first = null;

        if (runsScored > 0) {
            const battingTeam = this.getBattingTeam();
            battingTeam.runs += runsScored;
            const inningIndex = this.inning - 1;
            if (battingTeam.inningRuns[inningIndex] === null) {
                battingTeam.inningRuns[inningIndex] = 0;
            }
            battingTeam.inningRuns[inningIndex] += runsScored;
        }

        return runsScored;
    }

    // Score runs
    scoreRuns(runs, rbiPlayer = null) {
        const battingTeam = this.getBattingTeam();
        battingTeam.runs += runs;

        const inningIndex = this.inning - 1;
        if (battingTeam.inningRuns[inningIndex] === null) {
            battingTeam.inningRuns[inningIndex] = 0;
        }
        battingTeam.inningRuns[inningIndex] += runs;

        if (rbiPlayer) {
            rbiPlayer.stats.rbi += runs;
        }
    }

    // Manual score run (from UI button)
    scoreRun() {
        this.saveStateForUndo();

        if (this.runners.third) {
            this.runners.third.stats.runs++;
            this.scoreRuns(1);
            this.runners.third = null;
            this.addPlayLogEntry('Run scored', 'score');
            updateUI();
        } else {
            alert('No runner on third base to score.');
        }
    }

    // Manual advance runners (from UI button)
    advanceRunners() {
        this.saveStateForUndo();

        let runsScored = this.advanceAllRunners();
        if (runsScored > 0) {
            this.addPlayLogEntry(`${runsScored} run(s) scored on advance`, 'score');
        } else {
            this.addPlayLogEntry('Runners advance', 'advance');
        }
        updateUI();
    }

    // Toggle runner on base
    toggleRunner(base) {
        this.saveStateForUndo();

        if (this.runners[base]) {
            this.runners[base] = null;
        } else {
            // Create a placeholder runner
            this.runners[base] = { name: 'Runner', stats: { runs: 0 } };
        }
        updateUI();
    }

    // Reset count
    resetCount() {
        this.balls = 0;
        this.strikes = 0;
    }

    // Advance to next batter
    advanceBatter() {
        const team = this.getBattingTeam();
        if (team.players.length > 0) {
            team.currentBatterIndex = (team.currentBatterIndex + 1) % team.players.length;
        }
    }

    // End half inning
    endHalfInning() {
        this.outs = 0;
        this.resetCount();
        this.runners = { first: null, second: null, third: null };

        if (this.isTopInning) {
            // Go to bottom of inning
            this.isTopInning = false;

            // Initialize this inning's runs for home team if needed
            const inningIndex = this.inning - 1;
            if (this.teams.home.inningRuns[inningIndex] === null) {
                this.teams.home.inningRuns[inningIndex] = 0;
            }
        } else {
            // Go to next inning
            this.isTopInning = true;
            this.inning++;

            // Check for game end (9 innings)
            if (this.inning > 9) {
                // Check if home team is ahead - game over
                if (this.teams.home.runs > this.teams.away.runs) {
                    this.gameEnded = true;
                    this.addPlayLogEntry('Game Over!', 'end');
                }
                // Otherwise continue to extra innings
            }

            // Initialize next inning's runs
            if (this.inning <= 9) {
                const inningIndex = this.inning - 1;
                this.teams.away.inningRuns[inningIndex] = 0;
            }
        }

        this.addPlayLogEntry(`End of ${this.isTopInning ? 'bottom' : 'top'} ${this.isTopInning ? this.inning - 1 : this.inning}`, 'inning');
    }

    // Add entry to play log
    addPlayLogEntry(description, type) {
        const entry = {
            time: new Date().toLocaleTimeString(),
            inning: this.inning,
            half: this.isTopInning ? 'Top' : 'Bottom',
            description: description,
            type: type,
            score: {
                away: this.teams.away.runs,
                home: this.teams.home.runs
            }
        };
        this.playLog.unshift(entry);
    }

    // Save state for undo
    saveStateForUndo() {
        const state = {
            teams: JSON.parse(JSON.stringify(this.teams)),
            inning: this.inning,
            isTopInning: this.isTopInning,
            outs: this.outs,
            balls: this.balls,
            strikes: this.strikes,
            runners: JSON.parse(JSON.stringify(this.runners)),
            stats: JSON.parse(JSON.stringify(this.stats)),
            playLogLength: this.playLog.length
        };
        this.actionHistory.push(state);

        // Keep only last 50 actions
        if (this.actionHistory.length > 50) {
            this.actionHistory.shift();
        }
    }

    // Undo last action
    undoLastAction() {
        if (this.actionHistory.length === 0) {
            alert('No actions to undo.');
            return;
        }

        const previousState = this.actionHistory.pop();

        this.teams = previousState.teams;
        this.inning = previousState.inning;
        this.isTopInning = previousState.isTopInning;
        this.outs = previousState.outs;
        this.balls = previousState.balls;
        this.strikes = previousState.strikes;
        this.runners = previousState.runners;
        this.stats = previousState.stats;

        // Remove play log entries added since this state
        while (this.playLog.length > previousState.playLogLength) {
            this.playLog.shift();
        }

        this.addPlayLogEntry('Action undone', 'undo');
        updateUI();
    }

    // Start new game
    newGame() {
        this.initializeGame();
        updateUI();
    }

    // Export game data
    exportGame() {
        return {
            teams: this.teams,
            inning: this.inning,
            isTopInning: this.isTopInning,
            outs: this.outs,
            balls: this.balls,
            strikes: this.strikes,
            runners: this.runners,
            playLog: this.playLog,
            stats: this.stats,
            gameEnded: this.gameEnded,
            savedAt: new Date().toISOString()
        };
    }

    // Import game data
    importGame(data) {
        this.teams = data.teams;
        this.inning = data.inning;
        this.isTopInning = data.isTopInning;
        this.outs = data.outs;
        this.balls = data.balls;
        this.strikes = data.strikes;
        this.runners = data.runners || { first: null, second: null, third: null };
        this.playLog = data.playLog || [];
        this.stats = data.stats;
        this.gameEnded = data.gameEnded || false;
        this.actionHistory = [];
        updateUI();
    }
}

// Create global game state instance
const gameState = new GameState();
