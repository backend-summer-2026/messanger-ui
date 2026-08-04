import { apiRequest } from "./client";

export type Room = {
  id: number;
  name: string;
  create_date: string;
  user_id: number;
};

export type RoomList = {
  count: number;
  rooms: Room[];
};

export type RoomMember = {
  id: number;
  username: string;
  avatar: string | null;
};

export function getRooms() {
  return apiRequest<RoomList>("/rooms", { auth: true });
}

export function createRoom(name: string) {
  return apiRequest<Room>("/rooms", { method: "POST", body: { name }, auth: true });
}

export function getRoom(roomId: number) {
  return apiRequest<Room>(`/rooms/${roomId}`, { auth: true });
}

export function getRoomMembers(roomId: number) {
  return apiRequest<RoomMember[]>(`/rooms/${roomId}/members`, { auth: true });
}
