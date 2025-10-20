import React, { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

function App() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    description: "",
    category: "",
    amount: "",
    date: "",
  });
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [viewMode, setViewMode] = useState("all"); // all / weekly / monthly

  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  async function fetchExpenses() {
    try {
      const response = await fetch("http://localhost:8081/api/expenses");
      const data = await response.json();
      setExpenses(data);
    } catch (error) {
      console.error("Veri alınamadı:", error);
    } finally {
      setLoading(false);
    }
  }

  async function addExpense(e) {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:8081/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (response.ok) {
        alert("✅ Harcama başarıyla eklendi!");
        resetForm();
        fetchExpenses();
      } else {
        alert("❌ Harcama eklenemedi!");
      }
    } catch (error) {
      console.error("Sunucu hatası:", error);
    }
  }

  async function deleteExpense(id) {
    if (window.confirm("Bu harcamayı silmek istiyor musun?")) {
      await fetch(`http://localhost:8081/api/expenses/${id}`, {
        method: "DELETE",
      });
      setExpenses(expenses.filter((exp) => exp.id !== id));
    }
  }

  function startEdit(expense) {
    setForm({
      description: expense.description,
      category: expense.category,
      amount: expense.amount,
      date: expense.date,
    });
    setEditMode(true);
    setEditId(expense.id);
  }

  async function updateExpense(e) {
    e.preventDefault();
    const response = await fetch(
      `http://localhost:8081/api/expenses/${editId}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      }
    );
    if (response.ok) {
      alert("✅ Güncellendi!");
      resetForm();
      fetchExpenses();
    }
  }

  function resetForm() {
    setForm({ description: "", category: "", amount: "", date: "" });
    setEditMode(false);
    setEditId(null);
  }

  useEffect(() => {
    fetchExpenses();
  }, []);

  if (loading) return <p>Yükleniyor...</p>;

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch = expense.description
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory
      ? expense.category.toLowerCase() === selectedCategory.toLowerCase()
      : true;

    const expenseDate = new Date(expense.date);
    const matchesView =
      viewMode === "weekly"
        ? expenseDate >= startOfWeek
        : viewMode === "monthly"
        ? expenseDate >= startOfMonth
        : true;

    return matchesSearch && matchesCategory && matchesView;
  });

  const totalAmount = filteredExpenses.reduce(
    (sum, exp) => sum + parseFloat(exp.amount),
    0
  );
  const averageAmount =
    filteredExpenses.length > 0
      ? (totalAmount / filteredExpenses.length).toFixed(2)
      : 0;

  const weeklyTotal = expenses
    .filter((e) => new Date(e.date) >= startOfWeek)
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const monthlyTotal = expenses
    .filter((e) => new Date(e.date) >= startOfMonth)
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const date = new Date();
    date.setDate(today.getDate() - (6 - i));
    const formattedDate = date.toISOString().split("T")[0];
    const dayTotal = expenses
      .filter((e) => e.date === formattedDate)
      .reduce((sum, e) => sum + parseFloat(e.amount), 0);
    return { date: formattedDate, total: dayTotal };
  });

  const categoryTotals = filteredExpenses.reduce((acc, expense) => {
    const { category, amount } = expense;
    acc[category] = (acc[category] || 0) + parseFloat(amount);
    return acc;
  }, {});
  const chartData = Object.entries(categoryTotals).map(([key, value]) => ({
    name: key,
    value: value,
  }));
  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#AF19FF"];
  const uniqueCategories = [...new Set(expenses.map((e) => e.category))];

  return (
    <div
      style={{
        fontFamily: "Arial",
        backgroundColor: "#f5f7fa",
        minHeight: "100vh",
      }}
    >
      {/* 🔝 Toolbar */}
      <div
        style={{
          backgroundColor: "#1976d2",
          color: "white",
          padding: "15px 30px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <h2>💸 Harcama Takip</h2>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <input
            type="text"
            placeholder="Açıklamada ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: "6px", borderRadius: "4px", border: "none" }}
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ padding: "6px", borderRadius: "4px", border: "none" }}
          >
            <option value="">Tüm Kategoriler</option>
            {uniqueCategories.map((cat, i) => (
              <option key={i} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setSearchTerm("");
              setSelectedCategory("");
            }}
            style={{
              backgroundColor: "#0d47a1",
              color: "white",
              border: "none",
              padding: "6px 12px",
              borderRadius: "4px",
            }}
          >
            Temizle
          </button>
        </div>
      </div>

      {/* 📅 Görünüm Seçici */}
      <div
        style={{
          backgroundColor: "#e3f2fd",
          display: "flex",
          justifyContent: "center",
          gap: "10px",
          padding: "15px",
        }}
      >
        {["all", "weekly", "monthly"].map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            style={{
              backgroundColor: viewMode === mode ? "#1976d2" : "white",
              color: viewMode === mode ? "white" : "#1976d2",
              border: "1px solid #1976d2",
              padding: "8px 20px",
              borderRadius: "5px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            {mode === "all" ? "Tümü" : mode === "weekly" ? "Bu Hafta" : "Bu Ay"}
          </button>
        ))}
      </div>

      {/* 💰 Toplamlar */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "40px",
          padding: "20px",
          fontWeight: "bold",
        }}
      >
        <div>💰 Toplam: {totalAmount.toLocaleString()} ₺</div>
        <div>📊 Ortalama: {averageAmount} ₺</div>
        <div>📅 Haftalık: {weeklyTotal.toLocaleString()} ₺</div>
        <div>🗓️ Aylık: {monthlyTotal.toLocaleString()} ₺</div>
      </div>

      {/* 🧾 Harcama Ekleme Formu */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginBottom: "30px",
        }}
      >
        <form
          onSubmit={editMode ? updateExpense : addExpense}
          style={{
            display: "flex",
            flexDirection: "column",
            width: "300px",
            gap: "10px",
            backgroundColor: "white",
            padding: "20px",
            borderRadius: "8px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
          }}
        >
          <input
            type="text"
            placeholder="Açıklama"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Kategori"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Tutar"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
          <button
            type="submit"
            style={{
              backgroundColor: editMode ? "#FF9800" : "#4CAF50",
              color: "white",
              padding: "10px",
              border: "none",
              cursor: "pointer",
            }}
          >
            {editMode ? "Güncelle" : "Harcama Ekle"}
          </button>
          {editMode && (
            <button
              type="button"
              onClick={resetForm}
              style={{
                backgroundColor: "#9E9E9E",
                color: "white",
                padding: "10px",
                border: "none",
              }}
            >
              İptal
            </button>
          )}
        </form>
      </div>

      {/* 📊 Günlük Harcama Grafiği */}
      <div style={{ padding: "0 50px" }}>
        <h3>📈 Son 7 Günlük Harcama Grafiği</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={last7Days}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="total" stroke="#1976d2" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 📋 Tablo */}
      <div style={{ padding: "30px" }}>
        <table
          border="1"
          cellPadding="8"
          style={{ borderCollapse: "collapse", width: "100%" }}
        >
          <thead>
            <tr style={{ backgroundColor: "#e3f2fd" }}>
              <th>ID</th>
              <th>Açıklama</th>
              <th>Kategori</th>
              <th>Tutar</th>
              <th>Tarih</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filteredExpenses.map((e) => (
              <tr key={e.id}>
                <td>{e.id}</td>
                <td>{e.description}</td>
                <td>{e.category}</td>
                <td>{e.amount} ₺</td>
                <td>{e.date}</td>
                <td>
                  <button
                    onClick={() => startEdit(e)}
                    style={{
                      backgroundColor: "#FFC107",
                      color: "white",
                      border: "none",
                      padding: "5px 10px",
                      marginRight: "5px",
                    }}
                  >
                    Düzenle
                  </button>
                  <button
                    onClick={() => deleteExpense(e.id)}
                    style={{
                      backgroundColor: "#F44336",
                      color: "white",
                      border: "none",
                      padding: "5px 10px",
                    }}
                  >
                    Sil
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 🥧 Kategori Grafiği */}
      <h3 style={{ textAlign: "center" }}>
        📊 Kategori Bazlı Harcama Dağılımı
      </h3>
      <ResponsiveContainer width="50%" height={300}>
        <PieChart>
          <Pie
            dataKey="value"
            data={chartData}
            cx="50%"
            cy="50%"
            outerRadius={100}
            fill="#8884d8"
            label
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default App;
