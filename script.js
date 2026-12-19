
import { db } from "./admin/firebase-config.js";

import {
    collection,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// THE DAILY HUB - JAVASCRIPT

// GLOBAL VARIABLES

let allArticles = [];
let selectedCategory = "all";
let currentArticles = [];
let showAllArticles = false;


// FOOTER YEAR

const copyright = document.querySelector(".copyright");

if (copyright) {
    copyright.textContent =
        `© ${new Date().getFullYear()} The Daily Hub. All rights reserved.`;
}


// LOAD ARTICLES

async function loadArticles() {

    const articleGrid = document.querySelector(".article-grid");

    if (!articleGrid) return;

    try {

        const articlesQuery = query(
            collection(db, "articles"),
            where("status", "==", "published")
        );

        const snapshot = await getDocs(articlesQuery);

        allArticles = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Latest articles first
        allArticles.sort((a, b) =>
            new Date(b.date) - new Date(a.date)
        );

        updateFeaturedArticle();

        displayArticles(allArticles);

        updatePopularPosts();
        updateRecentPosts();

    } catch (error) {

        console.error("Firebase article loading error:", error);

        articleGrid.textContent =
            "Articles could not be loaded. Please try again.";

    }
}


// FEATURED ARTICLE

function updateFeaturedArticle() {

    const featured = allArticles[0];

    if (!featured) return;

    const image = document.querySelector(".featured-image img");
    const category = document.querySelector(".featured-info .post-category");
    const title = document.querySelector(".featured-info h2");
    const description = document.querySelector(".featured-info p");
    const link = document.querySelector(".featured-info .read-more");

    if (image) {
        image.src = featured.image || "images/ai.jpeg";
        image.alt = featured.title || "Featured article";
    }

    if (category) {
        category.textContent = featured.category || "General";
    }

    if (title) {
        title.textContent = featured.title || "Featured Article";
    }

    if (description) {
        description.textContent = featured.description || "";
    }

    if (link) {
        link.href = `article.html?id=${encodeURIComponent(featured.id)}`;
        link.textContent = "Read More →";
        link.style.display = "inline-block";
    }
}


// DISPLAY ARTICLES - ONLY 5 INITIALLY

function displayArticles(articles, expandAll = false) {

    const articleGrid = document.querySelector(".article-grid");

    if (!articleGrid) return;

    // Remove old button
    const oldButton = document.getElementById("showAllArticlesBtn");

    if (oldButton) {
        oldButton.remove();
    }

    // Do not repeat featured article
    const featured = allArticles[0];

    currentArticles = articles.filter(article =>
        !featured || article.id !== featured.id
    );

    showAllArticles = expandAll;

    renderArticleGrid();

}


// RENDER ARTICLE GRID

function renderArticleGrid() {

    const articleGrid = document.querySelector(".article-grid");

    if (!articleGrid) return;

    // Remove previously created Show All / Show Less button
    const oldButton = document.getElementById("showAllArticlesBtn");

    if (oldButton) {
        oldButton.remove();
    }

    articleGrid.innerHTML = "";

    if (currentArticles.length === 0) {

        articleGrid.textContent = "No articles found.";

        return;

    }

    // Show 5 articles or all articles
    const articlesToShow = showAllArticles
        ? currentArticles
        : currentArticles.slice(0, 5);


    articlesToShow.forEach(article => {

        const card = document.createElement("article");

        card.className = "article-card";
        card.style.cursor = "pointer";

        card.addEventListener("click", function (event) {

            if (event.target.closest("a")) return;

            window.location.href =
                `article.html?id=${encodeURIComponent(article.id)}`;

        });


        // Article Image

        const image = document.createElement("img");

        image.className = "article-image";
        image.src = article.image || "images/ai.jpg";
        image.alt = article.title || "Article cover";
        image.loading = "lazy";

        image.onerror = function () {
            this.style.display = "none";
        };


        // Article Information

        const info = document.createElement("div");

        info.className = "article-info";


        // Category

        const category = document.createElement("span");

        category.textContent = article.category || "General";


        // Title

        const title = document.createElement("h3");

        title.textContent = article.title || "Untitled Article";


        // Description

        const description = document.createElement("p");

        description.textContent =
            article.description || "Read this article to learn more.";


        // Read More Link

        info.append(category, title, description);

        const link = document.createElement("a");

        link.href = `article.html?id=${encodeURIComponent(article.id)}`;
        link.textContent = "Read More →";

        info.appendChild(link);

        card.append(image, info);

        articleGrid.appendChild(card);

    });


    // SHOW ALL / SHOW LESS BUTTON

    if (currentArticles.length > 5) {

        const button = document.createElement("button");

        button.id = "showAllArticlesBtn";
        button.type = "button";

        button.textContent = showAllArticles
            ? "Show Less ↑"
            : "Show All Articles →";

        // Button styling

        button.style.display = "block";
        button.style.margin = "30px auto";
        button.style.padding = "13px 30px";
        button.style.background = "#c69b45";
        button.style.color = "#ffffff";
        button.style.border = "none";
        button.style.borderRadius = "6px";
        button.style.fontSize = "15px";
        button.style.fontWeight = "600";
        button.style.cursor = "pointer";
        button.style.transition = "0.3s ease";

        button.addEventListener("mouseenter", function () {
            this.style.background = "#a77d2e";
        });

        button.addEventListener("mouseleave", function () {
            this.style.background = "#c69b45";
        });

        button.addEventListener("click", function () {

            showAllArticles = !showAllArticles;

            renderArticleGrid();

            if (!showAllArticles) {

                const latest = document.getElementById("latest");

                if (latest) {
                    latest.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }

            }

        });

        articleGrid.insertAdjacentElement("afterend", button);

    }

}


// SEARCH ARTICLES

function searchArticles() {

    const mainSearch = document.getElementById("searchInput");

    const searchValue = (
        mainSearch ? mainSearch.value : ""
    ).toLowerCase().trim();

    const filteredArticles = allArticles.filter(article => {

        const category = (article.category || "").toLowerCase();

        const title = (article.title || "").toLowerCase();

        const description = (article.description || "").toLowerCase();

        const matchesSearch =
            title.includes(searchValue) ||
            category.includes(searchValue) ||
            description.includes(searchValue);

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory.toLowerCase();

        return matchesSearch && matchesCategory;

    });

    displayArticles(filteredArticles);

}


// CONNECT BOTH SEARCH BOXES

const mainSearch = document.getElementById("searchInput");

const sidebarSearch = document.querySelector(".sidebar-search input");


if (mainSearch) {

    mainSearch.addEventListener("input", function () {

        if (sidebarSearch) {
            sidebarSearch.value = this.value;
        }

        searchArticles();

    });

}


if (sidebarSearch) {

    sidebarSearch.addEventListener("input", function () {

        if (mainSearch) {
            mainSearch.value = this.value;
        }

        searchArticles();

    });

}


// CATEGORY FILTERING

function filterByCategory(category) {

    selectedCategory = category.toLowerCase();

    if (mainSearch) {
        mainSearch.value = "";
    }

    if (sidebarSearch) {
        sidebarSearch.value = "";
    }

    searchArticles();

    const latest = document.getElementById("latest");

    if (latest) {
        latest.scrollIntoView({
            behavior: "smooth"
        });
    }

}


// NAVIGATION CATEGORY LINKS

const navbarLinks = document.querySelectorAll(".navbar a");

navbarLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        const text = this.textContent.trim().toLowerCase();

        if (text === "home") {

            event.preventDefault();

            selectedCategory = "all";

            if (mainSearch) mainSearch.value = "";
            if (sidebarSearch) sidebarSearch.value = "";

            displayArticles(allArticles);

            document.querySelectorAll(".navbar a").forEach(item =>
                item.classList.remove("active")
            );

            this.classList.add("active");

            return;

        }


        if (text === "more articles") {

            event.preventDefault();

            selectedCategory = "all";

            if (mainSearch) mainSearch.value = "";
            if (sidebarSearch) sidebarSearch.value = "";

            displayArticles(allArticles, true);

            return;

        }


        event.preventDefault();

        filterByCategory(
            text === "ai & tools" ? "AI & Tools" : text
        );

        document.querySelectorAll(".navbar a").forEach(item =>
            item.classList.remove("active")
        );

        this.classList.add("active");

    });

});


// SIDEBAR CATEGORY LINKS

const categoryLinks = document.querySelectorAll(".category-list a");

categoryLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        const text = this.textContent.trim();

        const category = text.replace(/^[^\w]+/, "").trim();

        filterByCategory(category);

    });

});


// POPULAR POSTS

function updatePopularPosts() {

    const widgets = document.querySelectorAll(".sidebar-widget");

    let popularWidget = null;

    widgets.forEach(widget => {

        const heading = widget.querySelector("h3");

        if (
            heading &&
            heading.textContent.trim() === "Popular Posts"
        ) {
            popularWidget = widget;
        }

    });

    if (!popularWidget) return;

    popularWidget.querySelectorAll(".popular-post").forEach(post =>
        post.remove()
    );

    // Display latest 3 published articles

    allArticles.slice(0, 3).forEach(article => {

        const post = document.createElement("div");

        post.className = "popular-post";
        post.style.cursor = "pointer";

        const image = document.createElement("img");

        image.src = article.image || "images/ai.jpeg";
        image.alt = article.title || "Article image";
        image.loading = "lazy";

        image.onerror = function () {
            this.style.display = "none";
        };

        const info = document.createElement("div");

        const link = document.createElement("a");

        link.href = `article.html?id=${encodeURIComponent(article.id)}`;
        link.textContent = article.title || "Untitled Article";

        const category = document.createElement("span");

        category.textContent = article.category || "General";

        info.append(link, category);

        post.append(image, info);

        post.addEventListener("click", function (event) {

            if (event.target.closest("a")) return;

            window.location.href = link.href;

        });

        popularWidget.appendChild(post);

    });

}


// RECENT POSTS

function updateRecentPosts() {

    const widgets = document.querySelectorAll(".sidebar-widget");

    let recentWidget = null;

    widgets.forEach(widget => {

        const heading = widget.querySelector("h3");

        if (
            heading &&
            heading.textContent.trim() === "Recent Posts"
        ) {
            recentWidget = widget;
        }

    });

    if (!recentWidget) return;

    const list = recentWidget.querySelector(".recent-posts");

    if (!list) return;

    list.innerHTML = "";

    // Display latest 5 published articles

    allArticles.slice(0, 5).forEach(article => {

        const item = document.createElement("li");

        const link = document.createElement("a");

        link.href = `article.html?id=${encodeURIComponent(article.id)}`;
        link.textContent = article.title || "Untitled Article";

        item.appendChild(link);

        list.appendChild(item);

    });

}


// START WEBSITE

loadArticles();

console.log("The Daily Hub is ready!");
