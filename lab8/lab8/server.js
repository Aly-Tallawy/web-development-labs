const express = require("express");

const app = express();
const PORT = 3000;

// CORS: lets a web page from another port call this server (local lab use only)
app.use((req, res, next) => {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE");
    res.set("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204); // answer the browser's "may I?" check
    }
    next();
});

// Middleware: turns a JSON request body into a JS object (req.body)
app.use(express.json());

// ---------- Storage (in memory, erased on every restart) ----------
const posts = [];            // array:  [{ id, name, content }]
const commentsByPostId = {}; // object: { 1: [{ comment }], 2: [] }
let nextPostId = 1;          // only goes up, so ids are never reused

// ---------- Helpers ----------
function isNonEmptyString(value) {
    return typeof value === "string" && value.trim() !== "";
}

// Reads { name, content } from the body. Returns null if invalid.
function readPostBody(req) {
    const body = req.body ?? {};           // undefined if no JSON was sent
    const name = body.name ?? body.title;  // Postman says "name", slide says "title"
    const content = body.content;

    if (!isNonEmptyString(name) || !isNonEmptyString(content)) {
        return null;
    }
    return { name, content };
}

// Runs before the handler of every route that has :id
function findPost(req, res, next) {
    const id = Number(req.params.id);      // URL parts are strings
    const post = posts.find((p) => p.id === id);

    if (!post) {
        return res.status(404).json({ error: "Post not found" });
    }
    req.post = post;                       // hand it to the next function
    next();
}

// Home route: just shows that the server is alive
app.get("/", (req, res) => {
    res.send("It's running!");
});

// ---------- Posts ----------

// Create a post
app.post("/posts", (req, res) => {
    const data = readPostBody(req);
    if (!data) {
        return res.status(400).json({ error: "name and content are required" });
    }

    const post = { id: nextPostId++, ...data };
    posts.push(post);
    commentsByPostId[post.id] = [];

    res.status(201).json(post);
});

// Read all posts
app.get("/posts", (req, res) => {
    res.json(posts);
});

// Read one post
app.get("/posts/:id", findPost, (req, res) => {
    res.json(req.post);
});

// Edit a post (full replacement)
app.put("/posts/:id", findPost, (req, res) => {
    const data = readPostBody(req);
    if (!data) {
        return res.status(400).json({ error: "name and content are required" });
    }

    req.post.name = data.name;
    req.post.content = data.content;

    res.status(200).end();
});

// Delete a post and its comments
app.delete("/posts/:id", findPost, (req, res) => {
    const index = posts.indexOf(req.post);
    posts.splice(index, 1);                // remove 1 element at index
    delete commentsByPostId[req.post.id];

    res.status(200).end();
});

// ---------- Comments ----------

// Read the comments of a post
app.get("/posts/:id/comments", findPost, (req, res) => {
    res.json(commentsByPostId[req.post.id]);
});

// Add a comment to a post
app.post("/posts/:id/comments", findPost, (req, res) => {
    const comment = req.body?.comment;
    if (!isNonEmptyString(comment)) {
        return res.status(400).json({ error: "comment is required" });
    }

    commentsByPostId[req.post.id].push({ comment });

    res.status(201).end();
});

// ---------- Errors (e.g. broken JSON). Must be registered last ----------
app.use((err, req, res, next) => {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    res.status(status).json({
        error: status === 500 ? "Internal server error" : "Invalid request body",
    });
});

app.listen(PORT, (error) => {
    if (error) throw error; // e.g. port 3000 is already taken
    console.log(`Server running on http://localhost:${PORT}`);
});
