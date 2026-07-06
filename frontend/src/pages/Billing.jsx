import React from 'react';
import { Building2, CreditCard, MessageSquare } from 'lucide-react';

const Billing = () => {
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
          <h4>
            Your billing addresses
            <button className="btn-add">+ Add</button>
          </h4>
          <p style={{ color: 'var(--text-dark)', fontSize: '0.95rem' }}>
            You don't have any billing addresses yet.
          </p>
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
          <p style={{ color: 'var(--text-dark)', fontSize: '0.95rem' }}>
            No payment methods saved.
          </p>
        </div>
      </div>

      <div className="chat-widget">
        <MessageSquare size={24} />
      </div>
    </div>
  );
};

export default Billing;
