import React, { useEffect, useState } from "react";
import API from "../services/api";
import "./createEventModal.css";

export default function CreateEventModal({ close, onEventCreated }) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [location, setLocation] = useState("");
  const [reminder, setReminder] = useState("");
  
  // NEW
  const [users, setUsers] = useState([]);
  const [assignedUsers, setAssignedUsers] = useState([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await API.get("/auth/all-users");
      setUsers(res.data.users || []);
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  };
  const toSqlDatetime = (isoLocal) => {
    if (!isoLocal) return null;
    // some browsers include seconds already; normalize
    const cleaned = isoLocal.split(".")[0]; // remove ms if any
    return cleaned.replace("T"," ");
  };

  const handleCreateEvent = async () => {
     if (!title || !start || assignedUsers.length === 0) {
      alert("Please fill required fields");
      return;
    }
    try{
      const checkBody={
        start_datetime:toSqlDatetime(start),
        assignedUsers:assignedUsers.map(Number),
      };
      const conflictRes=await API.post("/events/check-conflict",checkBody);
      if(conflictRes.data.conflict){
        alert(
          `These users already have an event at this time:\n\n${conflictRes.data.users.join(","
          )}`
        )
        return;
      }
    
      const user = JSON.parse(localStorage.getItem("user"));

      const body = {
        title,
        description: desc,
        start_datetime: toSqlDatetime(start),
        end_datetime: end ? toSqlDatetime(end) : null,
        location,
        reminder_minutes_before:parseInt(reminder || "0",10),
        assignedUsers:assignedUsers.map(Number),
        created_by: user?.id
      };

      const res = await API.post("/events/create", body);
    const eventId = res.data?.eventId || (res.data?.event && res.data.event.id);
    if (eventId) {
        for (const userId of assignedUsers) {
          const userId = Number(userId);
          try {
            await API.post("/notifications", {
              user_id: userId,
              message: `You have a new event: ${title}`,
              event_id: Number(eventId),
              time: toSqlDatetime(start),
            });
    } catch (notifErr) {
      // console.error(err);
      alert("Failed to create notification for user",userId,notifErr);
    }
  };
}
  alert("Event created successfully!");
     onEventCreated && onEventCreated();
     close && close();
    } catch (err) {
      console.error(err);
      alert("Failed to create event");
    }
  };
  const toggleAssigned = (id) => {
    const nId = Number(id);
    setAssignedUsers((prev) => (prev.includes(nId) ? prev.filter((x) => x !== nId) : [...prev, nId]));
  };

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 className="heading">Create Event</h2>

        <div className="field">
          <label>Event Title *</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="field">
          <label>Description</label>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>

        <div className="field">
          <label>Start Date & Time *</label>
          <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>

        <div className="field">
          <label>End Date & Time</label>
          <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>

        <div className="field">
          <label>Location</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>

        <div className="field">
          <label>Select User *</label>
  <div className="checkbox-container">
    {users.map((u) => (
      <label key={u.id} className="checkbox-item">
        <input
          type="checkbox"
          value={u.id}
          checked={assignedUsers.includes(u.id.toString())}
          onChange={(e) => {
            const userId = e.target.value;

            if (e.target.checked) {
              setAssignedUsers((prev) => [...prev, userId]);
            } else {
              setAssignedUsers((prev) => prev.filter((id) => id !== userId));
            }
          }}
        />
        {u.name} ({u.email})
      </label>
    ))}
      </div>
        </div>

        <div className="field">
          <label>Reminder (minutes before)</label>
          <input type="number" value={reminder} onChange={(e) => setReminder(e.target.value)} />
        </div>

        <div className="actions">
          <button className="btn cancel" onClick={close}>Cancel</button>
          <button className="btn create" onClick={handleCreateEvent}>Create</button>
        </div>
      </div>
    </div>
  );
}


