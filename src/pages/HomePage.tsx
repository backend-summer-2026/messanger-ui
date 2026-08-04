import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRooms, createRoom, type Room } from "../api/rooms";
import { uploadAvatar } from "../api/auth";
import { ApiError } from "../api/client";
import { Avatar } from "../components/Avatar";

export function HomePage() {
  const { username, avatar, setAvatar, logout } = useAuth();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newRoomName, setNewRoomName] = useState("");
  const [creating, setCreating] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function loadRooms() {
    setLoading(true);
    setError(null);
    try {
      const data = await getRooms();
      setRooms(data.rooms);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xonalarni yuklab bo'lmadi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  async function handleCreateRoom(event: FormEvent) {
    event.preventDefault();
    if (!newRoomName.trim()) return;

    setCreating(true);
    setError(null);
    try {
      await createRoom(newRoomName.trim());
      setNewRoomName("");
      await loadRooms();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xona yaratib bo'lmadi.");
    } finally {
      setCreating(false);
    }
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // input'ni darhol tozalaymiz, aks holda bir xil faylni qayta tanlab bo'lmaydi
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const me = await uploadAvatar(file);
      setAvatar(me.avatar);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Avatarni yuklab bo'lmadi.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <h1 className="text-lg font-semibold text-slate-900">Messenger</h1>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploading}
              title="Avatarni o'zgartirish"
              className="group relative rounded-full transition hover:opacity-80 disabled:opacity-50"
            >
              <Avatar src={avatar} username={username ?? ""} />
              <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-indigo-600 px-1 text-[10px] leading-4 text-white">
                {uploading ? "…" : "+"}
              </span>
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <span className="text-sm text-slate-600">{username}</span>
            <button
              onClick={logout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Chiqish
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="mb-4 text-xl font-semibold text-slate-900">Xush kelibsiz, {username}!</h2>

        <form onSubmit={handleCreateRoom} className="mb-6 flex gap-2">
          <input
            type="text"
            placeholder="Yangi xona nomi"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            Yaratish
          </button>
        </form>

        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        {loading ? (
          <p className="text-sm text-slate-500">Yuklanmoqda...</p>
        ) : rooms.length === 0 ? (
          <p className="text-sm text-slate-500">Hozircha xonalar yo'q. Birinchisini yarating!</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {rooms.map((room) => (
              <li key={room.id}>
                <Link
                  to={`/rooms/${room.id}`}
                  className="block px-4 py-3 text-slate-800 transition hover:bg-slate-50"
                >
                  {room.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
