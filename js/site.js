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

    // Preview shell commands without intercepting normal link navigation.
    const navCommand = navigation.querySelector(".nav-command");
    const listing = navCommand.textContent;
    const links = navigation.querySelector(".main-links");
    function preview(link) {
        if (!desktop.matches || !link) {
            navCommand.textContent = listing;
            return;
        }
        const path = link.querySelector(".page-label").textContent;
        const command = link.classList.contains("capybara-link") ? "xdg-open" : "cd";
        navCommand.textContent = command + " " + (path === "~/" ? "~" : "~/" + path);
    }
    desktop.addEventListener("change", () => preview(links.querySelector("a:focus-visible, a:hover")));
    for (const link of links.querySelectorAll("a")) {
        link.addEventListener("pointerenter", event => {
            if (event.pointerType !== "touch") preview(link);
        });
        link.addEventListener("pointerleave", () => preview(links.querySelector("a:focus-visible")));
        link.addEventListener("focus", () => preview(link));
        link.addEventListener("blur", () => preview(links.querySelector("a:hover")));
    }
}
