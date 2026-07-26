export type Room = {
  id: string;
  name: string;
  order: number;
  createdAt: number;
};

export type Item = {
  id: string;
  roomId: string;
  name: string;
  valueCents: number;
  photoId?: string;
  serial?: string;
  purchaseDate?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
};

export type Photo = {
  id: string;
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
};
