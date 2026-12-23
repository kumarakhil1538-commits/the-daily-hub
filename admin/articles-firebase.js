
import { db } from "./firebase-config.js";

import {
    collection,
    getDocs,
    deleteDoc,
    updateDoc,
    doc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

async function loadFirebaseArticles() {
    try {
        const snapshot = await getDocs(collection(db, "articles"));

        const articles = snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
        }));

        articles.sort((a, b) =>
            (b.createdAt || b.date || "").localeCompare(
                a.createdAt || a.date || ""
            )
        );

        // Dashboard statistics
        const total = document.getElementById("totalArticles");
        const publishedCount = document.getElementById("publishedArticles");
        const draftCount = document.getElementById("draftArticles");
        const categoryCount = document.getElementById("totalCategories");

        if (total) total.textContent = articles.length;

        if (publishedCount) {
            publishedCount.textContent =
                articles.filter(a => a.status === "published").length;
        }

        if (draftCount) {
            draftCount.textContent =
                articles.filter(a => a.status !== "published").length;
        }

        if (categoryCount) {
            categoryCount.textContent =
                new Set(articles.map(a => a.category)).size;
        }

        // Dashboard latest articles
        const dashboardTable = document.getElementById("articlesTable");

        if (dashboardTable) {
            dashboardTable.innerHTML = "";

            if (articles.length === 0) {
                dashboardTable.innerHTML =
                    '<tr><td colspan="5">No articles saved yet.</td></tr>';
            }

            articles.slice(0, 5).forEach(article => {
                const row = document.createElement("tr");

                const title = document.createElement("td");
                title.textContent = article.title || "";

                const category = document.createElement("td");
                category.textContent = article.category || "";

                const date = document.createElement("td");
                date.textContent = article.date || "";

                const status = document.createElement("td");
                status.textContent = article.status || "draft";

                const action = document.createElement("td");
                action.textContent = "See All Articles";

                row.append(title, category, date, status, action);
                dashboardTable.appendChild(row);
            });
        }

        // All Articles page
        const allTable = document.getElementById("allArticlesTable");

        if (allTable) {
            allTable.innerHTML = "";

            if (articles.length === 0) {
                allTable.innerHTML =
                    '<tr><td colspan="6">No articles saved yet.</td></tr>';
            }

            articles.forEach(article => {
                const row = document.createElement("tr");

                const title = document.createElement("td");
                title.textContent = article.title || "";

                const category = document.createElement("td");
                category.textContent = article.category || "";

                const date = document.createElement("td");
                date.textContent = article.date || "";

                const status = document.createElement("td");
                status.textContent = article.status || "draft";

                // Article Views
                const views = document.createElement("td");
                views.textContent = `${Math.max(0, Number(article.views) || 0)} Views`;

                const action = document.createElement("td");

                // Publish Button - Draft Articles Only
                if (article.status !== "published") {
                    const publishButton = document.createElement("button");

                    publishButton.textContent = "Publish";
                    publishButton.className = "edit-btn";
                    publishButton.style.marginRight = "8px";
                    publishButton.style.background = "#16834a";
                    publishButton.style.color = "#ffffff";
                    publishButton.style.border = "1px solid #16834a";

                    publishButton.addEventListener("click", async () => {
                        const confirmed = confirm(
                            "Are you sure you want to publish this article?"
                        );

                        if (!confirmed) return;

                        publishButton.disabled = true;
                        publishButton.textContent = "Publishing...";

                        try {
                            await updateDoc(
                                doc(db, "articles", article.id),
                                {
                                    status: "published"
                                }
                            );

                            alert("Article published successfully!");

                            await loadFirebaseArticles();

                        } catch (error) {
                            console.error("Publish error:", error);

                            alert(
                                "Could not publish article: " + error.message
                            );

                            publishButton.disabled = false;
                            publishButton.textContent = "Publish";
                        }
                    });

                    action.appendChild(publishButton);
                }

                // Edit Button
                const editButton = document.createElement("button");

                editButton.textContent = "Edit";
                editButton.className = "edit-btn";
                editButton.style.marginRight = "8px";

                editButton.addEventListener("click", () => {
                    window.location.href =
                        `edit-article.html?id=${encodeURIComponent(article.id)}`;
                });

                action.appendChild(editButton);

                // Delete Button
                const deleteButton = document.createElement("button");

                deleteButton.textContent = "Delete";
                deleteButton.className = "edit-btn";

                deleteButton.addEventListener("click", async () => {
                    if (!confirm(
                        "Are you sure you want to delete this article?"
                    )) {
                        return;
                    }

                    deleteButton.disabled = true;

                    try {
                        await deleteDoc(doc(db, "articles", article.id));

                        alert("Article deleted successfully!");

                        await loadFirebaseArticles();

                    } catch (error) {
                        console.error(error);

                        alert(
                            "Could not delete article: " + error.message
                        );

                        deleteButton.disabled = false;
                    }
                });

                action.appendChild(deleteButton);

                row.append(title, category, date, status, views, action);
                allTable.appendChild(row);
            });
        }

    } catch (error) {
        console.error("Firebase articles loading error:", error);

        alert("Articles could not be loaded: " + error.message);
    }
}

loadFirebaseArticles();
