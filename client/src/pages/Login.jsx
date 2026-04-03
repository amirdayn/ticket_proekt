import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Message from "../components/Message";
export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password.trim()) { setError(true); setMessage("Заполните все поля"); return; }
    try { setLoading(true); const res = await api.post("/auth/login", form); localStorage.setItem("token", res.data.token); localStorage.setItem("user", JSON.stringify(res.data.user)); setError(false); setMessage("Вход выполнен успешно"); setTimeout(() => navigate("/profile"), 600); }
    catch (err) { setError(true); setMessage(err.response?.data?.message || "Ошибка входа"); }
    finally { setLoading(false); }
  };
  return (
    <main className="container"><form className="card form" onSubmit={handleSubmit}>
      <h2>Вход в систему</h2><p className="small">Войдите, чтобы покупать билеты и пользоваться личным кабинетом.</p>
      <Message text={message} error={error} />
      <input className="input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
      <input className="input" name="password" type="password" placeholder="Пароль" value={form.password} onChange={handleChange} />
      <button className="button" type="submit" disabled={loading}>{loading ? "Загрузка..." : "Войти"}</button>
    </form></main>
  );
}
