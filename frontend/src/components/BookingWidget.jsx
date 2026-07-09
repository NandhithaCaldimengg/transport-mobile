import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Clock, MapPin, Minus, Plus, ChevronLeft, CheckCircle2, CheckCircle, Users, Briefcase } from 'lucide-react';

const vehicles = [
  { id: 'cab', name: 'Standard Cab', price: 45, icon: '🚗', description: 'Affordable everyday rides', seats: 4, luggage: 2 },
  { id: 'van', name: 'Premium Van', price: 75, icon: '🚐', description: 'Perfect for groups and luggage', seats: 7, luggage: 5 },
  { id: 'luxury', name: 'Luxury SUV', price: 120, icon: '🚙', description: 'Arrive in style and comfort', seats: 4, luggage: 3 }
];

const BookingWidget = ({ onClose }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [activeTab, setActiveTab] = useState('transfer'); // 'transfer' or 'by-the-hour'
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [passengers, setPassengers] = useState(2);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash to Driver');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState('');
  const [savedPaymentMethods, setSavedPaymentMethods] = useState([]);
  const [directions, setDirections] = useState(null);
  const [loadingDirections, setLoadingDirections] = useState(false);

  // Fetch directions when pickup or destination changes
  useEffect(() => {
    if (pickup && destination) {
      fetchDirections();
    } else {
      setDirections(null);
    }
  }, [pickup, destination]);

  const fetchDirections = async () => {
    setLoadingDirections(true);
    try {
      const response = await fetch(`http://localhost:5004/api/directions?origin=${encodeURIComponent(pickup)}&destination=${encodeURIComponent(destination)}`);
      if (response.ok) {
        const data = await response.json();
        setDirections(data);
      }
    } catch (error) {
      console.error('Failed to fetch directions:', error);
    } finally {
      setLoadingDirections(false);
    }
  };

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const response = await fetch(`http://localhost:5004/api/billing-addresses`);
        if (response.ok) {
          const addresses = await response.json();
          if (addresses && addresses.length > 0) {
            const addr = addresses.find(a => a.isDefault) || addresses[0];
            const formatted = [addr.addressLine1, addr.city, addr.country].filter(Boolean).join(', ');
            setUserLocation(formatted);
          }
        }
        
        const pmResponse = await fetch(`http://localhost:5004/api/payment-methods`);
        if (pmResponse.ok) {
          const methods = await pmResponse.json();
          setSavedPaymentMethods(methods);
        }
      } catch (err) {
        console.error('Failed to fetch user data', err);
      }
    };
    fetchLocation();
  }, []);

  const handleSeePrices = () => {
    if (!pickup || !destination) {
      alert('Please enter pickup and destination locations.');
      return;
    }
    
    // Find sign-in button in document and highlight it
    const signInBtn = document.querySelector('.btn-signin');
    if (signInBtn) {
      signInBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      signInBtn.style.outline = '4px solid #fbbf24';
      signInBtn.style.boxShadow = '0 0 20px #fbbf24';
      signInBtn.classList.add('pulse-highlight');
      
      // Create a tooltip pointing to it
      let tooltip = document.getElementById('signin-tooltip');
      if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'signin-tooltip';
        tooltip.innerText = '👉 Click here to Sign-in & Complete Booking!';
        tooltip.style.cssText = 'position: absolute; background: #fbbf24; color: black; padding: 0.75rem 1.25rem; border-radius: 8px; font-weight: bold; font-size: 0.95rem; z-index: 10000; box-shadow: 0 10px 20px rgba(0,0,0,0.25); pointer-events: none; transition: all 0.3s; animation: pulseTooltip 1.5s infinite alternate;';
        document.body.appendChild(tooltip);
      }
      
      const updatePos = () => {
        const rect = signInBtn.getBoundingClientRect();
        tooltip.style.top = `${window.scrollY + rect.bottom + 12}px`;
        tooltip.style.left = `${window.scrollX + rect.left - 40}px`;
      };
      
      updatePos();
      window.addEventListener('resize', updatePos);
      window.addEventListener('scroll', updatePos);
      
      setTimeout(() => {
        if (tooltip) {
          tooltip.style.opacity = '0';
          setTimeout(() => {
            tooltip.remove();
            window.removeEventListener('resize', updatePos);
            window.removeEventListener('scroll', updatePos);
          }, 300);
        }
      }, 7000);
    }
  };

  const handleVehicleSelect = (vehicle) => {
    setSelectedVehicle(vehicle);
    setStep(3);
  };

  const handleBook = async () => {
    setIsLoading(true);
    try {
      const dateTime = new Date(`${date}T${time || '12:00'}`);
      
      const response = await fetch('http://localhost:5004/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pickup,
          destination,
          passengers,
          date: isNaN(dateTime.getTime()) ? new Date() : dateTime,
          vehicleType: selectedVehicle.name,
          price: selectedVehicle.price,
          paymentMethod
        })
      });

      if (response.ok) {
        setStep(4);
      } else {
        alert('Failed to create booking.');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinish = () => {
    if (onClose) onClose();
    navigate('/bookings');
  };

  if (step === 4) {
    return (
      <div className="booking-widget" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <CheckCircle size={64} color="#10b981" style={{ margin: '0 auto 1.5rem' }} />
        <h2 style={{ marginBottom: '1rem' }}>Booking Confirmed!</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Your ride from <strong>{pickup}</strong> to <strong>{destination}</strong> has been successfully booked.
          <br/>Payment: <strong>{paymentMethod}</strong>
        </p>
        <button 
          onClick={handleFinish}
          style={{ background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '0.75rem 2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
        >
          View Upcoming Bookings
        </button>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="booking-widget">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', gap: '0.5rem' }}>
          <button onClick={() => setStep(2)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <ChevronLeft size={24} />
          </button>
          <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Payment details</h3>
        </div>
        
        <div style={{ background: 'var(--bg-light)', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', fontSize: '1.2rem' }}>
            <div style={{ fontWeight: 'bold' }}>Total Amount</div>
            <div style={{ fontWeight: 'bold' }}>${selectedVehicle?.price}</div>
          </div>
          
          <div style={{ marginBottom: '1rem', fontWeight: 500 }}>Select Payment Method</div>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '1rem', cursor: 'pointer', background: paymentMethod === 'Cash to Driver' ? '#f0fdf4' : 'white' }}>
            <input 
              type="radio" 
              name="payment" 
              value="Cash to Driver" 
              checked={paymentMethod === 'Cash to Driver'} 
              onChange={(e) => setPaymentMethod(e.target.value)}
              style={{ width: '20px', height: '20px' }}
            />
            <div>
              <div style={{ fontWeight: 'bold' }}>Cash on Delivery</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pay the driver in cash when you arrive</div>
            </div>
          </label>

          {savedPaymentMethods.length > 0 ? savedPaymentMethods.map(pm => {
            const val = `Online: ${pm.type} (${pm.details})`;
            return (
              <label key={pm._id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '1rem', cursor: 'pointer', background: paymentMethod === val ? '#f0fdf4' : 'white' }}>
                <input 
                  type="radio" 
                  name="payment" 
                  value={val} 
                  checked={paymentMethod === val} 
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  style={{ width: '20px', height: '20px' }}
                />
                <div>
                  <div style={{ fontWeight: 'bold' }}>{pm.type}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{pm.details}</div>
                </div>
              </label>
            );
          }) : (
            <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', background: paymentMethod === 'Pay Online Now' ? '#f0fdf4' : 'white' }}>
              <input 
                type="radio" 
                name="payment" 
                value="Pay Online Now" 
                checked={paymentMethod === 'Pay Online Now'} 
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={{ width: '20px', height: '20px' }}
              />
              <div>
                <div style={{ fontWeight: 'bold' }}>Pay Online Now</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Add a payment method in Billing first</div>
              </div>
            </label>
          )}
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={handleBook}
            disabled={isLoading}
            style={{ flex: 1, background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.1rem' }}
          >
            {isLoading ? 'Processing...' : 'Confirm & Pay'}
          </button>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="booking-widget">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', gap: '0.5rem' }}>
          <button onClick={() => setStep(1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <ChevronLeft size={24} />
          </button>
          <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Select your ride</h3>
        </div>
        
        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--bg-light)', borderRadius: '8px', fontSize: '0.9rem' }}>
          <strong>{pickup}</strong> to <strong>{destination}</strong><br/>
          <span style={{ color: 'var(--text-muted)' }}>{date} at {time || '12:00'} • {passengers} Passenger(s)</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {vehicles.map(v => (
            <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '12px', background: 'white' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <span style={{ fontSize: '2rem' }}>{v.icon}</span>
                <div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{v.name}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{v.description}</div>
                  
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-dark)' }}>
                      <Users size={14} color="var(--text-muted)" /> {v.seats} Seats
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-dark)' }}>
                      <Briefcase size={14} color="var(--text-muted)" /> {v.luggage} Luggage
                    </div>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#10b981', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <CheckCircle2 size={12} /> Free cancellation
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.5rem' }}>${v.price}</div>
                <button 
                  onClick={() => handleVehicleSelect(v)}
                  style={{ background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Select
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="booking-widget">
      <div className="widget-tabs">
        <button 
          className={`widget-tab ${activeTab === 'transfer' ? 'active' : ''}`}
          onClick={() => setActiveTab('transfer')}
        >
          Transfer
        </button>
        <button 
          className={`widget-tab ${activeTab === 'by-the-hour' ? 'active' : ''}`}
          onClick={() => setActiveTab('by-the-hour')}
        >
          <Clock size={16} /> By the Hour
        </button>
      </div>
      
      <div className="widget-form">
        <div className="form-group">
          <label>From</label>
          <div className="input-with-icon">
            <MapPin size={16} color="#aaa" />
            <input 
              type="text" 
              placeholder="Address, airport, hotel, ..." 
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
            />
          </div>
          {userLocation && (
            <div 
              style={{ fontSize: '0.8rem', color: '#10b981', marginTop: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 500 }}
              onClick={() => setPickup(userLocation)}
            >
              <MapPin size={12} /> Use my address: {userLocation}
            </div>
          )}
        </div>
        <div className="form-group">
          <label>To</label>
          <div className="input-with-icon">
            <MapPin size={16} color="#aaa" />
            <input 
              type="text" 
              placeholder="Address, airport, hotel, ..." 
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
          {userLocation && (
            <div 
              style={{ fontSize: '0.8rem', color: '#10b981', marginTop: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 500 }}
              onClick={() => setDestination(userLocation)}
            >
              <MapPin size={12} /> Use my address: {userLocation}
            </div>
          )}
        </div>

        {/* Estimated Time and Distance for By the Hour tab */}
        {activeTab === 'by-the-hour' && pickup && destination && (
          <div style={{ 
            padding: '1rem', 
            background: 'var(--bg-light)', 
            borderRadius: '8px', 
            marginBottom: '1rem',
            display: 'flex',
            gap: '2rem'
          }}>
            {loadingDirections ? (
              <div style={{ width: '100%', textAlign: 'center', color: 'var(--text-muted)' }}>
                Loading...
              </div>
            ) : directions ? (
              <>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Distance</strong>
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{directions.distance.text}</span>
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Time</strong>
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{directions.duration.text}</span>
                </div>
              </>
            ) : (
              <div style={{ width: '100%', textAlign: 'center', color: 'var(--text-muted)' }}>
                Calculating...
              </div>
            )}
          </div>
        )}
        
        <div className="form-row">
          <div className="form-group half">
            <label>Pickup date</label>
            <div className="input-with-icon">
              <Calendar size={16} color="#aaa" />
              <input 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group half">
            <label>Pickup time</label>
            <div className="input-with-icon">
              <Clock size={16} color="#aaa" />
              <input 
                type="time" 
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
        </div>
        
        <div className="form-group passengers-group">
          <label>Passengers</label>
          <div className="passenger-control-wrapper">
            <span>{passengers}</span>
            <div className="controls">
              <button onClick={() => setPassengers(Math.max(1, passengers - 1))}><Minus size={14} /></button>
              <button onClick={() => setPassengers(passengers + 1)}><Plus size={14} /></button>
            </div>
          </div>
        </div>
        
        <button className="btn-see-prices" onClick={handleSeePrices} style={{ fontSize: '1.1rem', padding: '1.1rem' }}>
          Book now
        </button>
        
        <div className="trustpilot">
          <strong>EXCELLENT</strong>
          <span className="stars">
            <span className="star">★</span>
            <span className="star">★</span>
            <span className="star">★</span>
            <span className="star">★</span>
            <span className="star">★</span>
          </span>
          <span className="logo"><span className="trust-star">★</span> Trustpilot</span>
        </div>
      </div>
    </div>
  );
};

export default BookingWidget;
