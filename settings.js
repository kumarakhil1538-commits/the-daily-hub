
const settingsForm = document.getElementById("settingsForm");

const siteNameInput = document.getElementById("siteName");
const siteTaglineInput = document.getElementById("siteTagline");
const settingsMessage = document.getElementById("settingsMessage");

// Load saved settings
const savedSettings = JSON.parse(
    localStorage.getItem("dailyHubSettings")
);

if (savedSettings) {
    siteNameInput.value = savedSettings.siteName || "";
    siteTaglineInput.value = savedSettings.siteTagline || "";
} else {
    siteNameInput.value = "The Daily Hub";
    siteTaglineInput.value = "Explore. Learn. Discover.";
}

// Save settings
settingsForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const settings = {
        siteName: siteNameInput.value.trim(),
        siteTagline: siteTaglineInput.value.trim()
    };

    localStorage.setItem(
        "dailyHubSettings",
        JSON.stringify(settings)
    );

    settingsMessage.textContent = "Settings saved successfully!";
});
