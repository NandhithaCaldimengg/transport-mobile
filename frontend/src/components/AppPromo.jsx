import React from 'react';

const AppPromo = () => {
  return (
    <div className="app-promo">
      <div className="promo-content">
        <h2>Take it easy!</h2>
        <p>Book, track, change date and time, or cancel rides.</p>
        <div className="promo-apps">
          <div className="qr-code">
            <img src="/qr_code.png" alt="QR Code" style={{ width: 120, height: 120, borderRadius: 8, objectFit: 'cover' }} />
            <span>Download CalRide App</span>
          </div>
          <div className="app-buttons">
            <button className="store-btn">
              <span className="icon">🍎</span> Download on the App Store
            </button>
            <button className="store-btn">
              <span className="icon">▶️</span> GET IT ON Google Play
            </button>
          </div>
        </div>
      </div>
      <div className="promo-images">
        <img src="/mockups.png" alt="App Mockups" className="mockup-img" />
      </div>
    </div>
  );
};

export default AppPromo;
