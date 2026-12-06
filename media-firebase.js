
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const ADMIN_UID = "sl9QeTelXJfGz9LhOPALrUc82QH3";

const mediaForm = document.getElementById("mediaForm");
const mediaName = document.getElementById("mediaName");
const mediaPath = document.getElementById("mediaPath");
const mediaGrid = document.getElementById("mediaGrid");

let isAdmin = false;

// Admin authentication
onAuthStateChanged(auth, async (user) => {
    if (!user || user.uid !== ADMIN_UID) {
        window.location.replace("login.html");
        return;
    }

    isAdmin = true;
    await loadMedia();
});

// Load saved images
async function loadMedia() {
    try {
        mediaGrid.textContent = "Loading images...";

        const snapshot = await getDocs(collection(db, "media"));

        const mediaItems = snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
        }));

        mediaItems.sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
        });

        mediaGrid.innerHTML = "";

        if (mediaItems.length === 0) {
            mediaGrid.textContent = "No images added yet.";
            return;
        }

        mediaItems.forEach(item => {
            const card = document.createElement("div");
            card.className = "media-card";

            const image = document.createElement("img");
            const savedPath = item.path || "";

            if (
                savedPath.startsWith("http://") ||
                savedPath.startsWith("https://") ||
                savedPath.startsWith("/")
            ) {
                image.src = savedPath;
            } else if (savedPath.startsWith("../")) {
                image.src = savedPath;
            } else {
                image.src = "../" + savedPath.replace(/^\.?\//, "");
            }
            image.alt = item.name || "Saved image";
            image.loading = "lazy";

            image.onerror = () => {
                image.alt = "Image could not be loaded";
                image.removeAttribute("src");
            };

            const name = document.createElement("h3");
            name.textContent = item.name || "Untitled Image";

            const path = document.createElement("p");
            path.textContent = item.path || "";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "edit-btn";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async () => {
                if (!confirm("Are you sure you want to delete this image record?")) {
                    return;
                }

                deleteButton.disabled = true;

                try {
                    await deleteDoc(doc(db, "media", item.id));
                    alert("Image record deleted successfully!");
                    await loadMedia();
                } catch (error) {
                    console.error(error);
                    alert("Could not delete image: " + error.message);
                    deleteButton.disabled = false;
                }
            });

            card.append(image, name, path, deleteButton);
            mediaGrid.appendChild(card);
        });

    } catch (error) {
        console.error("Media loading error:", error);
        mediaGrid.textContent = "Could not load images.";
        alert("Could not load media: " + error.message);
    }
}

// Save new image path
mediaForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isAdmin) {
        alert("Admin access required.");
        return;
    }

    const name = mediaName.value.trim();
    const path = mediaPath.value.trim();

    if (!name || !path) {
        alert("Please enter image name and path.");
        return;
    }

    if (/^(javascript|data|vbscript):/i.test(path)) {
        alert("Please enter a valid image path.");
        return;
    }

    const submitButton = mediaForm.querySelector('button[type="submit"]');

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Saving...";

        await addDoc(collection(db, "media"), {
            name: name,
            path: path,
            createdAt: serverTimestamp()
        });

        alert("Image saved successfully!");

        mediaForm.reset();
        await loadMedia();

    } catch (error) {
        console.error("Media saving error:", error);
        alert("Could not save image: " + error.message);

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "+ Add Image";
    }
});
