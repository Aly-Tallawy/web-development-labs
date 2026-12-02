// Run the server first, then in a second terminal: node test.js
const BASE = "http://localhost:3000";
let failed = 0;

async function check(method, path, body, expectedStatus, expectedBody) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { "Content-Type": "application/json" };
        options.body = typeof body === "string" ? body : JSON.stringify(body);
    }
    const res = await fetch(BASE + path, options);
    const text = await res.text();

    let ok = res.status === expectedStatus;
    if (expectedBody !== undefined) {
        ok = ok && text === JSON.stringify(expectedBody);
    }
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${method} ${path} -> ${res.status} ${text}`);
}

async function main() {
    const first = { id: 1, name: "Hello", content: "I am making a rest api" };
    const second = { id: 2, name: "Hi", content: "Second post" };
    const edited = { id: 1, name: "Edited", content: "New text" };

    await check("GET", "/posts", undefined, 200, []);
    await check("POST", "/posts", { name: first.name, content: first.content }, 201, first);
    await check("POST", "/posts", { title: second.name, content: second.content }, 201, second);
    await check("GET", "/posts", undefined, 200, [first, second]);
    await check("GET", "/posts/1", undefined, 200, first);
    await check("PUT", "/posts/1", { name: edited.name, content: edited.content }, 200);
    await check("GET", "/posts/1", undefined, 200, edited);
    await check("GET", "/posts/1/comments", undefined, 200, []);
    await check("POST", "/posts/1/comments", { comment: "Great start!" }, 201);
    await check("GET", "/posts/1/comments", undefined, 200, [{ comment: "Great start!" }]);

    // error cases
    await check("POST", "/posts", { name: "no content" }, 400);
    await check("POST", "/posts", undefined, 400);
    await check("POST", "/posts", "{broken", 400);
    await check("PUT", "/posts/1", { name: "  ", content: "x" }, 400);
    await check("POST", "/posts/1/comments", {}, 400);
    await check("GET", "/posts/99", undefined, 404);
    await check("GET", "/posts/abc", undefined, 404);
    await check("GET", "/posts/99/comments", undefined, 404);

    // delete, and make sure ids are not reused
    await check("DELETE", "/posts/1", undefined, 200);
    await check("GET", "/posts/1", undefined, 404);
    await check("GET", "/posts/1/comments", undefined, 404);
    await check("DELETE", "/posts/1", undefined, 404);
    await check("POST", "/posts", { name: "Third", content: "x" }, 201, { id: 3, name: "Third", content: "x" });

    console.log(failed === 0 ? "All tests passed" : `${failed} test(s) failed`);
    process.exitCode = failed === 0 ? 0 : 1;
}

main();
