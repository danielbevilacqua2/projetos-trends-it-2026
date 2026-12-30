export type UserRole = 'HOST' | 'GUEST';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface Space {
  id: number;
  hostId: number;
  hostName: string;
  title: string;
  description: string;
  location: string;
  pricePerNight: number;
  amenities: string[];
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookedRange {
  checkIn: string;
  checkOut: string;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: number;
  spaceId: number;
  guestId: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt: string | null;
  space: {
    id: number;
    title: string;
    location: string;
    imageUrl: string;
    pricePerNight: number;
  };
}

export interface MyBookingsResponse {
  active: Booking[];
  history: Booking[];
}

export interface SearchFilters {
  location: string;
  amenities: string[];
  checkIn: string;
  checkOut: string;
}

export const COMMON_AMENITIES = [
  'Wi-Fi',
  'Estacionamento',
  'Ar-condicionado',
  'Sala de Reunião',
  'Café Incluso',
  'Acessibilidade',
  'Projetor / TV',
  'Recepção 24h',
];
