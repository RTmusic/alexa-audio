/**
 * Baseball Scorer - Main Application
 * Initialization and event handlers
 */

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
    initializeApp();
});

function initializeApp() {
    // Set up event listeners
    setupEventListeners();

    // Initial UI update
    updateUI();

    // Check for auto-saved game
    checkAutoSave();

    // Start auto-save interval
    startAutoSave();

    console.log('Baseball Scorer initialized');
}

function setupEventListeners() {
    // Header buttons
    document.getElementById('newGameBtn').addEventListener('click', () => {
        openModal('newGameModal');
    });

    document.getElementById('saveGameBtn').addEventListener('click', () => {
        openModal('saveGameModal');
    });

    document.getElementById('loadGameBtn').addEventListener('click', () => {
        showLoadGameModal();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Close modals when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.add('hidden');
            }
        });
    });

    // Handle Enter key in modal inputs
    document.getElementById('playerName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') savePlayer();
    });

    document.getElementById('saveGameName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveGame();
    });
}

function handleKeyboardShortcuts(e) {
    // Don't trigger shortcuts when typing in input fields
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
        return;
    }

    switch (e.key.toLowerCase()) {
        case 'b':
            // Ball
            if (!e.ctrlKey && !e.metaKey) {
                gameState.recordPitch('ball');
            }
            break;
        case 's':
            // Strike
            if (!e.ctrlKey && !e.metaKey) {
                gameState.recordPitch('strike');
            }
            break;
        case 'f':
            // Foul
            if (!e.ctrlKey && !e.metaKey) {
                gameState.recordPitch('foul');
            }
            break;
        case 'z':
            // Undo
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                gameState.undoLastAction();
            }
            break;
        case '1':
            // Single
            gameState.recordHit('single');
            break;
        case '2':
            // Double
            gameState.recordHit('double');
            break;
        case '3':
            // Triple
            gameState.recordHit('triple');
            break;
        case '4':
            // Home run
            gameState.recordHit('homerun');
            break;
        case 'k':
            // Strikeout
            gameState.recordOut('strikeout');
            break;
        case 'w':
            // Walk
            gameState.recordPlay('walk');
            break;
        case 'escape':
            // Close any open modal
            document.querySelectorAll('.modal').forEach(modal => {
                modal.classList.add('hidden');
            });
            break;
    }
}

// Auto-save functionality
function checkAutoSave() {
    const autoSave = localStorage.getItem('baseballAutoSave');
    if (autoSave) {
        const data = JSON.parse(autoSave);
        const savedTime = new Date(data.savedAt);
        const now = new Date();
        const hoursDiff = (now - savedTime) / (1000 * 60 * 60);

        // Only restore if less than 24 hours old
        if (hoursDiff < 24) {
            if (confirm('A previous game was found. Would you like to restore it?')) {
                gameState.importGame(data);
            }
        }
    }
}

function startAutoSave() {
    // Auto-save every 30 seconds
    setInterval(() => {
        const data = gameState.exportGame();
        localStorage.setItem('baseballAutoSave', JSON.stringify(data));
    }, 30000);
}

// Utility function to format innings pitched
function formatIP(outs) {
    const fullInnings = Math.floor(outs / 3);
    const partialOuts = outs % 3;
    return partialOuts === 0 ? `${fullInnings}.0` : `${fullInnings}.${partialOuts}`;
}

// Print scorecard
function printScorecard() {
    window.print();
}

// Export full game data as JSON
function exportGameJSON() {
    const data = gameState.exportGame();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baseball-game-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Import game from JSON file
function importGameJSON(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = JSON.parse(e.target.result);
            gameState.importGame(data);
            alert('Game imported successfully!');
        } catch (error) {
            alert('Error importing game: Invalid file format.');
        }
    };
    reader.readAsText(file);
}

// Create sample teams for quick start
function createSampleTeams() {
    // Away team
    gameState.updateTeamName('away', 'Visitors');
    const awayPositions = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'];
    awayPositions.forEach((pos, i) => {
        gameState.addPlayer('away', {
            name: `Player ${i + 1}`,
            number: `${i + 1}`,
            position: pos
        });
    });

    // Home team
    gameState.updateTeamName('home', 'Home Team');
    const homePositions = ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'];
    homePositions.forEach((pos, i) => {
        gameState.addPlayer('home', {
            name: `Player ${i + 10}`,
            number: `${i + 10}`,
            position: pos
        });
    });

    updateUI();
}

// Debug function to simulate a quick game
function simulateInning() {
    // Simulate some plays for testing
    gameState.recordPitch('strike');
    gameState.recordPitch('ball');
    gameState.recordPitch('strike');
    gameState.recordHit('single');
    gameState.recordPitch('ball');
    gameState.recordPitch('ball');
    gameState.recordHit('double');
    gameState.recordOut('flyout');
    gameState.recordOut('strikeout');
    gameState.recordOut('groundout');
}

// Console helpers for debugging
window.debug = {
    gameState: () => console.log(gameState),
    teams: () => console.log(gameState.teams),
    stats: () => console.log(gameState.stats),
    playLog: () => console.log(gameState.playLog),
    createSample: createSampleTeams,
    simulate: simulateInning
};

console.log('Baseball Scorer loaded. Use debug.createSample() to create sample teams, or debug.gameState() to inspect state.');
