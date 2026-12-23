
import { db } from "./firebase-config.js";

import {
    collection,
    getDocs,
    deleteDoc,
    updateDoc,
    doc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


// ======================================
// LOAD FIREBASE ARTICLES
// ======================================

async function loadFirebaseArticles() {

    const totalArticlesElement = document.getElementById("totalArticles");
    const publishedArticlesElement = document.getElementById("publishedArticles");
    const draftArticlesElement = document.getElementById("draftArticles");
    const totalCategoriesElement = document.getElementById("totalCategories");

    const dashboardTable = document.getElementById("articlesTable");
    const allTable = document.getElementById("allArticlesTable");

    try {

        const querySnapshot = await getDocs(collection(db, "articles"));

        let articles = [];

        querySnapshot.forEach((item) => {
            articles.push({
                id: item.id,
                ...item.data()
            });
        });

        // Sort articles by date
        articles.sort((a, b) => {
            const dateA = new Date(a.createdAt || a.date || 0);
            const dateB = new Date(b.createdAt || b.date || 0);

            return dateB - dateA;
        });


        // ======================================
        // DASHBOARD STATISTICS
        // ======================================

        const totalArticles = articles.length;

        const publishedArticles = articles.filter(
            article => article.status === "published"
        ).length;

        const draftArticles = articles.filter(
            article => article.status !== "published"
        ).length;

        const categories = new Set(
            articles.map(article => article.category).filter(Boolean)
        );

        if (totalArticlesElement) {
            totalArticlesElement.textContent = totalArticles;
        }

        if (publishedArticlesElement) {
            publishedArticlesElement.textContent = publishedArticles;
        }

        if (draftArticlesElement) {
            draftArticlesElement.textContent = draftArticles;
        }

        if (totalCategoriesElement) {
            totalCategoriesElement.textContent = categories.size;
        }


        // ======================================
        // EMPTY TABLE HELPER
        // ======================================

        function showEmptyRow(table, colspan) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = colspan;
            cell.textContent = "No articles saved yet.";

            row.appendChild(cell);
            table.appendChild(row);
        }


        // ======================================
        // DASHBOARD LATEST ARTICLES
        // ======================================

        if (dashboardTable) {

            dashboardTable.innerHTML = "";

            if (articles.length === 0) {

                showEmptyRow(dashboardTable, 5);

            } else {

                articles.slice(0, 5).forEach((article) => {

                    const row = document.createElement("tr");

                    const title = document.createElement("td");
                    title.textContent = article.title || "Untitled";

                    const category = document.createElement("td");
                    category.textContent = article.category || "Uncategorized";

                    const date = document.createElement("td");
                    date.textContent = article.date || "N/A";

                    const status = document.createElement("td");
                    status.textContent = article.status || "draft";

                    const action = document.createElement("td");
                    action.textContent = "—";

                    row.appendChild(title);
                    row.appendChild(category);
                    row.appendChild(date);
                    row.appendChild(status);
                    row.appendChild(action);

                    dashboardTable.appendChild(row);

                });
            }
        }


        // ======================================
        // ALL ARTICLES TABLE
        // ======================================

        if (allTable) {

            allTable.innerHTML = "";

            if (articles.length === 0) {

                showEmptyRow(allTable, 6);

            } else {

                articles.forEach((article) => {

                    const row = document.createElement("tr");


                    // Article Title
                    const title = document.createElement("td");
                    title.textContent = article.title || "Untitled";


                    // Category
                    const category = document.createElement("td");
                    category.textContent = article.category || "Uncategorized";


                    // Date
                    const date = document.createElement("td");
                    date.textContent = article.date || "N/A";


                    // Status
                    const status = document.createElement("td");
                    status.textContent = article.status || "draft";


                    // Views
                    const views = document.createElement("td");

                    const totalViews = Math.max(
                        0,
                        Number(article.views) || 0
                    );

                    views.textContent = totalViews + " Views";
                    views.className = "views-cell";
                    views.style.whiteSpace = "nowrap";
                    views.style.textAlign = "center";


                    // Action
                    const action = document.createElement("td");


                    // ======================================
                    // PUBLISH BUTTON
                    // ======================================

                    if (article.status !== "published") {

                        const publishButton = document.createElement("button");

                        publishButton.textContent = "Publish";

                        publishButton.style.backgroundColor = "#16834a";
                        publishButton.style.color = "#ffffff";
                        publishButton.style.border = "none";
                        publishButton.style.padding = "7px 12px";
                        publishButton.style.borderRadius = "5px";
                        publishButton.style.cursor = "pointer";
                        publishButton.style.marginRight = "5px";

                        publishButton.addEventListener("click", async () => {

                            const confirmPublish = confirm(
                                "Are you sure you want to publish this article?"
                            );

                            if (!confirmPublish) return;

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

                                alert("Unable to publish article.");

                            }

                        });

                        action.appendChild(publishButton);
                    }


                    // ======================================
                    // EDIT BUTTON
                    // ======================================

                    const editButton = document.createElement("button");

                    editButton.textContent = "Edit";

                    editButton.style.padding = "7px 12px";
                    editButton.style.marginRight = "5px";
                    editButton.style.cursor = "pointer";

                    editButton.addEventListener("click", () => {

                        window.location.href =
                            "edit-article.html?id=" + encodeURIComponent(article.id);

                    });

                    action.appendChild(editButton);


                    // ======================================
                    // DELETE BUTTON
                    // ======================================

                    const deleteButton = document.createElement("button");

                    deleteButton.textContent = "Delete";

                    deleteButton.style.backgroundColor = "#dc3545";
                    deleteButton.style.color = "#ffffff";
                    deleteButton.style.border = "none";
                    deleteButton.style.padding = "7px 12px";
                    deleteButton.style.borderRadius = "5px";
                    deleteButton.style.cursor = "pointer";

                    deleteButton.addEventListener("click", async () => {

                        const confirmDelete = confirm(
                            "Are you sure you want to delete this article?"
                        );

                        if (!confirmDelete) return;

                        try {

                            await deleteDoc(
                                doc(db, "articles", article.id)
                            );

                            alert("Article deleted successfully!");

                            await loadFirebaseArticles();

                        } catch (error) {

                            console.error("Delete error:", error);

                            alert("Unable to delete article.");

                        }

                    });

                    action.appendChild(deleteButton);


                    // Add all cells to row
                    row.appendChild(title);
                    row.appendChild(category);
                    row.appendChild(date);
                    row.appendChild(status);
                    row.appendChild(views);
                    row.appendChild(action);

                    allTable.appendChild(row);

                });
            }
        }

    } catch (error) {

        console.error("Firebase Articles Error:", error);

        alert("Unable to load articles from Firebase.");

    }

}


// ======================================
// LOAD ARTICLES WHEN PAGE OPENS
// ======================================

loadFirebaseArticles();
