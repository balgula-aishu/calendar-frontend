import React, { useEffect, useState } from "react";
import API from "./services/api";


export default function NotificationBell() {
  const [notifs, setNotifs] = useState([]); // reminder notifications (60/30) - used for badge
  const [monthEvents, setMonthEvents] = useState([]); // events for current month (option B)
  const [open, setOpen] = useState(false);

  const loadReminders = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      const userId = user?.id || localStorage.getItem("userId");
      if (!userId) {
        setNotifs([]);
        return;
      }
      const res = await API.get(`/events/notifications/${userId}`);
      const list = res.data?.notifications || [];
      setNotifs(list);
    } catch (err) {
      console.log("Bell reminders error", err?.message || err);
    }
  };

  // load events for current month
  const loadMonthEvents = async () => {
    try {
      const res = await API.get("/events/my-events");
      const raw = res.data || [];
      const now = new Date();
      const currYear = now.getFullYear();
      const currMonth = now.getMonth();
      const filtered = (raw || []).filter((e) => {
        const d = new Date(e.start_datetime);
        return d.getFullYear() === currYear && d.getMonth() === currMonth;
      }).map(e => {
        const dt = new Date(e.start_datetime);
        return {
          id: e.id,
          title: e.title,
          start_datetime: e.start_datetime,
          formatted: dt.toLocaleString(),
          raw: e
        };
      });
      setMonthEvents(filtered);
    } catch (err) {
      console.log("Month events load error", err?.message || err);
    }
  };

  useEffect(() => {
    loadReminders();
    loadMonthEvents();

    // reminders poll every 30s (backend controls once-per-event windows)
    const i1 = setInterval(loadReminders, 30000);
    // refresh month events every 45s so bell modal stays reasonably up-to-date
    const i2 = setInterval(loadMonthEvents, 45000);

    // also listen for global refresh notifications
    const onUpdated = () => {
      loadReminders();
      loadMonthEvents();
    };
    window.addEventListener("eventsUpdated", onUpdated);

    return () => {
      clearInterval(i1);
      clearInterval(i2);
      window.removeEventListener("eventsUpdated", onUpdated);
    };
  }, []);

  const openModal = () => {
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
  };

  const deleteEvent = async (id) => {
    try {
      await API.delete(`/events/${id}`);
      // refresh local list
      await loadMonthEvents();
      // notify other components (CalendarPage) to refresh
      window.dispatchEvent(new Event("eventsUpdated"));
    } catch (err) {
      console.error("Bell delete error", err);
    }
  };

  const editEvent = (ev) => {
    // dispatch to CalendarPage to open CreateEventModal with event details
    const toSend = ev.raw || ev;
    window.dispatchEvent(new CustomEvent("editEvent", { detail: toSend }));
    closeModal();
  };

  return (
    <>
      <div style={{ position: "relative", cursor: "pointer", width: 28 }} onClick={openModal} title="Open month events">
        <span role="img" aria-label="bell" style={{ fontSize: 22 }}>🔔</span>
        {(notifs.length + monthEvents.length) > 0 && (
          <span className="notif-badge" style={{ position:"absolute", top:-6, right:-6 }}>
            {monthEvents.length || notifs.length}
          </span>
        )}
      </div>

      {open && (
        <>
          <div className="modal-overlay" onClick={closeModal} />
          <div className="notif-modal">
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8}}>
              <strong>Events this month</strong>
              <button onClick={closeModal} style={{background:"#eee",border:"1px solid #ddd",padding:"4px 8px",borderRadius:6,cursor:"pointer"}}>Close</button>
            </div>

            {monthEvents.length === 0 ? (
              <div style={{padding:8}}>No events this month</div>
            ) : (
              monthEvents.map(ev => (
                <div key={ev.id} className="notif-item" style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div style={{flex:1, paddingRight:8}}>
                    <div style={{fontWeight:600}}>{ev.title}</div>
                    <div style={{fontSize:12, opacity:0.8}}>{ev.formatted}</div>
                  </div>
                  <div style={{display:"flex", gap:6}}>
                    <button className="update-btn" onClick={() => editEvent(ev)}>Update</button>
                    <button className="delete-btn" onClick={() => deleteEvent(ev.id)}>Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </>
  );
}




