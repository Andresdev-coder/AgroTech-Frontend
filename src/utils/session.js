export function getStoredUser() {
  try {
    const rawUser = localStorage.getItem("user");
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
}

export function getCurrentRole() {
  return (getStoredUser()?.rol || "").trim().toLowerCase();
}
