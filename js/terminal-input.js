// Keep a native input for touch keyboards, text selection, IMEs and screen readers.
function initializeTerminalInput(input, { history, candidates, print, clear, cancel }) {
    const field = input.parentElement;
    const cursor = field.querySelector(".terminal-cursor");
    const suggestion = field.querySelector(".terminal-suggestion");
    const measure = document.createElement("span");
    measure.className = "terminal-measure";
    measure.setAttribute("aria-hidden", "true");
    field.append(measure);

    let position = history.length;
    let draft = "";
    let composing = false;
    let lastTab;
    const matches = () => candidates(input.value).filter(line => line.startsWith(input.value));
    const atEnd = () => input.selectionStart === input.value.length;
    const redraw = () => {
        const offset = input.selectionStart;
        const active = document.activeElement === input && !composing &&
            !input.readOnly && offset === input.selectionEnd;
        field.classList.toggle("block-caret", active);
        measure.textContent = input.value.slice(0, offset);
        const x = measure.getBoundingClientRect().width - input.scrollLeft;
        const width = cursor.offsetWidth;
        cursor.style.left = Math.max(0, Math.min(x, input.clientWidth - width)) + "px";
        cursor.textContent = Array.from(input.value.slice(offset))[0] || "";
        suggestion.style.left = x + "px";
        suggestion.textContent = active && atEnd() && input.value
            ? matches()[0]?.slice(offset) || "" : "";
    };
    const setLine = line => {
        input.value = line;
        input.setSelectionRange(line.length, line.length);
        input.scrollLeft = input.scrollWidth;
        redraw();
    };
    const reset = () => {
        position = history.length;
        draft = "";
        lastTab = undefined;
        setLine("");
    };
    for (const name of ["focus", "blur", "input", "scroll", "selectionchange", "keyup", "click"]) {
        input.addEventListener(name, redraw);
    }
    input.addEventListener("compositionstart", () => { composing = true; redraw(); });
    input.addEventListener("compositionend", () => { composing = false; redraw(); });
    new ResizeObserver(redraw).observe(input);
    document.fonts.ready.then(redraw);
    input.addEventListener("keydown", event => {
        if (event.isComposing || input.readOnly || event.altKey || event.metaKey) return;
        const key = event.key;
        if (key !== "Tab") lastTab = undefined;
        if (event.ctrlKey) {
            const ctrl = key.toLowerCase();
            if (ctrl === "c" && input.selectionStart === input.selectionEnd && !window.getSelection().toString()) {
                cancel(input.value);
                reset();
            } else if (ctrl === "l") {
                clear();
            } else if (ctrl === "a" || ctrl === "e") {
                const offset = ctrl === "a" ? 0 : input.value.length;
                input.setSelectionRange(offset, offset);
                input.scrollLeft = offset ? input.scrollWidth : 0;
            } else if (ctrl === "u" || ctrl === "w") {
                const prefix = input.value.slice(0, input.selectionStart);
                const start = ctrl === "u" ? 0 : prefix.replace(/\S+\s*$/, "").length;
                input.setRangeText("", start, input.selectionEnd, "end");
            } else return;
        } else if (key === "ArrowUp" || key === "ArrowDown") {
            if (position === history.length) draft = input.value;
            position = Math.max(0, Math.min(history.length, position + (key === "ArrowUp" ? -1 : 1)));
            setLine(history[position] ?? draft);
        } else if (key === "ArrowRight" && !event.shiftKey && atEnd() && suggestion.textContent) {
            setLine(input.value + suggestion.textContent);
        } else if (key === "Tab" && !event.shiftKey && input.value && atEnd()) {
            // Leave empty prompts, completed commands and Shift+Tab to browser navigation.
            const options = matches();
            if (!options.length || (options.length === 1 && options[0] === input.value)) return;
            let prefix = options[0];
            while (!options.every(line => line.startsWith(prefix))) prefix = prefix.slice(0, -1);
            if (prefix !== input.value) setLine(prefix);
            else if (lastTab === input.value) {
                print(options.join("   "));
                lastTab = undefined;
                return event.preventDefault();
            }
            lastTab = input.value;
        } else return;
        event.preventDefault();
        redraw();
    });
    return { reset, redraw };
}
