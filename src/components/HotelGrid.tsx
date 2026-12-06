import React from 'react';
import type { Hotel } from '../data/mockHotels';
import styles from './HotelGrid.module.css';

interface Props {
  hotels: Hotel[];
  /** Show each hotel's position in the result (after a sort). */
  ranked?: boolean;
  heading?: string;
}

const HotelGrid: React.FC<Props> = ({ hotels: filteredHotels, ranked = false, heading }) => {

  return (
    <div className={styles.gridContainer}>
      <header className={styles.header}>
        <div className={styles.metrics}>
          {heading ?? 'Showing'} <span className={styles.highlight}>{filteredHotels.length}</span> hotels
        </div>
      </header>
      
      {filteredHotels.length === 0 ? (
        <div className={styles.emptyState}>
          <h2>No hotels found</h2>
          <p>Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filteredHotels.map((hotel, i) => (
            <div key={hotel.id} className={styles.card}>
              <div className={styles.imageContainer}>
                {ranked && <div className={styles.rankBadge}>#{i + 1}</div>}
                <img src={hotel.imageUrl} alt={hotel.name} className={styles.image} loading="lazy" />
                <div className={`${styles.badge} ${hotel.available ? styles.available : styles.unavailable}`}>
                  {hotel.available ? 'Available' : 'Unavailable'}
                </div>
                <div className={styles.priceBadge}>
                  ₹{hotel.price.toLocaleString()} <span className={styles.perNight}>/night</span>
                </div>
              </div>
              
              <div className={styles.cardBody}>
                <h3 className={styles.hotelName}>{hotel.name}</h3>
                <p className={styles.location}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  {hotel.city}
                </p>
                
                <div className={styles.ratingRow}>
                  <div className={styles.stars}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--warning)" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                    <strong>{hotel.rating}</strong> <span className={styles.muted}>/5.0</span>
                  </div>
                </div>

                <div className={styles.amenities}>
                  {hotel.amenities.slice(0, 3).map((amenity, i) => (
                    <span key={i} className={styles.amenityBadge}>{amenity}</span>
                  ))}
                  {hotel.amenities.length > 3 && (
                    <span className={styles.amenityBadge}>+{hotel.amenities.length - 3} more</span>
                  )}
                </div>

                <button 
                  className={styles.bookButton} 
                  disabled={!hotel.available}
                >
                  {hotel.available ? 'Book Now' : 'Sold Out'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HotelGrid;
