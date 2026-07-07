import React from 'react';
import { Users, Briefcase, CheckCircle2, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const fleet = [
  { 
    id: 'cab', 
    name: 'Standard Cab', 
    price: 45, 
    description: 'Affordable everyday rides for individuals or small groups.', 
    seats: 4, 
    luggage: 2,
    image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=600&q=80' // Standard sedan
  },
  { 
    id: 'van', 
    name: 'Premium Van', 
    price: 75, 
    description: 'Spacious and comfortable. Perfect for larger groups and extra luggage.', 
    seats: 7, 
    luggage: 5,
    image: 'https://images.unsplash.com/photo-1516641887088-752d5b62b083?auto=format&fit=crop&w=600&q=80' // Van
  },
  { 
    id: 'luxury', 
    name: 'Luxury SUV', 
    price: 120, 
    description: 'Arrive in style and ultimate comfort with our premium SUV selection.', 
    seats: 4, 
    luggage: 3,
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80' // Luxury SUV
  }
];

const Vehicles = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <div style={{ marginBottom: '2rem' }}>
        <h2>Our Fleet</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
          Explore our range of vehicles designed to meet all your travel needs.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
        {fleet.map(vehicle => (
          <div key={vehicle.id} style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: '200px', width: '100%', overflow: 'hidden' }}>
              <img src={vehicle.image} alt={vehicle.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <h3 style={{ margin: 0 }}>{vehicle.name}</h3>
                <span style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>${vehicle.price} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>est.</span></span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', flex: 1 }}>
                {vehicle.description}
              </p>
              
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', padding: '1rem', background: 'var(--bg-light)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-dark)', fontWeight: 500 }}>
                  <Users size={16} color="var(--text-muted)" /> {vehicle.seats} Seats
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-dark)', fontWeight: 500 }}>
                  <Briefcase size={16} color="var(--text-muted)" /> {vehicle.luggage} Luggage
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', color: '#10b981', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 500 }}>
                <CheckCircle2 size={14} /> Free cancellation included
              </div>

              <button 
                onClick={() => navigate('/')} // Assuming going to Home lets them open booking
                style={{ width: '100%', background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '0.85rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
              >
                Book Now <ChevronRight size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Vehicles;
