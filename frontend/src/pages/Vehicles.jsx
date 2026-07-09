import React, { useRef, useState, useEffect } from 'react';
import { Users, Briefcase, CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const fleetCategories = [
  {
    category: 'Cabs',
    description: 'Everyday rides for individuals and small groups.',
    vehicles: [
      { 
        id: 'cab-standard', 
        name: 'Standard Cab', 
        price: 45, 
        description: 'Affordable everyday rides for individuals or small groups.', 
        seats: 4, 
        luggage: 2,
        image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=600&q=80' // Standard sedan
      },
      { 
        id: 'cab-premium', 
        name: 'Premium Cab', 
        price: 75, 
        description: 'Arrive in style with our premium cab selection.', 
        seats: 4, 
        luggage: 3,
        image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80' // Luxury SUV
      },
      { id: 'cab-eco', name: 'Eco Cab', price: 40, description: 'Environmentally friendly rides.', seats: 4, luggage: 2, image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=600&q=80' },
      { id: 'cab-xl', name: 'XL Cab', price: 65, description: 'Extra room for you and your friends.', seats: 6, luggage: 4, image: 'https://images.unsplash.com/photo-1541897813875-43f87114b7ec?auto=format&fit=crop&w=600&q=80' },
      { id: 'cab-luxury-sedan', name: 'Luxury Sedan', price: 90, description: 'Top-tier comfort for executive travel.', seats: 4, luggage: 2, image: 'https://images.unsplash.com/photo-1563720360172-67b8f3dce741?auto=format&fit=crop&w=600&q=80' },
      { id: 'cab-pet-friendly', name: 'Pet Friendly Cab', price: 55, description: 'Bring your furry friends along.', seats: 4, luggage: 1, image: 'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=600&q=80' },
      { id: 'cab-accessible', name: 'Wheelchair Accessible', price: 50, description: 'Specially equipped for accessibility.', seats: 4, luggage: 2, image: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    category: 'Shuttles',
    description: 'Convenient shared rides for regular commutes and short trips.',
    vehicles: [
      { 
        id: 'shuttle-standard', 
        name: 'Standard Shuttle', 
        price: 25, 
        description: 'Perfect for group commutes and airport transfers.', 
        seats: 12, 
        luggage: 5,
        image: 'https://images.unsplash.com/photo-1516641887088-752d5b62b083?auto=format&fit=crop&w=600&q=80' // Van/shuttle
      },
      { 
        id: 'shuttle-exec', 
        name: 'Executive Shuttle', 
        price: 45, 
        description: 'Enhanced comfort for corporate teams and VIPs.', 
        seats: 9, 
        luggage: 5,
        image: 'https://images.unsplash.com/photo-1626668893632-6f0224b172a3?auto=format&fit=crop&w=600&q=80' // Premium van
      }
    ]
  },
  {
    category: 'Buses',
    description: 'Spacious transit for large groups and long distances.',
    vehicles: [
      { 
        id: 'bus-mini', 
        name: 'Mini Bus', 
        price: 15, 
        description: 'Great for city tours and medium-sized groups.', 
        seats: 24, 
        luggage: 10,
        image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' // Bus
      },
      { 
        id: 'bus-coach', 
        name: 'Coach Bus', 
        price: 25, 
        description: 'Long distance travel with maximum comfort.', 
        seats: 50, 
        luggage: 30,
        image: 'https://images.unsplash.com/photo-1464219789935-c2d9d9aba644?auto=format&fit=crop&w=600&q=80' // Coach
      }
    ]
  }
];

const CategoryRow = ({ categoryGroup, index }) => {
  const scrollRef = useRef(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const navigate = useNavigate();

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeft(scrollLeft > 0);
      setShowRight(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  useEffect(() => {
    handleScroll();
    window.addEventListener('resize', handleScroll);
    return () => window.removeEventListener('resize', handleScroll);
  }, [categoryGroup.vehicles]);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -300 : 300;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div style={{ marginBottom: '4rem' }}>
      <div style={{ marginBottom: '1.5rem', borderBottom: '2px solid var(--border-color)', paddingBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.8rem', color: 'var(--primary-color)', margin: '0 0 0.5rem 0' }}>
          {categoryGroup.category}
        </h3>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          {categoryGroup.description}
        </p>
      </div>

      <div style={{ position: 'relative' }}>
        {showLeft && (
          <button 
            onClick={() => scroll('left')} 
            style={{ position: 'absolute', left: '-20px', top: '40%', transform: 'translateY(-50%)', zIndex: 10, background: '#e5e7eb', border: 'none', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
          >
            <ChevronLeft size={28} color="#4b5563" />
          </button>
        )}
        {showRight && (
          <button 
            onClick={() => scroll('right')} 
            style={{ position: 'absolute', right: '-20px', top: '40%', transform: 'translateY(-50%)', zIndex: 10, background: '#e5e7eb', border: 'none', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
          >
            <ChevronRight size={28} color="#4b5563" />
          </button>
        )}
        
        <div 
          ref={scrollRef} 
          onScroll={handleScroll}
          style={{ display: 'flex', overflowX: 'auto', gap: '1.5rem', paddingBottom: '1.5rem', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <style>{`div::-webkit-scrollbar { display: none; }`}</style>
          {categoryGroup.vehicles.map(vehicle => (
            <div key={vehicle.id} style={{ minWidth: '260px', flex: '0 0 auto', background: 'white', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ height: '140px', width: '100%', overflow: 'hidden' }}>
                <img src={vehicle.image} alt={vehicle.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{vehicle.name}</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{vehicle.seats} Seats • {vehicle.luggage} Luggage</span>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem', flex: 1, lineHeight: '1.4' }}>
                  {vehicle.description}
                </p>

                <button 
                  onClick={() => navigate('/')}
                  style={{ width: '100%', background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '0.65rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                >
                  Book Now <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Vehicles = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
        <h2>Our Fleet</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginTop: '0.5rem', maxWidth: '600px', margin: '0.5rem auto 0' }}>
          Explore our range of vehicles designed to meet all your travel needs. Whether you're traveling solo or with a large group, we have the perfect ride for you.
        </p>
      </div>

      {fleetCategories.map((categoryGroup, index) => (
        <CategoryRow key={index} categoryGroup={categoryGroup} index={index} />
      ))}
    </div>
  );
};

export default Vehicles;
