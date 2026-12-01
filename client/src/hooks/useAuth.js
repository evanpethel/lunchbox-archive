import { useState, useEffect } from "react"

const API_BASE = "/api"

// Reads the "exp" (expiry, in seconds) from a JWT without verifying it.
// This is only used to avoid showing a logged-in UI with a dead token;
// the server is still the one that actually enforces authentication.
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))
    return !payload.exp || payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

const SESSION_EXPIRED_MESSAGE = "Your session expired. Please log in again."

// Reads the saved session without changing anything, so it is safe to call
// while rendering. Returns the user to restore (or null) and, if a stale
// session was found, the message to show on the login screen.
function readSavedSession() {
  const savedUser = localStorage.getItem("currentUser")
  const savedToken = localStorage.getItem("accessToken")

  if (savedUser && savedToken && !isTokenExpired(savedToken)) {
    try {
      return { user: JSON.parse(savedUser), message: "" }
    } catch {
      // A corrupted saved user falls through and is treated as stale.
    }
  }

  return { user: null, message: savedUser ? SESSION_EXPIRED_MESSAGE : "" }
}

export function useAuth() {
  const [saved] = useState(readSavedSession)
  const [currentUser, setCurrentUser] = useState(saved.user)
  const [error, setError] = useState(saved.message)

  // If the saved session was stale, clear it from storage.
  useEffect(() => {
    if (saved.user === null) {
      localStorage.removeItem("accessToken")
      localStorage.removeItem("currentUser")
    }
  }, [saved])

  async function register(username, password) {
    setError("")
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error.message)
        return false
      }

      localStorage.setItem("accessToken", data.accessToken)
      localStorage.setItem("currentUser", JSON.stringify(data.user))
      setCurrentUser(data.user)
      return true
    } catch {
      setError("Could not reach the server. Is it running?")
      return false
    }
  }

  async function login(username, password) {
    setError("")
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error.message)
        return false
      }

      localStorage.setItem("accessToken", data.accessToken)
      localStorage.setItem("currentUser", JSON.stringify(data.user))
      setCurrentUser(data.user)
      return true
    } catch {
      setError("Could not reach the server. Is it running?")
      return false
    }
  }

  function logout() {
    localStorage.removeItem("accessToken")
    localStorage.removeItem("currentUser")
    setCurrentUser(null)
  }

  // Called when the server rejects our token (401): log out and tell the user why.
  function expireSession() {
    logout()
    setError(SESSION_EXPIRED_MESSAGE)
  }

  return { currentUser, register, login, logout, expireSession, error }
}