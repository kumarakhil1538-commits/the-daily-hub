
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    addDoc,
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


const articleForm = document.getElementById("articleForm");
const saveDraftBtn = document.getElementById("saveDraftBtn");

const imageNameInput = document.getElementById("articleImageName");
const imagePathInput = document.getElementById("articleImage");
const imageSearchResults = document.getElementById("imageSearchResults");
const imageSearchStatus = document.getElementById("imageSearchStatus");

const selectedImagePreview = document.getElementById("selectedImagePreview");
const selectedImageName = document.getElementById("selectedImageName");
const selectedImagePath = document.getElementById("selectedImagePath");
const selectedImageElement = document.getElementById("selectedImageElement");
const removeSelectedImage = document.getElementById("removeSelectedImage");

const editor = document.getElementById("articleContent");

let authChecked = false;
let mediaItems = [];
let mediaLoaded = false;


// Convert saved path into a URL that works from the admin folder
function getPreviewPath(path) {

    if (
        path.startsWith("http://") ||
        path.startsWith("https://") ||
        path.startsWith("/")
    ) {
        return path;
    }

    if (path.startsWith("../")) {
        return path;
    }

    return "../" + path.replace(/^\.?\//, "");
}


// Load Media Library images from Firestore
async function loadMediaImages() {

    try {

        imageSearchStatus.textContent = "Loading Media Library images...";

        const snapshot = await getDocs(collection(db, "media"));

        mediaItems = snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
        }));

        mediaLoaded = true;

        imageSearchStatus.textContent =
            mediaItems.length > 0
                ? "Type an image name to search your saved images."
                : "No images found. First add images in Media Library.";

    } catch (error) {

        console.error("Media loading error:", error);

        imageSearchStatus.textContent =
            "Could not load Media Library. Please refresh the page.";

    }

}


// Select an image
function selectImage(item) {

    imageNameInput.value = item.name || "";
    imagePathInput.value = item.path || "";

    selectedImageName.textContent = item.name || "Untitled Image";
    selectedImagePath.textContent = "Path: " + (item.path || "");

    selectedImageElement.src = getPreviewPath(item.path || "");
    selectedImageElement.alt = item.name || "Selected image";

    selectedImagePreview.style.display = "block";

    imageSearchResults.innerHTML = "";

    imageSearchStatus.textContent = "Image selected successfully!";

    selectedImageElement.onerror = function () {

        this.removeAttribute("src");

        imageSearchStatus.textContent =
            "Image preview could not be loaded. Check its saved path.";

    };

}


// Remove selected image
function clearImageSelection() {

    imageNameInput.value = "";
    imagePathInput.value = "";

    selectedImagePreview.style.display = "none";

    selectedImageElement.removeAttribute("src");

    imageSearchResults.innerHTML = "";

    imageSearchStatus.textContent =
        "Type an image name saved in Media Library.";

}


// Search images by name
function searchMediaImages() {

    const searchText = imageNameInput.value.trim().toLowerCase();

    imagePathInput.value = "";
    selectedImagePreview.style.display = "none";
    selectedImageElement.removeAttribute("src");
    imageSearchResults.innerHTML = "";

    if (!mediaLoaded) {
        imageSearchStatus.textContent = "Media Library is still loading...";
        return;
    }

    if (!searchText) {
        imageSearchStatus.textContent =
            "Type an image name saved in Media Library.";
        return;
    }

    const matches = mediaItems.filter(item =>
        (item.name || "").toLowerCase().includes(searchText)
    );

    if (matches.length === 0) {

        imageSearchStatus.textContent =
            "No matching image found. Check the name in Media Library.";

        return;

    }

    // Automatically select if only one image matches
    if (matches.length === 1) {

        selectImage(matches[0]);

        return;

    }

    imageSearchStatus.textContent =
        matches.length + " images found. Select the correct image below.";

    // Show matching image choices
    matches.forEach(item => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "image-result";

        const image = document.createElement("img");

        image.src = getPreviewPath(item.path || "");
        image.alt = item.name || "Saved image";
        image.loading = "lazy";

        image.onerror = function () {
            this.style.display = "none";
        };

        const name = document.createElement("strong");

        name.textContent = item.name || "Untitled Image";

        button.append(image, name);

        button.addEventListener("click", () => {
            selectImage(item);
        });

        imageSearchResults.appendChild(button);

    });

}


// Search whenever the name changes
imageNameInput.addEventListener("input", searchMediaImages);


// Remove image button
removeSelectedImage.addEventListener("click", clearImageSelection);


// Check admin login
onAuthStateChanged(auth, async (user) => {

    authChecked = true;

    if (!user) {

        window.location.href = "login.html";

        return;

    }

    await loadMediaImages();

});


// Save article to Firestore
async function saveArticle(status) {

    if (!authChecked || !auth.currentUser) {

        alert("Please login to your admin account first.");

        return;

    }

    const title = document.getElementById("articleTitle").value.trim();

    const category = document.getElementById("articleCategory").value;

    const description = document.getElementById("articleDescription").value.trim();

    const image = imagePathInput.value.trim();

    const content = editor.innerHTML.trim();

    const plainContent = editor.innerText.trim();


    if (!title || !category || !description || !plainContent) {

        alert("Please fill in all required fields.");

        return;

    }


    // Do not save an image name without selecting a matching image
    if (imageNameInput.value.trim() && !image) {

        alert("Please select an image from the Media Library first.");

        imageNameInput.focus();

        return;

    }


    const article = {

        title: title,

        category: category,

        description: description,

        image: image,

        content: content,

        date: new Date().toISOString().split("T")[0],

        status: status,

        createdAt: new Date().toISOString()

    };


    saveDraftBtn.disabled = true;

    const publishButton = articleForm.querySelector(
        'button[type="submit"]'
    );

    if (publishButton) {
        publishButton.disabled = true;
    }


    try {

        await addDoc(collection(db, "articles"), article);

        if (status === "draft") {

            alert("Article saved as draft in Firebase!");

        } else {

            alert("Article published successfully to Firebase!");

        }

        articleForm.reset();

        editor.innerHTML = "";

        clearImageSelection();


    } catch (error) {

        console.error("Firestore error:", error);

        alert("Article could not be saved: " + error.message);


    } finally {

        saveDraftBtn.disabled = false;

        if (publishButton) {
            publishButton.disabled = false;
        }

    }

}


// Save Draft button
saveDraftBtn.addEventListener("click", () => {

    saveArticle("draft");

});


// Publish Article button
articleForm.addEventListener("submit", (event) => {

    event.preventDefault();

    saveArticle("published");

});
