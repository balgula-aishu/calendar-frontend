import React, { useEffect, useState, useMemo } from "react";
import API from "../services/api";
import "./calendar.css";
import CreateEventModal from "../components/CreateEventModal";
import NotificationBell from "../NotificationBell";

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];


export default function CalendarPage() {
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null); // for update flow
  const [events, setEvents] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchQ, setSearchQ] = useState("");

  // Event list modal
  const [showEventModal, setShowEventModal] = useState(false);
  const [selectedDateEvents, setSelectedDateEvents] = useState([]);

  // Profile
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);

  const showNotifications=React.useRef(new Set());

  const parseLocalDateTime=(dateTimeStr)=>{
    if(!dateTimeStr) return null;
   const cleaned = String(dateTimeStr).trim().replace("Z", "").replace(/\.\d+$/, "").replace(" ", "T");
    const m = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (m) {
      const [, yy, mm, dd, hh, min, ss] = m;
      return new Date(Number(yy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss || 0));
    }
    // fallback
    return new Date(cleaned);
  }

  const fetchEvents = async () => {
    try {
      const res = await API.get("/events/my-events");
      const formatted = (res.data || []).map((e) => {
        const dt = parseLocalDateTime(e.start_datetime);
        const endDt=parseLocalDateTime(e.end_datetime);
        const dateKey = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`;
        return {
          id: e.id,
          title: e.title,
          start_datetime: dt,
          end_datetime:endDt,
          raw: e,
          date:dateKey
        };
      });
      setEvents(formatted);
    } catch (err) {
      console.log("Fetch error:", err);
    }
  };

  const fetchProfile = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if (!user) return;
      const res = await API.get(`/auth/profile?id=${user.id}`);
      setProfileData(res.data.user || res.data);
    } catch {
      setProfileData(JSON.parse(localStorage.getItem("user")));
    }
  };

  // When NotificationBell or other components dispatch 'eventsUpdated', refresh list.
  useEffect(() => {
    const handler = () => {
      fetchEvents();
    };
    window.addEventListener("eventsUpdated", handler);

    // Also listen for 'editEvent' custom event to open CreateEventModal with the event
    const editHandler = (e) => {
      if (e?.detail) {
        setEditingEvent(e.detail);
        setShowCreateEventModal(true);
      }
    };
    window.addEventListener("editEvent", editHandler);

    return () => {
      window.removeEventListener("eventsUpdated", handler);
      window.removeEventListener("editEvent", editHandler);
    };
  }, []);

  // Fetch UI notification messages (polling). Backend returns notifications only for 60 or 30 min before.
  useEffect(() => {
    const userId = JSON.parse(localStorage.getItem("user"))?.id;
    if (!userId) return;

    const fetchNotifications = async () => {
      try {
        const res = await API.get(`/events/notifications/${userId}`);
        const notifs = res.data.notifications || [];
        // if (notifs.length > 0) {
        //   showReminderToast(notifs[0].message);
        // }
        notifs.forEach(n=>{
          if(!showNotifications.current.has(n.id)){
            showNotifications.current.add(n.id);
            showReminderToast(n.message);
          }
        })
      } catch (err) {
        console.log("Notification fetch error:", err);
      }
    };

    // run immediately then every 30s (backend only reports 60 or 30 min windows)
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  // small transient reminder toast
  const showReminderToast = (text) => {
    const id = "__reminder_toast__";
    if (document.getElementById(id)) return; // don't stack
    const el = document.createElement("div");
    el.id = id;
    el.className = "reminder-popup";
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => {
      el.classList.add("reminder-hide");
      setTimeout(() => el.remove(), 400);
    }, 5000);
  };

  useEffect(() => {
    fetchEvents();
    fetchProfile();
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return q
      ? events.filter((e) => e.title.toLowerCase().includes(q))
      : events;
  }, [events, searchQ]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Get events on a given date
  function getEventsForDate(date) {
    const dateKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    return filteredEvents
      .map((ev) => {
        const evTime =ev.start_datetime? ev.start_datetime.getTime():0;
        const now=Date.now();
        const minutesLeft = Math.floor((evTime - now) / 60000);
        ev.isUpcoming=(minutesLeft === 60  || minutesLeft ===30);
        return ev;
      }).filter((ev) => ev.date === dateKey);
  }

  // Open day popup
  const openEventList = (date) => {
    const eventsOnDate = getEventsForDate(date);
    setSelectedDateEvents(eventsOnDate);
    setShowEventModal(true);
  };

  // Delete Event
  const deleteEvent = async (id) => {
  try {
    const token = localStorage.getItem("token");
    console.log("Deleteing event id:",id,"Token:",token);
    

    // if (!token) {
    //   console.log("TOKEN MISSING — cannot delete");
    //   alert("No token found. Please login again.");
    //   return;
    // }

   const res= await API.delete(`/events/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log("Delete response:",res.data);

    fetchEvents();          
    setShowEventModal(false);
    window.dispatchEvent(new Event("eventsUpdated"));
  } catch (err) {
    console.log("Delete error:", err.response || err);
    alert("Delete failed");
  }
};



  // Trigger edit (invoked from modal or bell)
  const editEvent = (ev) => {
    const raw=ev.raw || ev;
    setEditingEvent(raw);
    setShowCreateEventModal(true);
  };

  // Create calendar cells
  const cells = [];

  for (let i = 0; i < firstDayIndex; i++) {
    cells.push(<div className="cell empty" key={"empty-" + i} />);
  }

  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(year, month, d);
    const todaysEvents = getEventsForDate(date);
    const isToday = new Date().toDateString() === date.toDateString();

    cells.push(
      <div
        className="cell day"
        key={d}
        onClick={() => openEventList(date)}
      >
        <div className={`day-number ${isToday ? "today" : ""}`}>{d}</div>

        <div className="day-events">
          {todaysEvents.slice(0, 2).map((ev) => (
            <div
              className={`event-badge ${ev.isUpcoming ? "upcoming" : ""}`}
              key={ev.id}
              title={ev.title}
            >
              {ev.title}
            </div>
          ))}

          {todaysEvents.length > 2 && (
            <div
              className="event-more"
              onClick={(e) => { e.stopPropagation(); openEventList(date); }}
              role="button"
              tabIndex={0}
            >
              +{todaysEvents.length - 2}
            </div>
          )}
        </div>
      </div>
    );
  }

  const letter =
    profileData?.name?.[0]?.toUpperCase() ||
    JSON.parse(localStorage.getItem("user"))?.name?.[0]?.toUpperCase() ||
    "U";

  return (
    <div className="calendar-shell">
      {/* TOP BAR */}
      <div className="top-bar">
        <div className="month-controls">
          <button className="nav-btn" onClick={() => setCurrentDate(new Date(year, month - 1, 1))}>
            ‹
          </button>

          <div className="month-label">
            {MONTHS[month]} {year}
          </div>

          <button className="nav-btn" onClick={() => setCurrentDate(new Date(year, month + 1, 1))}>
            ›
          </button>
        </div>

        <div className="right-side">
          <NotificationBell />

          <input
            className="search-box"
            placeholder="Search..."
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
          />

          <button className="today-btn" onClick={() => setCurrentDate(new Date())}>
            Today
          </button>

          <div className="profile-bubble" onClick={() => setProfileOpen(!profileOpen)}>
            {letter}
            {profileOpen && (
              <div className="profile-popup">
                <div className="profile-name">{profileData?.name}</div>
                <div className="profile-email">{profileData?.email}</div>

                <button
                  className="logout-btn"
                  onClick={() => {
                    localStorage.clear();
                    window.location.href = "/";
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CREATE EVENT BUTTON */}
      <div className="create-row">
        <button
          className="create-btn"
          onClick={() => { setEditingEvent(null); setShowCreateEventModal(true); }}
        >
          + Create Event
        </button>
      </div>

      {showCreateEventModal && (
        <CreateEventModal
          close={() => { setShowCreateEventModal(false); setEditingEvent(null); fetchEvents(); }}
          onEventCreated={fetchEvents}
          event={editingEvent} // pass event for edit (optional)
        />
      )}

      {/* WEEK HEADER */}
      <div className="week-header">
        <div>Sun</div><div>Mon</div><div>Tue</div>
        <div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
      </div>

      {/* CALENDAR GRID */}
      <div className="calendar-grid">{cells}</div>

      {/* EVENT LIST POPUP */}
      {showEventModal && (
  <>
    <div className="modal-overlay" onClick={() => setShowEventModal(false)} />
    <div className="event-list-modal">
      <h3>Events</h3>

      {selectedDateEvents.length === 0 ? (
        <p>No events</p>
      ) : (
        selectedDateEvents.map((ev) => (
          <div className="event-item" key={ev.id}>
            <div style={{flex:1, paddingRight:8}}>
              <strong>{ev.title}</strong>
              <div style={{fontSize:12,opacity:0.8}}>{new Date(ev.start_datetime).toLocaleString()}</div>
            </div>
            <div style={{display:"flex", gap:"5px"}}>
              <button
                className="update-btn"
                onClick={() => {
                  setEditingEvent(ev.raw || ev);
                  setShowCreateEventModal(true);
                  setShowEventModal(false);
                }}
              >
                Update
              </button>
              <button
                className="delete-btn"
                onClick={async () => {
                  try {
                    const token = localStorage.getItem("token");
                    if (!token) { alert("Login required"); return; }

                    await API.delete(`/events/${ev.id}`, {
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    // Remove the event from selectedDateEvents immediately for UI feedback
                    setSelectedDateEvents(prev => prev.filter(e => e.id !== ev.id));
                    setEvents(prev => prev.filter(e => e.id !== ev.id));
                    window.dispatchEvent(new Event("eventsUpdated"));
                  } catch (err) {
                    console.error("Delete failed", err);
                    alert("Delete failed");
                  }
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}

      <div style={{textAlign:"center", marginTop:8}}>
        <button className="close-btn" onClick={() => setShowEventModal(false)}>Close</button>
      </div>
    </div>
        </>
      )}
    </div>
  );
}





