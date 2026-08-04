import { apiRequest } from "./client";

export type Message = {
  id: number;
  text: string | null;
  image: string | null;
  create_date: string;
  user_id: number;
  room_id: number;
};

export type MessageList = {
  count: number;
  messages: Message[];
};

export function getMessages(roomId: number) {
  return apiRequest<MessageList>(`/messages/${roomId}`, { auth: true });
}

export function sendMessage(roomId: number, text: string, image?: File | null) {
  // Backend rasm bilan ishlashi uchun endpoint multipart/form-data kutadi
  const body = new FormData();
  body.append("room_id", String(roomId));
  if (text) body.append("text", text);
  if (image) body.append("image", image);

  return apiRequest<Message>("/messages", {
    method: "POST",
    body,
    auth: true,
  });
}
