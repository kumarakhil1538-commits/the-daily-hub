
const articleForm = document.getElementById("articleForm");

if (articleForm) {

    const saveDraftBtn = document.getElementById("saveDraftBtn");

    function saveArticle(status) {

        const title = document.getElementById("articleTitle").value.trim();
        const category = document.getElementById("articleCategory").value;
        const description = document.getElementById("articleDescription").value.trim();
        const image = document.getElementById("articleImage").value.trim();
        const content = document.getElementById("articleContent").value.trim();

        if (!title || !category || !description || !content) {
            alert("Please fill in all required fields.");
            return;
        }

        const article = {
            id: Date.now(),
            title: title,
            category: category,
            description: description,
            image: image,
            content: content,
            date: new Date().toISOString().split("T")[0],
            status: status
        };

        let articles = JSON.parse(localStorage.getItem("adminArticles")) || [];

        articles.push(article);

        localStorage.setItem("adminArticles", JSON.stringify(articles));

        if (status === "draft") {
            alert("Article saved as draft!");
        } else {
            alert("Article published in admin preview!");
        }

        articleForm.reset();
    }

    saveDraftBtn.addEventListener("click", function () {
        saveArticle("draft");
    });

    articleForm.addEventListener("submit", function (event) {
        event.preventDefault();
        saveArticle("published");
    });

}


/* Admin Dashboard: Load Saved Articles */

const articlesTable = document.getElementById("articlesTable");

if (articlesTable) {

    function loadDashboardArticles() {

        const articles = JSON.parse(
            localStorage.getItem("adminArticles")
        ) || [];

        const published = articles.filter(
            article => article.status === "published"
        );

        const drafts = articles.filter(
            article => article.status === "draft"
        );

        const categories = [...new Set(
            articles.map(article => article.category)
        )];

        document.getElementById("totalArticles").textContent =
            articles.length;

        document.getElementById("publishedArticles").textContent =
            published.length;

        document.getElementById("draftArticles").textContent =
            drafts.length;

        document.getElementById("totalCategories").textContent =
            categories.length;


        // Show latest articles first
        articles.sort((a, b) => b.id - a.id);

        // Clear sample rows
        articlesTable.innerHTML = "";


        if (articles.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;
            cell.textContent = "No articles saved yet.";

            row.appendChild(cell);
            articlesTable.appendChild(row);

            return;
        }


        // Display latest 5 articles
        articles.slice(0, 5).forEach(article => {

            const row = document.createElement("tr");

            const titleCell = document.createElement("td");
            titleCell.textContent = article.title;

            const categoryCell = document.createElement("td");
            categoryCell.textContent = article.category;

            const dateCell = document.createElement("td");
            dateCell.textContent = article.date;

            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");
            statusBadge.classList.add("status");

            if (article.status === "published") {
                statusBadge.classList.add("published");
                statusBadge.textContent = "Published";
            } else {
                statusBadge.classList.add("draft");
                statusBadge.textContent = "Draft";
            }

            statusCell.appendChild(statusBadge);


            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.classList.add("edit-btn");
            editButton.textContent = "Edit";


            editButton.addEventListener("click", function () {
                window.location.href = "edit-article.html?id=" + article.id;
            });


            actionCell.appendChild(editButton);


            row.appendChild(titleCell);
            row.appendChild(categoryCell);
            row.appendChild(dateCell);
            row.appendChild(statusCell);
            row.appendChild(actionCell);

            articlesTable.appendChild(row);

        });

    }

    loadDashboardArticles();

}

/* All Articles Page */

const allArticlesTable = document.getElementById("allArticlesTable");

if (allArticlesTable) {

    function loadAllArticles() {

        let articles = JSON.parse(
            localStorage.getItem("adminArticles")
        ) || [];

        // Latest articles first
        articles.sort((a, b) => b.id - a.id);

        allArticlesTable.innerHTML = "";

        if (articles.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;
            cell.textContent = "No articles saved yet.";

            row.appendChild(cell);
            allArticlesTable.appendChild(row);

            return;
        }

        articles.forEach(article => {

            const row = document.createElement("tr");

            const titleCell = document.createElement("td");
            titleCell.textContent = article.title;

            const categoryCell = document.createElement("td");
            categoryCell.textContent = article.category;

            const dateCell = document.createElement("td");
            dateCell.textContent = article.date;

            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");
            statusBadge.classList.add("status");

            if (article.status === "published") {
                statusBadge.classList.add("published");
                statusBadge.textContent = "Published";
            } else {
                statusBadge.classList.add("draft");
                statusBadge.textContent = "Draft";
            }

            statusCell.appendChild(statusBadge);

            const actionCell = document.createElement("td");

            const deleteButton = document.createElement("button");
            deleteButton.classList.add("edit-btn");
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {

                const confirmDelete = confirm(
                    "Are you sure you want to delete this article?"
                );

                if (!confirmDelete) {
                    return;
                }

                const updatedArticles = articles.filter(
                    item => item.id !== article.id
                );

                localStorage.setItem(
                    "adminArticles",
                    JSON.stringify(updatedArticles)
                );

                loadAllArticles();

            });

            actionCell.appendChild(deleteButton);

            row.appendChild(titleCell);
            row.appendChild(categoryCell);
            row.appendChild(dateCell);
            row.appendChild(statusCell);
            row.appendChild(actionCell);

            allArticlesTable.appendChild(row);

        });

    }

    loadAllArticles();

}


/* Edit Article Page */

const editArticleForm = document.getElementById("editArticleForm");

if (editArticleForm) {

    const params = new URLSearchParams(window.location.search);
    const articleId = Number(params.get("id"));

    let articles = JSON.parse(
        localStorage.getItem("adminArticles")
    ) || [];

    const article = articles.find(
        item => item.id === articleId
    );

    if (!article) {

        alert("Article not found!");
        window.location.href = "articles.html";

    } else {

        // Load saved article details into the form

        document.getElementById("editTitle").value = article.title;
        document.getElementById("editCategory").value = article.category;
        document.getElementById("editDescription").value = article.description;
        document.getElementById("editImage").value = article.image || "";
        document.getElementById("editContent").value = article.content;


        // Save edited article

        editArticleForm.addEventListener("submit", function (event) {

            event.preventDefault();

            article.title = document.getElementById("editTitle").value.trim();
            article.category = document.getElementById("editCategory").value;
            article.description = document.getElementById("editDescription").value.trim();
            article.image = document.getElementById("editImage").value.trim();
            article.content = document.getElementById("editContent").value.trim();

            localStorage.setItem(
                "adminArticles",
                JSON.stringify(articles)
            );

            alert("Article updated successfully!");

            window.location.href = "articles.html";

        });

    }

}


/* Categories Management */

const categoryForm = document.getElementById("categoryForm");
const categoriesTable = document.getElementById("categoriesTable");

if (categoryForm && categoriesTable) {

    function getCategories() {
        return JSON.parse(
            localStorage.getItem("adminCategories")
        ) || [
            { name: "Technology", description: "Technology articles" },
            { name: "Education", description: "Educational articles" },
            { name: "AI & Tools", description: "AI tools and guides" },
            { name: "Business", description: "Business related articles" },
            { name: "Lifestyle", description: "Lifestyle tips and ideas" },
            { name: "General Knowledge", description: "Useful knowledge" }
        ];
    }

    function saveCategories(categories) {
        localStorage.setItem(
            "adminCategories",
            JSON.stringify(categories)
        );
    }

    function displayCategories() {

        const categories = getCategories();

        // Save initial categories if not stored yet
        if (!localStorage.getItem("adminCategories")) {
            saveCategories(categories);
        }

        categoriesTable.innerHTML = "";

        categories.forEach((category, index) => {

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            nameCell.textContent = category.name;

            const descriptionCell = document.createElement("td");
            descriptionCell.textContent = category.description || "—";

            const actionCell = document.createElement("td");

            const deleteButton = document.createElement("button");
            deleteButton.className = "edit-btn";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {

                if (!confirm("Delete this category?")) {
                    return;
                }

                const updatedCategories = getCategories();
                updatedCategories.splice(index, 1);

                saveCategories(updatedCategories);
                displayCategories();

            });

            actionCell.appendChild(deleteButton);

            row.appendChild(nameCell);
            row.appendChild(descriptionCell);
            row.appendChild(actionCell);

            categoriesTable.appendChild(row);

        });
    }

    categoryForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const name = document.getElementById("categoryName")
            .value.trim();

        const description = document.getElementById("categoryDescription")
            .value.trim();

        if (!name) {
            alert("Please enter a category name.");
            return;
        }

        const categories = getCategories();

        const alreadyExists = categories.some(
            category => category.name.toLowerCase() === name.toLowerCase()
        );

        if (alreadyExists) {
            alert("This category already exists.");
            return;
        }

        categories.push({
            name: name,
            description: description
        });

        saveCategories(categories);

        categoryForm.reset();
        displayCategories();

        alert("Category added successfully!");

    });

    displayCategories();
}


/* Media Library */

const mediaForm = document.getElementById("mediaForm");
const mediaGrid = document.getElementById("mediaGrid");

if (mediaForm && mediaGrid) {

    function getMediaItems() {
        return JSON.parse(
            localStorage.getItem("adminMedia")
        ) || [];
    }

    function displayMediaItems() {

        const mediaItems = getMediaItems();

        mediaGrid.innerHTML = "";

        if (mediaItems.length === 0) {
            mediaGrid.textContent = "No images added yet.";
            return;
        }

        mediaItems.forEach((media, index) => {

            const card = document.createElement("div");
            card.className = "media-card";

            const image = document.createElement("img");
            image.src = media.path;
            image.alt = media.name;
            image.onerror = function () {
                image.alt = "Image could not be loaded";
            };

            const info = document.createElement("div");
            info.className = "media-card-info";

            const title = document.createElement("h3");
            title.textContent = media.name;

            const path = document.createElement("p");
            path.textContent = media.path;

            const copyButton = document.createElement("button");
            copyButton.textContent = "Copy Path";

            copyButton.addEventListener("click", function () {
                navigator.clipboard.writeText(media.path)
                    .then(() => alert("Image path copied!"))
                    .catch(() => alert("Please copy this path manually: " + media.path));
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.style.marginLeft = "8px";

            deleteButton.addEventListener("click", function () {

                if (!confirm("Remove this image path from the Media Library?")) {
                    return;
                }

                const updatedMedia = getMediaItems();
                updatedMedia.splice(index, 1);

                localStorage.setItem(
                    "adminMedia",
                    JSON.stringify(updatedMedia)
                );

                displayMediaItems();
            });

            info.appendChild(title);
            info.appendChild(path);
            info.appendChild(copyButton);
            info.appendChild(deleteButton);

            card.appendChild(image);
            card.appendChild(info);

            mediaGrid.appendChild(card);

        });
    }

    mediaForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const name = document.getElementById("mediaName").value.trim();
        const path = document.getElementById("mediaPath").value.trim();

        if (!name || !path) {
            alert("Please enter the image name and path.");
            return;
        }

        const mediaItems = getMediaItems();

        mediaItems.push({
            name: name,
            path: path
        });

        localStorage.setItem(
            "adminMedia",
            JSON.stringify(mediaItems)
        );

        mediaForm.reset();
        displayMediaItems();

        alert("Image path added to Media Library!");

    });

    displayMediaItems();
}
