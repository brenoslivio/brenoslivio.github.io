document.querySelectorAll("[data-current-year]").forEach((year) => {
    year.textContent = new Date().getFullYear();
});

const navigation = document.querySelector("header nav");
if (navigation) {
    const desktop = window.matchMedia("(width > 68rem)");
    const toggle = navigation.querySelector(".nav-toggle");
    const menu = navigation.querySelector(".nav-menu");
    const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
    function setOpen(open) {
        toggle.setAttribute("aria-expanded", String(open));
        if (open) menu.scrollTop = 0;
    }
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
        setOpen(!isOpen());
        toggle.focus({preventScroll: true});
    });
    navigation.addEventListener("click", event => {
        if (event.target.closest("a")) setOpen(false);
    });
    navigation.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !isOpen()) return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        toggle.focus({preventScroll: true});
    });
    const closeOutside = event => {
        if (isOpen() && !navigation.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    desktop.addEventListener("change", () => {
        if (!desktop.matches && menu.contains(document.activeElement)) toggle.focus({preventScroll: true});
        setOpen(false);
    });

    // Expose the playback controls before media.js focuses a deep-linked panel.
    function revealPlayback() {
        if (!desktop.matches && location.hash === "#media-panel") setOpen(true);
    }
    window.addEventListener("hashchange", revealPlayback);
    revealPlayback();

    // Preview shell commands without intercepting the controls themselves.
    const navCommand = navigation.querySelector(".nav-command");
    const listing = navCommand.textContent;
    const socialCommands = {
        "scholar.google.com": "grep -c '^@' ~/citations.bib",
        "orcid.org": "cat ~/.orcid",
        "www.linkedin.com": "jobs -l",
        "github.com": "gh repo list brenoslivio"
    };
    function commandFor(control) {
        if (control.matches(".media-trigger")) return "ssh vps playerctl metadata";
        if (control.hreflang) {
            const locale = control.hreflang === "pt-BR" ? "pt_BR" : "en_GB";
            return `export LANG=${locale}.UTF-8`;
        }
        if (control.protocol === "mailto:") return "mail " + control.pathname;
        const path = control.querySelector(".page-label")?.textContent;
        if (path) {
            const command = control.classList.contains("capybara-link") ? "xdg-open" : "cd";
            return command + " " + (path === "~/" ? "~" : "~/" + path);
        }
        return socialCommands[control.hostname] || listing;
    }
    function preview(control) {
        navCommand.textContent = desktop.matches && control ? commandFor(control) : listing;
    }
    const focused = () => navigation.querySelector("a:focus-visible, .media-trigger:focus-visible");
    const hovered = () => navigation.querySelector("a:hover, .media-widget:hover .media-trigger");
    desktop.addEventListener("change", () => preview(focused() || hovered()));
    for (const control of navigation.querySelectorAll("a, .media-trigger")) {
        const area = control.closest(".media-widget") || control;
        area.addEventListener("pointerenter", event => {
            if (event.pointerType !== "touch") preview(control);
        });
        area.addEventListener("pointerleave", () => preview(focused()));
        control.addEventListener("focus", () => preview(control));
        control.addEventListener("blur", () => preview(hovered()));
    }
}
