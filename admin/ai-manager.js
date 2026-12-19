
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    addDoc,
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    getFunctions,
    httpsCallable,
    connectFunctionsEmulator
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js";


// =====================================
// 1. FIREBASE FUNCTIONS
// =====================================

const functions = getFunctions(auth.app);

connectFunctionsEmulator(functions, "127.0.0.1", 5001);

const aiBrainFunction = httpsCallable(functions, "aiBrain");


// =====================================
// 2. GLOBAL ELEMENTS
// =====================================

const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");
const chatArea = document.querySelector(".chat-area");

const voiceSelect = document.getElementById("voiceSelect");
const micBtn = document.getElementById("micBtn");


// =====================================
// 3. ADMIN AUTHENTICATION
// =====================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    console.log("Admin authenticated successfully.");

    await Promise.allSettled([
        loadArticleStats(),
        loadTrendingArticles(),
        loadDailyAnalyticsReport(),
        checkAIBrainConnection()
    ]);

});


// =====================================
// 4. AI BRAIN CONNECTION
// =====================================

async function checkAIBrainConnection() {

    try {

        const result = await aiBrainFunction({});
        const data = result.data;

        console.log("AI Brain Backend:", data);

        if (data.success) {
            console.log("AI Brain connected successfully.");
        }

    } catch (error) {

        console.error(
            "AI Brain Connection Error:",
            error.code,
            error.message
        );

    }

}


// =====================================
// 5. ARTICLE STATISTICS
// =====================================

async function loadArticleStats() {

    try {

        const snapshot = await getDocs(
            collection(db, "articles")
        );

        let total = 0;
        let published = 0;

        const categoryCounts = {};

        snapshot.forEach((doc) => {

            const article = doc.data();

            total++;

            if (article.status === "published") {

                published++;

                const category = String(
                    article.category || "General"
                ).trim();

                const key = category.toLowerCase();

                if (!categoryCounts[key]) {

                    categoryCounts[key] = {
                        name: category,
                        count: 0
                    };

                }

                categoryCounts[key].count++;

            }

        });

        const totalElement =
            document.getElementById("totalArticles");

        const publishedElement =
            document.getElementById("publishedArticles");

        const topicsCount =
            document.getElementById("trendingTopicsCount");

        const topicsNote =
            document.getElementById("trendingTopicsNote");

        if (totalElement) {
            totalElement.textContent = total;
        }

        if (publishedElement) {
            publishedElement.textContent = published;
        }

        const categories = Object.values(categoryCounts)
            .sort((a, b) => b.count - a.count);

        if (topicsCount) {
            topicsCount.textContent = categories.length;
        }

        if (topicsNote) {

            topicsNote.textContent = categories.length
                ? `Top: ${categories[0].name} (${categories[0].count} articles)`
                : "No published categories yet";

        }

        console.log("Article statistics loaded.");

    } catch (error) {

        console.error("Statistics Error:", error);

    }

}


// =====================================
// 6. TRENDING ARTICLES
// =====================================

async function loadTrendingArticles() {

    const trendingList =
        document.getElementById("trendingList");

    const trendingStatus =
        document.getElementById("trendingStatus");

    if (!trendingList || !trendingStatus) return;

    try {

        trendingStatus.textContent = "Analyzing Articles...";

        const snapshot = await getDocs(
            collection(db, "articles")
        );

        const articles = [];

        snapshot.forEach((articleDoc) => {

            const article = articleDoc.data();

            if (article.status === "published") {

                articles.push({

                    id: articleDoc.id,

                    title: article.title || "Untitled Article",

                    category: article.category || "General",

                    views: Number(article.views) || 0

                });

            }

        });

        articles.sort((a, b) => b.views - a.views);

        const topArticles = articles.slice(0, 5);

        trendingList.innerHTML = "";

        if (!topArticles.length) {

            trendingList.textContent =
                "No published articles found.";

            trendingStatus.textContent = "No Data";

            return;

        }

        topArticles.forEach((article, index) => {

            const item = document.createElement("div");
            item.className = "trending-item";

            const rank = document.createElement("span");
            rank.className = "trending-rank";
            rank.textContent = `#${index + 1}`;

            const details = document.createElement("div");
            details.className = "trending-details";

            const title = document.createElement("strong");
            title.textContent = article.title;

            const category = document.createElement("small");
            category.textContent = article.category;

            details.append(title, category);

            const views = document.createElement("span");
            views.className = "trending-views";
            views.textContent = `${article.views} Views`;

            item.append(rank, details, views);

            trendingList.appendChild(item);

        });

        trendingStatus.textContent =
            `Top ${topArticles.length} Articles`;

        console.log("Trending articles loaded.");

    } catch (error) {

        console.error("Trending Articles Error:", error);

        trendingStatus.textContent = "Error";

        trendingList.textContent =
            "Could not load trending articles.";

    }

}


// =====================================
// 7. WEBSITE BRAIN - QUESTION ANSWERS
// =====================================


async function answerWebsiteQuestion(message) {

    const question = message.toLowerCase().trim();

    try {

        const snapshot = await getDocs(
            collection(db, "articles")
        );

        const allArticles = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
        }));

        const published = allArticles.filter(
            (article) => article.status === "published"
        );

        const drafts = allArticles.filter(
            (article) => article.status === "draft"
        );

        const totalViews = published.reduce(
            (total, article) =>
                total + (Number(article.views) || 0),
            0
        );

        const sortedArticles = [...published].sort(
            (a, b) =>
                (Number(b.views) || 0) -
                (Number(a.views) || 0)
        );

        const categoryCounts = {};

        published.forEach((article) => {

            const category = String(
                article.category || "General"
            ).trim();

            categoryCounts[category] =
                (categoryCounts[category] || 0) + 1;

        });

        const categories = Object.entries(categoryCounts)
            .sort((a, b) => b[1] - a[1]);


        // DAILY WEBSITE REPORT

        const asksDailyReport =
            question.includes("daily report") ||
            question.includes("website report") ||
            question.includes("daily summary") ||
            question.includes("today report") ||
            question.includes("daily analytics") ||
            question.includes("रोजाना रिपोर्ट") ||
            question.includes("आज की रिपोर्ट") ||
            question.includes("वेबसाइट रिपोर्ट");

        if (asksDailyReport) {

            const now = new Date();

            const todayKey = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0")
            ].join("-");

            const todayArticles = published.filter((article) => {

                const articleDate = String(
                    article.date || ""
                ).slice(0, 10);

                return articleDate === todayKey;

            });

            const topArticle = sortedArticles[0];

            const categorySummary = categories.length
                ? categories.map(
                    ([name, count]) => `${name}: ${count}`
                ).join(", ")
                : "कोई Category उपलब्ध नहीं है";

            return [
                "आपकी Daily Website Report:",
                `आज की तारीख: ${todayKey}`,
                `Total Articles: ${allArticles.length}`,
                `Published Articles: ${published.length}`,
                `Draft Articles: ${drafts.length}`,
                `आज Published Articles: ${todayArticles.length}`,
                `Total Article Views: ${totalViews}`,
                `Total Categories: ${categories.length}`,
                `Category Summary: ${categorySummary}`,
                topArticle
                    ? `Top Article: ${topArticle.title || "Untitled"} (${Number(topArticle.views) || 0} Views)`
                    : "अभी कोई Published Article उपलब्ध नहीं है।"
            ].join("\n");

        }


        // MOST ARTICLES CATEGORY

        const asksMostCategory =
            question.includes("popular category") ||
            question.includes("top category") ||
            question.includes("most articles") ||
            question.includes("most popular category") ||
            question.includes("category has the most") ||
            question.includes("which category") ||
            question.includes("highest number of articles") ||
            question.includes("sabse popular category") ||
            question.includes("किस कैटेगरी में सबसे ज्यादा") ||
            question.includes("सबसे लोकप्रिय कैटेगरी") ||
            question.includes("सबसे ज्यादा आर्टिकल");

        if (asksMostCategory) {

            if (!categories.length) {
                return "अभी कोई Published Category उपलब्ध नहीं है।";
            }

            const highestCount = categories[0][1];

            const topCategories = categories.filter(
                ([name, count]) => count === highestCount
            );

            const names = topCategories.map(
                ([name]) => name
            ).join(" और ");

            return `${names} सबसे अधिक Articles वाली ${topCategories.length > 1
                ? "Categories हैं"
                : "Category है"
                }। इनमें ${highestCount} Published Articles हैं。`;

        }


        // TODAY'S PUBLISHED ARTICLES

        if (
            question.includes("today") ||
            question.includes("aaj") ||
            question.includes("आज")
        ) {

            const now = new Date();

            const todayKey = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0")
            ].join("-");

            const todayArticles = published.filter((article) => {

                const articleDate = String(
                    article.date || ""
                ).slice(0, 10);

                return articleDate === todayKey;

            });

            return `आज की तारीख के अनुसार ${todayArticles.length} Published Articles मिले।`;

        }


        // DRAFT ARTICLES

        if (
            question.includes("draft") ||
            question.includes("pending") ||
            question.includes("ड्राफ्ट") ||
            question.includes("पेंडिंग")
        ) {

            return `आपके पास कुल ${drafts.length} Draft Articles हैं।`;

        }


        // TOTAL VIEWS

        if (
            question.includes("total views") ||
            question.includes("website views") ||
            question.includes("कुल व्यू") ||
            question.includes("कितने views") ||
            question.includes("कितने व्यू")
        ) {

            return `आपके Published Articles पर कुल ${totalViews} Views हैं।`;

        }


        // MOST VIEWED ARTICLE

        if (
            question.includes("most viewed") ||
            question.includes("most popular article") ||
            question.includes("sabse popular") ||
            question.includes("सबसे लोकप्रिय") ||
            question.includes("सबसे ज्यादा देखा")
        ) {

            if (!published.length) {
                return "अभी कोई Published Article उपलब्ध नहीं है।";
            }

            return `आपका सबसे ज्यादा देखा जाने वाला Article है: ${sortedArticles[0].title || "Untitled"
                }। इसके कुल ${Number(sortedArticles[0].views) || 0
                } Views हैं।`;

        }


        // TOP 5 ARTICLES

        if (
            question.includes("top 5") ||
            question.includes("top five") ||
            question.includes("top articles") ||
            question.includes("टॉप 5")
        ) {

            if (!published.length) {
                return "अभी कोई Published Article उपलब्ध नहीं है।";
            }

            return "आपके Top Articles:\n" +

                sortedArticles.slice(0, 5).map(
                    (article, index) =>
                        `${index + 1}. ${article.title || "Untitled"} - ${Number(article.views) || 0
                        } Views`
                ).join("\n");

        }


        // CATEGORY REPORT

        if (
            question.includes("category") ||
            question.includes("categories") ||
            question.includes("कैटेगरी") ||
            question.includes("श्रेणी")
        ) {

            if (!categories.length) {
                return "अभी कोई Published Category उपलब्ध नहीं है।";
            }

            return "आपकी Category Report:\n" +

                categories.map(
                    ([name, count]) =>
                        `${name}: ${count} Articles`
                ).join("\n");

        }



        // TOTAL PUBLISHED ARTICLES

        if (
            question.includes("total article") ||
            question.includes("published article") ||
            question.includes("publish article") ||
            question.includes("publish") ||
            question.includes("publish") ||
            question.includes("kitne article") ||
            question.includes("कितने आर्टिकल") ||
            question.includes("कुल आर्टिकल") ||
            question.includes("पब्लिश") ||
            question.includes("प्रकाशित आर्टिकल") ||
            question.includes("प्रकाशित लेख") ||
            question.includes("कितने प्रकाशित")
        ) {

            return `आपकी वेबसाइट पर कुल ${published.length} Published Articles हैं।`;

        }



        // TOTAL WEBSITE ARTICLES

        if (
            question.includes("total") ||
            question.includes("कुल")
        ) {

            return `आपकी वेबसाइट पर ${allArticles.length} कुल Articles हैं, जिनमें ${published.length} Published और ${drafts.length} Draft Articles हैं।`;

        }

        return null;

    } catch (error) {

        console.error("Website Brain Error:", error);

        return "वेबसाइट का डेटा पढ़ने में समस्या हुई। कृपया दोबारा कोशिश करें।";

    }

}


// =====================================
// 8. CHAT MESSAGE DISPLAY
// =====================================

function addChatMessage(name, message, type) {

    if (!chatArea) return;

    const wrapper = document.createElement("div");
    wrapper.className = "ai-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = type === "user" ? "You" : "✦";

    const content = document.createElement("div");

    const heading = document.createElement("strong");
    heading.textContent = name;

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    content.append(heading, paragraph);
    wrapper.append(avatar, content);

    const inputArea =
        document.querySelector(".chat-input-area");

    if (inputArea) {
        chatArea.insertBefore(wrapper, inputArea);
    } else {
        chatArea.appendChild(wrapper);
    }

}


// =====================================
// 9. HINDI VOICE SELECTION
// =====================================

function getHindiVoice() {

    if (!("speechSynthesis" in window)) {
        return null;
    }

    const voices = window.speechSynthesis.getVoices();

    const hindiVoices = voices.filter((voice) =>
        voice.lang.toLowerCase().startsWith("hi")
    );

    const selectedGender = voiceSelect
        ? voiceSelect.value
        : "female";

    const keywords = selectedGender === "female"
        ? ["female", "woman", "heera", "kalpana", "swara"]
        : ["male", "man", "ravi", "madhur", "kunal"];

    return hindiVoices.find((voice) =>
        keywords.some((keyword) =>
            voice.name.toLowerCase().includes(keyword)
        )
    ) || hindiVoices[0] || null;

}


// =====================================
// 10. SPEECH OUTPUT
// =====================================

function speakResponse(message) {

    if (!("speechSynthesis" in window)) {
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);

    speech.lang = "hi-IN";
    speech.rate = 0.95;
    speech.pitch = 1;

    const selectedVoice = getHindiVoice();

    if (selectedVoice) {
        speech.voice = selectedVoice;
    }

    window.speechSynthesis.speak(speech);

}


// =====================================
// 11. CHAT PROCESSING
// =====================================

async function processMessage(message) {

    if (!message.trim()) return;

    addChatMessage("You", message, "user");

    if (sendBtn) {
        sendBtn.disabled = true;
    }

    try {

        const websiteAnswer =
            await answerWebsiteQuestion(message);

        if (websiteAnswer) {

            addChatMessage(
                "AI Manager",
                websiteAnswer,
                "ai"
            );

            speakResponse(websiteAnswer);

            return;

        }

        const response = await fetch(
            "http://127.0.0.1:5001/the-daily-hub-6391f/us-central1/voiceTest",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    text: message,

                    voice: voiceSelect
                        ? voiceSelect.value
                        : "female"

                })

            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Backend request failed."
            );

        }

        const aiResponse =
            "Backend connection successful! आपका संदेश Firebase तक पहुँच गया है। चुनी गई voice: " +
            data.selectedVoice +
            "। अभी यह local testing mode है।";

        addChatMessage(
            "AI Manager",
            aiResponse,
            "ai"
        );

        speakResponse(aiResponse);

    } catch (error) {

        console.error("Chat Error:", error);

        addChatMessage(
            "AI Manager",
            "Backend से connection नहीं हो पाया। कृपया Firebase Emulator चालू होने की जाँच करें।",
            "ai"
        );

    } finally {

        if (sendBtn) {
            sendBtn.disabled = false;
        }

    }

}


// =====================================
// 12. SEND MESSAGE
// =====================================

function sendMessage() {

    if (!chatInput) return;

    const message = chatInput.value.trim();

    if (!message) return;

    chatInput.value = "";

    processMessage(message);

}

if (sendBtn) {
    sendBtn.addEventListener("click", sendMessage);
}

if (chatInput) {

    chatInput.addEventListener("keydown", (event) => {

        if (event.key === "Enter") {
            sendMessage();
        }

    });

}


// =====================================
// 13. VOICE RECOGNITION
// =====================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;
let isListening = false;

if (SpeechRecognition && micBtn) {

    recognition = new SpeechRecognition();

    recognition.lang = "hi-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {

        isListening = true;
        micBtn.textContent = "🔴 Listening...";

    };

    recognition.onresult = (event) => {

        const transcript =
            event.results[0][0].transcript;

        if (chatInput) {
            chatInput.value = transcript;
        }

        processMessage(transcript);

    };

    recognition.onerror = (event) => {

        console.error(
            "Voice Recognition Error:",
            event.error
        );

        if (event.error === "not-allowed") {
            alert("Microphone permission allow karo.");
        }

        if (event.error === "no-speech") {
            alert("Koi awaaz detect nahi hui. Dobara try karo.");
        }

    };

    recognition.onend = () => {

        isListening = false;
        micBtn.textContent = "🎙 Start Voice";

    };

    micBtn.addEventListener("click", () => {

        if (isListening) {
            recognition.stop();
            return;
        }

        try {

            window.speechSynthesis.cancel();
            recognition.start();

        } catch (error) {

            console.error(error);

        }

    });

} else if (micBtn) {

    micBtn.textContent = "Microphone Unsupported";
    micBtn.disabled = true;

}


// =====================================
// 14. VOICE SELECTION
// =====================================

if (voiceSelect) {

    voiceSelect.addEventListener("change", () => {

        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }

        const voice = getHindiVoice();

        console.log(
            "Selected Hindi Voice:",
            voice ? voice.name : "No Hindi voice available"
        );

    });

}

if ("speechSynthesis" in window) {

    window.speechSynthesis.onvoiceschanged = () => {
        console.log("Device speech voices loaded.");
    };

}


// =====================================
// 15. DAILY ANALYTICS REPORT
// =====================================

async function loadDailyAnalyticsReport() {

    const reportHost =
        document.getElementById("reports");

    if (!reportHost) return;

    let panel =
        document.getElementById("dailyAnalyticsReport");

    if (!panel) {

        panel = document.createElement("div");
        panel.id = "dailyAnalyticsReport";

        panel.style.cssText = `
            margin-top: 24px;
            padding: 22px;
            border: 1px solid rgba(0, 220, 255, .25);
            border-radius: 16px;
            background: linear-gradient(
                135deg,
                rgba(0, 190, 255, .08),
                rgba(120, 70, 255, .08)
            );
            color: inherit;
        `;

        reportHost.appendChild(panel);

    }

    panel.innerHTML = `

        <div style="
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:12px;
            flex-wrap:wrap;
            margin-bottom:16px;
        ">

            <div>
                <h3 style="margin:0 0 5px">
                    Daily Website Report
                </h3>

                <small id="dailyReportGeneratedAt">
                    Preparing report...
                </small>
            </div>

            <button id="refreshDailyReportBtn" type="button">
                Refresh Report
            </button>

        </div>

        <div id="dailyReportStatus">
            Reading website data...
        </div>

        <div id="dailyReportMetrics" style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(130px,1fr));
            gap:12px;
        "></div>

        <div id="dailyReportHighlights"
            style="margin-top:18px;line-height:1.7">
        </div>

        <small style="display:block;margin-top:14px;opacity:.65">
            Report uses current Firestore article data.
            Visitor traffic is not included because Google Analytics
            is not connected.
        </small>

    `;

    const status =
        document.getElementById("dailyReportStatus");

    const metrics =
        document.getElementById("dailyReportMetrics");

    const highlights =
        document.getElementById("dailyReportHighlights");

    const generatedAt =
        document.getElementById("dailyReportGeneratedAt");

    const refreshButton =
        document.getElementById("refreshDailyReportBtn");

    if (refreshButton) {
        refreshButton.onclick = loadDailyAnalyticsReport;
    }

    try {

        status.textContent = "Analyzing website data...";

        const snapshot = await getDocs(
            collection(db, "articles")
        );

        const allArticles = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
        }));

        const published = allArticles.filter(
            (article) => article.status === "published"
        );

        const drafts = allArticles.filter(
            (article) => article.status === "draft"
        );

        const totalViews = published.reduce(
            (total, article) =>
                total + (Number(article.views) || 0),
            0
        );

        const categories = {};

        published.forEach((article) => {

            const category =
                article.category || "General";

            categories[category] =
                (categories[category] || 0) + 1;

        });

        const topArticle = [...published].sort(
            (a, b) =>
                (Number(b.views) || 0) -
                (Number(a.views) || 0)
        )[0];

        const reportCards = [
            ["Total Articles", allArticles.length],
            ["Published", published.length],
            ["Drafts", drafts.length],
            ["Total Article Views", totalViews]
        ];

        metrics.innerHTML = "";

        reportCards.forEach(([label, value]) => {

            const card = document.createElement("div");

            card.style.cssText = `
                padding:14px;
                border:1px solid rgba(0,220,255,.18);
                border-radius:12px;
                background:rgba(0,0,0,.12);
            `;

            const heading = document.createElement("div");

            heading.style.cssText = `
                font-size:12px;
                opacity:.7;
                margin-bottom:7px;
            `;

            heading.textContent = label;

            const number = document.createElement("strong");

            number.style.fontSize = "24px";

            number.textContent =
                Number(value).toLocaleString("en-IN");

            card.append(heading, number);

            metrics.appendChild(card);

        });

        highlights.innerHTML = "";

        const popularLine = document.createElement("p");

        popularLine.textContent = topArticle

            ? `Most viewed article: ${topArticle.title || "Untitled"} (${Number(topArticle.views) || 0} views).`

            : "No published articles are available yet.";

        const categoryLine = document.createElement("p");

        const categorySummary = Object.entries(categories)

            .sort((a, b) => b[1] - a[1])

            .map(([name, count]) => `${name}: ${count}`)

            .join(" • ");

        categoryLine.textContent = categorySummary

            ? `Published category breakdown: ${categorySummary}.`

            : "No published category data is available yet.";

        highlights.append(popularLine, categoryLine);

        generatedAt.textContent =
            "Generated: " + new Date().toLocaleString("en-IN");

        status.textContent = "Report ready.";

    } catch (error) {

        console.error("Daily Analytics Error:", error);

        status.textContent =
            "Report could not be loaded. Check Firebase connection.";

    }

}


// =====================================
// SEO ANALYZER
// =====================================

function analyzeArticleSEO() {
    const seoTitle = document
        .getElementById("generatedSeoTitle")?.value.trim() || "";

    const metaDescription = document
        .getElementById("generatedMeta")?.value.trim() || "";

    const keywords = document
        .getElementById("generatedKeywords")?.value.trim() || "";

    const content = document
        .getElementById("generatedContent")?.value.trim() || "";

    const resultPanel = document.getElementById("seoAnalysisResult");
    const scoreElement = document.getElementById("seoScore");
    const checksElement = document.getElementById("seoChecks");
    const suggestionsElement = document.getElementById("seoSuggestions");
    const advancedChecksElement = document.getElementById("advancedSeoChecks");

    if (
        !resultPanel ||
        !scoreElement ||
        !checksElement ||
        !suggestionsElement ||
        !advancedChecksElement
    ) {
        console.error("SEO Analyzer HTML elements not found.");
        return;
    }

    const focusKeyword = keywords
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean)[0] || "";

    const cleanContent = content
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const wordCount = cleanContent
        ? cleanContent.split(/\s+/).length
        : 0;

    // ADVANCED SEO CHECKS

    const hasH1 = /<h1\b[^>]*>/i.test(content);

    const hasH2 = /<h2\b[^>]*>/i.test(content);

    const imageTags = content.match(/<img\b[^>]*>/gi) || [];

    const imagesWithAlt = imageTags.filter((img) => {
        return /\balt\s*=\s*["'][^"']+["']/i.test(img);
    }).length;

    const hasInternalLinks = (
        content.match(/<a\b[^>]*href\s*=\s*["']([^"']+)["']/gi) || []
    ).some((link) => {
        const href = link.match(/href\s*=\s*["']([^"']+)["']/i)?.[1] || "";

        return href.startsWith("/") ||
            href.startsWith("./") ||
            href.startsWith("../") ||
            href.includes("kumarakhil1538-commits.github.io/the-daily-hub");
    });

    const advancedChecks = [
        {
            label: "H1 Main Heading",
            passed: hasH1
        },
        {
            label: "H2 Subheadings",
            passed: hasH2
        },
        {
            label: "Images have ALT text",
            passed: imageTags.length > 0 && imagesWithAlt === imageTags.length
        },
        {
            label: "Internal Links",
            passed: hasInternalLinks
        }
    ];

    advancedChecksElement.replaceChildren();

    advancedChecks.forEach((check) => {
        const item = document.createElement("p");

        item.textContent =
            `${check.passed ? "✓" : "✗"} ${check.label}`;

        advancedChecksElement.appendChild(item);
    });

    const checks = [
        {
            label: "SEO Title length (50–60 characters)",
            passed: seoTitle.length >= 50 && seoTitle.length <= 60,
            points: 20,
            suggestion: "SEO Title को 50–60 characters के बीच रखने की कोशिश करें।"
        },
        {
            label: "Meta Description length (120–160 characters)",
            passed: metaDescription.length >= 120 && metaDescription.length <= 160,
            points: 20,
            suggestion: "Meta Description को 120–160 characters के बीच रखें।"
        },
        {
            label: "Focus keyword in SEO Title",
            passed: Boolean(focusKeyword) &&
                seoTitle.toLowerCase().includes(focusKeyword.toLowerCase()),
            points: 15,
            suggestion: "पहला focus keyword अपने SEO Title में शामिल करें।"
        },
        {
            label: "Focus keyword in Meta Description",
            passed: Boolean(focusKeyword) &&
                metaDescription.toLowerCase().includes(focusKeyword.toLowerCase()),
            points: 15,
            suggestion: "Focus keyword को Meta Description में शामिल करें।"
        },
        {
            label: "Focus keyword in Article Content",
            passed: Boolean(focusKeyword) &&
                cleanContent.toLowerCase().includes(focusKeyword.toLowerCase()),
            points: 15,
            suggestion: "Focus keyword को Article Content में स्वाभाविक रूप से शामिल करें।"
        },
        {
            label: "Article Content length (300+ words)",
            passed: wordCount >= 300,
            points: 15,
            suggestion: "Article को उपयोगी जानकारी के साथ विस्तार देने पर विचार करें।"
        }
    ];

    let score = 0;
    const suggestions = [];

    const advancedPoints = 5;

    advancedChecks.forEach((check) => {
        if (check.passed) {
            score += advancedPoints;
        } else {
            suggestions.push(
                `${check.label} को बेहतर करें।`
            );
        }
    });

    checksElement.replaceChildren();
    suggestionsElement.replaceChildren();

    checks.forEach((check) => {
        if (check.passed) {
            score += check.points * 0.8;
        } else {
            suggestions.push(check.suggestion);
        }

        const item = document.createElement("p");
        item.textContent =
            `${check.passed ? "✓" : "✗"} ${check.label}`;

        checksElement.appendChild(item);
    });

    scoreElement.textContent = score;


    const progressBar = document.getElementById("seoProgressBar");

    if (progressBar) {
        progressBar.style.width = score + "%";
        progressBar.setAttribute("aria-valuenow", score);
    }


    if (suggestions.length) {
        suggestions.forEach((suggestion) => {
            const item = document.createElement("p");
            item.textContent = "• " + suggestion;
            suggestionsElement.appendChild(item);
        });
    } else {
        const success = document.createElement("p");
        success.textContent = "Great! सभी SEO checks पास हो गए।";
        suggestionsElement.appendChild(success);
    }

    resultPanel.style.display = "block";

    console.log("SEO Analysis completed. Score:", score);
}

// Analyze SEO button
const analyzeSeoBtn = document.getElementById("analyzeSeoBtn");

if (analyzeSeoBtn) {
    analyzeSeoBtn.addEventListener("click", analyzeArticleSEO);
}



// =====================================
// 16. ARTICLE STUDIO - SAVE DRAFT
// =====================================

async function saveStudioDraft() {

    const titleElement =
        document.getElementById("generatedTitle");

    const categoryElement =
        document.getElementById("generatedCategory");

    const seoTitleElement =
        document.getElementById("generatedSeoTitle");

    const metaElement =
        document.getElementById("generatedMeta");

    const contentElement =
        document.getElementById("generatedContent");

    const saveButton =
        document.getElementById("saveArticleDraftBtn");

    if (
        !titleElement ||
        !categoryElement ||
        !seoTitleElement ||
        !metaElement ||
        !contentElement ||
        !saveButton
    ) {
        return;
    }

    const title = titleElement.value.trim();
    const category = categoryElement.value.trim();
    const seoTitle = seoTitleElement.value.trim();
    const metaDescription = metaElement.value.trim();
    const content = contentElement.value.trim();

    if (!auth.currentUser) {

        alert("Please login to your admin account first.");
        return;

    }

    if (!title || !category || !content) {

        alert("Please enter Article Title, Category and Content.");
        return;

    }

    const safeContent = content

        .split(/\n+/)

        .filter((paragraph) => paragraph.trim())

        .map((paragraph) => {

            const escaped = paragraph
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");

            return `<p>${escaped}</p>`;

        })

        .join("");

    const article = {

        title: title,

        category: category,

        description:
            metaDescription || content.substring(0, 160),

        image: "",

        content: safeContent,

        seoTitle: seoTitle,

        metaDescription: metaDescription,

        date: new Date().toISOString().split("T")[0],

        status: "draft",

        createdAt: new Date().toISOString()

    };

    saveButton.disabled = true;
    saveButton.textContent = "Saving Draft...";

    try {

        await addDoc(
            collection(db, "articles"),
            article
        );

        alert("Article successfully saved as Draft!");

        await Promise.allSettled([
            loadArticleStats(),
            loadDailyAnalyticsReport()
        ]);

    } catch (error) {

        console.error("Draft Save Error:", error);

        alert("Draft save failed: " + error.message);

    } finally {

        saveButton.disabled = false;
        saveButton.textContent = "Save Article as Draft";

    }

}

const saveDraftButton =
    document.getElementById("saveArticleDraftBtn");

if (saveDraftButton) {

    saveDraftButton.addEventListener(
        "click",
        saveStudioDraft
    );

}


// =====================================
// 17. SYSTEM INITIALIZED
// =====================================

console.log(
    "The Daily Hub AI Manager initialized successfully."
);
