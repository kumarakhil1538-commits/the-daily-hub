
const {setGlobalOptions} = require("firebase-functions");
const {
  onRequest,
  onCall,
  HttpsError,
} = require("firebase-functions/v2/https");
const {getFirestore} = require("firebase-admin/firestore");
const {initializeApp} = require("firebase-admin/app");

initializeApp();

const db = getFirestore();

setGlobalOptions({maxInstances: 2});

const ADMIN_UID = "sl9QeTelXJfGz9LhOPALrUc82QH3";

// VOICE TEST ENDPOINT
exports.voiceTest = onRequest(
    {maxInstances: 1},
    (request, response) => {
      if (request.method !== "POST") {
        return response.status(405).json({
          success: false,
          message: "Only POST requests are allowed.",
        });
      }

      const {text, voice} = request.body || {};

      if (typeof text !== "string" || !text.trim()) {
        return response.status(400).json({
          success: false,
          message: "Please provide text.",
        });
      }

      if (text.length > 1000) {
        return response.status(400).json({
          success: false,
          message: "Text must be under 1000 characters.",
        });
      }

      const voices = {
        female: "hi-IN-SwaraNeural",
        male: "hi-IN-KunalNeural",
      };

      if (!voices[voice]) {
        return response.status(400).json({
          success: false,
          message: "Invalid voice selection.",
        });
      }

      return response.status(200).json({
        success: true,
        mode: "local-test",
        message: "Voice backend is working!",
        receivedText: text.trim(),
        selectedVoice: voices[voice],
        audioGenerated: false,
      });
    },
);

// AI BRAIN BACKEND
exports.aiBrain = onCall(
    {maxInstances: 1},
    async (request) => {
      if (!request.auth) {
        throw new HttpsError(
            "unauthenticated",
            "Please login first.",
        );
      }

      if (request.auth.uid !== ADMIN_UID) {
        throw new HttpsError(
            "permission-denied",
            "Admin access required.",
        );
      }

      const snapshot = await db.collection("articles")
          .where("status", "==", "published")
          .get();

      const articles = snapshot.docs.map((doc) => {
        const data = doc.data();

        return {
          id: doc.id,
          title: data.title || "Untitled",
          category: data.category || "Uncategorized",
          views: Number(data.views || 0),
        };
      });

      const totalViews = articles.reduce(
          (total, article) => total + article.views,
          0,
      );

      const topArticles = [...articles]
          .sort((a, b) => b.views - a.views)
          .slice(0, 5);

      return {
        success: true,
        mode: "firestore-connected",
        publishedCount: articles.length,
        totalViews: totalViews,
        topArticles: topArticles,
        message: "Website article report generated successfully.",
      };
    },
);
