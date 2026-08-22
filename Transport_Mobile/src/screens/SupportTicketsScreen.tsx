import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { AppFooter } from '../components/AppFooter';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import { HelpCircle, Plus, Clock, ChevronDown, ArrowLeft, Send, ChevronRight } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../config/api';
import { useFocusEffect } from '@react-navigation/native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const Dropdown = ({ options, value, onSelect, placeholder = "Select..." }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((o: any) => o.value === value);

  return (
    <View style={styles.dropdownContainer}>
      <TouchableOpacity 
        style={styles.dropdownSelector} 
        onPress={() => setIsOpen(true)}
      >
        <Text style={[styles.dropdownSelectorText, { color: selectedOption ? '#111827' : '#9ca3af' }]}>
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <ChevronDown size={moderateScale(16)} color="#9ca3af" />
      </TouchableOpacity>

      <Modal visible={isOpen} transparent animationType="fade">
        <TouchableOpacity activeOpacity={1} style={styles.modalOverlay} onPress={() => setIsOpen(false)}>
          <View style={styles.modalContent}>
            {options.map((opt: any, index: number) => (
              <TouchableOpacity 
                key={opt.value} 
                style={[
                  styles.modalItem,
                  index === options.length - 1 ? styles.modalItemLast : {}
                ]}
                onPress={() => { onSelect(opt.value); setIsOpen(false); }}
              >
                <Text style={[
                  styles.modalItemText,
                  { 
                    color: opt.value === value ? '#2563eb' : '#374151', 
                    fontWeight: opt.value === value ? '700' : '500' 
                  }
                ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export const SupportTicketsScreen = () => {
  const [activeTab, setActiveTab] = useState<'raise' | 'history'>('raise');
  
  const [userData, setUserData] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  // Form State
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [priority, setPriority] = useState('Medium');
  const [subject, setSubject] = useState('');
  const [bookingRef, setBookingRef] = useState('');
  const [description, setDescription] = useState('');
  const [submittingForm, setSubmittingForm] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const init = async () => {
        const stored = await AsyncStorage.getItem('user');
        let uData: any = { username: 'Corporate User', role: 'employee' };
        if (stored) {
          uData = JSON.parse(stored);
          setUserData(uData);
        } else {
          setUserData(uData);
        }
        fetchTickets(uData);
        fetchCategories();
      };
      init();
    }, [])
  );

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API}/configurations`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.supportTicketCategories && data.supportTicketCategories.length > 0) {
          const formattedCats = data.supportTicketCategories.map((cat: string) => ({ label: cat, value: cat }));
          setCategories(formattedCats);
          setCategory(formattedCats[0].value);
        }
      }
    } catch (err) {
      console.log('Error fetching support ticket categories', err);
    }
  };

  const fetchTickets = async (uData: any) => {
    setLoading(true);
    try {
      const activeUser = uData.name || uData.username || 'Corporate User';
      const role = (uData.role || 'employee').toLowerCase();
      
      const res = await fetch(`${API}/support-tickets?submittedBy=${encodeURIComponent(activeUser)}&userRole=${encodeURIComponent(role)}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!subject.trim() || !description.trim()) {
      return;
    }

    setSubmittingForm(true);
    const activeUser = userData?.name || userData?.username || 'Corporate User';
    const role = (userData?.role || 'employee').toLowerCase();

    try {
      const res = await fetch(`${API}/support-tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submittedBy: activeUser,
          userRole: role,
          category,
          subject,
          bookingId: bookingRef,
          priority,
          description
        })
      });

      if (res.ok) {
        Alert.alert('Success', 'Complaint submitted successfully!');
        setSubject('');
        setBookingRef('');
        setDescription('');
        setCategory(categories.length > 0 ? categories[0].value : '');
        setPriority('Medium');
        await fetchTickets(userData);
        setActiveTab('history');
      } else {
        Alert.alert('Error', 'Failed to submit ticket');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to submit ticket');
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedTicket) return;
    setSubmittingReply(true);

    const activeUser = userData?.name || userData?.username || 'Corporate User';
    const role = (userData?.role || 'employee').toLowerCase();

    try {
      const res = await fetch(`${API}/support-tickets/${selectedTicket._id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: activeUser,
          role: role,
          message: replyText
        })
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedTicket(data);
        setReplyText('');
        fetchTickets(userData);
      } else {
        Alert.alert('Error', 'Failed to send reply');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to send reply');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    try {
      const res = await fetch(`${API}/support-tickets/${selectedTicket._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedTicket(data);
        Alert.alert('Success', `Ticket status updated to ${status}`);
        fetchTickets(userData);
      } else {
        Alert.alert('Error', 'Error updating status');
      }
    } catch (err) {
      Alert.alert('Error', 'Error updating status');
    }
  };

  const getPriorityColor = (p: string) => {
    if (p === 'Urgent') return '#dc2626';
    if (p === 'High') return '#d97706';
    if (p === 'Medium') return '#2563eb';
    return '#4b5563';
  };
  const getPriorityBg = (p: string) => {
    if (p === 'Urgent') return '#fef2f2';
    if (p === 'High') return '#fffbe6';
    if (p === 'Medium') return '#eff6ff';
    return '#f3f4f6';
  };

  const getStatusColor = (s: string) => {
    if (s === 'Resolved') return '#047857';
    if (s === 'In Progress') return '#1d4ed8';
    if (s === 'Closed') return '#6b7280';
    return '#b45309'; // Open
  };

  const userRole = (userData?.role || '').toLowerCase();
  const isAdminOrExec = ['admin', 'owner', 'transport_executive', 'superadmin', 'organization superadmin', 'organisation superadmin', 'organisation owner', 'organization owner', 'transport coordinator', 'transport_coordinator'].includes(userRole);

  const renderTicketDetail = () => (
    <View style={styles.formCard}>
      <TouchableOpacity 
        style={styles.backButtonContainer}
        onPress={() => setSelectedTicket(null)}
      >
        <ArrowLeft size={moderateScale(16)} color="#4b5563" style={styles.backButtonIcon} />
        <Text style={styles.backButtonText}>Back to History</Text>
      </TouchableOpacity>

      <View style={styles.ticketHeaderContainer}>
        <View style={styles.ticketTagsRow}>
          <Text style={styles.ticketIdText}>{selectedTicket.ticketId}</Text>
          <View style={styles.tagStatus}>
            <Text style={[styles.tagStatusText, { color: getStatusColor(selectedTicket.status) }]}>● {selectedTicket.status}</Text>
          </View>
          <View style={[styles.tagPriority, { backgroundColor: getPriorityBg(selectedTicket.priority) }]}>
            <Text style={[styles.tagPriorityText, { color: getPriorityColor(selectedTicket.priority) }]}>{selectedTicket.priority} Priority</Text>
          </View>
        </View>
        
        <Text style={styles.ticketSubjectText}>{selectedTicket.subject}</Text>
        <Text style={styles.ticketMetaText}>
          Submitted by <Text style={styles.ticketMetaBold}>{selectedTicket.submittedBy}</Text> ({selectedTicket.userRole})
          {"\n"}{new Date(selectedTicket.createdAt).toLocaleString()}
          {selectedTicket.bookingId && <Text style={styles.ticketRefText}> · Ref: {selectedTicket.bookingId}</Text>}
        </Text>

        {isAdminOrExec && (
          <View style={styles.statusUpdateContainer}>
            <Text style={styles.statusUpdateTitle}>Status:</Text>
            <View style={styles.statusButtonsRow}>
              {['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => handleUpdateStatus(s)}
                  style={[
                    styles.statusButton,
                    selectedTicket.status === s ? styles.statusButtonActive : {}
                  ]}
                >
                  <Text style={[
                    styles.statusButtonText,
                    selectedTicket.status === s ? styles.statusButtonTextActive : {}
                  ]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>

      <View style={styles.initialIssueContainer}>
        <Text style={styles.initialIssueTitle}>Initial Issue / Description:</Text>
        <Text style={styles.initialIssueText}>{selectedTicket.description}</Text>
      </View>

      <View style={styles.threadContainer}>
        <Text style={styles.threadTitle}>
          Discussion Thread ({selectedTicket.responses?.length || 0})
        </Text>

        {(!selectedTicket.responses || selectedTicket.responses.length === 0) ? (
          <Text style={styles.noResponsesText}>No responses yet. Write a message below to reply.</Text>
        ) : (
          <View style={styles.threadMessagesList}>
            {selectedTicket.responses.map((r: any, i: number) => {
              const activeUser = userData?.name || userData?.username || 'Corporate User';
              const isMine = r.sender === activeUser;
              return (
                <View key={i} style={[
                  styles.messageBubble,
                  isMine ? styles.messageBubbleMine : styles.messageBubbleTheirs
                ]}>
                  <View style={styles.messageHeaderRow}>
                    <Text style={styles.messageSenderText}>
                      {r.sender} <Text style={styles.messageRoleText}>({r.role})</Text>
                    </Text>
                    <Text style={styles.messageTimeText}>
                      {new Date(r.createdAt).toLocaleDateString()} {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <Text style={styles.messageBodyText}>{r.message}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.addReplyContainer}>
        <Text style={styles.addReplyTitle}>Add Reply / Update</Text>
        <TextInput
          style={[styles.input, styles.replyInput]}
          multiline
          placeholder="Type your reply or progress message here..."
          value={replyText}
          onChangeText={setReplyText}
        />
        <TouchableOpacity
          style={[
            styles.sendReplyButton,
            (!replyText.trim() || submittingReply) ? styles.sendReplyButtonDisabled : {}
          ]}
          disabled={!replyText.trim() || submittingReply}
          onPress={handleSendReply}
        >
          <Send size={moderateScale(16)} color="#fff" style={styles.sendReplyIcon} />
          <Text style={styles.sendReplyText}>Send Reply</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <Header />
        
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.pageHeader}>
            <View style={styles.titleRow}>
              <HelpCircle size={moderateScale(24)} color="#fbbf24" />
              <Text style={styles.pageTitle}>Complaint & Support Portal</Text>
            </View>
            <Text style={styles.pageSubtitle}>
              Raise issues, submit compliance feedback, or track your support history.
            </Text>
          </View>

          {selectedTicket ? renderTicketDetail() : (
            <>
              <View style={styles.tabsContainer}>
                <TouchableOpacity 
                  style={[styles.tab, activeTab === 'raise' && styles.activeTab]} 
                  onPress={() => setActiveTab('raise')}
                >
                  <Plus size={moderateScale(16)} color={activeTab === 'raise' ? '#fbbf24' : '#6b7280'} />
                  <Text style={[styles.tabText, activeTab === 'raise' && styles.activeTabText]}>
                    Raise Ticket
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.tab, activeTab === 'history' && styles.activeTab]} 
                  onPress={() => setActiveTab('history')}
                >
                  <Clock size={moderateScale(16)} color={activeTab === 'history' ? '#6b7280' : '#9ca3af'} />
                  <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
                    Ticket History ({tickets.length})
                  </Text>
                </TouchableOpacity>
              </View>

              {activeTab === 'raise' ? (
                <View style={styles.formCard}>
                  <Text style={styles.formTitle}>Raise a New Support Ticket</Text>
                  <Text style={styles.formSubtitle}>
                    Fill out the form below. Our transport support team will review your ticket and reply as soon as possible.
                  </Text>

                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Category</Text>
                      <Dropdown 
                        options={categories}
                        value={category}
                        onSelect={setCategory}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Priority</Text>
                      <Dropdown 
                        options={[
                          { label: 'Low', value: 'Low' },
                          { label: 'Medium', value: 'Medium' },
                          { label: 'High', value: 'High' },
                          { label: 'Urgent', value: 'Urgent' }
                        ]}
                        value={priority}
                        onSelect={setPriority}
                      />
                    </View>
                  </View>

                  <View style={styles.fieldContainer}>
                    <Text style={styles.label}>Subject / Title *</Text>
                    <TextInput 
                      style={styles.input} 
                      placeholder="Provide a brief summary of the issue"
                      value={subject}
                      onChangeText={setSubject}
                    />
                  </View>

                  <View style={styles.fieldContainer}>
                    <Text style={styles.label}>Booking Reference ID (Optional)</Text>
                    <TextInput 
                      style={styles.input} 
                      placeholder="e.g. BK-192837"
                      value={bookingRef}
                      onChangeText={setBookingRef}
                    />
                  </View>

                  <View style={styles.fieldContainer}>
                    <Text style={styles.label}>Detailed Description *</Text>
                    <TextInput 
                      style={[styles.input, styles.textArea]} 
                      placeholder="Describe your issue or feedback in detail..."
                      multiline
                      numberOfLines={6}
                      textAlignVertical="top"
                      value={description}
                      onChangeText={setDescription}
                    />
                  </View>

                  <TouchableOpacity 
                    style={[styles.submitBtn, (!subject.trim() || !description.trim() || submittingForm) && styles.submitBtnDisabled]} 
                    onPress={handleSubmit}
                    disabled={!subject.trim() || !description.trim() || submittingForm}
                  >
                    <Text style={styles.submitBtnText}>{submittingForm ? 'Submitting...' : 'Submit Complaint'}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.historyContainer}>
                  {loading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color="#111827" />
                      <Text style={styles.loadingText}>Loading support tickets...</Text>
                    </View>
                  ) : tickets.length === 0 ? (
                    <View style={styles.emptyHistory}>
                      <HelpCircle size={moderateScale(44)} color="#d1d5db" style={styles.emptyIcon} />
                      <Text style={styles.emptyHistoryTitle}>No tickets raised yet</Text>
                      <Text style={styles.emptyHistorySubtitle}>Tap the "Raise Ticket" tab to submit your first complaint.</Text>
                    </View>
                  ) : (
                    <View style={styles.ticketsList}>
                      {tickets.map((t) => (
                        <TouchableOpacity 
                          key={t._id} 
                          style={styles.ticketListItem}
                          onPress={() => setSelectedTicket(t)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.ticketListTagsRow}>
                            <Text style={styles.ticketListIdText}>{t.ticketId}</Text>
                            <View style={styles.ticketListTagCategory}>
                              <Text style={styles.ticketListTagCategoryText}>{t.category}</Text>
                            </View>
                            <View style={[styles.ticketListTagPriority, { backgroundColor: getPriorityBg(t.priority) }]}>
                              <Text style={[styles.ticketListTagPriorityText, { color: getPriorityColor(t.priority) }]}>{t.priority}</Text>
                            </View>
                            <View style={styles.ticketListTagStatus}>
                              <Text style={[styles.ticketListTagStatusText, { color: getStatusColor(t.status) }]}>● {t.status}</Text>
                            </View>
                          </View>
                          
                          <View style={styles.ticketListContentRow}>
                            <View style={styles.ticketListContentLeft}>
                              <Text style={styles.ticketListSubjectText} numberOfLines={1}>{t.subject}</Text>
                              <Text style={styles.ticketListDescriptionText} numberOfLines={2}>{t.description}</Text>
                              
                              <View style={styles.ticketListMetaRow}>
                                <Text style={styles.ticketListMetaText}>By {t.submittedBy}</Text>
                                <Text style={styles.ticketListMetaText}>· {new Date(t.createdAt).toLocaleDateString()} {new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                                {(t.responses?.length > 0) && (
                                  <Text style={styles.ticketListRepliesText}>💬 {t.responses.length} replies</Text>
                                )}
                              </View>
                            </View>
                            <ChevronRight size={moderateScale(20)} color="#9ca3af" />
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </>
          )}
          <AppFooter />
        </ScrollView>
        <Footer />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: scale(16),
    paddingBottom: verticalScale(40),
  },
  pageHeader: {
    marginBottom: verticalScale(24),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(8),
    marginBottom: verticalScale(8),
  },
  pageTitle: {
    fontSize: moderateScale(24),
    fontWeight: '900',
    color: '#111827',
  },
  pageSubtitle: {
    fontSize: moderateScale(14),
    color: '#6b7280',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    marginBottom: verticalScale(24),
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(8),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(16),
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#fbbf24',
  },
  tabText: {
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#111827',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(12),
    padding: scale(24),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(2) },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  formTitle: {
    fontSize: moderateScale(18),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(6),
  },
  formSubtitle: {
    fontSize: moderateScale(13),
    color: '#6b7280',
    marginBottom: verticalScale(24),
    lineHeight: moderateScale(18),
  },
  row: {
    flexDirection: 'row',
    gap: scale(16),
    marginBottom: verticalScale(16),
  },
  col: {
    flex: 1,
  },
  fieldContainer: {
    marginBottom: verticalScale(16),
  },
  label: {
    fontSize: moderateScale(13),
    fontWeight: '700',
    color: '#374151',
    marginBottom: verticalScale(6),
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: moderateScale(8),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    fontSize: moderateScale(14),
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  textArea: {
    minHeight: verticalScale(120),
  },
  submitBtn: {
    backgroundColor: '#111827',
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(24),
    borderRadius: moderateScale(8),
    alignSelf: 'flex-start',
    marginTop: verticalScale(8),
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: moderateScale(14),
    fontWeight: '700',
  },
  historyContainer: {
    flex: 1,
  },
  loadingContainer: {
    padding: scale(40),
    alignItems: 'center',
  },
  loadingText: {
    marginTop: verticalScale(12),
    color: '#6b7280',
    fontSize: moderateScale(14),
  },
  emptyHistory: {
    padding: scale(32),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginTop: verticalScale(16)
  },
  emptyIcon: {
    marginBottom: verticalScale(16),
  },
  emptyHistoryTitle: {
    color: '#374151',
    fontSize: moderateScale(16),
    fontWeight: '800',
    marginBottom: verticalScale(8),
  },
  emptyHistorySubtitle: {
    color: '#6b7280',
    fontSize: moderateScale(13),
    textAlign: 'center',
  },
  ticketsList: {
    gap: verticalScale(16),
  },
  ticketListItem: {
    backgroundColor: '#fff',
    padding: scale(20),
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: verticalScale(2) },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1,
  },
  ticketListTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    marginBottom: verticalScale(8),
    flexWrap: 'wrap',
  },
  ticketListIdText: {
    fontWeight: '800',
    fontSize: moderateScale(11),
    color: '#6b7280',
  },
  ticketListTagCategory: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  ticketListTagCategoryText: {
    fontSize: moderateScale(10),
    color: '#4b5563',
    fontWeight: '600',
  },
  ticketListTagPriority: {
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  ticketListTagPriorityText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
  },
  ticketListTagStatus: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  ticketListTagStatusText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
  },
  ticketListContentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketListContentLeft: {
    flex: 1,
    paddingRight: scale(16),
  },
  ticketListSubjectText: {
    fontSize: moderateScale(16),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(6),
  },
  ticketListDescriptionText: {
    fontSize: moderateScale(13),
    color: '#6b7280',
    marginBottom: verticalScale(12),
  },
  ticketListMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
    flexWrap: 'wrap',
  },
  ticketListMetaText: {
    fontSize: moderateScale(11),
    color: '#9ca3af',
  },
  ticketListRepliesText: {
    fontSize: moderateScale(11),
    color: '#2563eb',
    fontWeight: '700',
  },
  
  // Dropdown Component Styles
  dropdownContainer: {
    marginTop: verticalScale(4),
  },
  dropdownSelector: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: moderateScale(8),
    padding: scale(10),
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: verticalScale(42),
  },
  dropdownSelectorText: {
    fontSize: moderateScale(14),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    width: '80%',
    maxWidth: SCREEN_WIDTH > 500 ? 400 : '90%',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(8),
    paddingHorizontal: scale(16),
  },
  modalItem: {
    paddingVertical: verticalScale(14),
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalItemLast: {
    borderBottomWidth: 0,
  },
  modalItemText: {
    fontSize: moderateScale(15),
  },

  // Ticket Detail Styles
  backButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    alignSelf: 'flex-start',
    paddingVertical: verticalScale(8),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(8),
    marginBottom: verticalScale(16),
  },
  backButtonIcon: {
    marginRight: scale(4),
  },
  backButtonText: {
    fontWeight: '700',
    fontSize: moderateScale(13),
    color: '#4b5563',
  },
  ticketHeaderContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: verticalScale(16),
    marginBottom: verticalScale(16),
  },
  ticketTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    marginBottom: verticalScale(8),
    flexWrap: 'wrap',
  },
  ticketIdText: {
    fontWeight: '800',
    fontSize: moderateScale(12),
    color: '#6b7280',
  },
  tagStatus: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  tagStatusText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
  },
  tagPriority: {
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(4),
  },
  tagPriorityText: {
    fontSize: moderateScale(10),
    fontWeight: '700',
  },
  ticketSubjectText: {
    fontSize: moderateScale(20),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(6),
  },
  ticketMetaText: {
    fontSize: moderateScale(12),
    color: '#6b7280',
  },
  ticketMetaBold: {
    fontWeight: '700',
  },
  ticketRefText: {
    color: '#2563eb',
    fontWeight: '700',
  },
  statusUpdateContainer: {
    marginTop: verticalScale(16),
  },
  statusUpdateTitle: {
    fontSize: moderateScale(12),
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: verticalScale(8),
  },
  statusButtonsRow: {
    flexDirection: 'row',
    gap: scale(8),
    flexWrap: 'wrap',
  },
  statusButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: verticalScale(6),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(6),
  },
  statusButtonActive: {
    backgroundColor: '#111827',
  },
  statusButtonText: {
    fontSize: moderateScale(11),
    fontWeight: '700',
    color: '#4b5563',
  },
  statusButtonTextActive: {
    color: '#fff',
  },
  initialIssueContainer: {
    backgroundColor: '#f9fafb',
    borderRadius: moderateScale(12),
    padding: scale(16),
    borderWidth: 1,
    borderColor: '#f3f4f6',
    marginBottom: verticalScale(24),
  },
  initialIssueTitle: {
    fontSize: moderateScale(13),
    color: '#374151',
    fontWeight: '800',
    marginBottom: verticalScale(8),
  },
  initialIssueText: {
    fontSize: moderateScale(13),
    color: '#1f2937',
    lineHeight: moderateScale(20),
  },
  threadContainer: {
    marginBottom: verticalScale(24),
  },
  threadTitle: {
    fontSize: moderateScale(15),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(12),
  },
  noResponsesText: {
    fontSize: moderateScale(13),
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  threadMessagesList: {
    gap: verticalScale(12),
  },
  messageBubble: {
    borderWidth: 1,
    borderRadius: moderateScale(12),
    padding: scale(16),
  },
  messageBubbleMine: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  messageBubbleTheirs: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
  },
  messageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: verticalScale(6),
    gap: scale(8),
  },
  messageSenderText: {
    flex: 1,
    fontSize: moderateScale(12),
    fontWeight: '800',
    color: '#111827',
  },
  messageRoleText: {
    fontWeight: '600',
    color: '#6b7280',
  },
  messageTimeText: {
    fontSize: moderateScale(11),
    color: '#9ca3af',
    flexShrink: 0,
    marginTop: verticalScale(1),
  },
  messageBodyText: {
    fontSize: moderateScale(13),
    color: '#374151',
    lineHeight: moderateScale(20),
  },
  addReplyContainer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: verticalScale(16),
  },
  addReplyTitle: {
    fontSize: moderateScale(13),
    fontWeight: '800',
    color: '#111827',
    marginBottom: verticalScale(8),
  },
  replyInput: {
    minHeight: verticalScale(80),
    textAlignVertical: 'top',
    marginBottom: verticalScale(12),
  },
  sendReplyButton: {
    backgroundColor: '#111827',
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    borderRadius: moderateScale(8),
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
  },
  sendReplyButtonDisabled: {
    opacity: 0.6,
  },
  sendReplyIcon: {
    marginRight: scale(8),
  },
  sendReplyText: {
    color: '#fff',
    fontSize: moderateScale(13),
    fontWeight: '700',
  }
});
