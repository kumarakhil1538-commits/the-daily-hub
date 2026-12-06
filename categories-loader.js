
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const ADMIN_UID = "sl9QeTelXJfGz9LhOPALrUc82QH3";

const categorySelects = [
    document.getElementById("articleCategory"),
    document.getElementById("editCategory")
].filter(Boolean);

async function loadCategories() {
    for (const select of categorySelects) {
        select.innerHTML = '<option value="">Loading categories...</option>';
    }

    try {
        const snapshot = await getDocs(collection(db, "categories"));

        const categories = snapshot.docs
            .map(item => item.data().name)
            .filter(name => typeof name === "string" && name.trim())
            .sort((a, b) => a.localeCompare(b));

        categorySelects.forEach(select => {
            // Preserve an already selected category on the Edit page
            const previousValue = select.value;

            select.innerHTML = '<option value="">Select Category</option>';

            categories.forEach(name => {
                const option = document.createElement("option");
                option.value = name;
                option.textContent = name;
                select.appendChild(option);
            });

            if (categories.includes(previousValue)) {
                select.value = previousValue;
            }

            if (categories.length === 0) {
                select.innerHTML =
                    '<option value="">No categories found</option>';
            }
        });

    } catch (error) {
        console.error("Categories loading error:", error);

        categorySelects.forEach(select => {
            select.innerHTML =
                '<option value="">Could not load categories</option>';
        });
    }
}

onAuthStateChanged(auth, async (user) => {
    if (!user || user.uid !== ADMIN_UID) {
        window.location.replace("login.html");
        return;
    }

    await loadCategories();
});
