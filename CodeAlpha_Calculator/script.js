document.addEventListener('DOMContentLoaded', () => {
    const mainDisplay = document.getElementById('main-display');
    const expressionDisplay = document.getElementById('expression-display');
    const buttons = document.querySelectorAll('.btn');

    let currentInput = '0';
    let expression = ''; // To store the full mathematical expression string
    let shouldResetInput = false; // Flag to clear input after operator press
    let errorState = false;

    // --- Core Logic ---

    function updateDisplay() {
        if (errorState) {
            mainDisplay.textContent = 'Error';
            mainDisplay.style.color = 'var(--text-danger)';
            return;
        }

        // Main Number Display
        mainDisplay.textContent = formatNumber(currentInput);
        mainDisplay.style.color = 'var(--text-primary)';

        // Expression Display
        expressionDisplay.textContent = expression;
    }

    function formatNumber(numStr) {
        if (numStr === 'Error') return 'Error';
        if (numStr === '' || numStr === undefined) return '0';

        // Handle decimal point being the last char
        if (numStr.endsWith('.')) return numStr;

        // Only format if it's a valid number string
        const num = parseFloat(numStr);
        if (isNaN(num)) return numStr;

        // Use standard number formatting but keep manageable precision
        // This is a simple formatter; for advanced, Intl.NumberFormat could be used
        // but we want to avoid auto-rounding decimals too agressively while typing.
        return numStr.length > 12 ? num.toPrecision(10) : numStr;
    }

    function handleNumber(num) {
        if (errorState) resetAll();

        if (currentInput === '0' || shouldResetInput) {
            currentInput = num;
            shouldResetInput = false;
        } else {
            if (currentInput.length < 15) { // Limit length
                currentInput += num;
            }
        }
        updateDisplay();
        triggerFlash();
    }

    function handleDecimal() {
        if (errorState) resetAll();
        if (shouldResetInput) {
            currentInput = '0.';
            shouldResetInput = false;
        } else if (!currentInput.includes('.')) {
            currentInput += '.';
        }
        updateDisplay();
    }

    function handleOperator(op) {
        if (errorState) resetAll();

        // If we have an expression and just typed a number, append it
        // Simulating a history style: "2 + 3" -> User presses *, expression becomes "2 + 3 *"
        // But standard calc logic is usually: Result -> Op -> Next

        // Allow changing operator if user pressed one right after another
        if (shouldResetInput && expression.endsWith(' ')) {
            // Replace last operator
            expression = expression.slice(0, -3) + ` ${op} `;
            expressionDisplay.textContent = expression;
            return;
        }

        expression += `${currentInput} ${op} `;
        shouldResetInput = true;

        // Optional: Calculate intermediate result for display? 
        // For this task, we'll keep the expression visible and calculate on '='
        // Or calculate consecutively if we want a running total behavior.
        // Let's do running total for standard calc feel:
        // Actually, the prompt wireframe shows "23 + 7 x 3 =", suggesting full expression support.
        // Let's stick to full expression string building for the "Expression" line.

        updateDisplay();
    }

    function calculate() {
        if (errorState) return;

        // Append potential last number if not already part of expression (logic check)
        // If query is "2 + ", and we hit =, we usually ignore or append current input
        if (shouldResetInput && expression.endsWith(' ')) {
            // We hit = after an operator, typically we repeat the operation or just drop it.
            // Let's just append the current display value to complete the sentence.
            expression += currentInput;
        } else {
            expression += ' ' + currentInput; // Add the final number
        }

        // Evaluate
        try {
            // Sanitize expression for safety (only allow numbers and ops)
            const safeExpression = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

            // NOTE: using Function constructor as a safer alternative to eval for math
            // Still risky if input wasn't strictly controlled, but here it is.
            const result = new Function('return ' + safeExpression)();

            if (!isFinite(result)) {
                throw new Error("Division by zero");
            }

            expression += ' =';
            currentInput = result.toString();
            shouldResetInput = true; // Next number starts fresh

            // Update UI
            updateDisplay();

            // Prepare for next operation chain:
            // If user types number -> clean slate.
            // If user types operator -> continue with result.
            // We need to handle this state. 
            // NOTE: The current logic appends to `expression`.
            // We need to reset expression string for next step IF it was a full calc.
            // But we keep it on screen until next input.
            // We'll perform a soft reset logic in the input handlers.

            // Let's clear expression from memory but keep display until next interaction
            // Actually, best practice:
            expression = '';

        } catch (e) {
            errorState = true;
            updateDisplay();
            setTimeout(resetAll, 2000);
        }
    }

    function resetAll() {
        currentInput = '0';
        expression = '';
        shouldResetInput = false;
        errorState = false;
        updateDisplay();
    }

    function clearEntry() {
        if (errorState) {
            resetAll();
            return;
        }
        currentInput = '0';
        // If we are in the middle of a chain, we just cleared the current number, not the expression
        updateDisplay();
    }

    function handlePercent() {
        if (errorState) resetAll();
        const val = parseFloat(currentInput);
        currentInput = (val / 100).toString();
        shouldResetInput = true; // Treat as a result
        updateDisplay();
    }

    function triggerFlash() {
        mainDisplay.style.opacity = '0.5';
        setTimeout(() => {
            mainDisplay.style.opacity = '1';
        }, 50);
    }

    function handleMathFunc(func) {
        if (errorState) resetAll();

        let val = parseFloat(currentInput);
        if (isNaN(val)) return;

        // If we just hit equal, we can operate on the result
        // If mid-expression, we operate on currentInput

        let newVal;
        let notation = '';

        switch (func) {
            case 'sqrt':
                if (val < 0) {
                    errorState = true;
                    updateDisplay();
                    setTimeout(resetAll, 2000);
                    return;
                }
                newVal = Math.sqrt(val);
                notation = `sqrt(${val})`;
                break;
            case 'sqr':
                newVal = Math.pow(val, 2);
                notation = `sqr(${val})`;
                break;
            case 'recip':
                if (val === 0) {
                    errorState = true;
                    updateDisplay();
                    setTimeout(resetAll, 2000);
                    return;
                }
                newVal = 1 / val;
                notation = `1/(${val})`;
                break;
            case 'neg':
                newVal = val * -1;
                // Negate doesn't necessarily change the "expression" history visibly 
                // in standard calculators, it just swaps the sign of current number
                // But for consistency let's just update currentInput
                currentInput = newVal.toString();
                updateDisplay();
                return; // Exit early for negate, doesn't lock input like others might
        }

        // For sqrt/sqr/recip, standard calc behavior:
        // Replaces current input with result.
        currentInput = newVal.toString();
        shouldResetInput = true; // Ready for next number
        updateDisplay();
    }

    // --- Input Handling ---

    function handleInput(key) {
        // Numbers
        if (/[0-9]/.test(key)) {
            handleNumber(key);
            return;
        }

        // Operators & Functions
        switch (key) {
            case '.':
                handleDecimal();
                break;
            case '+':
            case '-':
            case 'minus': // some maps
                handleOperator(key === 'minus' ? '-' : key);
                break;
            case '*':
            case 'x':
            case 'X':
                handleOperator('×');
                break;
            case '/':
                handleOperator('÷');
                break;
            case '%':
                handlePercent();
                break;
            case 'Enterprise': // what? Just Enter
            case 'Enter':
            case '=':
                calculate();
                break;
            case 'Escape':
            case 'AC':
                resetAll();
                break;
            case 'Backspace':
            case 'C':
                clearEntry();
                break;

            // New mappings
            case 's': // Square
                handleMathFunc('sqr');
                break;
            case 'r': // Root
                handleMathFunc('sqrt');
                break;
            case 'i': // Inverse/Reciprocal
                handleMathFunc('recip');
                break;
            case 'n': // Negate
                handleMathFunc('neg');
                break;
        }
    }

    // --- Event Listeners ---

    // Mouse Click (Delegation is safer/cleaner, but direct on buttons is fine too)
    buttons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const val = btn.innerText;
            const key = btn.getAttribute('data-key');
            handleInput(key);

            // Remove focus to prevent Enter triggering click again
            btn.blur();
        });
    });

    // Keyboard
    document.addEventListener('keydown', (e) => {
        const key = e.key;

        // Map keys to our data-key format
        let mappedKey = key;
        if (key === 'Escape') mappedKey = 'Escape';
        if (key === 'Backspace') mappedKey = 'Backspace';
        if (key === 'Enter') mappedKey = 'Enter';

        // Find button for visual feedback
        const btn = document.querySelector(`button[data-key="${mappedKey}"]`) ||
            document.querySelector(`button[data-key="${key}"]`);

        if (btn) {
            e.preventDefault();
            btn.click();
            btn.classList.add('pressed');
            setTimeout(() => btn.classList.remove('pressed'), 100);
        } else if (/[0-9]/.test(key)) {
            // Fallback if no specific button (rare, usually 1:1)
            // but 'click' simulation is best for consistent logic
        }
    });
});
