import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Clock, MapPin, ChevronLeft, CheckCircle2, CheckCircle, Users, Briefcase } from 'lucide-react';
import PlaceAutocomplete from './PlaceAutocomplete';

const defaultVehicles = [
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
  const [passengers] = useState(1); // Strictly 1 passenger per booking
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleList, setVehicleList] = useState(defaultVehicles);
  const [paymentMethod, setPaymentMethod] = useState('Cash to Driver');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState('');
  const [selectedSeat, setSelectedSeat] = useState('');
  const [bookedSeats, setBookedSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  
  const [savedPaymentMethods, setSavedPaymentMethods] = useState([]);
  const [directions, setDirections] = useState(null);
  const [loadingDirections, setLoadingDirections] = useState(false);
  const [transportSettings, setTransportSettings] = useState(null);

  useEffect(() => {
    fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vehicles`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setVehicleList(data);
        }
      })
      .catch(err => console.error('Failed to fetch vehicles', err));

    fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/transport-settings`)
      .then(res => res.json())
      .then(data => setTransportSettings(data))
      .catch(err => console.error(err));
  }, []);

  const getRolePrice = (basePrice) => {
    const priceNum = Number(basePrice) || 0;
    const roleName = sessionStorage.getItem('calRideUserRole') || 'employee';
    if (!transportSettings || !transportSettings.roles) return priceNum;
    const roleRule = transportSettings.roles.find(r => r.name.toLowerCase() === roleName.toLowerCase() && r.enabled);
    if (!roleRule) return priceNum;
    if (roleRule.type === 'amount' || roleRule.type === 'flat') {
      return Number(roleRule.value);
    } else if (roleRule.type === 'percent' || roleRule.type === 'percentage') {
      return Math.round((Number(roleRule.value) / 100) * priceNum);
    }
    return priceNum;
  };

  // Fetch booked seats when vehicle is selected
  useEffect(() => {
    if (selectedVehicle && step === 2.5) {
      setLoadingSeats(true);
      fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/bookings/booked-seats?vehicleType=${encodeURIComponent(selectedVehicle.name)}&date=${encodeURIComponent(date)}`)
        .then(res => res.json())
        .then(data => {
          setBookedSeats(Array.isArray(data) ? data : []);
          setSelectedSeat('');
        })
        .catch(err => console.error(err))
        .finally(() => setLoadingSeats(false));
    }
  }, [selectedVehicle, step, date]);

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
      const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/directions?origin=${encodeURIComponent(pickup)}&destination=${encodeURIComponent(destination)}`);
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
        const pmResponse = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/payment-methods`);
        if (pmResponse.ok) {
          const methods = await pmResponse.json();
          setSavedPaymentMethods(methods);
        }

        const storedUser = sessionStorage.getItem('calRideUser');
        if (storedUser) {
          const profileResponse = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/profile/${encodeURIComponent(storedUser)}`);
          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            if (profileData.location) {
              setUserLocation(profileData.location);
            }
          }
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

    if (!date || !time) {
      alert('Please select both date and time.');
      return;
    }

    const selectedDateTime = new Date(`${date}T${time}`);
    const now = new Date();
    if (selectedDateTime < now) {
      alert('Please select a future date and time for pickup.');
      return;
    }

    // If already logged in, proceed to vehicle selection step
    if (sessionStorage.getItem('calRideUser')) {
      setStep(2);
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
    setStep(2.5);
  };

  const handleBook = async () => {
    setIsLoading(true);
    try {
      const dateTime = new Date(`${date}T${time || '12:00'}`);
      
      const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pickup,
          destination,
          passengers,
          date: isNaN(dateTime.getTime()) ? new Date() : dateTime,
          vehicleType: selectedVehicle.name,
          price: getRolePrice(selectedVehicle.price),
          paymentMethod,
          selectedSeat,
          passengerName: sessionStorage.getItem('calRideUserName') || sessionStorage.getItem('calRideUser') || 'Employee',
          passengerEmail: sessionStorage.getItem('calRideUserEmail') || (sessionStorage.getItem('calRideUser')?.includes('@') ? sessionStorage.getItem('calRideUser') : ''),
          passengerId: sessionStorage.getItem('calRideVendorId') || ''
        })
      });

      if (response.ok) {
        const data = await response.json();
        setCreatedBooking(data);
        window.dispatchEvent(new Event('bookingsUpdated'));
        setStep(4);
      } else {
        const errData = await response.json().catch(() => ({}));
        alert(errData.error || 'Failed to create booking.');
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
      <div className="booking-widget" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
        <CheckCircle size={64} color="#10b981" style={{ margin: '0 auto 1.5rem' }} />
        <h2 style={{ marginBottom: '1rem' }}>Booking Confirmed!</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.92rem' }}>
          Your ride from <strong>{pickup}</strong> to <strong>{destination}</strong> has been successfully booked.
          <br/>Payment: <strong>{paymentMethod}</strong>
        </p>

        {createdBooking && (
          <div style={{
            background: '#f9fafb',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '1.25rem',
            marginBottom: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            maxWidth: '350px',
            margin: '0 auto 2rem auto',
            boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
              <span style={{ color: '#6b7280' }}>Booking ID:</span>
              <strong style={{ color: '#111827', fontFamily: 'monospace', fontSize: '0.95rem' }}>{createdBooking.bookingId}</strong>
            </div>
            {createdBooking.selectedSeat && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#6b7280' }}>Selected Seat:</span>
                <strong style={{ color: '#10b981', fontWeight: '800' }}>{createdBooking.selectedSeat}</strong>
              </div>
            )}
          </div>
        )}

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
            <div style={{ fontWeight: 'bold' }}>${getRolePrice(selectedVehicle?.price)}</div>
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
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Secure instant online payment</div>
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

  if (step === 2.5) {
    const capacity = selectedVehicle?.seats || 4;
    const totalBooked = bookedSeats.length;
    const leftover = capacity - totalBooked;
    const isFull = leftover <= 0;

    return (
      <div className="booking-widget">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', gap: '0.5rem' }}>
          <button onClick={() => setStep(2)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <ChevronLeft size={24} />
          </button>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800' }}>Seat Availability</h3>
        </div>

        <div style={{ 
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '2rem 1.5rem',
          textAlign: 'center',
          marginBottom: '1.5rem',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>
            {isFull ? '🚫' : '🚗'}
          </div>
          
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: '800', color: isFull ? '#ef4444' : '#10b981' }}>
            {isFull ? 'Seats Full' : 'Seats Available'}
          </h4>

          {loadingSeats ? (
            <div style={{ color: '#64748b', fontSize: '0.9rem', padding: '1rem 0' }}>Checking availability...</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#0f172a' }}>
                {isFull ? '0' : leftover} / {capacity}
              </div>
              <div style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: '500' }}>
                {isFull ? 'All seats for this category are booked on this date' : 'Passenger seats remaining for booking'}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            setSelectedSeat('Confirmed Seat');
            setStep(3);
          }}
          disabled={isFull || loadingSeats}
          style={{
            width: '100%',
            background: isFull ? '#cbd5e1' : 'var(--bg-dark)',
            color: isFull ? '#94a3b8' : 'white',
            border: 'none',
            padding: '1rem',
            borderRadius: '8px',
            cursor: isFull ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            fontSize: '1.1rem',
            transition: 'background 0.2s'
          }}
        >
          {isFull ? 'Seats Full (Cannot Book)' : 'Continue to Payment'}
        </button>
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
          {vehicleList.map(v => (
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
                <div style={{ fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.5rem' }}>${getRolePrice(v.price)}</div>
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
          Book a Ride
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
          <PlaceAutocomplete
            placeholder="Address, airport, hotel, ..."
            value={pickup}
            onChange={(val) => setPickup(val)}
            required={true}
          />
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
          <PlaceAutocomplete
            placeholder="Address, airport, hotel, ..."
            value={destination}
            onChange={(val) => setDestination(val)}
            required={true}
          />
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
        
        {(() => {
          const today = new Date();
          const yyyy = today.getFullYear();
          const mm = String(today.getMonth() + 1).padStart(2, '0');
          const dd = String(today.getDate()).padStart(2, '0');
          const todayStr = `${yyyy}-${mm}-${dd}`;

          const hh = String(today.getHours()).padStart(2, '0');
          const minMin = String(today.getMinutes()).padStart(2, '0');
          const timeStr = `${hh}:${minMin}`;

          return (
            <div className="form-row">
              <div className="form-group half">
                <label>Pickup date</label>
                <div className="input-with-icon">
                  <Calendar size={16} color="#aaa" />
                  <input 
                    type="date" 
                    value={date}
                    min={todayStr}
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
                    min={date === todayStr ? timeStr : undefined}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>
            </div>
          );
        })()}
        
        

        <button className="btn-see-prices" onClick={handleSeePrices} style={{ fontSize: '1.1rem', padding: '1.1rem', whiteSpace: 'nowrap' }}>
          Book a Ride Now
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
