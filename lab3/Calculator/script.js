const valueEl = document.getElementById('value');
const expressionEl = document.getElementById('expression');
const keysEl = document.getElementById('keys');
const tapeEl = document.getElementById('tape');
const operatorKeys = document.querySelectorAll('[data-operator]');

const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const operations = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => a / b
};

let current = '0';
let previous = null;
let operator = null;
let startNew = false;

const round = (n) => Number(n.toPrecision(12));

function calculate(a, op, b) {
  return round(operations[op](a, b));
}

function clearAll() {
  current = '0';
  previous = null;
  operator = null;
  startNew = false;
}

function showError() {
  clearAll();
  current = 'Error';
}

function inputDigit(digit) {
  if (startNew) {
    current = digit;
    startNew = false;
  } else if (current === '0') {
    current = digit;
  } else if (current.length < 12) {
    current += digit;
  }
}

function inputDecimal() {
  if (startNew) {
    current = '0.';
    startNew = false;
  } else if (!current.includes('.')) {
    current += '.';
  }
}

function chooseOperator(op) {
  if (operator === null) {
    previous = Number(current);
  } else if (!startNew) {
    const result = calculate(previous, operator, Number(current));
    if (!Number.isFinite(result)) return showError();
    previous = result;
    current = String(result);
  }
  operator = op;
  startNew = true;
}

function evaluate() {
  if (operator === null) return;
  const right = Number(current);
  const result = calculate(previous, operator, right);
  if (!Number.isFinite(result)) return showError();
  addToTape(`${previous} ${symbols[operator]} ${right} = ${result}`);
  current = String(result);
  previous = null;
  operator = null;
  startNew = true;
}

function percent() {
  current = String(round(Number(current) / 100));
}

function toggleSign() {
  if (current === '0') return;
  current = current.startsWith('-') ? current.slice(1) : '-' + current;
}

function backspace() {
  if (startNew) return;
  current = current.slice(0, -1);
  if (current === '' || current === '-') current = '0';
}

function addToTape(text) {
  const li = document.createElement('li');
  li.textContent = text;
  tapeEl.prepend(li);
  if (tapeEl.children.length > 4) tapeEl.lastElementChild.remove();
}

function render() {
  valueEl.textContent = current;
  valueEl.dataset.size = current.length > 12 ? 'xs' : current.length > 8 ? 'sm' : 'lg';
  expressionEl.textContent = operator ? `${previous} ${symbols[operator]}` : '';
  operatorKeys.forEach((key) => {
    key.classList.toggle('is-active', startNew && key.dataset.operator === operator);
  });
}

const actions = {
  clear: clearAll,
  backspace: backspace,
  percent: percent,
  sign: toggleSign,
  decimal: inputDecimal,
  equals: evaluate
};

keysEl.addEventListener('click', (event) => {
  const key = event.target.closest('button');
  if (!key) return;
  if (current === 'Error') clearAll();

  if (key.dataset.digit) inputDigit(key.dataset.digit);
  else if (key.dataset.operator) chooseOperator(key.dataset.operator);
  else actions[key.dataset.action]();

  render();
});

const specialKeys = {
  Enter: 'equals',
  '=': 'equals',
  Backspace: 'backspace',
  Escape: 'clear',
  '.': 'decimal',
  '%': 'percent'
};

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const action = specialKeys[event.key];
  const button = [...keysEl.querySelectorAll('button')].find((b) =>
    b.dataset.digit === event.key ||
    b.dataset.operator === event.key ||
    (action && b.dataset.action === action)
  );
  if (!button) return;
  event.preventDefault();
  button.click();
});

render();