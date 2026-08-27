const Notification = require('../models/Notification');

const getNotifications = async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId || !role) {
      return res.status(400).json({ error: 'userId and role are required' });
    }
    const notifications = await Notification.find({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      userId: userId,
      role: role
    }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

const readAllNotifications = async (req, res) => {
  try {
    const { userId, role } = req.body;
    await Notification.updateMany(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId, userId, role },
      { isRead: true }
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notifications read:', error);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
};

module.exports = {
  getNotifications,
  readAllNotifications
};
