// The thumbnails remain ordinary links when native dialogs are unavailable.
const viewer = document.querySelector("main dialog");

if (viewer && typeof viewer.showModal === "function") {
    for (const link of document.querySelectorAll("a.preview")) {
        link.addEventListener("click", event => {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();

            const image = new Image();
            image.alt = link.querySelector("img").alt;
            image.src = link.href;
            const credit = link.closest("figure").querySelector("figcaption");
            viewer.querySelector(".original").href = link.href;
            viewer.querySelector("figure").replaceChildren(image, credit.cloneNode(true));
            viewer.showModal();
        });
    }

    viewer.addEventListener("click", event => {
        if (event.target === viewer) viewer.close();
    });
}
