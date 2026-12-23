
const http = require("http");
const { URL } = require("url");

const HOST = "127.0.0.1";
const PORT = 3001;
const OLLAMA_URL = "http://127.0.0.1:11434/api/chat";

const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:5500");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    if (req.method !== "POST" || req.url !== "/chat") {
        res.writeHead(404);
        return res.end("Not found");
    }

    let body = "";

    req.on("data", chunk => {
        body += chunk;

        if (body.length > 20000) {
            res.writeHead(413);
            res.end("Request too large");
            req.destroy();
        }
    });

    req.on("end", async () => {
        try {
            const data = JSON.parse(body);

            if (!data.message || typeof data.message !== "string") {
                res.writeHead(400, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    success: false,
                    error: "Message is required."
                }));
            }

            const ollamaResponse = await fetch(OLLAMA_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "qwen2.5:3b",
                    messages: [
                        {
                            role: "system",
                            content: "You are the AI assistant for The Daily Hub, a mixed-topic blog website. Help with article writing, content ideas, SEO suggestions, and website information. Never claim to have changed website data unless a connected tool confirms it."
                        },
                        {
                            role: "user",
                            content: data.message
                        }
                    ],
                    stream: false
                })
            });

            if (!ollamaResponse.ok) {
                throw new Error("Ollama returned an error.");
            }

            const result = await ollamaResponse.json();

            res.writeHead(200, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                success: true,
                reply: result.message?.content || "No response received."
            }));

        } catch (error) {
            res.writeHead(500, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                success: false,
                error: "AI server error: " + error.message
            }));
        }
    });
});

server.listen(PORT, HOST, () => {
    console.log("The Daily Hub Local AI Server is running.");
    console.log(`Address: http://${HOST}:${PORT}`);
});
