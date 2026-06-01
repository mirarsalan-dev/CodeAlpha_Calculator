const currentOperandTextElement = document.getElementById('current-operand');
const previousOperandTextElement = document.getElementById('previous-operand');
const memoryIndicatorElement = document.getElementById('memory-indicator');

const numberButtons = document.querySelectorAll('.number');
const operatorButtons = document.querySelectorAll('.operator');
const actionButtons = document.querySelectorAll('.action');
const memoryButtons = document.querySelectorAll('.memory');
const equalsButton = document.getElementById('equals');
const clearButton = document.getElementById('clear');

const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');

let currentOperand = '0';
let previousOperand = '';
let operation = undefined;
let shouldResetScreen = false;
let memoryValue = 0; // State for the memory functions

// --- Web Audio API Synthesizer (The "Thock" Sound) ---
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playClickSound() {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(600, audioCtx.currentTime); 
    oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);

    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime); 
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.05); 
}

const allButtons = document.querySelectorAll('.btn, .btn-small');
allButtons.forEach(button => {
    button.addEventListener('mousedown', playClickSound);
    button.addEventListener('touchstart', () => { playClickSound(); }, { passive: true }); 
});

// --- History Logic ---
function addToHistory(equation, result) {
    const historyItem = document.createElement('div');
    historyItem.classList.add('history-item');
    historyItem.innerHTML = `
        <div class="history-equation">${equation}</div>
        <div class="history-result">= ${result}</div>
    `;
    historyList.prepend(historyItem);
}

clearHistoryBtn.addEventListener('click', () => { historyList.innerHTML = ''; });

// --- Memory Logic ---
function updateMemoryIndicator() {
    memoryIndicatorElement.innerText = (memoryValue !== 0) ? 'M' : '';
}

memoryButtons.forEach(button => {
    button.addEventListener('click', () => {
        const action = button.getAttribute('data-memory');
        const current = parseFloat(currentOperand) || 0;
        
        if (action === 'mc') {
            memoryValue = 0;
        } else if (action === 'mr') {
            currentOperand = memoryValue.toString();
            shouldResetScreen = true; 
        } else if (action === 'm+') {
            memoryValue += current;
            shouldResetScreen = true;
        } else if (action === 'm-') {
            memoryValue -= current;
            shouldResetScreen = true;
        }
        updateMemoryIndicator();
        updateDisplay();
    });
});

// --- Calculator Logic ---
function appendNumber(number) {
    if (number === '.' && currentOperand.includes('.')) return;
    if (currentOperand === '0' && number !== '.') {
        currentOperand = number;
    } else if (shouldResetScreen) {
        currentOperand = number;
        shouldResetScreen = false;
    } else {
        currentOperand = currentOperand.toString() + number.toString();
    }
}

function handleAction(action) {
    let current = parseFloat(currentOperand);
    let equationStr = "";
    
    switch (action) {
        case 'square':
            equationStr = `${current}²`;
            current = Math.pow(current, 2);
            break;
        case 'sqrt':
            if (current < 0) {
                currentOperand = "Error"; 
                shouldResetScreen = true;
                return;
            }
            equationStr = `√${current}`;
            current = Math.sqrt(current);
            break;
        case 'sign':
            current = current * -1;
            return; 
        case 'percent':
            equationStr = `${current}%`;
            current = current / 100;
            break;
        default:
            return;
    }
    
    let result = Number.isInteger(current) ? current.toString() : parseFloat(current.toFixed(8)).toString();
    addToHistory(equationStr, result);
    currentOperand = result;
    shouldResetScreen = true;
}

function deleteNumber() {
    if (currentOperand === 'Error') {
        clear();
    } else if (currentOperand.toString().length === 1 || (currentOperand.toString().length === 2 && currentOperand.toString().startsWith('-'))) {
        currentOperand = '0';
    } else {
        currentOperand = currentOperand.toString().slice(0, -1);
    }
}

function chooseOperation(op) {
    if (currentOperand === '' || currentOperand === 'Error') return;
    if (previousOperand !== '') {
        calculate();
    }
    operation = op;
    previousOperand = currentOperand;
    currentOperand = '';
}

function calculate() {
    let computation;
    const prev = parseFloat(previousOperand);
    const current = parseFloat(currentOperand);
    if (isNaN(prev) || isNaN(current)) return;

    let opSymbol = operation;
    if(operation === '*') opSymbol = '×';
    if(operation === '/') opSymbol = '÷';

    switch (operation) {
        case '+': computation = prev + current; break;
        case '-': computation = prev - current; break;
        case '*': computation = prev * current; break;
        case '/': computation = prev / current; break;
        case '^': computation = Math.pow(prev, current); break; 
        default: return;
    }
    
    let result = Number.isInteger(computation) ? computation.toString() : parseFloat(computation.toFixed(8)).toString();
    
    let equationStr = `${prev} ${opSymbol} ${current}`;
    addToHistory(equationStr, result);

    currentOperand = result;
    operation = undefined;
    previousOperand = '';
    shouldResetScreen = true;
}

function clear() {
    currentOperand = '0';
    previousOperand = '';
    operation = undefined;
}

function updateDisplay() {
    currentOperandTextElement.innerText = currentOperand;
    if (operation != null) {
        let opSymbol = operation;
        if(operation === '*') opSymbol = '×';
        if(operation === '/') opSymbol = '÷';
        if(operation === '^') opSymbol = '^';
        previousOperandTextElement.innerText = `${previousOperand} ${opSymbol}`;
    } else {
        previousOperandTextElement.innerText = '';
    }
}

// --- Event Listeners ---
numberButtons.forEach(button => {
    button.addEventListener('click', () => {
        if(currentOperand === 'Error') clear();
        appendNumber(button.innerText);
        updateDisplay();
    });
});

operatorButtons.forEach(button => {
    button.addEventListener('click', () => {
        chooseOperation(button.getAttribute('data-operator'));
        updateDisplay();
    });
});

actionButtons.forEach(button => {
    button.addEventListener('click', () => {
        const action = button.getAttribute('data-action');
        if (action === 'del') {
            deleteNumber();
        } else {
            handleAction(action);
        }
        updateDisplay();
    });
});

equalsButton.addEventListener('click', () => { calculate(); updateDisplay(); });
clearButton.addEventListener('click', () => { clear(); updateDisplay(); });

// Keyboard support mapping
window.addEventListener('keydown', (e) => {
    const validKeys = ['0','1','2','3','4','5','6','7','8','9','.','=','Enter','Backspace','Escape','+','-','*','/','^','%'];
    if (validKeys.includes(e.key)) { playClickSound(); }

    if (e.key >= 0 && e.key <= 9 || e.key === '.') {
        appendNumber(e.key);
        updateDisplay();
    }
    if (e.key === '=' || e.key === 'Enter') {
        e.preventDefault(); 
        calculate();
        updateDisplay();
    }
    if (e.key === 'Backspace') {
        deleteNumber();
        updateDisplay();
    }
    if (e.key === 'Escape') {
        clear();
        updateDisplay();
    }
    if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/' || e.key === '^') {
        chooseOperation(e.key);
        updateDisplay();
    }
    if (e.key === '%') {
        handleAction('percent');
        updateDisplay();
    }
});