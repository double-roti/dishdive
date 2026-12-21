// Small helpers for Auth & AI pages. The shared axios instance (../axios.js) already attaches
// the "token" from localStorage to every request, so we only need to store/clear it here.
const TOKEN_KEY = "token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

// Search-specific wording: short and human, never "internal server error" or technical detail.
export const searchErrorMessage = (err) => {
  const status = err.response?.status;
  if (status === 429) return "Too many searches. Give it a moment and try again.";
  if (status === 400) return "Type something to search for.";
  return "We couldn't complete that search right now. Please try again.";
};

// Turn any failure into a readable message (including per-field validation errors).
export const errorMessage = (err) => {
  const data = err.response?.data;
  if (data?.errors) return Object.values(data.errors).join(". ");
  if (data?.message) return data.message;
  if (err.code === "ERR_NETWORK") return "Cannot reach the server. Is the backend running?";
  return "Something went wrong. Please try again.";
};
