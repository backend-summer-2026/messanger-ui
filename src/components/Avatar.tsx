import { DEFAULT_AVATAR_URL, mediaUrl } from "../api/client";

const SIZES = {
  sm: "h-7 w-7",
  md: "h-9 w-9",
  lg: "h-16 w-16",
} as const;

type AvatarProps = {
  src?: string | null;
  username: string;
  size?: keyof typeof SIZES;
  className?: string;
};

export function Avatar({ src, username, size = "md", className = "" }: AvatarProps) {
  return (
    <img
      src={mediaUrl(src) ?? DEFAULT_AVATAR_URL}
      alt={username}
      title={username}
      onError={(e) => {
        // yuklangan fayl o'chirilgan bo'lsa standart avatarga tushamiz
        const img = e.currentTarget;
        if (img.src !== DEFAULT_AVATAR_URL) img.src = DEFAULT_AVATAR_URL;
      }}
      className={`${SIZES[size]} shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover ${className}`}
    />
  );
}
