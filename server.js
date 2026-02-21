const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const STATIC_DIR = path.join(__dirname, "index.html");

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end(JSON.stringify(data));
}

function parseBody(req) {
    return new Promise((resolve, reject) => {
        let data = "";
        req.on("data", (chunk) => {
            data += chunk;
            if (data.length > 1e6) {
                req.socket.destroy();
                reject(new Error("Body too large"));
            }
        });
        req.on("end", () => {
            if (!data) {
                resolve({});
                return;
            }
            try {
                resolve(JSON.parse(data));
            } catch (_err) {
                reject(new Error("Invalid JSON"));
            }
        });
    });
}

function getSafeFilePath(requestUrl) {
    const parsedPath = new URL(requestUrl, "http://localhost").pathname;
    const requested = parsedPath === "/" ? "file.html" : parsedPath.replace(/^\/+/, "");
    const normalized = path.normalize(requested);

    if (normalized.startsWith("..") || path.isAbsolute(normalized)) {
        return null;
    }

    return path.join(STATIC_DIR, normalized);
}

function serveFile(requestUrl, res) {
    const filePath = getSafeFilePath(requestUrl);

    if (!filePath) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(404);
            res.end("Not found");
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentTypeMap = {
            ".html": "text/html; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".json": "application/json; charset=utf-8",
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".svg": "image/svg+xml"
        };

        res.writeHead(200, {
            "Content-Type": contentTypeMap[ext] || "application/octet-stream",
            "Access-Control-Allow-Origin": "*"
        });
        res.end(content);
    });
}

const server = http.createServer(async (req, res) => {
    const { method, url } = req;

    if (method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type"
        });
        res.end();
        return;
    }

    if (method === "POST" && url === "/api/campaign") {
        try {
            const { product = "your product", audience = "your audience", objective = "growth" } = await parseBody(req);
            const result = `Campaign Strategy:\n\nLaunch a targeted campaign for ${product} focused on ${audience}. Objective: ${objective}. Use social media ads, email, and partner outreach.`;
            sendJson(res, 200, { result });
        } catch (err) {
            sendJson(res, 400, { error: err.message });
        }
        return;
    }

    if (method === "POST" && url === "/api/pitch") {
        try {
            const { client = "Client", industry = "industry", pain = "current bottlenecks" } = await parseBody(req);
            const result = `Dear ${client},\n\nWe understand challenges in the ${industry} sector, especially ${pain}. Adthos solutions improve conversion, revenue, and operational speed.\n\nWe would like to discuss a tailored plan.`;
            sendJson(res, 200, { result });
        } catch (err) {
            sendJson(res, 400, { error: err.message });
        }
        return;
    }

    if (method === "POST" && url === "/api/lead-score") {
        try {
            const { budget = 0, engagement = 0 } = await parseBody(req);
            const b = Number(budget) || 0;
            const e = Number(engagement) || 0;
            const score = +(b * 0.6 + e * 0.4).toFixed(2);

            let category = "Low Potential";
            if (score > 80) category = "High Potential";
            else if (score > 50) category = "Medium Potential";

            sendJson(res, 200, { budget: b, engagement: e, score, category });
        } catch (err) {
            sendJson(res, 400, { error: err.message });
        }
        return;
    }

    if (method === "POST" && url === "/api/market") {
        try {
            const { industry = "industry", region = "region" } = await parseBody(req);
            const result = `Market Overview:\n\nThe ${industry} market in ${region} is showing steady demand growth, stronger digital adoption, and opportunities for AI-driven sales expansion.`;
            sendJson(res, 200, { result });
        } catch (err) {
            sendJson(res, 400, { error: err.message });
        }
        return;
    }

    if (method === "GET") {
        serveFile(url || "/", res);
        return;
    }

    res.writeHead(405, { "Access-Control-Allow-Origin": "*" });
    res.end("Method Not Allowed");
});

server.listen(PORT, () => {
    console.log(`Adthos app running at http://localhost:${PORT}`);
});
