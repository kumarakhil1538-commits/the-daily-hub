
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const ADMIN_UID = "sl9QeTelXJfGz9LhOPALrUc82QH3";

const params = new URLSearchParams(window.location.search);
const articleId = params.get("id");

const form = document.getElementById("editArticleForm");
const editor = document.getElementById("articleContent");
const updateButton = document.getElementById("updateArticleBtn");

let articleRef = null;

if (!articleId) {
    alert("Article ID is missing.");
    window.location.replace("articles.html");
}

onAuthStateChanged(auth, async (user) => {

    if (!user || user.uid !== ADMIN_UID) {
        window.location.replace("login.html");
        return;
    }

    if (!articleId) return;

    articleRef = doc(db, "articles", articleId);

    try {
        updateButton.disabled = true;
        updateButton.textContent = "Loading Article...";

        const snapshot = await getDoc(articleRef);

        if (!snapshot.exists()) {
            alert("Article not found!");
            window.location.replace("articles.html");
            return;
        }

        const article = snapshot.data();

        document.getElementById("editTitle").value =
            article.title || "";

        document.getElementById("editCategory").value =
            article.category || "";

        document.getElementById("editDescription").value =
            article.description || "";

        document.getElementById("editImage").value =
            article.image || "";

        editor.innerHTML = article.content || "";

        updateButton.disabled = false;
        updateButton.textContent = "Save Changes";

    } catch (error) {
        console.error("Article loading error:", error);
        alert("Could not load article: " + error.message);

        updateButton.disabled = true;
        updateButton.textContent = "Loading Failed";
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!articleRef) {
        alert("Article is not loaded yet.");
        return;
    }

    const title = document.getElementById("editTitle").value.trim();
    const category = document.getElementById("editCategory").value;
    const description = document.getElementById("editDescription").value.trim();
    const image = document.getElementById("editImage").value.trim();
    const content = editor.innerHTML.trim();

    if (!title || !category || !description || !editor.innerText.trim()) {
        alert("Please fill in all required fields.");
        return;
    }

    try {
        updateButton.disabled = true;
        updateButton.textContent = "Updating...";

        await updateDoc(articleRef, {
            title,
            category,
            description,
            image,
            content
        });

        alert("Article updated successfully!");

        window.location.href = "articles.html";

    } catch (error) {
        console.error("Article update error:", error);

        alert("Could not update article: " + error.message);

        updateButton.disabled = false;
        updateButton.textContent = "Save Changes";
    }
});
