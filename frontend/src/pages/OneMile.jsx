import React, { useState, useEffect } from 'react';
import { ShieldCheck, MapPin, CheckCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const OneMile = () => {
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        const baseUrl = window.API_BASE_URL || 'https://ems-transport.onrender.com';
        const res = await fetch(`${baseUrl}/api/transport-plan`);
        if (res.ok) {
          const data = await res.json();
          setPlan(data);
        }
      } catch (e) {
        console.error('Failed to fetch transport plan details:', e);
      }
    };
    fetchPlan();
  }, []);

  return (
    <div style={{ maxWidth: '100%', margin: '0 auto' }}>
      {/* Hero Section */}
      <div style={{ background: 'linear-gradient(135deg, var(--bg-dark) 0%, #1a1a2e 100%)', color: 'white', padding: '4rem 2rem', textAlign: 'center', borderRadius: '0 0 24px 24px', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem', background: 'linear-gradient(to right, #fff, #fbbf24)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          OneMile Subscription
        </h1>
        <p style={{ fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto', lineHeight: '1.6', color: '#e2e8f0' }}>
          Your everyday short-distance commute, completely redefined. Subscribe today and unlock unlimited free rides for your daily first-mile journeys.
        </p>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 2rem 4rem 2rem' }}>
        
        {/* Main Concept */}
        <div style={{ marginBottom: '4rem', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', background: '#fef3c7', borderRadius: '50%', marginBottom: '1.5rem' }}>
            <MapPin size={32} color="#d97706" />
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem', color: 'var(--text-dark)' }}>How It Works</h2>
          <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            The OneMile initiative is our commitment to making short-distance travel seamless, eco-friendly, and cost-effective. We understand that sometimes you just need to get to the nearby transit station, the local grocery store, or your office just down the road. 
          </p>
          <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: 'var(--text-muted)' }}>
            By subscribing to the OneMile program, <strong>every single ride you take under 1 mile is absolutely free.</strong> No surge pricing, no hidden fees, and no hesitation. Whether you're commuting twice a day or running ten quick errands, as long as the destination is within a 1-mile radius from your pickup point, you don't pay a dime for the ride.
          </p>
        </div>

        {/* Benefits Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginBottom: '4rem' }}>
          <div style={{ padding: '2rem', background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <CheckCircle size={28} color="#10b981" style={{ marginBottom: '1rem' }} />
            <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Zero Cost for Short Trips</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>
              Forget about minimum fare caps. Any trip calculated at 1.0 mile or less automatically bypasses the billing cycle.
            </p>
          </div>
          
          <div style={{ padding: '2rem', background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <ShieldCheck size={28} color="#3b82f6" style={{ marginBottom: '1rem' }} />
            <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Priority Booking</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>
              OneMile subscribers get priority matching with drivers in the vicinity, ensuring your quick trip actually stays quick.
            </p>
          </div>
        </div>

        {/* Extended Description */}
        <div style={{ padding: '3rem', background: 'var(--bg-light)', borderRadius: '24px', marginBottom: '4rem' }}>
          <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--text-dark)' }}>Why Subscribe?</h3>
          <p style={{ fontSize: '1.05rem', lineHeight: '1.8', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            In modern urban environments, the "first-mile/last-mile" problem is the most frustrating part of any commute. Walking might take too long in bad weather, and booking a standard cab often feels too expensive for such a short distance.
          </p>
          <p style={{ fontSize: '1.05rem', lineHeight: '1.8', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            With the OneMile subscription, we remove the friction entirely. For a flat, incredibly low monthly fee, you unlock a magical transportation experience. You can step out of your house, tap a button, and be whisked away to your nearby destination instantly. It's perfect for daily train commuters, quick lunch runs, or rainy days when you just don't want to walk.
          </p>
          <p style={{ fontSize: '1.05rem', lineHeight: '1.8', color: 'var(--text-muted)' }}>
            Furthermore, by utilizing our fleet for these short hops, we optimize our driver routes, reduce neighborhood congestion, and provide a reliable ecosystem for everyone. It’s a win for you, a win for the drivers, and a win for the city.
          </p>
        </div>

        {/* CTA */}
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Ready to revolutionize your commute?</h2>
          <button 
            onClick={() => navigate('/')}
            style={{ background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '1rem 3rem', borderRadius: '50px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
          >
            Subscribe for ${plan?.price !== undefined ? plan.price : '99.00'}/mo <ArrowRight size={20} />
          </button>
          <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Cancel anytime. No long-term commitment.</p>
        </div>

      </div>
    </div>
  );
};

export default OneMile;
