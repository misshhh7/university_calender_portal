const cron = require('node-cron');
const db = require('../config/db');

const initReminderJob = () => {
    // Run every day at midnight (00:00)
    cron.schedule('0 0 * * *', async () => {
        console.log('Running daily reminder check...');
        try {
            // Find events happening in 1 day or 3 days
            // Note: This logic can be expanded to include course_events as well
            const query = `
                SELECT e.id as event_id, e.title, e.event_date, u.id as user_id 
                FROM events e 
                JOIN users u ON (e.target_audience = u.role OR e.target_audience = 'both')
                WHERE e.event_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
                OR e.event_date = DATE_ADD(CURDATE(), INTERVAL 3 DAY)
                OR e.event_date = CURDATE()
            `;

            const [upcomingEvents] = await db.query(query);

            for (const event of upcomingEvents) {
                // Check if reminder already exists for this event/user/date
                const [existing] = await db.query(
                    'SELECT id FROM event_reminders WHERE event_id = ? AND user_id = ? AND reminder_date = CURDATE()',
                    [event.event_id, event.user_id]
                );

                if (existing.length === 0) {
                    // Create reminder
                    await db.query(
                        'INSERT INTO event_reminders (event_id, user_id, reminder_date, status) VALUES (?, ?, CURDATE(), "pending")',
                        [event.event_id, event.user_id]
                    );

                    // Also create a notification
                    const daysDiff = Math.ceil((new Date(event.event_date) - new Date()) / (1000 * 60 * 60 * 24));
                    let title = 'Upcoming Event Reminder';
                    let message = `The event "${event.title}" is coming up in ${daysDiff} days.`;
                    
                    if (daysDiff === 0) {
                        title = 'Event Today!';
                        message = `The event "${event.title}" is happening today!`;
                    } else if (daysDiff === 1) {
                        message = `The event "${event.title}" is happening tomorrow!`;
                    }

                    await db.query(
                        'INSERT INTO notifications (user_id, title, message, type, related_id) VALUES (?, ?, ?, "reminder", ?)',
                        [event.user_id, title, message, event.event_id]
                    );
                }
            }
            console.log(`Sent ${upcomingEvents.length} reminders.`);
        } catch (err) {
            console.error('Error in reminder job:', err);
        }
    });
};

module.exports = initReminderJob;
