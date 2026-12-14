export type MessageTopic = "invite" | "recommend" | "feedback";
export type CommentStatus = "pending" | "approved" | "rejected";

export interface CafeImage {
  id: string;
  url: string;
  position: number;
  width: number;
  height: number;
  isCover: boolean;
}

export interface Cafe {
  id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  openingHours: string;
  instagramHandle: string;
  descriptionHtml: string;
  images: CafeImage[];
  coverImageUrl: string;
  status: "draft" | "published";
  publishedAt: string | null;
}

export interface Comment {
  id: string;
  cafeId: string;
  nickname: string;
  body: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  topic: MessageTopic;
  body: string;
  createdAt: string;
  status: "new" | "handled";
}
