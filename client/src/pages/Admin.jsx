import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
const emptyForm = { title:"", city:"", location:"", date:"", price:"", availableTickets:"" };
export default function Admin() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const loadData = async () => {
    try { const [e,s] = await Promise.all([api.get("/events"), api.get("/admin/stats")]); setEvents(e.data); setStats(s.data); }
    catch (err) { setError(true); setMessage(err.response?.data?.message || "Не удалось загрузить данные"); }
  };
  useEffect(() => { if (!user || user.role !== "admin") { navigate("/"); return; } loadData(); }, []);
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const startEdit = (event) => { setEditingId(event._id); setForm({ title:event.title, city:event.city, location:event.location, date:event.date.slice(0,10), price:event.price, availableTickets:event.availableTickets }); window.scrollTo({ top:0, behavior:"smooth" }); };
  const resetForm = () => { setEditingId(""); setForm(emptyForm); };
  const submitEvent = async (e) => {
    e.preventDefault();
    try { if (editingId) { await api.put(`/events/${editingId}`, form); setMessage("Мероприятие обновлено"); } else { await api.post("/events", form); setMessage("Мероприятие добавлено"); } setError(false); resetForm(); await loadData(); }
    catch (err) { setError(true); setMessage(err.response?.data?.message || "Ошибка при сохранении"); }
  };
  const deleteEvent = async (id) => {
    try { await api.delete(`/events/${id}`); setError(false); setMessage("Мероприятие удалено"); await loadData(); }
    catch (err) { setError(true); setMessage(err.response?.data?.message || "Ошибка при удалении"); }
  };
  return (
    <main className="container">
      <h1 className="section-title">Админ-панель</h1>
      {message ? <div className={`message ${error ? "error" : "success"}`}>{message}</div> : null}
      {stats ? <section className="stats-grid">
        <div className="stat-card"><div className="stat-label">Пользователи</div><div className="stat-value">{stats.usersCount}</div></div>
        <div className="stat-card"><div className="stat-label">Мероприятия</div><div className="stat-value">{stats.eventsCount}</div></div>
        <div className="stat-card"><div className="stat-label">Проданные билеты</div><div className="stat-value">{stats.ticketsCount}</div></div>
        <div className="stat-card"><div className="stat-label">Выручка</div><div className="stat-value">{stats.revenue} тг</div></div>
      </section> : null}
      <section className="admin-grid" style={{marginTop:"18px"}}>
        <form className="card" onSubmit={submitEvent}>
          <h2>{editingId ? "Редактировать мероприятие" : "Добавить мероприятие"}</h2>
          <input className="input" name="title" placeholder="Название" value={form.title} onChange={handleChange} />
          <input className="input" name="city" placeholder="Город" value={form.city} onChange={handleChange} />
          <input className="input" name="location" placeholder="Место проведения" value={form.location} onChange={handleChange} />
          <input className="input" name="date" type="date" value={form.date} onChange={handleChange} />
          <input className="input" name="price" type="number" placeholder="Цена" value={form.price} onChange={handleChange} />
          <input className="input" name="availableTickets" type="number" placeholder="Количество мест" value={form.availableTickets} onChange={handleChange} />
          <div className="row"><button className="button" type="submit">{editingId ? "Сохранить" : "Добавить"}</button>{editingId ? <button className="button light" type="button" onClick={resetForm}>Отмена</button> : null}</div>
        </form>
        <section className="card">
          <h2>Список мероприятий</h2>
          {events.length === 0 ? <div className="empty">Мероприятий нет.</div> : events.map((event) => (
            <div className="ticket-card" key={event._id} style={{marginBottom:"12px"}}>
              <h3>{event.title}</h3>
              <p><strong>Город:</strong> {event.city}</p>
              <p><strong>Место:</strong> {event.location}</p>
              <p><strong>Дата:</strong> {new Date(event.date).toLocaleDateString()}</p>
              <p><strong>Цена:</strong> {event.price} тг</p>
              <p><strong>Свободных мест:</strong> {event.availableTickets}</p>
              <div className="row"><button className="button" onClick={() => startEdit(event)}>Редактировать</button><button className="button danger" onClick={() => deleteEvent(event._id)}>Удалить</button></div>
            </div>
          ))}
        </section>
      </section>
    </main>
  );
}
