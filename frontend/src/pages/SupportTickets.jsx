import React, { useState, useEffect } from 'react';
import {
  HelpCircle, Plus, LifeBuoy, MessageSquare, ShieldAlert, AlertTriangle,
  CheckCircle2, Clock, Send, ChevronRight, User, Tag, Loader2, ArrowLeft
} from 'lucide-react';

const API = `${window.API_BASE_URL || 'http://localhost:5004'}/api/support-tickets`;

const SupportTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [toast, setToast] = useState(null);

  // Form State
  const [category, setCategory] = useState('Support Ticket');
  const [subject, setSubject] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [submittingForm, setSubmittingForm] = useState(false);

  const userRole = sessionStorage.getItem('calRideUserRole') || 'passenger';
  const activeUser = sessionStorage.getItem('calRideUser') || 'Corporate User';

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}?submittedBy=${encodeURIComponent(activeUser)}&userRole=${userRole}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
      }
    } catch (err) {
      console.error(err);
      showToast('Error loading support tickets', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSubmittingForm(true);
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submittedBy: activeUser,
          userRole,
          category,
          subject,
          bookingId,
          priority,
          description
        })
      });
      if (res.ok) {
        showToast('Ticket submitted successfully!');
        setShowCreateModal(false);
        setSubject('');
        setBookingId('');
        setDescription('');
        fetchTickets();
      }
    } catch (err) {
      showToast('Failed to submit ticket', 'error');
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedTicket) return;
    setSubmittingReply(true);
    try {
      const res = await fetch(`${API}/${selectedTicket._id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: activeUser,
          role: userRole,
          message: replyText
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedTicket(data.ticket);
        setReplyText('');
        showToast('Reply added to ticket');
        fetchTickets();
      }
    } catch (err) {
      showToast('Failed to send reply', 'error');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleUpdateStatus = async (ticketId, status) => {
    try {
      const res = await fetch(`${API}/${ticketId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        const data = await res.json();
        if (selectedTicket && selectedTicket._id === ticketId) {
          setSelectedTicket(data.ticket);
        }
        showToast(`Ticket status updated to ${status}`);
        fetchTickets();
      }
    } catch (err) {
      showToast('Error updating status', 'error');
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (activeTab === 'open') return t.status === 'Open' || t.status === 'In Progress';
    if (activeTab === 'resolved') return t.status === 'Resolved' || t.status === 'Closed';
    if (activeTab === 'compliance') return t.category === 'Compliance & Safety';
    return true;
  });

  const getPriorityBadge = (p) => {
    if (p === 'Urgent') return { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5' };
    if (p === 'High') return { bg: '#fffbe6', color: '#d97706', border: '#fde68a' };
    if (p === 'Medium') return { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' };
    return { bg: '#f3f4f6', color: '#4b5563', border: '#e5e7eb' };
  };

  const getStatusBadge = (s) => {
    if (s === 'Resolved') return { bg: '#ecfdf5', color: '#047857' };
    if (s === 'In Progress') return { bg: '#eff6ff', color: '#1d4ed8' };
    if (s === 'Closed') return { bg: '#f3f4f6', color: '#6b7280' };
    return { bg: '#fef3c7', color: '#b45309' };
  };

  return (
    <div style={{ width: '100%', maxWidth: '100%', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed', top: '1.25rem', right: '1.25rem', zIndex: 99999,
          background: toast.type === 'error' ? '#fef2f2' : '#ecfdf5',
          border: `1px solid ${toast.type === 'error' ? '#fca5a5' : '#6ee7b7'}`,
          color: toast.type === 'error' ? '#dc2626' : '#047857',
          padding: '0.85rem 1.4rem', borderRadius: '12px',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
          fontWeight: '700', fontSize: '0.88rem',
          display: 'flex', alignItems: 'center', gap: '0.6rem'
        }}>
          <CheckCircle2 size={18} />
          {toast.msg}
        </div>
      )}

      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800', margin: '0 0 0.4rem 0', color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <HelpCircle size={28} color="#fbbf24" /> Raise Ticket & Support Portal
          </h2>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem' }}>
            Submit queries, compliance reports, feedback, or request assistance from support.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            background: '#111827', color: 'white', border: 'none',
            padding: '0.75rem 1.5rem', borderRadius: '12px', fontWeight: '800',
            fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <Plus size={18} /> Raise New Ticket
        </button>
      </div>

      {/* TICKET DETAIL VIEW */}
      {selectedTicket ? (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
          <button
            onClick={() => setSelectedTicket(null)}
            style={{ background: '#f3f4f6', border: 'none', padding: '0.45rem 0.85rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#4b5563' }}
          >
            <ArrowLeft size={16} /> Back to All Tickets
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: '800', fontSize: '0.82rem', color: '#6b7280' }}>{selectedTicket.ticketId}</span>
                <span style={{ fontSize: '0.7rem', fontWeight: '800', padding: '0.15rem 0.5rem', borderRadius: '4px', background: getStatusBadge(selectedTicket.status).bg, color: getStatusBadge(selectedTicket.status).color }}>
                  ● {selectedTicket.status}
                </span>
                <span style={{ fontSize: '0.7rem', fontWeight: '800', padding: '0.15rem 0.5rem', borderRadius: '4px', background: getPriorityBadge(selectedTicket.priority).bg, color: getPriorityBadge(selectedTicket.priority).color, border: `1px solid ${getPriorityBadge(selectedTicket.priority).border}` }}>
                  {selectedTicket.priority} Priority
                </span>
              </div>
              <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.3rem', fontWeight: '800', color: '#111827' }}>{selectedTicket.subject}</h3>
              <div style={{ fontSize: '0.82rem', color: '#6b7280' }}>
                Submitted by <strong>{selectedTicket.submittedBy}</strong> ({selectedTicket.userRole}) · {new Date(selectedTicket.createdAt).toLocaleString()}
                {selectedTicket.bookingId && <span style={{ marginLeft: '0.75rem', color: '#2563eb', fontWeight: '700' }}>Ref: {selectedTicket.bookingId}</span>}
              </div>
            </div>

            {/* Admin / Vendor Status Controls */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#6b7280' }}>Status:</span>
              {['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                <button
                  key={s}
                  onClick={() => handleUpdateStatus(selectedTicket._id, s)}
                  style={{
                    background: selectedTicket.status === s ? '#111827' : '#f3f4f6',
                    color: selectedTicket.status === s ? 'white' : '#4b5563',
                    border: 'none', padding: '0.35rem 0.75rem', borderRadius: '6px',
                    fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer'
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Original Description */}
          <div style={{ background: '#f9fafb', borderRadius: '12px', padding: '1.25rem', border: '1px solid #f3f4f6', marginBottom: '2rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#374151', fontWeight: '800' }}>Initial Issue / Description:</h4>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#1f2937', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{selectedTicket.description}</p>
          </div>

          {/* Conversation Thread */}
          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: '800', color: '#111827' }}>
              Discussion Thread ({selectedTicket.responses?.length || 0})
            </h4>

            {(!selectedTicket.responses || selectedTicket.responses.length === 0) ? (
              <p style={{ fontSize: '0.85rem', color: '#9ca3af', fontStyle: 'italic' }}>No responses yet. Write a message below to reply.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {selectedTicket.responses.map((r, i) => (
                  <div key={i} style={{
                    background: r.sender === activeUser ? '#eff6ff' : '#f9fafb',
                    border: `1px solid ${r.sender === activeUser ? '#bfdbfe' : '#e5e7eb'}`,
                    borderRadius: '12px', padding: '1rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.8rem' }}>
                      <span style={{ fontWeight: '800', color: '#111827' }}>{r.sender} <span style={{ fontWeight: '600', color: '#6b7280' }}>({r.role})</span></span>
                      <span style={{ color: '#9ca3af' }}>{new Date(r.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#374151', lineHeight: '1.5' }}>{r.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reply Form */}
          <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1.5rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: '800', color: '#111827' }}>Add Reply / Update</h4>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your reply or progress message here..."
                rows={3}
                style={{ flex: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid #d1d5db', fontSize: '0.88rem', outline: 'none', resize: 'vertical' }}
              />
              <button
                onClick={handleSendReply}
                disabled={!replyText.trim() || submittingReply}
                style={{
                  background: '#111827', color: 'white', border: 'none',
                  padding: '0 1.5rem', borderRadius: '10px', fontWeight: '800',
                  fontSize: '0.88rem', cursor: replyText.trim() ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: replyText.trim() ? 1 : 0.6
                }}
              >
                <Send size={16} /> Send Reply
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid #e5e7eb', marginBottom: '2rem' }}>
            {[
              { id: 'all', label: `All Tickets (${tickets.length})`, icon: LifeBuoy },
              { id: 'open', label: `Open & Pending (${tickets.filter(t => t.status === 'Open' || t.status === 'In Progress').length})`, icon: Clock },
              { id: 'compliance', label: `Compliance & Safety (${tickets.filter(t => t.category === 'Compliance & Safety').length})`, icon: ShieldAlert },
              { id: 'resolved', label: `Resolved (${tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length})`, icon: CheckCircle2 }
            ].map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  style={{
                    background: 'none', border: 'none',
                    padding: '0.85rem 1.25rem', fontSize: '0.95rem', fontWeight: '700',
                    color: isActive ? '#111827' : '#6b7280',
                    borderBottom: isActive ? '3px solid #fbbf24' : '3px solid transparent',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <Icon size={18} color={isActive ? '#fbbf24' : '#9ca3af'} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Ticket List */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '5rem 0', color: '#9ca3af' }}>
              <Loader2 size={36} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
              <span>Loading tickets...</span>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '4rem 2rem', textAlign: 'center', color: '#9ca3af' }}>
              <HelpCircle size={40} style={{ marginBottom: '0.75rem', color: '#d1d5db' }} />
              <h3 style={{ margin: '0 0 0.4rem 0', color: '#374151' }}>No tickets found</h3>
              <p style={{ margin: 0, fontSize: '0.85rem' }}>Click "Raise New Ticket" above to submit a query or report.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {filteredTickets.map((t) => (
                <div
                  key={t._id}
                  onClick={() => setSelectedTicket(t)}
                  style={{
                    background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb',
                    padding: '1.25rem 1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                    display: 'flex', justifyContent: 'space-between', gap: '1.5rem', alignItems: 'center',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.borderColor = '#fbbf24'}
                  onMouseOut={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '800', fontSize: '0.78rem', color: '#6b7280' }}>{t.ticketId}</span>
                      <span style={{ fontSize: '0.68rem', fontWeight: '800', background: '#f3f4f6', color: '#374151', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                        {t.category}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: '800', padding: '0.15rem 0.5rem', borderRadius: '4px', background: getPriorityBadge(t.priority).bg, color: getPriorityBadge(t.priority).color }}>
                        {t.priority}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: '800', padding: '0.15rem 0.5rem', borderRadius: '4px', background: getStatusBadge(t.status).bg, color: getStatusBadge(t.status).color }}>
                        ● {t.status}
                      </span>
                    </div>

                    <h4 style={{ margin: '0 0 0.3rem 0', fontSize: '1.05rem', fontWeight: '800', color: '#111827' }}>{t.subject}</h4>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '750px' }}>
                      {t.description}
                    </p>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                      <span>Submitted by {t.submittedBy}</span>
                      <span>· {new Date(t.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      {t.responses?.length > 0 && <span style={{ color: '#2563eb', fontWeight: '700' }}>💬 {t.responses.length} replies</span>}
                    </div>
                  </div>

                  <ChevronRight size={20} color="#9ca3af" />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* CREATE TICKET MODAL */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'white', borderRadius: '16px', padding: '2rem',
            maxWidth: '520px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.2rem', fontWeight: '800', color: '#111827' }}>
              Raise Ticket / Feedback / Compliance
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6b7280', margin: '0 0 1.25rem 0' }}>
              Submit your query, safety report, or suggestion directly to support.
            </p>

            <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                >
                  <option value="Support Ticket">🎟️ General Support Ticket</option>
                  <option value="Feedback & Suggestion">💬 Feedback & Suggestion</option>
                  <option value="Compliance & Safety">🛡️ Compliance & Safety Report</option>
                  <option value="Incident Report">🚨 Incident & Emergency</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Subject / Title *
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your query or report"
                  style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                    Booking Ref (Optional)
                  </label>
                  <input
                    type="text"
                    value={bookingId}
                    onChange={(e) => setBookingId(e.target.value)}
                    placeholder="e.g. CR-1092"
                    style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Detailed Description *
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide complete details about your issue, feedback, or compliance report..."
                  rows={4}
                  style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none', resize: 'vertical' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    background: '#f3f4f6', color: '#4b5563', border: 'none',
                    padding: '0.6rem 1.1rem', borderRadius: '8px', fontWeight: '700',
                    fontSize: '0.82rem', cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingForm}
                  style={{
                    background: '#111827', color: 'white', border: 'none',
                    padding: '0.6rem 1.4rem', borderRadius: '8px', fontWeight: '700',
                    fontSize: '0.82rem', cursor: 'pointer'
                  }}
                >
                  {submittingForm ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportTickets;
