import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

export default function Home() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("Все города");
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [buyingId, setBuyingId] = useState("");
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const fetchEvents = async () => {
    try {
      const res = await api.get("/events");
      setEvents(res.data);
    } catch {
      setError(true);
      setMessage("Не удалось загрузить мероприятия");
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const cities = useMemo(() => {
    return ["Все города", ...Array.from(new Set(events.map((item) => item.city)))];
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const okSearch = event.title.toLowerCase().includes(search.toLowerCase());
      const okCity = city === "Все города" || event.city === city;
      return okSearch && okCity;
    });
  }, [events, search, city]);

  const buyTicket = async (eventId) => {
    if (!token) {
      setError(true);
      setMessage("Сначала войдите в аккаунт");
      return;
    }

    const quantity = Number(quantities[eventId] || 1);

    try {
      setBuyingId(eventId);
      const res = await api.post("/tickets", { eventId, quantity });
      setError(false);
      setMessage(res.data.message || "Билет успешно куплен");

      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }

      await fetchEvents();
    } catch (err) {
      setError(true);
      setMessage(err.response?.data?.message || "Ошибка при покупке билета");
    } finally {
      setBuyingId("");
    }
  };

  return (
    <main className="container">
      <section className="hero">
        <div className="hero-box">
          <div className="badge"></div>
          <h1 className="hero-title">Находи мероприятия, покупай билеты и управляй ими в одном месте</h1>
          <p className="hero-subtitle">
          </p>
          {user ? (
            <p className="small">Вы вошли как: {user.name} ({user.role}) • Баланс: {user.balance ?? 0} тг</p>
          ) : (
            <p className="small">Для покупки билета сначала зарегистрируйтесь или войдите.</p>
          )}
        </div>
      </section>

      {message ? <div className={`message ${error ? "error" : "success"}`}>{message}</div> : null}

      <section className="card">
        <div className="toolbar">
          <input
            className="input"
            placeholder="Поиск по названию..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="select" value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <button className="button light" onClick={() => { setSearch(""); setCity("Все города"); }}>
            Сбросить
          </button>
        </div>
      </section>

      <h2 className="section-title">Доступные мероприятия</h2>

      {filteredEvents.length === 0 ? (
        <div className="empty">По выбранным параметрам мероприятий не найдено.</div>
      ) : (
        <section className="grid">
          {filteredEvents.map((event) => {
            const quantity = Number(quantities[event._id] || 1);

            return (
              <article className="event-card" key={event._id}>
                <div className="event-top">
                  <div>
                    <div className="event-city">{event.city}</div>
                    <h3>{event.title}</h3>
                  </div>
                  <div className="event-price">{event.price} тг</div>
                </div>

                <div className="small">Дата: {new Date(event.date).toLocaleDateString()}</div>
                <div className="small">Место: {event.location}</div>
                <div className="small">Свободных мест: {event.availableTickets}</div>

                <div className="controls">
                  <input
                    className="input small"
                    type="number"
                    min="1"
                    max={event.availableTickets}
                    value={quantities[event._id] || 1}
                    onChange={(e) => setQuantities((p) => ({ ...p, [event._id]: e.target.value }))}
                  />
                  <div className="small">Итого: <strong>{quantity * event.price} тг</strong></div>
                </div>

                <button
                  className="button"
                  disabled={buyingId === event._id || event.availableTickets <= 0}
                  onClick={() => buyTicket(event._id)}
                >
                  {event.availableTickets <= 0 ? "Нет мест" : buyingId === event._id ? "Покупка..." : "Купить билет"}
                </button>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
