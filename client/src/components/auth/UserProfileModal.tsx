import React, { useEffect, useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { profileService } from '../../services/profileService';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'professional' | 'contact' | 'preferences' | 'security'>('personal');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false); // <-- Add saving state
  const [profile, setProfile] = useState<any>({});

  const load = async () => {
    setLoading(true);
    try {
      const p = await profileService.get();
      setProfile(p || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  const genders = useMemo(() => [
    { label: 'Select Gender', value: '' },
    { label: 'Male', value: 'Male' },
    { label: 'Female', value: 'Female' },
    { label: 'Other', value: 'Other' },
  ], []);

  const workTypes = [
    { label: 'Select Work Type', value: '' },
    { label: 'Full-time', value: 'Full-time' },
    { label: 'Part-time', value: 'Part-time' },
    { label: 'Contract', value: 'Contract' },
    { label: 'Intern', value: 'Intern' },
    { label: 'Consultant', value: 'Consultant' },
  ];

  const languages = [
    { label: 'English', value: 'English' },
  ];
  const timezones = [
    { label: 'UTC', value: 'UTC' },
  ];

  const themes = [
    { label: 'Light', value: 'Light' },
    { label: 'Dark', value: 'Dark' },
  ];

  const dateFormats = [
    { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY' },
    { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY' },
    { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
  ];
  const timeFormats = [
    { label: '12 Hour', value: '12 Hour' },
    { label: '24 Hour', value: '24 Hour' },
  ];

  const onChange = (key: string, value: any) => setProfile((prev: any) => ({ ...prev, [key]: value }));

  const save = async () => {
    setSaving(true); // <-- Start saving
    try {
      if (activeTab === 'personal') {
        await profileService.updatePersonal({
          display_name: profile.display_name,
          first_name: profile.first_name,
          last_name: profile.last_name,
          phone: profile.phone,
          alt_phone: profile.alt_phone,
          dob: profile.dob,
          gender: profile.gender,
        });
        window.toast?.success?.('Personal info updated successfully');
      } else if (activeTab === 'professional') {
        await profileService.updateProfessional({
          job_title: profile.job_title,
          department: profile.department,
          employee_id: profile.employee_id,
          manager_name: profile.manager_name,
          office_location: profile.office_location,
          work_type: profile.work_type,
          start_date: profile.start_date,
        });
        window.toast?.success?.('Professional info updated successfully');
      } else if (activeTab === 'contact') {
        await profileService.updateContact({
          address: profile.address,
          city: profile.city,
          state: profile.state,
          postal_code: profile.postal_code,
          country: profile.country,
          emergency_contact_name: profile.emergency_contact_name,
          emergency_contact_phone: profile.emergency_contact_phone,
        });
        window.toast?.success?.('Contact info updated successfully');
      } else if (activeTab === 'preferences') {
        await profileService.updatePreferences({
          language: profile.language,
          timezone: profile.timezone,
          theme: profile.theme,
          date_format: profile.date_format,
          time_format: profile.time_format,
          notif_email: !!profile.notif_email,
          notif_sms: !!profile.notif_sms,
          notif_push: !!profile.notif_push,
          notif_marketing: !!profile.notif_marketing,
          work_start: profile.work_start,
          work_end: profile.work_end,
          work_days: profile.work_days,
        });
        window.toast?.success?.('Preferences updated successfully');
      }
      await load();
    } catch (e) {
      window.toast?.error?.('Failed to update profile');
    } finally {
      setSaving(false); // <-- End saving
    }
  };

  const changePassword = async () => {
    setSaving(true); // <-- Use saving state for password change too
    try {
      await profileService.updateSecurity({
        current_password: profile.current_password,
        new_password: profile.new_password,
      });
      onChange('current_password', '');
      onChange('new_password', '');
      onChange('confirm_password', '');
      window.toast?.success?.('Password updated successfully');
    } catch (e) {
      window.toast?.error?.('Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" title="User Profile">
      {/* Remove this block if you want loader only on button */}
      {/* 
      {(loading || saving) && (
        <div className="absolute inset-0 bg-white bg-opacity-60 flex items-center justify-center z-50">
          <div className="text-primary-600 font-semibold">Loading...</div>
        </div>
      )}
      */}
      <div className="grid grid-cols-12 gap-6 text-black">
        <div className="col-span-12 md:col-span-3">
          <div className="space-y-2">
            {[
              { id: 'personal', label: 'Personal Info' },
              { id: 'professional', label: 'Professional' },
              { id: 'contact', label: 'Contact' },
              { id: 'preferences', label: 'Preferences' },
              { id: 'security', label: 'Security' },
            ].map((t) => (
              <button
                key={t.id}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm ${activeTab === t.id ? 'bg-primary-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
                onClick={() => setActiveTab(t.id as any)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="col-span-12 md:col-span-9">
          {activeTab === 'personal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Display Name" value={profile.display_name || ''} onChange={(e) => onChange('display_name', e.target.value)} />
                <Input label="Full Name" value={profile.name || ''} disabled />
                <Input label="First Name" value={profile.first_name || ''} onChange={(e) => onChange('first_name', e.target.value)} />
                <Input label="Last Name" value={profile.last_name || ''} onChange={(e) => onChange('last_name', e.target.value)} />
                <Input label="Email Address" value={profile.email || ''} disabled />
                <Input label="Phone Number" value={profile.phone || ''} onChange={(e) => onChange('phone', e.target.value)} />
                <Input label="Alternate Phone" value={profile.alt_phone || ''} onChange={(e) => onChange('alt_phone', e.target.value)} />
                <Input label="Date of Birth" type="date" value={profile.dob ? String(profile.dob).substring(0, 10) : ''} onChange={(e) => onChange('dob', e.target.value)} />
                <Select
                  label="Gender"
                  value={profile.gender ?? ''}
                  onChange={(v) => onChange('gender', v)}
                  options={genders}
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={save} loading={saving}>Save Personal Info</Button>
              </div>
            </div>
          )}

          {activeTab === 'professional' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Job Title" value={profile.job_title || ''} onChange={(e) => onChange('job_title', e.target.value)} />
                <Input label="Department" value={profile.department || ''} onChange={(e) => onChange('department', e.target.value)} />
                <Input label="Employee ID" value={profile.employee_id || ''} onChange={(e) => onChange('employee_id', e.target.value)} />
                <Input label="Manager" value={profile.manager_name || ''} onChange={(e) => onChange('manager_name', e.target.value)} />
                <Input label="Office Location" value={profile.office_location || ''} onChange={(e) => onChange('office_location', e.target.value)} />
                <Select label="Work Type" value={profile.work_type || ''} onChange={(v) => onChange('work_type', v)} options={workTypes} />
                <Input label="Start Date" type="date" value={profile.start_date ? String(profile.start_date).substring(0, 10) : ''} onChange={(e) => onChange('start_date', e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button onClick={save} loading={saving}>Save Professional Info</Button>
              </div>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Address" value={profile.address || ''} onChange={(e) => onChange('address', e.target.value)} />
                <Input label="City" value={profile.city || ''} onChange={(e) => onChange('city', e.target.value)} />
                <Input label="State/Province" value={profile.state || ''} onChange={(e) => onChange('state', e.target.value)} />
                <Input label="Postal Code" value={profile.postal_code || ''} onChange={(e) => onChange('postal_code', e.target.value)} />
                <Input label="Country" value={profile.country || ''} onChange={(e) => onChange('country', e.target.value)} />
                <Input label="Emergency Contact Name" value={profile.emergency_contact_name || ''} onChange={(e) => onChange('emergency_contact_name', e.target.value)} />
                <Input label="Emergency Contact Phone" value={profile.emergency_contact_phone || ''} onChange={(e) => onChange('emergency_contact_phone', e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button onClick={save} loading={saving}>Save Contact Info</Button>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select label="Language" value={profile.language || 'English'} onChange={(v) => onChange('language', v)} options={languages} />
                <Select label="Timezone" value={profile.timezone || 'UTC'} onChange={(v) => onChange('timezone', v)} options={timezones} />
                <Select label="Theme" value={profile.theme || 'Light'} onChange={(v) => onChange('theme', v)} options={themes} />
                <Select label="Date Format" value={profile.date_format || 'MM/DD/YYYY'} onChange={(v) => onChange('date_format', v)} options={dateFormats} />
                <Select label="Time Format" value={profile.time_format || '12 Hour'} onChange={(v) => onChange('time_format', v)} options={timeFormats} />
                <Input label="Working Hours Start" value={profile.work_start || '09:00 AM'} onChange={(e) => onChange('work_start', e.target.value)} />
                <Input label="Working Hours End" value={profile.work_end || '05:00 PM'} onChange={(e) => onChange('work_end', e.target.value)} />
                <Input label="Working Days" value={profile.work_days || 'Monday,Tuesday,Wednesday,Thursday,Friday'} onChange={(e) => onChange('work_days', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!profile.notif_email} onChange={(e) => onChange('notif_email', e.target.checked)} /> Email Notifications</label>
                <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!profile.notif_sms} onChange={(e) => onChange('notif_sms', e.target.checked)} /> SMS Notifications</label>
                <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!profile.notif_push} onChange={(e) => onChange('notif_push', e.target.checked)} /> Push Notifications</label>
                <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!profile.notif_marketing} onChange={(e) => onChange('notif_marketing', e.target.checked)} /> Marketing Emails</label>
              </div>
              <div className="flex justify-end">
                <Button onClick={save} loading={saving}>Save Preferences</Button>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <Input label="Current Password" type="password" value={profile.current_password || ''} onChange={(e) => onChange('current_password', e.target.value)} />
                <Input label="New Password" type="password" value={profile.new_password || ''} onChange={(e) => onChange('new_password', e.target.value)} />
                <Input label="Confirm New Password" type="password" value={profile.confirm_password || ''} onChange={(e) => onChange('confirm_password', e.target.value)} />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" checked={!!profile.two_factor_enabled} onChange={(e) => profileService.updateSecurity({ two_factor_enabled: e.target.checked }).then(() => { window.toast?.success?.('Two-factor authentication updated'); load(); })} />
                  Enable Two-Factor Authentication
                </label>
                <Button onClick={changePassword} disabled={!profile.new_password || profile.new_password !== profile.confirm_password} loading={saving}>Update Password</Button>
              </div>
              <div className="text-xs text-gray-500">
                Account Status: {profile.account_status || 'Active'} | Role: {profile.role}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default UserProfileModal;


