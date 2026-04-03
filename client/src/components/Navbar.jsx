import { Link, useNavigate } from "react-router-dom";
export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const logout = () => { localStorage.removeItem("token"); localStorage.removeItem("user"); navigate("/login"); };
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">Event Tickets</Link>
        <nav className="nav-links">
          <Link className="nav-link" to="/">Главная</Link>
          {!token && <Link className="nav-link" to="/register">Регистрация</Link>}
          {!token && <Link className="nav-link" to="/login">Вход</Link>}
          {token && <Link className="nav-link" to="/profile">Профиль</Link>}
          {user?.role === "admin" && <Link className="nav-link" to="/admin">Админка</Link>}
          {token && <button className="button secondary" onClick={logout}>Выйти</button>}
        </nav>
      </div>
    </header>
  );
}
