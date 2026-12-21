document.querySelectorAll("[data-current-year]").forEach((year) => {
    year.textContent = new Date().getFullYear();
});

// Preview shell commands without intercepting normal link navigation.
const navCommand = document.querySelector(".nav-command");
if (navCommand) {
    const listing = navCommand.textContent;
    const links = document.querySelector("header .main-links");
    function preview(link) {
        if (!link) {
            navCommand.textContent = listing;
            return;
        }
        const path = link.querySelector(".page-label").textContent;
        const command = link.classList.contains("capybara-link") ? "xdg-open" : "cd";
        navCommand.textContent = command + " " + (path === "~/" ? "~" : "~/" + path);
    }
    for (const link of links.querySelectorAll("a")) {
        link.addEventListener("pointerenter", event => {
            if (event.pointerType !== "touch") preview(link);
        });
        link.addEventListener("pointerleave", () => preview(links.querySelector("a:focus-visible")));
        link.addEventListener("focus", () => preview(link));
        link.addEventListener("blur", () => preview(links.querySelector("a:hover")));
    }
}
