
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
    query,
    orderBy,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const ADMIN_UID = "sl9QeTelXJfGz9LhOPALrUc82QH3";

const form = document.getElementById("categoryForm");
const nameInput = document.getElementById("categoryName");
const descriptionInput = document.getElementById("categoryDescription");
const table = document.getElementById("categoriesTable");

let isAdmin = false;

onAuthStateChanged(auth, async (user) => {
    if (!user || user.uid !== ADMIN_UID) {
        window.location.replace("login.html");
        return;
    }

    isAdmin = true;
    await loadCategories();
});

async function loadCategories() {
    try {
        table.innerHTML = "<tr><td colspan='3'>Loading...</td></tr>";

        const categoriesQuery = query(
            collection(db, "categories"),
            orderBy("createdAt", "desc")
        );

        const snapshot = await getDocs(categoriesQuery);

        table.innerHTML = "";

        if (snapshot.empty) {
            table.innerHTML =
                "<tr><td colspan='3'>No categories added yet.</td></tr>";
            return;
        }

        snapshot.forEach((item) => {
            const category = item.data();

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            nameCell.textContent = category.name || "";

            const descriptionCell = document.createElement("td");
            descriptionCell.textContent = category.description || "";

            const actionCell = document.createElement("td");

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "edit-btn";

            deleteButton.addEventListener("click", async () => {
                if (!confirm("Are you sure you want to delete this category?")) {
                    return;
                }

                deleteButton.disabled = true;

                try {
                    await deleteDoc(doc(db, "categories", item.id));
                    alert("Category deleted successfully!");
                    await loadCategories();
                } catch (error) {
                    console.error(error);
                    alert("Could not delete category: " + error.message);
                    deleteButton.disabled = false;
                }
            });

            actionCell.appendChild(deleteButton);

            row.append(nameCell, descriptionCell, actionCell);
            table.appendChild(row);
        });

    } catch (error) {
        console.error("Category loading error:", error);
        table.innerHTML =
            "<tr><td colspan='3'>Could not load categories.</td></tr>";
        alert("Could not load categories: " + error.message);
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isAdmin) {
        alert("Admin access required.");
        return;
    }

    const name = nameInput.value.trim();
    const description = descriptionInput.value.trim();

    if (!name) {
        alert("Please enter a category name.");
        return;
    }

    const submitButton = form.querySelector("button[type='submit']");

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Saving...";

        const snapshot = await getDocs(collection(db, "categories"));

        const duplicate = snapshot.docs.some(item =>
            (item.data().name || "").toLowerCase() === name.toLowerCase()
        );

        if (duplicate) {
            alert("This category already exists.");
            return;
        }

        await addDoc(collection(db, "categories"), {
            name,
            description,
            createdAt: serverTimestamp()
        });

        alert("Category added successfully!");

        form.reset();
        await loadCategories();

    } catch (error) {
        console.error("Category saving error:", error);
        alert("Could not save category: " + error.message);

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "+ Add Category";
    }
});
