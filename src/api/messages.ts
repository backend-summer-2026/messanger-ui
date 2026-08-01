import { apiRequest } from "./client";

export type Message = {
  id: number;
  text: string;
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

export function sendMessage(roomId: number, text: string) {
  return apiRequest<Message>("/messages", {
    method: "POST",
    body: { text, room_id: roomId },
    auth: true,
  });
}
