// ═══════════════════════════════════════════════════════
// GOOGLE INTEGRATION SETUP GUIDE
// ═══════════════════════════════════════════════════════
//
// BEFORE THIS COMPONENT WORKS, YOU NEED TO:
//
// 1. Go to https://console.cloud.google.com
// 2. Create a new project (or use existing)
// 3. Go to "APIs & Services" → "Library"
// 4. Search and ENABLE these two APIs:
//    - Gmail API
//    - Google Calendar API
// 5. Go to "APIs & Services" → "Credentials"
// 6. Click "Create Credentials" → "OAuth 2.0 Client ID"
// 7. Application type: "Web application"
// 8. Name: "LexCRM"
// 9. Authorized JavaScript origins:
//    - http://localhost:5173
//    - https://lexcrm.org
//    - https://lexcrm.vercel.app
// 10. Authorized redirect URIs:
//    - http://localhost:5173
//    - https://lexcrm.org
//    - https://lexcrm.vercel.app
// 11. Click "Create" — copy the CLIENT ID
// 12. Go to "OAuth consent screen" → Add test users (your email)
// 13. Paste the CLIENT ID below:
//
// ═══════════════════════════════════════════════════════

const GOOGLE_CLIENT_ID = "232922204519-dnlale7n9jmhgtert8esgqqtj4pfhr07.apps.googleusercontent.com"; // ← REPLACE THIS

import { useState, useEffect, useCallback } from "react";

// Load Google Identity Services script
function loadGoogleScript() {
  return new Promise((resolve) => {
    if (document.getElementById("google-gsi")) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.id = "google-gsi";
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = resolve;
    document.head.appendChild(script);
  });
}

export default function GoogleIntegration() {
  const [accessToken, setAccessToken] = useState(null);
  const [emails, setEmails] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("emails");
  const [tokenClient, setTokenClient] = useState(null);

  // New calendar event form
  const [newEvent, setNewEvent] = useState({
    title: "",
    date: new Date().toISOString().split("T")[0],
    time: "09:00",
    duration: 60,
    description: "",
  });

  useEffect(() => {
    loadGoogleScript().then(() => {
      if (window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/calendar",
          callback: (response) => {
            if (response.access_token) {
              setAccessToken(response.access_token);
              setError("");
            }
          },
        });
        setTokenClient(client);
      }
    });
  }, []);

  const connectGoogle = () => {
    if (GOOGLE_CLIENT_ID === "YOUR_GOOGLE_CLIENT_ID_HERE") {
      setError("Please set your Google Client ID first. See the setup guide in GoogleIntegration.jsx");
      return;
    }
    if (tokenClient) {
      tokenClient.requestAccessToken();
    } else {
      setError("Google services not loaded. Please refresh the page.");
    }
  };

  const disconnect = () => {
    setAccessToken(null);
    setEmails([]);
    setCalendarEvents([]);
    if (window.google?.accounts?.oauth2) {
      window.google.accounts.oauth2.revoke(accessToken);
    }
  };

  // Fetch Gmail emails
  const fetchEmails = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const listRes = await fetch(
        "https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=10",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const listData = await listRes.json();

      if (listData.error) {
        setError(listData.error.message);
        setLoading(false);
        return;
      }

      const messages = listData.messages || [];
      const emailDetails = await Promise.all(
        messages.slice(0, 10).map(async (msg) => {
          const res = await fetch(
            `https://www.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const data = await res.json();
          const headers = data.payload?.headers || [];
          const getHeader = (name) => headers.find((h) => h.name === name)?.value || "";
          return {
            id: data.id,
            subject: getHeader("Subject") || "(No subject)",
            from: getHeader("From"),
            date: getHeader("Date"),
            snippet: data.snippet || "",
          };
        })
      );
      setEmails(emailDetails);
    } catch (err) {
      setError("Failed to fetch emails: " + err.message);
    }
    setLoading(false);
  }, [accessToken]);

  // Fetch Calendar events
  const fetchCalendarEvents = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const now = new Date().toISOString();
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${now}&maxResults=10&singleEvents=true&orderBy=startTime`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = await res.json();

      if (data.error) {
        setError(data.error.message);
        setLoading(false);
        return;
      }

      setCalendarEvents(
        (data.items || []).map((ev) => ({
          id: ev.id,
          title: ev.summary || "(No title)",
          start: ev.start?.dateTime || ev.start?.date || "",
          end: ev.end?.dateTime || ev.end?.date || "",
          location: ev.location || "",
        }))
      );
    } catch (err) {
      setError("Failed to fetch calendar: " + err.message);
    }
    setLoading(false);
  }, [accessToken]);

  // Create Calendar event
  const createCalendarEvent = async () => {
    if (!accessToken || !newEvent.title) return;
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const startDateTime = `${newEvent.date}T${newEvent.time}:00`;
      const endDate = new Date(new Date(startDateTime).getTime() + newEvent.duration * 60000);
      const endDateTime = endDate.toISOString();

      const res = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            summary: newEvent.title,
            description: newEvent.description,
            start: { dateTime: startDateTime, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
            end: { dateTime: endDateTime, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
          }),
        }
      );

      if (res.ok) {
        setSuccess("Event created in Google Calendar!");
        setNewEvent({ title: "", date: new Date().toISOString().split("T")[0], time: "09:00", duration: 60, description: "" });
        fetchCalendarEvents();
      } else {
        const data = await res.json();
        setError(data.error?.message || "Failed to create event");
      }
    } catch (err) {
      setError("Failed to create event: " + err.message);
    }
    setLoading(false);
  };

  // Auto-fetch when connected
  useEffect(() => {
    if (accessToken) {
      fetchEmails();
      fetchCalendarEvents();
    }
  }, [accessToken, fetchEmails, fetchCalendarEvents]);

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  const formatFrom = (from) => {
    const match = from.match(/^(.+?)\s*<.*>$/);
    return match ? match[1].replace(/"/g, "") : from;
  };

  // ─── Render ───
  if (!accessToken) {
    return (
      <div>
        <div style={{ textAlign: "center", padding: 48 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: 48, height: 48, color: "var(--accent)", marginBottom: 16 }}>
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Connect Google Account</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 24, maxWidth: 400, margin: "0 auto 24px" }}>
            Connect your Google account to view Gmail emails and manage Google Calendar events directly from LexCRM.
          </p>
          {error && <div style={{ background: "var(--red-soft)", color: "var(--red)", padding: "12px 16px", borderRadius: 8, fontSize: 13, marginBottom: 16, maxWidth: 400, margin: "0 auto 16px" }}>{error}</div>}
          <button
            onClick={connectGoogle}
            style={{
              display: "inline-flex", alignItems: "center", gap: 10, padding: "12px 28px",
              background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8,
              fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font)",
              boxShadow: "0 2px 8px rgba(79,70,229,0.3)", transition: "all 0.15s",
            }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Connect Google Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 0, borderBottom: "2px solid var(--border)" }}>
          <button
            onClick={() => setActiveTab("emails")}
            style={{
              padding: "12px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer", border: "none",
              background: "none", fontFamily: "var(--font)", color: activeTab === "emails" ? "var(--accent)" : "var(--text-muted)",
              borderBottom: activeTab === "emails" ? "2px solid var(--accent)" : "2px solid transparent", marginBottom: -2,
            }}
          >
            Gmail ({emails.length})
          </button>
          <button
            onClick={() => setActiveTab("calendar")}
            style={{
              padding: "12px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer", border: "none",
              background: "none", fontFamily: "var(--font)", color: activeTab === "calendar" ? "var(--accent)" : "var(--text-muted)",
              borderBottom: activeTab === "calendar" ? "2px solid var(--accent)" : "2px solid transparent", marginBottom: -2,
            }}
          >
            Calendar ({calendarEvents.length})
          </button>
          <button
            onClick={() => setActiveTab("create")}
            style={{
              padding: "12px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer", border: "none",
              background: "none", fontFamily: "var(--font)", color: activeTab === "create" ? "var(--accent)" : "var(--text-muted)",
              borderBottom: activeTab === "create" ? "2px solid var(--accent)" : "2px solid transparent", marginBottom: -2,
            }}
          >
            + Create Event
          </button>
        </div>
        <button onClick={disconnect} className="btn btn-sm" style={{ color: "var(--red)" }}>Disconnect</button>
      </div>

      {error && <div style={{ background: "var(--red-soft)", color: "var(--red)", padding: "12px 16px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{error}</div>}
      {success && <div style={{ background: "var(--green-soft)", color: "var(--green)", padding: "12px 16px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{success}</div>}

      {loading && <div style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>Loading...</div>}

      {/* Gmail Tab */}
      {activeTab === "emails" && !loading && (
        <div className="card">
          <div className="card-header">
            <h3>Recent Emails</h3>
            <button className="btn btn-sm" onClick={fetchEmails}>Refresh</button>
          </div>
          <div className="card-body">
            {emails.length === 0 && <div className="empty-state">No emails found</div>}
            {emails.map((email) => (
              <div key={email.id} style={{ padding: "14px 22px", borderBottom: "1px solid var(--border-light)", cursor: "default" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{formatFrom(email.from)}</span>
                  <span style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", marginLeft: 12 }}>{formatDate(email.date)}</span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 500, color: "var(--text)", marginBottom: 4 }}>{email.subject}</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{email.snippet}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Calendar Tab */}
      {activeTab === "calendar" && !loading && (
        <div className="card">
          <div className="card-header">
            <h3>Upcoming Google Calendar Events</h3>
            <button className="btn btn-sm" onClick={fetchCalendarEvents}>Refresh</button>
          </div>
          <div className="card-body">
            {calendarEvents.length === 0 && <div className="empty-state">No upcoming events</div>}
            {calendarEvents.map((ev) => (
              <div key={ev.id} style={{ padding: "14px 22px", borderBottom: "1px solid var(--border-light)", display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ background: "var(--accent-soft)", borderRadius: 8, padding: "8px 12px", textAlign: "center", minWidth: 52 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: "var(--accent)", lineHeight: 1.2 }}>{new Date(ev.start).getDate()}</div>
                  <div style={{ fontSize: 10, color: "var(--accent)", textTransform: "uppercase", fontWeight: 700 }}>{new Date(ev.start).toLocaleString("en-US", { month: "short" })}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{ev.title}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                    {formatDate(ev.start)}{ev.location ? ` · ${ev.location}` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Event Tab */}
      {activeTab === "create" && !loading && (
        <div className="card" style={{ maxWidth: 540 }}>
          <div className="card-header"><h3>Create Google Calendar Event</h3></div>
          <div style={{ padding: 24 }}>
            <div className="form-group">
              <label>Event Title</label>
              <input value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} placeholder="e.g. Court Hearing — Santos Case" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Date</label>
                <input type="date" value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Time</label>
                <input type="time" value={newEvent.time} onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Duration (minutes)</label>
              <select value={newEvent.duration} onChange={(e) => setNewEvent({ ...newEvent, duration: parseInt(e.target.value) })}>
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
                <option value={120}>2 hours</option>
                <option value={180}>3 hours</option>
              </select>
            </div>
            <div className="form-group">
              <label>Description (optional)</label>
              <textarea value={newEvent.description} onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })} placeholder="Add details about this event..." />
            </div>
            <button className="btn btn-primary btn-full" onClick={createCalendarEvent} disabled={!newEvent.title}>
              Create Event in Google Calendar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
