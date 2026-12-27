const portuguese = document.documentElement.lang === "pt-BR";
const terminalText = portuguese ? {
    help: "Comandos disponíveis:\n  whoami   mostrar minha biografia\n  ls       listar páginas e currículo\n  guitar   tocar meu solo de guitarra com som\n  funfact  mostrar uma curiosidade sobre mim\n  neofetch consultar o sistema\n  help     listar os comandos\n  clear    limpar o terminal",
    funfact: "Uso Linux desde 2010, sou vegano desde 2018 e autista desde sempre.",
    neofetch: "Você está num site, cara.",
    unknown: command => `Comando não encontrado: ${command}. Digite 'help' para ver os comandos disponíveis.`
} : {
    help: "Available commands:\n  whoami   show my biography\n  ls       list site pages and my CV\n  guitar   play my guitar solo with sound\n  funfact  show a personal fun fact\n  neofetch inspect the system\n  help     list available commands\n  clear    clear the terminal",
    funfact: "Linux user since 2010, vegan since 2018, autistic since forever.",
    neofetch: "Dude, you are on a website.",
    unknown: command => `command not found: ${command}. Type 'help' to see the available commands.`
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
    const player = initializeSolo(solo, motionPreference);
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
    let controller;
    const updateStart = () => {
        start.hidden = start.disabled = !!controller || completed() >= messages.length;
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
        if (controller || completed() >= messages.length) return;
        const began = performance.now();
        controller = new AbortController();
        const { signal } = controller;
        updateStart();
        setBuilding(true);
        try {
            const { run } = await import("./rebuild.js?v=5");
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
    start.addEventListener("click", launch);
    const playTerminalIntro = () => {
        const skip = terminal.querySelector(".skip-intro");
        const canFocusInput = () => document.activeElement === document.body || document.activeElement === skip;
        const ready = () => {
            // Leave focus on any link or player control the visitor has chosen.
            if (canFocusInput()) terminalInput.focus({ preventScroll: true });
            skip.hidden = true;
            updateStart();
            rebuild.hidden = false;
            player.observePreview();
        };
        if (!document.documentElement.classList.contains("terminal-intro-pending") ||
            !window.createTerminalIntro || !terminal.animate) {
            window.releaseTerminalIntro?.();
            ready();
            return;
        }

        const listeners = new AbortController();
        const { signal } = listeners;
        const commands = new Map();
        for (const element of terminalHistory.querySelectorAll(".terminal-command-text")) {
            commands.set(element, element.textContent);
            element.textContent = "";
        }
        const intro = createTerminalIntro(signal);
        const finish = () => {
            listeners.abort();
            window.releaseTerminalIntro();
            terminal.classList.remove("terminal-intro-running", "printing-bio", "typing-guitar", "printing-guitar");
            for (const [element, command] of commands) {
                element.classList.remove("terminal-command-typing");
                element.textContent = command;
            }
            terminalHistory.setAttribute("aria-live", "polite");
            ready();
        };

        terminalHistory.setAttribute("aria-live", "off");
        terminal.classList.add("terminal-intro-running");
        skip.hidden = false;
        window.releaseTerminalIntro();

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

            // Wait for the prompt to scroll into view, or skip if already past it.
            if (!("IntersectionObserver" in window)) return typeCommand(guitarCommand, printGuitar);
            const observer = new IntersectionObserver(entries => {
                if (!entries.some(entry => entry.isIntersecting)) return;
                observer.disconnect();
                if (guitarCommand.getBoundingClientRect().bottom <= 0) finish();
                else typeCommand(guitarCommand, printGuitar);
            });
            signal.addEventListener("abort", () => observer.disconnect(), { once: true });
            observer.observe(guitarCommand);
            observer.observe(solo);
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

        const prompt = document.createElement("span");
        prompt.className = "terminal-prompt";
        prompt.setAttribute("aria-hidden", "true");
        prompt.innerHTML = '<span class="terminal-user">brenoslivio@ahimsa</span>:<span class="terminal-path">~</span>$';

        const commandText = document.createElement("span");
        commandText.className = "terminal-command-text";
        commandText.textContent = command;

        line.append(prompt, commandText);
        terminalHistory.insertBefore(line, terminalForm);
    };

    const appendMessage = (message, isError = false) => {
        const output = document.createElement("p");
        output.className = `terminal-message${isError ? " terminal-error" : ""}`;
        output.textContent = message;
        terminalHistory.insertBefore(output, terminalForm);
    };

    const appendWhoami = () => {
        const output = document.createElement("div");
        output.className = "terminal-output";
        output.innerHTML = whoamiMarkup;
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

    terminalForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (terminalInput.disabled) return;

        const command = terminalInput.value.trim();
        if (!command) {
            return;
        }

        terminalInput.value = "";
        appendCommand(command);

        const name = command.toLowerCase();
        switch (name) {
            case "whoami":
                appendWhoami();
                break;
            case "ls":
                terminalHistory.insertBefore(listing.cloneNode(true), terminalForm);
                break;
            case "guitar":
                guitarCommand.remove();
                terminalHistory.insertBefore(solo, terminalForm);
                terminalHistory.insertBefore(rebuild, terminalForm);
                solo.scrollIntoView({ block: "center" });
                player.hearSolo();
                break;
            case "help":
                appendMessage(terminalText.help);
                break;
            case "funfact":
                appendMessage(terminalText.funfact);
                break;
            case "neofetch":
                appendMessage(terminalText.neofetch);
                break;
            case "clear":
                controller?.abort();
                controller = null;
                updateStart();
                rebuild.replaceChildren(start);
                player.reset();
                Array.from(terminalHistory.children).forEach((child) => {
                    if (child !== terminalForm) {
                        child.remove();
                    }
                });
                break;
            default:
                appendMessage(terminalText.unknown(command), true);
        }

        terminalInput.focus({ preventScroll: true });
        // Keep short responses and the next prompt together. Leave long output at its start.
        if (name !== "whoami" && name !== "guitar") {
            terminalForm.scrollIntoView({ block: "nearest" });
        }
    });

    playTerminalIntro();
}

initializeProfileToggles();
