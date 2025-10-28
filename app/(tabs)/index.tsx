import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  TextInput as RNTextInput,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  "https://6832d6acc3f2222a8cb3df33.mockapi.io/foods";

type Food = {
  id: string;
  name?: string;
  tenThucPham?: string;
  price?: number | string;
  gia?: number | string;
  createdAt?: string;
};

const getName = (f: Food) => (f.tenThucPham ?? f.name ?? "").toString();
const getPrice = (f: Food) => Number(f.gia ?? f.price ?? 0);

// ghép URL an toàn (tránh //)
const join = (base: string, path: string) =>
  base.replace(/\/+$/, "") + "/" + String(path).replace(/^\/+/, "");

export default function HomeScreen() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // form
  const [newName, setNewName] = useState("");
  const [newGia, setNewGia] = useState("");
  const nameRef = useRef<RNTextInput>(null);
  const giaRef = useRef<RNTextInput>(null);

  // edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editGia, setEditGia] = useState("");

  // GET
  const fetchFoods = useCallback(async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setFoods(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("GET error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFoods();
  }, [fetchFoods]);

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchFoods();
    setRefreshing(false);
  }, [fetchFoods]);

  // POST
  const addFood = useCallback(async () => {
    if (!newName.trim() || !newGia.trim()) {
      Alert.alert("Thiếu dữ liệu", "Vui lòng nhập tên và giá.");
      return;
    }
    const giaNumber = Number(newGia);
    if (Number.isNaN(giaNumber)) {
      Alert.alert("Giá không hợp lệ", "Giá phải là số.");
      return;
    }
    const body = {
      tenThucPham: newName.trim(),
      gia: giaNumber,
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const t = await res.text();
        console.error("POST failed", res.status, t);
        Alert.alert("Không thêm được", `HTTP ${res.status}`);
        return;
      }
      const created: Food = await res.json();
      setFoods((prev) => [created, ...prev]);

      nameRef.current?.clear();
      giaRef.current?.clear();
      setNewName("");
setNewGia("");
    } catch (e) {
      console.error("POST error:", e);
    }
  }, [newName, newGia]);

  // Edit
  const startEdit = useCallback((item: Food) => {
    setEditingId(item.id);
    setEditName(getName(item));
    setEditGia(getPrice(item).toString());
  }, []);

  const saveEdit = useCallback(async () => {
    if (!editingId) return;
    const giaNumber = Number(editGia);
    if (!editName.trim() || Number.isNaN(giaNumber)) {
      Alert.alert("Sai dữ liệu", "Tên không rỗng & Giá phải là số.");
      return;
    }
    try {
      const res = await fetch(join(API_URL, editingId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenThucPham: editName.trim(), gia: giaNumber }),
      });
      if (!res.ok) {
        const t = await res.text();
        console.error("PUT failed", res.status, t);
        Alert.alert("Không sửa được", `HTTP ${res.status}`);
        return;
      }
      const updated: Food = await res.json();
      setFoods((prev) => prev.map((f) => (f.id === editingId ? updated : f)));
      setEditingId(null);
      setEditName("");
      setEditGia("");
    } catch (e) {
      console.error("PUT error:", e);
    }
  }, [editingId, editName, editGia]);

  // DELETE
  const deleteFood = useCallback((id: string) => {
    Alert.alert("Xóa thực phẩm", "Bạn có chắc muốn xóa?", [
      { text: "Hủy" },
      {
        text: "OK",
        onPress: async () => {
          try {
            const res = await fetch(join(API_URL, id), { method: "DELETE" });
            if (!res.ok) {
              const t = await res.text();
              console.error("DELETE failed", res.status, t);
              Alert.alert("Không xóa được", `HTTP ${res.status}`);
              return;
            }
            setFoods((prev) => prev.filter((f) => f.id !== id));
          } catch (e) {
            console.error("DELETE error:", e);
          }
        },
      },
    ]);
  }, []);

  // Sort mới nhất
  const sortedFoods = useMemo(() => {
    return [...foods].sort((a, b) => {
      const da = new Date(a.createdAt || 0).getTime();
      const db = new Date(b.createdAt || 0).getTime();
      if (db !== da) return db - da;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
  }, [foods]);

  // Render item
  const renderItem = useCallback(
    ({ item }: { item: Food }) => {
      const isEditing = editingId === item.id;
      return (
        <View style={styles.card}>
          {isEditing ? (
            <>
              <Text style={styles.titleItem}>Sửa sản phẩm</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                placeholder="tenThucPham"
                style={styles.input}
              />
              <TextInput
                value={editGia}
                onChangeText={setEditGia}
                placeholder="gia"
keyboardType="numeric"
                style={styles.input}
              />
              <View style={styles.row}>
                <TouchableOpacity style={styles.btn} onPress={saveEdit}>
                  <Text style={styles.btnText}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnOutline]}
                  onPress={() => setEditingId(null)}
                >
                  <Text style={styles.btnTextOutline}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.titleItem}>tenThucPham: {getName(item)}</Text>
              <Text style={styles.price}>gia: {getPrice(item)} ₫</Text>
              <View style={styles.row}>
                {/* Sửa = xám nhỏ gọn */}
                <TouchableOpacity style={styles.btn} onPress={() => startEdit(item)}>
                  <Text style={styles.btnText}>Sửa</Text>
                </TouchableOpacity>
                {/* Xóa = đỏ nhỏ gọn */}
                <TouchableOpacity style={styles.btnDanger} onPress={() => deleteFood(item.id)}>
                  <Text style={styles.btnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      );
    },
    [editingId, editName, editGia, saveEdit, startEdit, deleteFood]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.header}>Food Manager App</Text>

        {/* FORM THÊM (ngoài list) */}
        <View style={styles.formBox}>
          <TextInput
            ref={nameRef}
            value={newName}
            onChangeText={setNewName}
            placeholder="tenThucPham"
            style={styles.input}
          />
          <TextInput
            ref={giaRef}
            value={newGia}
            onChangeText={setNewGia}
            placeholder="gia"
            keyboardType="numeric"
            style={styles.input}
          />
          <TouchableOpacity style={styles.addButton} onPress={addFood}>
            <Text style={styles.addButtonText}>Thêm thực phẩm</Text>
          </TouchableOpacity>
        </View>

        {/* DANH SÁCH */}
        {loading ? (
          <ActivityIndicator size="large" />
        ) : (
          <FlatList
            data={sortedFoods}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            contentContainerStyle={{ paddingBottom: 40 }}
            ListEmptyComponent={<Text>Chưa có dữ liệu</Text>}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
container: { flex: 1, padding: 16 },
  header: { fontSize: 22, fontWeight: "700", textAlign: "center", marginBottom: 12 },
  formBox: { marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  titleItem: { fontSize: 16, fontWeight: "600" },
  price: { marginTop: 4, marginBottom: 10 },

  // Hàng nút
  row: {
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: 8,
  },


  btn: {
    backgroundColor: "#ff9800",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    minWidth: 70,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "600" },


  btnOutline: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#6c757d",
  },
  btnTextOutline: { color: "#6c757d", fontWeight: "600" },



  btnDanger: {
    backgroundColor: "#b00020",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    minWidth: 70,
    alignItems: "center",
  },


  addButton: {
    backgroundColor: "#28a745",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 4,
  },
  addButtonText: { color: "#fff", fontWeight: "700" },
});