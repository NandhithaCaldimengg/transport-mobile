import React, { useState, useEffect } from 'react';
import { Building2, CreditCard, X } from 'lucide-react';

const Billing = () => {
  const [addresses, setAddresses] = useState([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({ addressLine1: '', city: '', country: '', isDefault: false });
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);

  const [paymentMethods, setPaymentMethods] = useState([]);
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [newPayment, setNewPayment] = useState({ type: 'Credit Card', details: '', isDefault: false });
  const [isLoadingPayment, setIsLoadingPayment] = useState(false);

  const fetchAddresses = async () => {
    try {
      const response = await fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/billing-addresses`);
      if (response.ok) {
        setAddresses(await response.json());
      }
    } catch (err) {
      console.error('Failed to fetch billing addresses', err);
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const response = await fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/payment-methods`);
      if (response.ok) {
        setPaymentMethods(await response.json());
      }
    } catch (err) {
      console.error('Failed to fetch payment methods', err);
    }
  };

  useEffect(() => {
    fetchAddresses();
    fetchPaymentMethods();
  }, []);

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!newAddress.addressLine1 || !newAddress.city || !newAddress.country) {
      alert('Please fill in all fields.');
      return;
    }
    
    setIsLoadingAddress(true);
    try {
      const response = await fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/billing-addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAddress)
      });
      if (response.ok) {
        setIsAddingAddress(false);
        setNewAddress({ addressLine1: '', city: '', country: '', isDefault: false });
        fetchAddresses();
      } else {
        alert('Failed to add address');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to server');
    } finally {
      setIsLoadingAddress(false);
    }
  };

  const handleAddPaymentMethod = async (e) => {
    e.preventDefault();
    if (!newPayment.details) {
      alert('Please fill in the payment details.');
      return;
    }
    
    setIsLoadingPayment(true);
    try {
      const response = await fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/payment-methods`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPayment)
      });
      if (response.ok) {
        setIsAddingPayment(false);
        setNewPayment({ type: 'Credit Card', details: '', isDefault: false });
        fetchPaymentMethods();
      } else {
        alert('Failed to add payment method');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to server');
    } finally {
      setIsLoadingPayment(false);
    }
  };

  return (
    <div className="page-container">
      <div style={{ marginBottom: '2rem' }}>
        <h2>Billing</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
          Manage your billing addresses and saved payment methods
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-icon">
            <Building2 size={24} />
          </div>
          <div className="card-title">
            <h3>Billing addresses</h3>
            <p>Used for invoices and receipts</p>
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0 }}>Your billing addresses</h4>
            {!isAddingAddress && (
              <button className="btn-add" onClick={() => setIsAddingAddress(true)}>+ Add</button>
            )}
          </div>
          
          {isAddingAddress ? (
            <div style={{ background: 'var(--bg-light)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0 }}>Add New Address</h4>
                <button onClick={() => setIsAddingAddress(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
              </div>
              <form onSubmit={handleAddAddress}>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Address Line 1</label>
                  <input type="text" value={newAddress.addressLine1} onChange={e => setNewAddress({...newAddress, addressLine1: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }} placeholder="123 Main St" />
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>City</label>
                    <input type="text" value={newAddress.city} onChange={e => setNewAddress({...newAddress, city: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }} placeholder="New York" />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Country</label>
                    <input type="text" value={newAddress.country} onChange={e => setNewAddress({...newAddress, country: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }} placeholder="USA" />
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', marginBottom: '1.5rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={newAddress.isDefault} onChange={e => setNewAddress({...newAddress, isDefault: e.target.checked})} />
                  Set as default billing address
                </label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="button" onClick={() => setIsAddingAddress(false)} style={{ padding: '0.75rem 1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                  <button type="submit" disabled={isLoadingAddress} style={{ padding: '0.75rem 1.5rem', borderRadius: '8px', border: 'none', background: 'var(--bg-dark)', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>{isLoadingAddress ? 'Saving...' : 'Save Address'}</button>
                </div>
              </form>
            </div>
          ) : addresses.length === 0 ? (
            <p style={{ color: 'var(--text-dark)', fontSize: '0.95rem' }}>
              You don't have any billing addresses yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {addresses.map(addr => (
                <div key={addr._id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {addr.addressLine1}
                      {addr.isDefault && <span style={{ fontSize: '0.7rem', background: '#e0e7ff', color: '#4f46e5', padding: '0.1rem 0.5rem', borderRadius: '12px' }}>Default</span>}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{addr.city}, {addr.country}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-icon">
            <CreditCard size={24} />
          </div>
          <div className="card-title">
            <h3>Saved payment methods</h3>
            <p>Cards and payment methods stored in your account</p>
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0 }}>Your payment methods</h4>
            {!isAddingPayment && (
              <button className="btn-add" onClick={() => setIsAddingPayment(true)}>+ Add</button>
            )}
          </div>

          {isAddingPayment ? (
            <div style={{ background: 'var(--bg-light)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0 }}>Add New Payment Method</h4>
                <button onClick={() => setIsAddingPayment(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
              </div>
              <form onSubmit={handleAddPaymentMethod}>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Type</label>
                  <select 
                    value={newPayment.type} 
                    onChange={e => setNewPayment({...newPayment, type: e.target.value})} 
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'white' }}
                  >
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="GPay">GPay (UPI)</option>
                    <option value="PhonePe">PhonePe (UPI)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                    Details (e.g. Card Number ending in XXXX, or UPI ID)
                  </label>
                  <input type="text" value={newPayment.details} onChange={e => setNewPayment({...newPayment, details: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }} placeholder={newPayment.type.includes('Card') ? '**** **** **** 1234' : 'user@upi'} />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', marginBottom: '1.5rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={newPayment.isDefault} onChange={e => setNewPayment({...newPayment, isDefault: e.target.checked})} />
                  Set as default payment method
                </label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="button" onClick={() => setIsAddingPayment(false)} style={{ padding: '0.75rem 1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                  <button type="submit" disabled={isLoadingPayment} style={{ padding: '0.75rem 1.5rem', borderRadius: '8px', border: 'none', background: 'var(--bg-dark)', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}>{isLoadingPayment ? 'Saving...' : 'Save Method'}</button>
                </div>
              </form>
            </div>
          ) : paymentMethods.length === 0 ? (
            <p style={{ color: 'var(--text-dark)', fontSize: '0.95rem' }}>
              No payment methods saved.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {paymentMethods.map(pm => (
                <div key={pm._id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {pm.type}
                      {pm.isDefault && <span style={{ fontSize: '0.7rem', background: '#e0e7ff', color: '#4f46e5', padding: '0.1rem 0.5rem', borderRadius: '12px' }}>Default</span>}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{pm.details}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Billing;
