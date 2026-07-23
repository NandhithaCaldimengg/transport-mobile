import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, MapPin } from 'lucide-react';

const Profile = () => {
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userLocation, setUserLocation] = useState('');
  const [userPhoto, setUserPhoto] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProfileData = async (name) => {
      try {
        const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/profile/${encodeURIComponent(name)}`);
        if (response.ok) {
          const data = await response.json();
          setUserName(data.name || name);
          setUserEmail(data.email || '');
          setUserPhone(data.phone || '');
          setUserLocation(data.location || '');
          if (data.photo) {
            setUserPhoto((data.photo.startsWith('http') || data.photo.startsWith('data:')) ? data.photo : `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}${data.photo}`);
          } else {
            setUserPhoto(null);
          }
        } else {
          // Fallback if not found in DB
          setUserName(name);
          setUserEmail(`${name.toLowerCase().replace(' ', '.')}@example.com`);
        }
      } catch (err) {
        console.error('Failed to fetch profile', err);
        setUserName(name);
      } finally {
        setIsLoading(false);
      }
    };

    const params = new URLSearchParams(window.location.search);
    const userFromUrl = params.get('user');
    const storedUser = userFromUrl || sessionStorage.getItem('calRideUser');
    if (storedUser) {
      fetchProfileData(storedUser);
    } else {
      setIsLoading(false);
    }

    const storedPhoto = localStorage.getItem('calRidePhoto');
    if (storedPhoto) {
      setUserPhoto(storedPhoto);
    }
  }, []);

  return (
    <div className="page-container">
      <div style={{ marginBottom: '2rem' }}>
        <h2>Profile Details</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
          Manage your personal information and account settings
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-icon" style={{ padding: 0, overflow: 'hidden', width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {userPhoto ? (
              <img src={userPhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <User size={24} color="var(--text-muted)" />
            )}
          </div>
          <div className="card-title">
            <h3>Personal Information</h3>
            <p>Update your photo and personal details</p>
          </div>
        </div>
        <div className="card-body">
          {isLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading profile data...</div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginTop: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Full Name</label>
                  <div className="input-with-icon" style={{ background: 'white', border: '1px solid var(--border-color)' }}>
                    <User size={16} color="#aaa" />
                    <input type="text" value={userName} readOnly />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Email Address</label>
                  <div className="input-with-icon" style={{ background: 'white', border: '1px solid var(--border-color)' }}>
                    <Mail size={16} color="#aaa" />
                    <input type="email" value={userEmail} readOnly />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Phone Number</label>
                  <div className="input-with-icon" style={{ background: 'white', border: '1px solid var(--border-color)' }}>
                    <Phone size={16} color="#aaa" />
                    <input type="tel" value={userPhone} readOnly placeholder="No phone number provided" />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Location</label>
                  <div className="input-with-icon" style={{ background: 'white', border: '1px solid var(--border-color)' }}>
                    <MapPin size={16} color="#aaa" />
                    <input type="text" value={userLocation} readOnly placeholder="No location provided" />
                  </div>
                </div>
              </div>
              <div style={{ marginTop: '2rem', fontSize: '0.82rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                ℹ️ Profile details are synchronized from the EMS Portal and cannot be modified here.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
