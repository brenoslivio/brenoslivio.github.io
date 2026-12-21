// Home and Road share the command cadence and print complete rows of output.
function createTerminalIntro(signal) {
    let timer;
    const animations = [];
    signal.addEventListener("abort", () => {
        clearTimeout(timer);
        for (const animation of animations) animation.cancel();
    }, { once: true });

    function type(element, command, done) {
        element.textContent = "";
        element.classList.add("terminal-command-typing");
        let typed = 0;
        function nextKey() {
            element.textContent += command[typed++];
            if (typed < command.length) {
                timer = setTimeout(nextKey, 350 + Math.random() * 150);
            } else {
                element.classList.remove("terminal-command-typing");
                timer = setTimeout(done, 120);
            }
        }
        timer = setTimeout(nextKey, 350);
    }

    // Clip the laid-out text instead of splitting it into spans. This keeps
    // links, wrapping and the screen reader's reading order intact.
    function print(parts, done, delay = 0) {
        for (const { element, steps = 1, interval = 35 } of parts) {
            const rows = steps === "lines"
                ? Math.max(1, Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)))
                : steps;
            const duration = rows * interval;
            const animation = element.animate(
                [{ clipPath: "inset(0 0 100%)" }, { clipPath: "inset(0)" }],
                { delay, duration, easing: `steps(${rows}, end)`, fill: "backwards" }
            );
            animations.push(animation);
            delay += duration;
        }
        animations.at(-1).onfinish = () => {
            if (!signal.aborted) done();
        };
    }

    return { type, print };
}
