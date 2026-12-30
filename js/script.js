const portuguese = document.documentElement.lang === "pt-BR";
const terminalText = {
    unavailable: portuguese ? "Não foi possível acessar o NixOS. Use um navegador com suporte a WebAssembly JSPI."
        : "NixOS is unavailable. Use a browser with WebAssembly JSPI support."
};

const alternateProfile = {
    image: "/imgs/Tiao_square.jpg",
    alt: portuguese ? "Tião, o cachorro do Breno" : "Breno's dog, Tião",
    caption: portuguese ? "E esse é o Tião :)" : "And that's Tião :)"
};

function initializeProfileToggles(root = document) {
    root.querySelectorAll("[data-profile-toggle]").forEach((image) => {
        if (image.dataset.profileReady === "true") {
            return;
        }

        image.dataset.profileReady = "true";
        const caption = image.closest("figure")?.querySelector(".profile-caption");

        const defaultProfile = {
            image: image.src,
            alt: image.alt,
            caption: caption?.textContent
        };

        const toggleProfile = () => {
            if (image.dataset.switching === "true") {
                return;
            }

            image.dataset.switching = "true";
            const showingDefault = image.src === defaultProfile.image;
            const nextProfile = showingDefault ? alternateProfile : defaultProfile;
            const transitionTime = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 250;

            image.style.opacity = 0;

            window.setTimeout(() => {
                image.src = nextProfile.image;
                image.alt = nextProfile.alt;
                if (caption) {
                    caption.textContent = nextProfile.caption;
                }
                image.style.opacity = 1;
                image.dataset.switching = "false";
            }, transitionTime);
        };

        image.addEventListener("click", toggleProfile);
        image.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleProfile();
            }
        });
    });
}

function initializeSolo(solo, motionPreference) {
    const video = solo.querySelector("video");
    const controls = solo.querySelector(".solo-controls");
    const play = solo.querySelector(".solo-play");
    const icon = play.querySelector("path");
    const sound = solo.querySelector(".solo-sound");
    const soundText = sound.querySelector("span");
    const hearLabel = soundText.textContent;
    const time = solo.querySelector(".solo-time");
    const progress = solo.querySelector(".solo-progress");
    const direction = solo.querySelector(".solo-direction");
    const joke = solo.querySelector(".solo-joke");
    const reverseLabel = direction.getAttribute("aria-label");
    direction.title = reverseLabel;
    const forwardSrc = video.getAttribute("src");
    const initialTime = time.textContent;
    const labels = portuguese
        ? { play: "Reproduzir o solo", pause: "Pausar", replay: "Repetir", mute: "Silenciar",
            forward: "Reproduzir no sentido original", unavailable: "Versão invertida indisponível." }
        : { play: "Play solo", pause: "Pause", replay: "Replay", mute: "Mute",
            forward: "Play forward", unavailable: "Reverse playback unavailable." };
    let autoPreview = !motionPreference.matches && !navigator.connection?.saveData;
    let reversed = false;

    const updateControls = () => {
        const action = video.ended ? "replay" : video.paused ? "play" : "pause";
        play.setAttribute("aria-label", labels[action]);
        play.title = labels[action];
        icon.setAttribute("d", {
            play: "M6 3v18l15-9Z",
            pause: "M5 4h5v16H5zM14 4h5v16h-5z",
            replay: "M12 5V1L6 7l6 6V8a6 6 0 1 1-6 6H3a9 9 0 1 0 9-9Z"
        }[action]);
        soundText.textContent = video.muted ? hearLabel : labels.mute;
    };

    const start = () => {
        autoPreview = false;
        // A blocked autoplay still leaves a usable play button.
        video.play().catch(updateControls);
    };

    const updateProgress = () => {
        const duration = video.duration;
        const played = duration ? 100 * video.currentTime / duration : 0;
        progress.style.setProperty("--played", played + "%");
        progress.setAttribute("aria-valuenow", Math.round(played));
        const seconds = Math.ceil(duration - video.currentTime);
        time.textContent = duration ? "0:" + String(seconds).padStart(2, "0") : initialTime;
    };

    const rewind = (reverse) => {
        video.pause();
        if (reverse !== reversed) {
            reversed = reverse;
            // The reversed MP4 includes the audio and loads only on demand.
            video.src = reversed ? video.dataset.reverseSrc : forwardSrc;
            progress.classList.toggle("is-reversed", reversed);
            direction.title = reversed ? labels.forward : reverseLabel;
            direction.setAttribute("aria-label", direction.title);
            joke.hidden = true;
        } else {
            video.currentTime = 0;
        }
        updateProgress();
    };
    const hearSolo = (reverse = false) => {
        rewind(reverse);
        video.muted = false;
        start();
    };
    const reset = () => {
        rewind(false);
        video.muted = true;
        updateControls();
    };

    play.addEventListener("click", () => {
        if (video.paused) start();
        else video.pause();
    });
    sound.addEventListener("click", () => {
        if (video.muted) hearSolo(reversed);
        else video.muted = true;
    });
    direction.addEventListener("click", () => hearSolo(!reversed));
    video.addEventListener("playing", () => {
        joke.hidden = !reversed;
    });
    for (const event of ["play", "pause", "ended", "volumechange"]) {
        video.addEventListener(event, updateControls);
    }
    video.addEventListener("timeupdate", updateProgress);
    video.addEventListener("loadedmetadata", updateProgress);
    video.addEventListener("error", () => {
        if (!video.error) return;
        if (reversed) {
            reset();
            direction.hidden = true;
            solo.querySelector(".solo-note").textContent = labels.unavailable;
            return;
        }
        controls.hidden = true;
    });
    video.hidden = false;
    controls.hidden = Boolean(video.error);
    updateControls();

    let previewObserver;
    const observePreview = () => {
        if (previewObserver || !("IntersectionObserver" in window)) return;
        previewObserver = new IntersectionObserver(([entry]) => {
            if (entry.intersectionRatio < 0.15) video.pause();
            else if (entry.intersectionRatio >= 0.6 && autoPreview && !document.hidden) start();
        }, { threshold: [0.15, 0.6] });
        previewObserver.observe(video);
    };
    solo.querySelectorAll("a").forEach(link => link.addEventListener("click", () => video.pause()));
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) video.pause();
    });
    motionPreference.addEventListener("change", () => {
        autoPreview = false;
        video.pause();
    });
    return { reset, hearSolo, observePreview };
}

const terminalForm = document.getElementById("terminalForm");
const terminalInput = document.getElementById("terminalInput");
const terminalHistory = document.getElementById("terminalHistory");
const initialWhoamiOutput = document.getElementById("whoamiOutput");

if (terminalForm && terminalInput && terminalHistory && initialWhoamiOutput) {
    const whoamiMarkup = initialWhoamiOutput.innerHTML;
    const terminal = terminalHistory.closest(".terminal");
    // Reuse the localized HTML and the CV URL versioned by the site build.
    const listing = document.getElementById("terminalListing").content;
    const guitarCommand = terminalHistory.querySelector(".guitar-command");
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Keep a single player outside the copied biography, even after clear.
    const solo = document.getElementById("solo");
    let player;
    const rebuild = terminalHistory.querySelector(".rebuild");
    const start = rebuild.querySelector("button");
    const messages = portuguese
        ? ["Você acabou de reconstruir meu site dentro do meu site.", "Cara, tá tudo bem com você?", "Ok, hora de parar."]
        : ["You just rebuilt my website inside my website.", "Dude, are you OK?", "Ok, time to stop."];
    // Same-origin previews share this tab's count, even after closing a frame.
    const countKey = "websiteRebuilds";
    // Only a reload of the outer page starts a new set of builds.
    if (window === window.top && performance.getEntriesByType("navigation")[0]?.type === "reload") {
        try {
            sessionStorage.removeItem(countKey);
        } catch {
            // The rebuild option stays hidden when storage is unavailable.
        }
    }
    const completed = () => {
        try {
            return Number(sessionStorage.getItem(countKey)) || 0;
        } catch {
            return messages.length;
        }
    };
    const loadRebuild = () => import("./rebuild.js?v=13");
    let controller;
    let discardGuest;
    const releaseGuest = () => discardGuest?.();

    // Keep the HTML readable without JSPI, with Data Saver, or on a slow connection.
    const guestOutput = async (names, directory) => {
        if (!window.WebAssembly?.Suspending) return [];
        if (navigator.connection?.saveData && names.every(name =>
            ["whoami", "guitar", "funfact", "help", "ls"].includes(name))) return [];
        let timeout;
        try {
            const { command, discard } = await loadRebuild();
            discardGuest = discard;
            // Reveal the static copy on slow connections while the VM finishes resuming.
            return await Promise.race([
                Promise.all(names.map(name => command(terminalHistory, portuguese, name, directory))),
                new Promise(resolve => { timeout = setTimeout(() => resolve([]), 8000); })
            ]);
        } catch {
            releaseGuest();
            return [];
        } finally {
            clearTimeout(timeout);
        }
    };
    window.addEventListener("pagehide", releaseGuest);
    const updateStart = () => {
        const limited = completed() >= messages.length;
        start.hidden = !!controller || limited;
        start.disabled = start.hidden || !!monitor;
    };
    window.addEventListener("storage", updateStart);
    window.addEventListener("pageshow", updateStart);
    const setBuilding = (building) => {
        terminalInput.disabled = building;
        terminalForm.hidden = building;
    };
    const onPreviewReady = () => {
        const count = completed();
        sessionStorage.setItem(countKey, String(count + 1));
        setBuilding(false);
        return messages[count];
    };
    const launch = async () => {
        if (terminalInput.disabled || running || completed() >= messages.length) return;
        // A new command replaces any open preview in this terminal.
        controller?.abort();
        terminalHistory.insertBefore(rebuild, terminalForm);
        const began = performance.now();
        controller = new AbortController();
        const { signal } = controller;
        updateStart();
        setBuilding(true);
        try {
            const { run } = await loadRebuild();
            if (!signal.aborted) await run(rebuild, portuguese, signal, began, onPreviewReady);
        } catch (error) {
            if (!signal.aborted) appendMessage(error.message, true);
        } finally {
            if (!signal.aborted) {
                setBuilding(false);
                controller = null;
                updateStart();
            }
        }
    };
    const playTerminalIntro = async () => {
        const skip = terminal.querySelector(".skip-intro");
        const canFocusInput = () => document.activeElement === document.body || document.activeElement === skip;
        const ready = () => {
            // Leave focus on any link or player control the visitor has chosen.
            if (canFocusInput()) terminalInput.focus({ preventScroll: true });
            skip.hidden = true;
            updateStart();
            player = initializeSolo(solo, motionPreference);
            player.observePreview();
        };
        const animate = document.documentElement.classList.contains("terminal-intro-pending") &&
            window.createTerminalIntro && terminal.animate;
        updateStart();
        rebuild.hidden = false;
        const listeners = new AbortController();
        const { signal } = listeners;
        const commands = new Map();
        for (const element of terminalHistory.querySelectorAll(".terminal-command-text")) {
            commands.set(element, element.textContent);
            element.textContent = "";
        }
        const finish = () => {
            listeners.abort();
            window.releaseTerminalIntro?.();
            terminal.classList.remove("terminal-starting", "terminal-intro-running", "printing-bio", "typing-guitar", "printing-guitar");
            for (const [element, command] of commands) {
                element.classList.remove("terminal-command-typing");
                element.textContent = command;
            }
            terminalHistory.setAttribute("aria-live", "polite");
            ready();
        };

        terminalHistory.setAttribute("aria-live", "off");
        terminal.classList.add("terminal-starting", "terminal-intro-running");
        skip.hidden = false;
        window.releaseTerminalIntro?.();

        skip.addEventListener("click", finish, { signal });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") finish();
            // Focus before the browser inserts the first character of a command.
            else if (canFocusInput() && /^[a-z]$/i.test(event.key) &&
                !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing) {
                finish();
            }
        }, { signal });
        initialWhoamiOutput.addEventListener("focusin", finish, { signal });
        solo.addEventListener("focusin", finish, { signal });
        motionPreference.addEventListener("change", finish, { signal });

        const [bio, guitar] = await guestOutput(["whoami", "guitar"]);
        if (signal.aborted) return;
        if (bio) {
            initialWhoamiOutput.innerHTML = bio;
            initializeProfileToggles(initialWhoamiOutput);
        }
        if (guitar) solo.innerHTML = guitar;
        if (!animate) return finish();
        terminal.classList.remove("terminal-starting");
        const intro = createTerminalIntro(signal);
        const typeCommand = (prompt, onComplete) => {
            const element = prompt.querySelector(".terminal-command-text");
            intro.type(element, commands.get(element), onComplete);
        };

        const printGuitar = () => {
            terminal.classList.add("printing-guitar");
            const copy = solo.querySelectorAll(".solo-copy > *");
            intro.print(Array.from(copy, element => ({ element, interval: 75 })), finish);
        };
        const showGuitar = () => {
            terminal.classList.add("typing-guitar");
            typeCommand(guitarCommand, printGuitar);
        };
        const printBio = () => {
            terminal.classList.add("printing-bio");
            const paragraphs = initialWhoamiOutput.querySelectorAll(".bio-intro");
            intro.print(Array.from(paragraphs, element => ({ element, steps: "lines" })), showGuitar);
        };
        typeCommand(terminalHistory.querySelector(".terminal-command"), printBio);
    };

    const appendCommand = (command) => {
        const line = document.createElement("div");
        line.className = "terminal-command";

        const commandText = document.createElement("span");
        commandText.className = "terminal-command-text";
        commandText.textContent = command;

        line.append(prompt.cloneNode(true), commandText);
        terminalHistory.insertBefore(line, terminalForm);
    };

    const appendMessage = (message, isError = false) => {
        const output = document.createElement("p");
        output.className = `terminal-message${isError ? " terminal-error" : ""}`;
        output.textContent = message;
        terminalHistory.insertBefore(output, terminalForm);
    };

    const appendWhoami = (html) => {
        const output = document.createElement("div");
        output.className = "terminal-output";
        output.innerHTML = html || whoamiMarkup;
        // Repeating whoami should not create a second page heading.
        if (terminalHistory.querySelector("h1")) {
            const name = output.querySelector("h1");
            const heading = document.createElement("h2");
            heading.className = name.className;
            heading.textContent = name.textContent;
            name.replaceWith(heading);
        }
        terminalHistory.insertBefore(output, terminalForm);
        initializeProfileToggles(output);
    };

    // Keep the page still on autofocus, then reveal the prompt as the visitor types.
    terminalInput.addEventListener("input", () => {
        terminalForm.scrollIntoView({ block: "nearest" });
    });

    const prompt = terminalForm.querySelector(".terminal-prompt");
    const history = [];
    const buildCommand = "nix build .#website";
    const help = document.getElementById("terminalHelp").content.textContent.trim();
    // The localized help is also the list of commands offered by the editor.
    const shortcuts = [...help.matchAll(/^  (\S.*?)(?=  )/gm)].map(match => match[1]);
    const directories = new Map([...listing.querySelectorAll("[data-dir]")].map(list => [list.dataset.dir, list]));
    const t = (en, br) => portuguese ? br : en;
    let directory = "";
    let running = false;
    let monitor;
    const resolveDirectory = path => {
        const home = "/home/brenoslivio";
        if (path === home || path.startsWith(home + "/")) path = "~" + path.slice(home.length);
        if (path.startsWith("/")) return;
        let target = directory;
        const parts = path.split("/");
        if (parts[0] === "~") {
            parts.shift();
            target = "";
        }
        for (const part of parts) {
            if (!part || part === ".") continue;
            if (part === "..") target = "";
            else if (!target && directories.has(part)) target = part;
            else return;
        }
        return target;
    };
    const appendListing = (target, result) => {
        const list = directories.get(target).cloneNode(true);
        if (result) {
            // Use the guest's file names and order. The CV is a versioned web
            // download, deliberately absent from the unbuilt guest image.
            const entries = new Map([...list.children].map(li => [li.textContent, li]));
            const names = result.split("\n");
            if (!target) names.push("cv.pdf");
            list.replaceChildren(...names.map(name => entries.get(name)).filter(Boolean));
        }
        for (const button of list.querySelectorAll("button")) {
            button.onclick = () => execute("cat " + button.textContent);
        }
        terminalHistory.insertBefore(list, terminalForm);
    };
    const clearScreen = () => {
        controller?.abort();
        controller = null;
        updateStart();
        rebuild.replaceChildren(start);
        player.reset();
        terminalHistory.replaceChildren(terminalForm);
    };
    const editor = initializeTerminalInput(terminalInput, {
        history,
        candidates(line) {
            const match = /^(cd|ls) (.*\/)?/.exec(line);
            if (match) {
                const base = match[2] || "";
                const parent = resolveDirectory(base);
                if (parent === undefined) return [];
                const paths = parent ? [".."] : [...directories.keys()].filter(Boolean).map(d => d + "/");
                if (!base) paths.push("~");
                return paths.map(path => match[1] + " " + base + path);
            }
            return shortcuts.filter(name => name !== buildCommand || completed() < messages.length);
        },
        print(text) {
            appendMessage(text);
            terminalForm.scrollIntoView({ block: "nearest" });
        },
        clear: clearScreen,
        cancel: line => appendCommand(line + "^C")
    });
    terminal.addEventListener("click", event => {
        if (event.target.matches(".terminal, .terminal-history, .terminal-input-row, .terminal-prompt") &&
            !window.getSelection().toString()) terminalInput.focus({ preventScroll: true });
    });

    const showError = line => {
        const responses = new Map([
            ["sudo", t("Nice try. This is my computer.", "Boa tentativa. Esse computador é meu.")],
            ["exit", t("You're still here? So am I.", "Ainda por aqui? Eu também.")],
            ["rm -rf /", t("I spent quite some time building this website.", "Deu um trabalhão fazer este site.")]
        ]);
        if (responses.has(line)) return appendMessage(responses.get(line));
        // A missing, extra, replaced or transposed character is a likely typo.
        const close = shortcuts.find(name => {
            if (Math.abs(name.length - line.length) > 1) return false;
            let i = 0;
            while (i < line.length && name[i] === line[i]) i++;
            const rest = line.slice(i + 1);
            return rest === name.slice(i + 1) || rest === name.slice(i) ||
                line.slice(i) === name.slice(i + 1) ||
                (line[i] === name[i + 1] && line[i + 1] === name[i] && line.slice(i + 2) === name.slice(i + 2));
        });
        const hint = close ? t('Did you mean "' + close + '"?', 'Você quis dizer "' + close + '"?')
            : t("Type help for commands.", "Digite help para ver os comandos.");
        appendMessage(line + t(": command not found. ", ": comando não encontrado. ") + hint, true);
    };

    let introducedFastfetch = false;
    const introduceFastfetch = async () => {
        introducedFastfetch = true;
        const lines = [
            t("Dude, you are on a website.", "Você está num site, cara."),
            t("Wait... This terminal really does run Linux via WebAssembly. There you go then.",
                "Pera... Este terminal roda Linux de verdade via WebAssembly. Então tá, aí vai.")
        ];
        for (const line of lines) {
            appendMessage(line);
            terminalForm.scrollIntoView({ block: "nearest" });
            if (!motionPreference.matches) await new Promise(resolve => setTimeout(resolve, 1000));
        }
    };

    const showFastfetch = result => {
        const output = document.createElement("div");
        output.className = "fetch-output";
        const logo = document.createElement("pre");
        logo.setAttribute("aria-hidden", "true");
        const info = document.createElement("div");
        // Fastfetch aligns its small logo with the title, using Unicode cells.
        const rows = result.split("\n");
        const width = Array.from(rows[0].split("brenoslivio@")[0]).length;
        for (const row of rows) {
            const cells = Array.from(row);
            logo.append(cells.slice(0, width).join("").trimEnd() + "\n");
            const text = cells.slice(width).join("");
            const line = document.createElement("div");
            const key = document.createElement("b");
            const end = text.includes(":") ? text.indexOf(":") : text.length;
            key.textContent = text.slice(0, end);
            line.append(key, text.slice(end));
            info.append(line);
        }
        output.append(logo, info);
        terminalHistory.insertBefore(output, terminalForm);
    };

    // Only one batch of procps top runs at a time. Pausing or closing the view
    // leaves no persistent process, input handler or refresh interval behind.
    const showMonitor = () => {
        const panel = document.createElement("div");
        panel.className = "system-monitor";
        panel.setAttribute("aria-live", "off");
        const close = document.createElement("button");
        close.type = "button";
        close.textContent = t("[q] Quit", "[q] Sair");
        const label = document.createElement("b");
        label.textContent = "top";
        const cpu = document.createElement("button");
        const memory = document.createElement("button");
        cpu.textContent = "[p] CPU";
        memory.textContent = "[m] MEM";
        const output = document.createElement("pre");
        output.textContent = t("Reading processes…", "Lendo processos…");
        output.tabIndex = 0;
        panel.append(close, label, cpu, memory, output);
        const narrow = matchMedia("(max-width: 55rem)");
        let sample;
        let sort = "%CPU";
        const render = () => {
            cpu.setAttribute("aria-pressed", sort === "%CPU");
            memory.setAttribute("aria-pressed", sort === "%MEM");
            if (!sample) return;
            // Retain the full procps output on desktop. On phones put command
            // names next to PID, CPU and memory so they stay in view.
            const lines = sample.split("\n");
            const header = lines.findIndex(line => /^\s*PID\s/.test(line));
            if (header < 0) {
                output.textContent = sample;
                return;
            }
            const fields = lines[header].trim().split(/\s+/);
            const column = fields.indexOf(sort);
            const rows = lines.slice(header + 1).filter(Boolean).map(line => ({
                line, cells: line.trim().split(/\s+/)
            }));
            rows.sort((a, b) => Number(b.cells[column]) - Number(a.cells[column]));
            const compact = cells => [cells[0].padStart(4), cells[8].padStart(5), cells[9].padStart(5),
                cells.slice(11).join(" ").slice(0, 17)].join(" ");
            const summary = lines.slice(0, header);
            if (narrow.matches) {
                output.textContent = [summary[0].split(",")[0], ...summary.slice(1, 4).map(line =>
                    line.split(",").slice(0, 2).join(",")), "", compact(fields),
                    ...rows.map(row => compact(row.cells))].join("\n");
            } else {
                output.textContent = [...summary, lines[header], ...rows.map(row => row.line)].join("\n");
            }
        };
        const select = name => {
            sort = name;
            output.scrollTop = 0;
            render();
        };
        cpu.onclick = () => select("%CPU");
        memory.onclick = () => select("%MEM");
        render();
        terminalHistory.insertBefore(panel, terminalForm);
        monitor = panel;
        terminalForm.hidden = true;
        start.disabled = true;
        close.focus({ preventScroll: true });
        panel.scrollIntoView({ block: "nearest" });
        const listeners = new AbortController();
        const { signal } = listeners;
        let timer;
        let busy = false;
        const stop = () => {
            listeners.abort();
            clearTimeout(timer);
            panel.remove();
            monitor = null;
            terminalForm.hidden = false;
            updateStart();
            terminalInput.focus({ preventScroll: true });
            terminalForm.scrollIntoView({ block: "nearest" });
        };
        const refresh = async () => {
            clearTimeout(timer);
            if (document.hidden || busy || signal.aborted) return;
            busy = true;
            const [result] = await guestOutput(["top"], directory);
            busy = false;
            if (signal.aborted) return;
            if (!result) {
                stop();
                return appendMessage(terminalText.unavailable, true);
            }
            const first = !sample;
            sample = result;
            render();
            if (first) panel.scrollIntoView({ block: "nearest" });
            timer = setTimeout(refresh, 1500);
        };
        close.onclick = stop;
        panel.addEventListener("keydown", event => {
            if (event.ctrlKey && event.key === "c" && window.getSelection().toString()) return;
            if (event.key === "p" || event.key === "m") select(event.key === "p" ? "%CPU" : "%MEM");
            if (event.key === "Escape" || event.key === "q" || (event.ctrlKey && event.key === "c")) {
                event.preventDefault();
                stop();
            }
        });
        narrow.addEventListener("change", render, { signal });
        document.addEventListener("visibilitychange", refresh, { signal });
        window.addEventListener("pagehide", stop, { signal });
        refresh();
    };

    const execute = async line => {
        if (!line || terminalInput.disabled || running || monitor) return;
        if (history.at(-1) !== line) history.push(line);
        editor.reset();
        appendCommand(line);

        const navigation = /^(cd|ls)(?: ([^\s-]\S*))?$/.exec(line);
        const name = navigation?.[1] ?? line;
        const target = navigation ? resolveDirectory(navigation[2] ?? (name === "cd" ? "~" : ".")) : directory;
        if (target === undefined) {
            appendMessage(line + t(": no such directory", ": diretório inexistente"), true);
        } else if (!shortcuts.includes(name)) {
            showError(line);
        } else if (name === "cd") {
            directory = target;
            prompt.querySelector(".terminal-path").textContent = directory ? "~/" + directory : "~";
        } else if (name === "clear") {
            clearScreen();
        } else if (name === "history") {
            appendMessage(history.map((command, i) => String(i + 1).padStart(4) + "  " + command).join("\n"));
        } else if (name === "top") {
            return showMonitor();
        } else if (name === buildCommand) {
            if (completed() < messages.length) return launch();
            appendMessage(messages.at(-1));
        } else {
            running = terminalInput.readOnly = true;
            editor.redraw();
            const [result] = await guestOutput([name], target);
            if (name === "fastfetch" && result && !introducedFastfetch) await introduceFastfetch();
            running = terminalInput.readOnly = false;
            editor.redraw();
            if (name === "whoami") appendWhoami(result);
            else if (name === "ls") appendListing(target, result);
            else if (name === "guitar") {
                if (result) {
                    const content = document.createElement("template");
                    content.innerHTML = result;
                    solo.querySelector(".solo-copy").replaceWith(content.content.querySelector(".solo-copy"));
                }
                guitarCommand.remove();
                terminalHistory.insertBefore(solo, terminalForm);
                terminalHistory.insertBefore(rebuild, terminalForm);
                solo.scrollIntoView({ block: "center" });
                player.hearSolo();
            } else if (name === "help") appendMessage(result || help);
            else if (name === "funfact") appendMessage(result || document.getElementById("terminalFact").content.textContent.trim());
            else if (!result) appendMessage(terminalText.unavailable, true);
            else if (name === "fastfetch") showFastfetch(result);
            else {
                const output = document.createElement("pre");
                output.className = "terminal-data";
                output.tabIndex = 0;
                output.textContent = result;
                terminalHistory.insertBefore(output, terminalForm);
            }
        }
        terminalInput.focus({ preventScroll: true });
        if (name !== "whoami" && name !== "guitar") terminalForm.scrollIntoView({ block: "nearest" });
    };
    terminalForm.addEventListener("submit", event => {
        event.preventDefault();
        execute(terminalInput.value.trim());
    });
    start.addEventListener("click", () => execute(buildCommand));
    playTerminalIntro();
}
