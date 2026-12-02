const MOCK_SERVER_URL = "http://localhost:3000";

// Shared helper: send a request, and turn HTTP errors into thrown errors
const request = async (path, options) => {
  const response = await fetch(`${MOCK_SERVER_URL}${path}`, options);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return response;
};

// Shared helper: settings for sending JSON with POST
const jsonPost = (data) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export const getAllPosts = async () => {
  try {
    const response = await request("/posts");
    return await response.json();
  } catch (error) {
    console.error("getAllPosts:", error);
    throw error; // App.jsx has its own catch
  }
};

export const getPostDetails = async (postId) => {
  try {
    // start both requests together, then wait for both
    const [postResponse, commentsResponse] = await Promise.all([
      request(`/posts/${postId}`),
      request(`/posts/${postId}/comments`),
    ]);
    return {
      post: await postResponse.json(),
      comments: await commentsResponse.json(),
    };
  } catch (error) {
    console.error("getPostDetails:", error);
    throw error;
  }
};

export const createNewPost = async (newPostData) => {
  // newPostData looks like { name: "...", content: "..." }
  try {
    await request("/posts", jsonPost(newPostData));
  } catch (error) {
    console.error("createNewPost:", error);
    throw error;
  }
};

export const createNewComment = async (postId, newCommentData) => {
  // newCommentData looks like { comment: "..." }
  try {
    await request(`/posts/${postId}/comments`, jsonPost(newCommentData));
  } catch (error) {
    console.error("createNewComment:", error);
    throw error; // the server sends no body here, so nothing to parse
  }
};
