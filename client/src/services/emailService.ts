import api from './api';

export interface EmailData {
  to: string;
  subject: string;
  body: string;
  leadInfo?: {
    company: string;
    contact: string;
    email: string;
    phone?: string;
  };
}

export const emailService = {
  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      // Use the actual email API endpoint
      const response = await api.post('/email/send', emailData);
      
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.error || 'Email service failed');
      }
    } catch (error) {
      console.error('Email service error:', error);
      throw new Error('Failed to send email');
    }
  },

  async sendEmailViaGmail(emailData: EmailData): Promise<boolean> {
    try {
      // This would integrate with Gmail API or similar
      // For now, we'll use the main email endpoint
      return await this.sendEmail(emailData);
    } catch (error) {
      console.error('Gmail email service error:', error);
      throw new Error('Failed to send email via Gmail');
    }
  },

  async sendEmailViaSMTP(emailData: EmailData): Promise<boolean> {
    try {
      // Use the SMTP email endpoint
      const response = await api.post('/email/send-smtp', emailData);
      
      if (response.data.success) {
        return true;
      } else {
        throw new Error(response.data.error || 'SMTP email service failed');
      }
    } catch (error) {
      console.error('SMTP email service error:', error);
      throw new Error('Failed to send email via SMTP');
    }
  }
};
