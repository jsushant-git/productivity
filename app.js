const TASKS = [
    "Did you sleep 6 hours atleast?",
    "Did you exercise?",
    "Did you make a project?",
    "Did you eat home cooked all day?",
    "Did you study today?",
    "Is your screen time below 3 hours?",
    "Did you read 30 pages today?",
    "Took 3 trades?"
];

const TOTAL_DAYS = 90;
const PASS_THRESHOLD = 6;

let state = {
    startDate: null,
    history: [], // Array of daily scores: { dayNumber: int, date: YYYY-MM-DD, score: int }
    currentDateStr: null,
    currentToggles: new Array(TASKS.length).fill(false)
};

// --- Utilities ---
function getLocalYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getDaysDifference(date1Str, date2Str) {
    const d1 = new Date(date1Str);
    const d2 = new Date(date2Str);
    const diffTime = d2.getTime() - d1.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

// --- Initialization ---
function init() {
    loadState();
    checkMidnightRefresh();
    renderTasks();
    updateProgressRing();
    renderTracker();
    updateDayCounter();
}

function loadState() {
    const saved = localStorage.getItem('project90_state');
    if (saved) {
        state = JSON.parse(saved);
        if (!state.currentToggles || state.currentToggles.length !== TASKS.length) {
            state.currentToggles = new Array(TASKS.length).fill(false);
        }
    } else {
        const todayStr = getLocalYYYYMMDD(new Date());
        state = {
            startDate: todayStr,
            history: [],
            currentDateStr: todayStr,
            currentToggles: new Array(TASKS.length).fill(false)
        };
        saveState();
    }
}

function saveState() {
    localStorage.setItem('project90_state', JSON.stringify(state));
}

function checkMidnightRefresh() {
    const todayStr = getLocalYYYYMMDD(new Date());
    
    // If the local date string is different, a new day has officially started
    if (state.currentDateStr !== todayStr) {
        const daysDiff = getDaysDifference(state.currentDateStr, todayStr);
        
        const score = state.currentToggles.filter(Boolean).length;
        const lastRecordedDayNumber = getDaysDifference(state.startDate, state.currentDateStr) + 1;
        
        if (lastRecordedDayNumber > 0 && lastRecordedDayNumber <= TOTAL_DAYS) {
            const existingIndex = state.history.findIndex(h => h.date === state.currentDateStr);
            if (existingIndex >= 0) {
                state.history[existingIndex].score = score;
            } else {
                state.history.push({
                    dayNumber: lastRecordedDayNumber,
                    date: state.currentDateStr,
                    score: score
                });
            }
        }

        // Handle missed days where app was not opened
        for (let i = 1; i < daysDiff; i++) {
            const skippedDate = new Date(state.currentDateStr);
            skippedDate.setDate(skippedDate.getDate() + i);
            const skippedStr = getLocalYYYYMMDD(skippedDate);
            const skippedDayNumber = getDaysDifference(state.startDate, skippedStr) + 1;
            
            if (skippedDayNumber > 0 && skippedDayNumber <= TOTAL_DAYS) {
                state.history.push({
                    dayNumber: skippedDayNumber,
                    date: skippedStr,
                    score: 0
                });
            }
        }

        // Reset toggles for the new day
        state.currentDateStr = todayStr;
        state.currentToggles = new Array(TASKS.length).fill(false);
        saveState();
    }
}

// --- Rendering UI ---
function renderTasks() {
    const container = document.getElementById('tasks-container');
    container.innerHTML = '';

    TASKS.forEach((task, index) => {
        const isChecked = state.currentToggles[index];
        
        const taskCard = document.createElement('div');
        taskCard.className = `task-card ${isChecked ? 'active' : ''}`;
        
        taskCard.innerHTML = `
            <div class="task-info">
                <p>${task}</p>
            </div>
            <label class="switch">
                <input type="checkbox" data-index="${index}" ${isChecked ? 'checked' : ''}>
                <span class="slider"></span>
            </label>
        `;

        const checkbox = taskCard.querySelector('input');
        checkbox.addEventListener('change', (e) => {
            handleToggle(index, e.target.checked);
        });

        container.appendChild(taskCard);
    });
}

function handleToggle(index, checked) {
    state.currentToggles[index] = checked;
    saveState();
    
    // Animate UI updates locally 
    const cards = document.querySelectorAll('.task-card');
    if (checked) {
        cards[index].classList.add('active');
    } else {
        cards[index].classList.remove('active');
    }
    
    updateProgressRing();
    renderTracker();
}

function updateProgressRing() {
    const score = state.currentToggles.filter(Boolean).length;
    document.getElementById('score').innerText = score;
    
    const circle = document.querySelector('.progress-ring__circle');
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    
    const maxScore = TASKS.length;
    const percent = score / maxScore;
    const offset = circumference - (percent * circumference);
    
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = offset;

    // Turn ring green when hit threshold of 6
    if (score >= PASS_THRESHOLD) {
        circle.style.stroke = 'var(--accent-color)';
    } else {
        circle.style.stroke = '#3b82f6';
    }
}

function updateDayCounter() {
    const todayStr = getLocalYYYYMMDD(new Date());
    let currentDayNum = getDaysDifference(state.startDate, todayStr) + 1;
    if (currentDayNum > TOTAL_DAYS) currentDayNum = TOTAL_DAYS;
    document.getElementById('current-day').innerText = currentDayNum;
}

function renderTracker() {
    const grid = document.getElementById('tracker-grid');
    grid.innerHTML = '';
    
    const todayStr = getLocalYYYYMMDD(new Date());
    const currentDayNum = getDaysDifference(state.startDate, todayStr) + 1;
    const currentScore = state.currentToggles.filter(Boolean).length;

    for (let i = 1; i <= TOTAL_DAYS; i++) {
        const square = document.createElement('div');
        square.className = 'day-square';
        square.innerText = i;

        if (i < currentDayNum) {
            // Evaluated past days
            const pastData = state.history.find(h => h.dayNumber === i);
            if (pastData) {
                if (pastData.score >= PASS_THRESHOLD) {
                    square.classList.add('success');
                } else {
                    square.classList.add('fail');
                }
            } else {
                square.classList.add('fail');
            }
        } else if (i === currentDayNum) {
            // Evaluating current day
            square.classList.add('today');
            if (currentScore >= PASS_THRESHOLD) {
                square.classList.add('success');
            } else {
                square.classList.add('fail');
            }
        }
        
        grid.appendChild(square);
    }
}

// Start
document.addEventListener('DOMContentLoaded', init);
