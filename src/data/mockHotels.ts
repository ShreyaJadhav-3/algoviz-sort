import { createRng } from '../engine/random';

export interface Hotel {
  id: string;
  name: string;
  city: string;
  price: number;
  rating: number;
  available: boolean;
  amenities: string[];
  imageUrl: string;
}

const CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Goa', 'Pune', 'Hyderabad', 'Kolkata', 'Jaipur', 'Ahmedabad'];

const AMENITIES_LIST = [
  'WiFi', 'Pool', 'Spa', 'Gym', 'Restaurant', 'Bar', 'Room Service', 'Parking', 'Business Center', 'Laundry',
];

const HOTEL_NAMES_PREFIX = ['The Taj', 'Grand', 'Royal', 'Serene', 'Paradise', 'Ocean', 'Sunset', 'Emerald', 'Sapphire', 'Majestic'];
const HOTEL_NAMES_SUFFIX = ['Resort', 'Hotel', 'Inn', 'Retreat', 'Lodge', 'Suites', 'Palace'];

/**
 * Generates a deterministic catalogue: the same seed always yields the same
 * hotels, so a sort run (and a shared URL) is reproducible.
 */
export const generateMockHotels = (count = 100, seed = 42): Hotel[] => {
  const rng = createRng(seed);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const int = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
  const float = (min: number, max: number) => Number((rng() * (max - min) + min).toFixed(1));

  return Array.from({ length: count }, (_, i) => {
    const isPremium = rng() > 0.8;
    const amenities = new Set<string>();
    const wanted = int(2, 6);
    while (amenities.size < wanted) amenities.add(pick(AMENITIES_LIST));
    const city = pick(CITIES);
    return {
      id: `hotel-${i}`,
      name: `${pick(HOTEL_NAMES_PREFIX)} ${pick(HOTEL_NAMES_SUFFIX)}, ${city}`,
      city,
      price: isPremium ? int(6000, 25000) : int(1500, 5000),
      rating: isPremium ? float(4.4, 5.0) : float(3.0, 4.3),
      available: rng() > 0.2,
      amenities: Array.from(amenities),
      imageUrl: `https://picsum.photos/seed/${(seed % 997) * 1000 + i}/600/400`,
    };
  });
};
