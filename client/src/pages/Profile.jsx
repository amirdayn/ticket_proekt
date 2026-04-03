import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [cancelingId, setCancelingId] = useState("");
  const [topUpAmount, setTopUpAmount] = useState(5000);
  const [toppingUp, setToppingUp] = useState(false);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      const [a, b] = await Promise.all([api.get("/users/me"), api.get("/tickets/my")]);
      setProfile(a.data);
      setTickets(b.data);
      localStorage.setItem("user", JSON.stringify(a.data));
    } catch {
      setError(true);
      setMessage("Нужно войти в систему");
      setTimeout(() => navigate("/login"), 800);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalSpent = useMemo(() => tickets.reduce((sum, t) => sum + t.totalPrice, 0), [tickets]);

  const cancelTicket = async (id) => {
    try {
      setCancelingId(id);
      const res = await api.delete(`/tickets/${id}`);
      setError(false);
      setMessage(res.data.message || "Билет успешно отменен");
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }
      await loadData();
    } catch (err) {
      setError(true);
      setMessage(err.response?.data?.message || "Ошибка при отмене билета");
    } finally {
      setCancelingId("");
    }
  };

  const topUpBalance = async () => {
    try {
      setToppingUp(true);
      const res = await api.post("/users/top-up", { amount: Number(topUpAmount) });
      setError(false);
      setMessage(res.data.message || "Баланс пополнен");
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }
      await loadData();
    } catch (err) {
      setError(true);
      setMessage(err.response?.data?.message || "Ошибка при пополнении баланса");
    } finally {
      setToppingUp(false);
    }
  };

  if (!profile) {
    return (
      <main className="container">
        {message ? <div className={`message ${error ? "error" : "success"}`}>{message}</div> : <div className="empty">Загрузка профиля...</div>}
      </main>
    );
  }

  return (
    <main className="container">
      {message ? <div className={`message ${error ? "error" : "success"}`}>{message}</div> : null}
      <h1 className="section-title">Личный кабинет</h1>

      <section className="profile-grid">
        <div className="card balance-card">
          <h2>Баланс и данные</h2>
          <p><strong>Имя:</strong> {profile.name}</p>
          <p><strong>Email:</strong> {profile.email}</p>
          <p><strong>Роль:</strong> {profile.role}</p>
          <div className="balance-value">{profile.balance} тг</div>
          <div className="inline-form">
            <input
              className="input"
              type="number"
              min="1"
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              placeholder="Сумма"
            />
            <button className="button light" type="button" disabled={toppingUp} onClick={topUpBalance}>
              {toppingUp ? "Пополнение..." : "Пополнить"}
            </button>
          </div>
          <p className="small" style={{color:"#dbeafe"}}>Куплено билетов: {tickets.length}</p>
          <p className="small" style={{color:"#dbeafe"}}>Общая сумма покупок: {totalSpent} тг</p>
        </div>

        <div className="card">
          <h2>Мои билеты</h2>
          {tickets.length === 0 ? (
            <div className="empty">Вы пока не купили ни одного билета.</div>
          ) : (
            tickets.map((ticket) => (
              <div className="ticket-card" key={ticket._id} style={{ marginBottom: "12px" }}>
                <h3>{ticket.event?.title || "Мероприятие"}</h3>
                <p><strong>Город:</strong> {ticket.event?.city}</p>
                <p><strong>Место:</strong> {ticket.event?.location}</p>
                <p><strong>Дата:</strong> {ticket.event?.date ? new Date(ticket.event.date).toLocaleDateString() : "-"}</p>
                <p><strong>Количество:</strong> {ticket.quantity}</p>
                <p><strong>Итог:</strong> {ticket.totalPrice} тг</p>
                <p className="small">Дата покупки: {new Date(ticket.createdAt).toLocaleString()}</p>
                <button
                  className="button danger"
                  disabled={cancelingId === ticket._id}
                  onClick={() => cancelTicket(ticket._id)}
                >
                  {cancelingId === ticket._id ? "Отмена..." : "Отменить"}
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
