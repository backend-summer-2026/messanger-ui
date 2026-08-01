import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRoom, getRoomMembers, type Room, type RoomMember } from "../api/rooms";
import { getMessages, sendMessage, type Message } from "../api/messages";
import { ApiError } from "../api/client";

const POLL_INTERVAL_MS = 3000;

export function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const id = Number(roomId);
  const { username } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const currentUserId = members.find((member) => member.username === username)?.id;
  const memberNames = new Map(members.map((member) => [member.id, member.username]));

  const loadMessages = useCallback(async () => {
    if (!Number.isFinite(id)) return;
    try {
      const data = await getMessages(id);
      setMessages(data.messages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xabarlarni yuklab bo'lmadi.");
    }
  }, [id]);

  useEffect(() => {
    if (!Number.isFinite(id)) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const [roomData, memberData] = await Promise.all([getRoom(id), getRoomMembers(id)]);
        if (cancelled) return;
        setRoom(roomData);
        setMembers(memberData);
        await loadMessages();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Xonani yuklab bo'lmadi.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, loadMessages]);

  useEffect(() => {
    if (!Number.isFinite(id)) return;
    const interval = setInterval(loadMessages, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [id, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;

    setSending(true);
    setError(null);
    try {
      await sendMessage(id, text.trim());
      setText("");
      await loadMessages();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xabar yuborib bo'lmadi.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              &larr; Xonalar
            </Link>
            <h1 className="text-lg font-semibold text-slate-900">
              {room ? room.name : "Yuklanmoqda..."}
            </h1>
          </div>
          <span className="text-sm text-slate-500">{members.length} a'zo</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        {loading ? (
          <p className="text-sm text-slate-500">Yuklanmoqda...</p>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
              {messages.length === 0 ? (
                <p className="text-sm text-slate-500">Hozircha xabarlar yo'q. Birinchi bo'lib yozing!</p>
              ) : (
                messages.map((message) => {
                  const own = message.user_id === currentUserId;
                  return (
                    <div
                      key={message.id}
                      className={`flex flex-col ${own ? "items-end" : "items-start"}`}
                    >
                      <span className="mb-1 text-xs text-slate-400">
                        {memberNames.get(message.user_id) ?? `#${message.user_id}`}
                      </span>
                      <div
                        className={`max-w-xs rounded-2xl px-4 py-2 text-sm ${
                          own
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {message.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="Xabar yozing..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={sending}
                className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                Yuborish
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
