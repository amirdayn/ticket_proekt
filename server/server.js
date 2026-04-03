const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const dotenv = require("dotenv");
const User = require("./models/User");
const Event = require("./models/Event");
const Ticket = require("./models/Ticket");
const auth = require("./middleware/auth");
const admin = require("./middleware/admin");
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET || "secret";

const mapUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  balance: user.balance ?? 0,
});

app.get("/", (req, res) => res.json({ message: "Server is working" }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Все поля обязательны" });
    const existingUser = await User.findOne({ email: email.trim() });
    if (existingUser) return res.status(400).json({ message: "Пользователь уже существует" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: email.trim(), password: hashedPassword });
    return res.status(201).json({ message: "Пользователь зарегистрирован", user: mapUser(user) });
  } catch {
    return res.status(500).json({ message: "Ошибка сервера при регистрации" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Введите email и пароль" });
    const user = await User.findOne({ email: email.trim() });
    if (!user) return res.status(404).json({ message: "Пользователь не найден" });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Неверный пароль" });
    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "1d" });
    return res.json({ message: "Вход выполнен успешно", token, user: mapUser(user) });
  } catch {
    return res.status(500).json({ message: "Ошибка сервера при входе" });
  }
});

app.get("/api/users/me", auth, async (req, res) => {
  try {
    return res.json(await User.findById(req.user.id).select("-password"));
  } catch {
    return res.status(500).json({ message: "Ошибка при загрузке профиля" });
  }
});

app.post("/api/users/top-up", auth, async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Введите корректную сумму пополнения" });
    }
    const user = await User.findById(req.user.id);
    user.balance += amount;
    await user.save();
    return res.json({ message: "Баланс пополнен", user: mapUser(user) });
  } catch {
    return res.status(500).json({ message: "Ошибка при пополнении баланса" });
  }
});

app.get("/api/events", async (req, res) => {
  try {
    return res.json(await Event.find().sort({ date: 1 }));
  } catch {
    return res.status(500).json({ message: "Ошибка при загрузке мероприятий" });
  }
});

app.post("/api/events", auth, admin, async (req, res) => {
  try {
    const { title, city, location, date, price, availableTickets } = req.body;
    if (!title || !city || !location || !date || !price || !availableTickets) return res.status(400).json({ message: "Заполните все поля мероприятия" });
    return res.status(201).json(await Event.create({ title, city, location, date, price: Number(price), availableTickets: Number(availableTickets) }));
  } catch {
    return res.status(500).json({ message: "Ошибка при создании мероприятия" });
  }
});

app.put("/api/events/:id", auth, admin, async (req, res) => {
  try {
    const { title, city, location, date, price, availableTickets } = req.body;
    return res.json(await Event.findByIdAndUpdate(
      req.params.id,
      { title, city, location, date, price: Number(price), availableTickets: Number(availableTickets) },
      { new: true }
    ));
  } catch {
    return res.status(500).json({ message: "Ошибка при обновлении мероприятия" });
  }
});

app.delete("/api/events/:id", auth, admin, async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    return res.json({ message: "Мероприятие удалено" });
  } catch {
    return res.status(500).json({ message: "Ошибка при удалении мероприятия" });
  }
});

app.post("/api/tickets", auth, async (req, res) => {
  try {
    const { eventId, quantity } = req.body;
    if (!eventId) return res.status(400).json({ message: "Не передан ID мероприятия" });
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Мероприятие не найдено" });

    const count = Number(quantity) || 1;
    if (count < 1) return res.status(400).json({ message: "Количество должно быть не меньше 1" });
    if (event.availableTickets < count) return res.status(400).json({ message: "Недостаточно свободных мест" });

    const user = await User.findById(req.user.id);
    const totalPrice = event.price * count;

    if ((user.balance ?? 0) < totalPrice) {
      return res.status(400).json({ message: "Недостаточно денег на балансе" });
    }

    user.balance -= totalPrice;
    await user.save();

    event.availableTickets -= count;
    await event.save();

    const ticket = await Ticket.create({
      user: req.user.id,
      event: event._id,
      quantity: count,
      totalPrice,
    });

    return res.status(201).json({ message: "Билет куплен", ticket, user: mapUser(user) });
  } catch {
    return res.status(500).json({ message: "Ошибка при покупке билета" });
  }
});

app.get("/api/tickets/my", auth, async (req, res) => {
  try {
    return res.json(await Ticket.find({ user: req.user.id }).populate("event").sort({ createdAt: -1 }));
  } catch {
    return res.status(500).json({ message: "Ошибка при загрузке билетов" });
  }
});

app.delete("/api/tickets/:id", auth, async (req, res) => {
  try {
    const ticket = await Ticket.findOne({ _id: req.params.id, user: req.user.id });
    if (!ticket) return res.status(404).json({ message: "Билет не найден" });

    const event = await Event.findById(ticket.event);
    if (event) {
      event.availableTickets += ticket.quantity;
      await event.save();
    }

    const user = await User.findById(req.user.id);
    user.balance += ticket.totalPrice;
    await user.save();

    await Ticket.findByIdAndDelete(ticket._id);

    return res.json({ message: "Билет отменен. Деньги возвращены на баланс", user: mapUser(user) });
  } catch {
    return res.status(500).json({ message: "Ошибка при отмене билета" });
  }
});

app.get("/api/admin/stats", auth, admin, async (req, res) => {
  try {
    const usersCount = await User.countDocuments();
    const eventsCount = await Event.countDocuments();
    const tickets = await Ticket.find();
    const ticketsCount = tickets.length;
    const revenue = tickets.reduce((sum, ticket) => sum + ticket.totalPrice, 0);
    return res.json({ usersCount, eventsCount, ticketsCount, revenue });
  } catch {
    return res.status(500).json({ message: "Ошибка при загрузке статистики" });
  }
});

app.post("/api/debug/make-admin", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOneAndUpdate({ email }, { role: "admin" }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "Пользователь не найден" });
    return res.json({ message: "Пользователь стал администратором", user });
  } catch {
    return res.status(500).json({ message: "Ошибка при назначении администратора" });
  }
});

const seedEvents = async () => {
  const count = await Event.countDocuments();
  if (count === 0) {
    await Event.insertMany([
      { title: "Концерт современной музыки", city: "Алматы", location: "Дворец Республики", date: new Date("2026-05-10"), price: 5000, availableTickets: 100 },
      { title: "IT форум", city: "Астана", location: "Expo", date: new Date("2026-05-15"), price: 7000, availableTickets: 80 },
      { title: "Художественная выставка", city: "Шымкент", location: "Art Hall", date: new Date("2026-05-20"), price: 3000, availableTickets: 50 },
      { title: "Бизнес-конференция", city: "Алматы", location: "Forum Hall", date: new Date("2026-06-02"), price: 12000, availableTickets: 70 }
    ]);
    console.log("Test events created");
  }
};

mongoose.connect(MONGO_URI).then(async () => {
  console.log("MongoDB connected");
  await seedEvents();
  app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
}).catch((error) => console.error("MongoDB connection error:", error.message));
