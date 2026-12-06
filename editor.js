
const editor = document.getElementById("articleContent");
const toolbar = document.querySelector(".editor-toolbar");

// Toolbar buttons
toolbar.addEventListener("mousedown", function (event) {
    if (event.target.closest("button")) {
        event.preventDefault();
    }
});

toolbar.addEventListener("click", function (event) {
    const button = event.target.closest("button");

    if (!button) return;

    const command = button.dataset.command;
    const action = button.dataset.action;

    editor.focus();

    if (command) {
        document.execCommand(command, false, null);
    }

    if (action === "link") {
        const url = prompt("Enter the link URL:");

        if (url && /^(https?:\/\/|mailto:)/i.test(url)) {
            document.execCommand("createLink", false, url);
        } else if (url) {
            alert("Please enter a valid link starting with http://, https:// or mailto:");
        }
    }

    if (action === "image") {
        const url = prompt("Enter the image URL:");

        if (url && /^(https?:\/\/|\/|images\/)/i.test(url)) {
            document.execCommand("insertImage", false, url);
        } else if (url) {
            alert("Please enter a valid image URL or image path.");
        }
    }
});

// Heading and paragraph formatting
document.getElementById("formatBlock").addEventListener("change", function () {
    editor.focus();
    document.execCommand("formatBlock", false, this.value);
});

// Font size
document.getElementById("fontSize").addEventListener("change", function () {
    editor.focus();
    document.execCommand("fontSize", false, this.value);
});

// Text color
document.getElementById("textColor").addEventListener("input", function () {
    editor.focus();
    document.execCommand("foreColor", false, this.value);
});
