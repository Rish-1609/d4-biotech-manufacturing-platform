import React, { useState } from 'react';
import { Lead } from '../../services/leadsService';
import { emailService, EmailData } from '../../services/emailService';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import toast from 'react-hot-toast';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
}

const EmailModal: React.FC<EmailModalProps> = ({ isOpen, onClose, lead }) => {
  const [emailData, setEmailData] = useState({
    subject: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead?.email) {
      toast.error('No recipient email found');
      return;
    }
    
    if (!emailData.subject.trim() || !emailData.description.trim()) {
      toast.error('Subject and description are required');
      return;
    }

    setLoading(true);
    try {
      // Create email content
      const emailContent: EmailData = {
        to: lead.email,
        subject: emailData.subject,
        body: emailData.description,
        leadInfo: {
          company: lead.company_name,
          contact: lead.contact_person,
          email: lead.email,
          phone: lead.phone || 'Not provided'
        }
      };

      // Send email using the email service
      const success = await emailService.sendEmail(emailContent);
      
      if (success) {
        // Log the email activity
        if (lead.lead_id) {
          try {
            // Add email activity to the lead
            const response = await fetch(`/api/leads/${lead.lead_id}/activities`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                activity_type: 'EMAIL',
                subject: emailData.subject,
                description: emailData.description,
                contact_method: 'email'
              })
            });
            
            if (!response.ok) {
              console.warn('Failed to log email activity');
            }
          } catch (err) {
            console.warn('Failed to log email activity:', err);
          }
        }

        toast.success(`Email sent successfully to ${lead.contact_person} at ${lead.email}`);
        
        // Reset form
        setEmailData({ subject: '', description: '' });
        onClose();
      } else {
        throw new Error('Email service returned false');
      }
    } catch (err) {
      console.error('Email send error:', err);
      toast.error('Failed to send email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !lead) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Send Email">
      <form onSubmit={handleSendEmail} className="space-y-4">
        <div>
          <div className="mb-1 text-sm text-gray-700">
            To
          </div>
          <div className="text-base font-medium text-black">
            {lead.contact_person} &lt;{lead.email}&gt;
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Subject *
          </label>
          <Input
            value={emailData.subject}
            onChange={e => setEmailData({ ...emailData, subject: e.target.value })}
            required
            placeholder="Enter email subject..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description *
          </label>
          <textarea
            rows={6}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            value={emailData.description}
            onChange={e => setEmailData({ ...emailData, description: e.target.value })}
            placeholder="Enter your email message..."
          />
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Send Email
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EmailModal;
