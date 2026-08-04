import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRoom, getRoomMembers, type Room, type RoomMember } from "../api/rooms";
import { getMessages, sendMessage, type Message } from "../api/messages";
import { ApiError, mediaUrl } from "../api/client";
import { Avatar } from "../components/Avatar";

const POLL_INTERVAL_MS = 3000;
const VISIBLE_MEMBER_AVATARS = 5;

export function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const id = Number(roomId);
  const { userId } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [text, setText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const membersById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );

  // tanlangan rasm uchun preview; komponent almashganda URL bo'shatiladi
  const imagePreview = useMemo(
    () => (image ? URL.createObjectURL(image) : null),
    [image],
  );
  useEffect(() => {
    if (!imagePreview) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const loadMessages = useCallback(async () => {
    if (!Number.isFinite(id)) return;
    try {
      const data = await getMessages(id);
      setMessages(data.messages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xabarlarni yuklab bo'lmadi.");
    }
  }, [id]);

  const loadMembers = useCallback(async () => {
    if (!Number.isFinite(id)) return;
    try {
      setMembers(await getRoomMembers(id));
    } catch {
      // a'zolar ro'yxati yangilanmasa xabarlar baribir ko'rinaveradi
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
    const interval = setInterval(() => {
      loadMessages();
      // yangi a'zolarning avatari ham ko'rinishi uchun
      loadMembers();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [id, loadMessages, loadMembers]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    // input'ni tozalaymiz, aks holda bir xil faylni qayta tanlab bo'lmaydi
    event.target.value = "";
    setImage(file);
  }

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed && !image) return;

    setSending(true);
    setError(null);
    try {
      await sendMessage(id, trimmed, image);
      setText("");
      setImage(null);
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
          <div className="flex items-center gap-2" title={`${members.length} a'zo`}>
            <div className="flex -space-x-2">
              {members.slice(0, VISIBLE_MEMBER_AVATARS).map((member) => (
                <Avatar
                  key={member.id}
                  src={member.avatar}
                  username={member.username}
                  size="sm"
                  className="ring-2 ring-white"
                />
              ))}
            </div>
            {members.length > VISIBLE_MEMBER_AVATARS && (
              <span className="text-sm text-slate-500">
                +{members.length - VISIBLE_MEMBER_AVATARS}
              </span>
            )}
          </div>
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
                  const own = message.user_id === userId;
                  const sender = membersById.get(message.user_id);
                  const senderName = sender?.username ?? `#${message.user_id}`;
                  const imageSrc = mediaUrl(message.image);

                  return (
                    <div
                      key={message.id}
                      className={`flex items-end gap-2 ${own ? "flex-row-reverse" : "flex-row"}`}
                    >
                      <Avatar src={sender?.avatar} username={senderName} size="sm" />
                      <div className={`flex flex-col ${own ? "items-end" : "items-start"}`}>
                        <span className="mb-1 text-xs text-slate-400">{senderName}</span>
                        <div
                          className={`max-w-xs space-y-2 rounded-2xl px-4 py-2 text-sm sm:max-w-sm ${
                            own
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {imageSrc && (
                            <a href={imageSrc} target="_blank" rel="noreferrer">
                              <img
                                src={imageSrc}
                                alt={message.text ?? "rasm"}
                                loading="lazy"
                                className="max-h-64 w-full rounded-lg object-cover"
                              />
                            </a>
                          )}
                          {message.text && <p className="whitespace-pre-wrap">{message.text}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {imagePreview && (
              <div className="mt-4 flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2">
                <img
                  src={imagePreview}
                  alt="tanlangan rasm"
                  className="h-16 w-16 rounded object-cover"
                />
                <span className="flex-1 truncate text-sm text-slate-600">{image?.name}</span>
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  className="rounded-lg px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>
            )}

            <form onSubmit={handleSend} className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                title="Rasm biriktirish"
                className="rounded-lg border border-slate-300 px-3 py-2 text-slate-600 transition hover:bg-slate-100"
              >
                📎
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif"
                onChange={handleImageChange}
                className="hidden"
              />
              <input
                type="text"
                placeholder="Xabar yozing..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={sending || (!text.trim() && !image)}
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
