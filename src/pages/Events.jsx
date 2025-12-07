// src/pages/Events.jsx
import { useEffect, useState } from "react";
import API from "../services/api";

const Events = () => {
    const [events, setEvents] = useState([]);

    const fetchEvents = async () => {
        try {
            const user = JSON.parse(localStorage.getItem("user"));
            if (!user) return;
            const res = await API.get(`/events/all?userId=${user.id}`);
            setEvents(res.data.events || []);
        } catch (err) {
            console.error("Error fetching events", err);
        }
    }

    useEffect(() => {
        fetchEvents();
    }, []);

    return (
        <div style={{ width: "600px", margin: "30px auto" }}>
            <h2>All Events</h2>
            {events.length === 0 ? (
                <p>No Events Found</p>
            ) : (
                <ul>
                    {events.map((ev) => (
                        <li key={ev.id}>
                            <strong>{ev.title}</strong> - {new Date(ev.start_datetime).toLocaleString()}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
export default Events;
