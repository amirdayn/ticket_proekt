import { useState } from "react";
import api from "../services/api";
import Message from "../components/Message";
export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) { setError(true); setMessage("Заполните все поля"); return; }
    try { setLoading(true); await api.post("/auth/register", form); setError(false); setMessage("Регистрация прошла успешно. Теперь можно войти."); setForm({ name:"", email:"", password:"" }); }
    catch (err) { setError(true); setMessage(err.response?.data?.message || "Ошибка регистрации"); }
    finally { setLoading(false); }
  };
  return (
    <main className="container"><form className="card form" onSubmit={handleSubmit}>
      <h2>Создание аккаунта</h2><p className="small">После регистрации вы сможете покупать билеты и видеть их в профиле.</p>
      <Message text={message} error={error} />
      <input className="input" name="name" placeholder="Имя" value={form.name} onChange={handleChange} />
      <input className="input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
      <input className="input" name="password" type="password" placeholder="Пароль" value={form.password} onChange={handleChange} />
      <button className="button" type="submit" disabled={loading}>{loading ? "Загрузка..." : "Зарегистрироваться"}</button>
    </form></main>
  );
}
