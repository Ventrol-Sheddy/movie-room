// CONFIGURATION AND INITIAL SEED DATA
const ADMIN_PASSWORD = "AdminSecure2026"; // Change to your preferred password

const defaultLocationsData = {
    "Nairobi County Assembly": [
        { id: "c1", name: "Jane Doe", votes: 0 },
        { id: "c2", name: "John Smith", votes: 0 }
    ],
    "Mombasa Gubernatorial Seat": [
        { id: "c3", name: "Ali Hassan", votes: 0 },
        { id: "c4", name: "Fatuma Omar", votes: 0 },
        { id: "c5", name: "David Mwangi", votes: 0 }
    ],
    "Kisumu Senate Office": [
        { id: "c6", name: "Grace Ochieng", votes: 0 },
        { id: "c7", name: "Peter Anyang", votes: 0 }
    ]
};

// PERSISTENT STORAGE RETRIEVAL
let electionData = JSON.parse(localStorage.getItem('electionData')) || defaultLocationsData;
let registeredVoters = JSON.parse(localStorage.getItem('registeredVoters')) || {};
let currentVoter = JSON.parse(sessionStorage.getItem('currentVoter')) || null;

// ELEMENT REFERENCES
const authScreen = document.getElementById('authScreen');
const roleModal = document.getElementById('roleModal');
const voterScreen = document.getElementById('voterScreen');
const adminScreen = document.getElementById('adminScreen');
const signInForm = document.getElementById('signInForm');

// APP INITIALIZATION CHECK
window.onload = function() {
    if (currentVoter) {
        showPopupModal();
    } else {
        navigateToScreen(authScreen);
    }
};

// CORE NAVIGATION ROUTINE
function navigateToScreen(targetScreen) {
    [authScreen, voterScreen, adminScreen].forEach(s => s.classList.remove('active-screen'));
    roleModal.style.display = 'none';
    targetScreen.classList.add('active-screen');
}

function showPopupModal() {
    roleModal.style.display = 'flex';
}

// ACTION HANDLERS
signInForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('voterName').value.trim();
    const id = document.getElementById('voterId').value.trim();

    // Verify or create local tracking record for voter
    if (!registeredVoters[id]) {
        registeredVoters[id] = { name: name, history: {} };
        localStorage.setItem('registeredVoters', JSON.stringify(registeredVoters));
    }

    currentVoter = { id: id, name: registeredVoters[id].name };
    sessionStorage.setItem('currentVoter', JSON.stringify(currentVoter));
    
    signInForm.reset();
    showPopupModal();
});

document.getElementById('goToVoterBtn').addEventListener('click', function() {
    document.getElementById('welcomeVoterName').innerText = currentVoter.name;
    buildVoterBallotGrid();
    navigateToScreen(voterScreen);
});

document.getElementById('goToAdminBtn').addEventListener('click', function() {
    const enteredPassword = prompt("Access Denied. Please input Admin authorization security code:");
    if (enteredPassword === ADMIN_PASSWORD) {
        buildAdminControlGrid();
        navigateToScreen(adminScreen);
    } else if (enteredPassword !== null) {
        alert("Incorrect security password code entry.");
    }
});

// BALLOT MAKER LOGIC
function buildVoterBallotGrid() {
    const ballotArea = document.getElementById('ballotArea');
    ballotArea.innerHTML = '';
    
    const voterRecord = registeredVoters[currentVoter.id];

    for (const [location, candidates] of Object.entries(electionData)) {
        const block = document.createElement('div');
        block.className = 'location-block';
        
        const hasVotedInLocation = voterRecord.history[location] ? true : false;
        const votedCandidateId = voterRecord.history[location];

        block.innerHTML = `
            <h3>${location}</h3>
            <p class="text-muted">${hasVotedInLocation ? '✓ Selection finalized for this location.' : 'You can vote for exactly one candidate in this location.'}</p>
            <div class="candidate-grid"></div>
        `;

        const grid = block.querySelector('.candidate-grid');

        candidates.forEach(candidate => {
            const card = document.createElement('div');
            card.className = `candidate-card ${votedCandidateId === candidate.id ? 'voted-card' : ''}`;
            
            card.innerHTML = `
                <h4>${candidate.name}</h4>
                <button class="btn-success" 
                    ${hasVotedInLocation ? 'disabled' : ''}>
                    ${votedCandidateId === candidate.id ? 'Selected' : 'Cast Vote'}
                </button>
            `;

            if (!hasVotedInLocation) {
                card.querySelector('button').addEventListener('click', () => {
                    executeVote(location, candidate.id);
                });
            }
            grid.appendChild(card);
        });

        ballotArea.appendChild(block);
    }
}

// STATE RECORD UPDATING LOGIC
function executeVote(location, candidateId) {
    electionData[location].forEach(candidate => {
        if (candidate.id === candidateId) {
            candidate.votes += 1;
        }
    });

    registeredVoters[currentVoter.id].history[location] = candidateId;

    localStorage.setItem('electionData', JSON.stringify(electionData));
    localStorage.setItem('registeredVoters', JSON.stringify(registeredVoters));

    buildVoterBallotGrid();
}

// ADMIN RESULTS GENERATION LOGIC
function buildAdminControlGrid() {
    const adminArea = document.getElementById('adminResultsArea');
    adminArea.innerHTML = '';

    for (const [location, candidates] of Object.entries(electionData)) {
        const row = document.createElement('div');
        row.className = 'location-result-row';
        
        let highestVotes = -1;
        let winnerName = "No votes recorded yet";
        let isTie = false;
        let totalLocationVotes = 0;

        let candidateListHtml = '<ul>';
        candidates.forEach(c => {
            totalLocationVotes += c.votes;
            candidateListHtml += `<li><strong>${c.name}:</strong> ${c.votes} vote(s)</li>`;
            
            if (c.votes > highestVotes) {
                highestVotes = c.votes;
                winnerName = c.name;
                isTie = false;
            } else if (c.votes === highestVotes && c.votes > 0) {
                isTie = true;
            }
        });
        candidateListHtml += '</ul>';

        if (totalLocationVotes === 0) {
            winnerName = "No votes cast";
        } else if (isTie) {
            winnerName = "Tie Status (Draw)";
        }

        row.innerHTML = `
            <h4>${location}</h4>
            ${candidateListHtml}
            <div class="winner-badge">Current Winner: ${winnerName}</div>
        `;
        adminArea.appendChild(row);
    }
}

// SYSTEM ACCOUNT LOGOUT CONTROL
function logout() {
    sessionStorage.removeItem('currentVoter');
    currentVoter = null;
    navigateToScreen(authScreen);
}

// SYSTEM FACTORY CLEAN RESET
function resetSystemData() {
    if (confirm("Warning: This removes all ballot histories and returns all vote metrics to zero. Proceed?")) {
        localStorage.removeItem('electionData');
        localStorage.removeItem('registeredVoters');
        electionData = defaultLocationsData;
        registeredVoters = {};
        alert("System data successfully cleared.");
        logout();
    }
}