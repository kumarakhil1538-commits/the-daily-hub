
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    addDoc,
    collection
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


const articleForm = document.getElementById("articleForm");
const saveDraftBtn = document.getElementById("saveDraftBtn");

let authChecked = false;


// Check admin login
onAuthStateChanged(auth, (user) => {
    authChecked = true;

    if (!user) {
        window.location.href = "login.html";
    }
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
    const image = document.getElementById("articleImage").value.trim();
    const editor = document.getElementById("articleContent");
    const content = editor.innerHTML.trim();
    const plainContent = editor.innerText.trim();

    if (!title || !category || !description || !plainContent) {
        alert("Please fill in all required fields.");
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
