import React, { useState, useEffect, useRef } from 'react';
import { Plus, TrendingUp, Users, Target, BarChart3, Settings, Eye, Edit, Trash2, Calendar, Image, Hash, Send, Share2, Heart, MessageCircle, ExternalLink, Instagram, Twitter, Linkedin, Youtube } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import api from '../../services/api';

interface SocialAccount {
  id: string;
  platform: string;
  platform_name: string;
  username: string;
  profile_url?: string;
  profile_picture?: string;
  followers_count: number;
  following_count: number;
  posts_count: number;
  engagement_rate: number;
  is_connected: boolean;
  last_sync_at?: string;
}

interface Campaign {
  id: string;
  name: string;
  description?: string;
  campaign_type: string;
  status: string;
  start_date: string;
  end_date?: string;
  budget: number;
  platforms: string[];
  objective?: string;
  _count: { content_posts: number };
  content_posts: any[];
}

interface ContentPost {
  id: string;
  title?: string;
  content: string;
  media_urls: string[];
  hashtags: string[];
  status: string;
  post_type: string;
  scheduled_at?: string;
  published_at?: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  reach: number;
  impressions: number;
  social_account: {
    platform: string;
    platform_name: string;
    username: string;
  };
  campaign?: {
    name: string;
  };
}

const SocialMediaMarketingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  
  // Data states
  const [overviewData, setOverviewData] = useState<any>(null);
  const [socialAccounts, setSocialAccounts] = useState<SocialAccount[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [contentPosts, setContentPosts] = useState<ContentPost[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  
  // Modal states
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [showContentModal, setShowContentModal] = useState(false);
  const [showEmailCampaignModal, setShowEmailCampaignModal] = useState(false);
  const [showWhatsAppCampaignModal, setShowWhatsAppCampaignModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<SocialAccount | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  // Form states
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    description: '',
    campaign_type: 'AWARENESS',
    start_date: '',
    end_date: '',
    budget: '',
    platforms: [] as string[],
    objective: ''
  });

  const [contentForm, setContentForm] = useState({
    title: '',
    content: '',
    social_account_id: '',
    campaign_id: '',
    media_urls: [] as string[],
    hashtags: [] as string[],
    post_type: 'TEXT',
    scheduled_at: ''
  });

  const [emailCampaignForm, setEmailCampaignForm] = useState({
    campaign_id: '',
    subject: '',
    content: '',
    recipients: []
  });

  const [whatsappCampaignForm, setWhatsappCampaignForm] = useState({
    campaign_id: '',
    message: '',
    recipients: []
  });

  const oauthWinRef = useRef<Window | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  useEffect(() => {
    // Listen for messages from OAuth popup
    const onMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'SOCIAL_OAUTH_SUCCESS') {
        toast.success(`${e.data.provider} connected`);
        setTimeout(() => loadSocialAccounts(), 1200);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'overview':
          await loadOverview();
          break;
        case 'accounts':
          await loadSocialAccounts();
          break;
        case 'campaigns':
          await loadCampaigns();
          break;
        case 'content':
          await loadContent();
          break;
        case 'analytics':
          await loadAnalytics();
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadOverview = async () => {
    const res = await api.get('/social-media/overview');
    if (res.data.success) setOverviewData(res.data.data);
  };

  const loadSocialAccounts = async () => {
    const res = await api.get('/social-media/accounts');
    if (res.data.success) setSocialAccounts(res.data.data);
  };

  const loadCampaigns = async () => {
    const res = await api.get('/social-media/campaigns');
    if (res.data.success) setCampaigns(res.data.data);
  };

  const loadContent = async () => {
    const res = await api.get('/social-media/content');
    if (res.data.success) setContentPosts(res.data.data);
  };

  const loadAnalytics = async () => {
    const res = await api.get('/social-media/analytics');
    if (res.data.success) setAnalyticsData(res.data.data);
  };

  const startOAuth = (provider: string) => {
    const url = `/api/social-media/connect/${provider.toLowerCase()}`;
    const w = 900, h = 700;
    const left = (window.screen.width / 2) - (w / 2);
    const top = (window.screen.height / 2) - (h / 2);
    
    oauthWinRef.current = window.open(url, `${provider}-oauth`, `width=${w},height=${h},top=${top},left=${left}`);
    
    if (!oauthWinRef.current) {
      toast.error('Popup blocked. Please allow popups for this site and try again.');
      return;
    }

    // Show loading toast
    const loadingToast = toast.loading(`Connecting to ${provider}...`);
    
    // Listen for window close or success
    const checkClosed = setInterval(() => {
      if (oauthWinRef.current?.closed) {
        clearInterval(checkClosed);
        toast.dismiss(loadingToast);
      }
    }, 1000);

    // Poll for account list update as fallback
    const poll = setInterval(async () => {
      try {
        await loadSocialAccounts();
        const newAccount = socialAccounts.find(acc => acc.platform === provider.toUpperCase());
        if (newAccount) {
          clearInterval(poll);
          clearInterval(checkClosed);
          toast.dismiss(loadingToast);
          oauthWinRef.current?.close();
        }
      } catch (error) {
        console.error('Error polling accounts:', error);
      }
    }, 2000);
    
    // Cleanup after 2 minutes
    setTimeout(() => {
      clearInterval(poll);
      clearInterval(checkClosed);
      toast.dismiss(loadingToast);
      if (oauthWinRef.current && !oauthWinRef.current.closed) {
        toast.error('Connection timed out. Please try again.');
      }
    }, 120000);
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/social-media/campaigns', {
        ...campaignForm,
        budget: parseFloat(campaignForm.budget) || 0
      });
      
      if (res.data.success) {
        toast.success('Campaign created successfully');
        setShowCampaignModal(false);
        setCampaignForm({
          name: '',
          description: '',
          campaign_type: 'AWARENESS',
          start_date: '',
          end_date: '',
          budget: '',
          platforms: [],
          objective: ''
        });
        loadCampaigns();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create campaign');
    }
  };

  const handleCreateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/social-media/content', contentForm);
      
      if (res.data.success) {
        toast.success('Content created successfully');
        setShowContentModal(false);
        setContentForm({
          title: '',
          content: '',
          social_account_id: '',
          campaign_id: '',
          media_urls: [],
          hashtags: [],
          post_type: 'TEXT',
          scheduled_at: ''
        });
        loadContent();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create content');
    }
  };

  const handleSendEmailCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post(`/social-media/campaigns/${emailCampaignForm.campaign_id}/send-email`, emailCampaignForm);
      if (res.data.success) {
        toast.success(`Email campaign sent to ${res.data.data.sent}/${res.data.data.total} recipients`);
        setShowEmailCampaignModal(false);
        setEmailCampaignForm({ campaign_id: '', subject: '', content: '', recipients: [] });
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send email campaign');
    }
  };

  const handleSendWhatsAppCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post(`/social-media/campaigns/${whatsappCampaignForm.campaign_id}/send-whatsapp`, whatsappCampaignForm);
      if (res.data.success) {
        toast.success(`WhatsApp campaign sent to ${res.data.data.sent}/${res.data.data.total} recipients`);
        setShowWhatsAppCampaignModal(false);
        setWhatsappCampaignForm({ campaign_id: '', message: '', recipients: [] });
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send WhatsApp campaign');
    }
  };

  const handlePublishContent = async (contentId: string) => {
    try {
      const res = await api.post(`/social-media/content/${contentId}/publish`);
      if (res.data.success) {
        toast.success('Content published successfully');
        loadContent();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to publish content');
    }
  };

  const handleDisconnectAccount = async (accountId: string) => {
    try {
      const res = await api.put(`/social-media/accounts/${accountId}/disconnect`);
      if (res.data.success) {
        toast.success('Account disconnected');
        loadSocialAccounts();
      }
    } catch (error: any) {
      toast.error('Failed to disconnect account');
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook': return '📘';
      case 'instagram': return <Instagram className="w-5 h-5" />;
      case 'twitter': return <Twitter className="w-5 h-5" />;
      case 'linkedin': return <Linkedin className="w-5 h-5" />;
      case 'youtube': return <Youtube className="w-5 h-5" />;
      default: return '📱';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'SCHEDULED': return 'bg-blue-100 text-blue-800';
      case 'PUBLISHED': return 'bg-green-100 text-green-800';
      case 'PAUSED': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Followers</p>
              <p className="text-2xl font-bold text-blue-600">{formatNumber(overviewData?.totalFollowers || 0)}</p>
              <p className="text-xs text-green-600">+{overviewData?.followersGrowth || 0} this month</p>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Engagement Rate</p>
              <p className="text-2xl font-bold text-green-600">{overviewData?.engagementRate || 0}%</p>
              <p className="text-xs text-green-600">+{overviewData?.engagementGrowth || 0}% from last month</p>
            </div>
            <div className="p-2 bg-green-100 rounded-lg">
              <Heart className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Campaigns</p>
              <p className="text-2xl font-bold text-purple-600">{overviewData?.activeCampaigns || 0}</p>
              <p className="text-xs text-gray-600">Budget: ₹{overviewData?.activeCampaignBudget || 0}</p>
            </div>
            <div className="p-2 bg-purple-100 rounded-lg">
              <Target className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Reach</p>
              <p className="text-2xl font-bold text-indigo-600">{formatNumber(overviewData?.totalReach || 0)}</p>
              <p className="text-xs text-green-600">CTR: {overviewData?.ctr || 0}%</p>
            </div>
            <div className="p-2 bg-indigo-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Connected Accounts</p>
              <p className="text-2xl font-bold text-orange-600">{overviewData?.connectedAccounts || 0}</p>
              <p className="text-xs text-gray-600">Recent posts: {overviewData?.recentPosts || 0}</p>
            </div>
            <div className="p-2 bg-orange-100 rounded-lg">
              <Share2 className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg p-6 shadow-sm border">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Button onClick={() => setShowConnectModal(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Connect Account
          </Button>
          <Button onClick={() => setShowCampaignModal(true)} variant="outline" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            New Campaign
          </Button>
          <Button onClick={() => setShowContentModal(true)} variant="outline" className="flex items-center gap-2">
            <Edit className="w-4 h-4" />
            Create Content
          </Button>
          <Button onClick={() => setActiveTab('analytics')} variant="outline" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            View Analytics
          </Button>
        </div>
      </div>
    </div>
  );

  const renderSocialAccounts = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Connected Social Accounts</h3>
        <Button onClick={() => setShowConnectModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Connect Account
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {socialAccounts.map((account) => (
          <div key={account.id} className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  {getPlatformIcon(account.platform)}
                </div>
                <div>
                  <h4 className="font-semibold">{account.platform_name}</h4>
                  <p className="text-sm text-gray-600">@{account.username}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${account.is_connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-xs text-gray-500">{account.is_connected ? 'Connected' : 'Disconnected'}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Followers</span>
                <span className="font-semibold">{formatNumber(account.followers_count)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Following</span>
                <span className="font-semibold">{formatNumber(account.following_count)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Posts</span>
                <span className="font-semibold">{account.posts_count}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Engagement</span>
                <span className="font-semibold">{account.engagement_rate}%</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" className="flex-1">
                <Settings className="w-4 h-4 mr-1" />
                Settings
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => handleDisconnectAccount(account.id)}
                className="text-red-600 hover:bg-red-50"
              >
                Disconnect
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderCampaigns = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Marketing Campaigns</h3>
        <div className="flex gap-2">
          <Button onClick={() => setShowEmailCampaignModal(true)} variant="outline">
            <MessageCircle className="w-4 h-4 mr-2" />
            Email Campaign
          </Button>
          <Button onClick={() => setShowWhatsAppCampaignModal(true)} variant="outline">
            <MessageCircle className="w-4 h-4 mr-2" />
            WhatsApp Campaign
          </Button>
          <Button onClick={() => setShowCampaignModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Campaign
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campaign</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Budget</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Platforms</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Performance</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {campaigns.map((campaign) => (
              <tr key={campaign.id}>
                <td className="px-6 py-4">
                  <div>
                    <div className="font-medium">{campaign.name}</div>
                    <div className="text-sm text-gray-500">{campaign.description}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                    {campaign.campaign_type}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(campaign.status)}`}>
                    {campaign.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="font-medium">₹{campaign.budget.toLocaleString()}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-1">
                    {campaign.platforms.map((platform, idx) => (
                      <span key={idx} className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center text-xs">
                        {getPlatformIcon(platform)}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm">
                    <div>Posts: {campaign._count.content_posts}</div>
                    <div>Reach: {formatNumber(campaign.content_posts.reduce((sum, post) => sum + (post.reach || 0), 0))}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderContent = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Content Management</h3>
        <Button onClick={() => setShowContentModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Content
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {contentPosts.map((post) => (
          <div key={post.id} className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {getPlatformIcon(post.social_account.platform)}
                <span className="text-sm text-gray-600">@{post.social_account.username}</span>
              </div>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(post.status)}`}>
                {post.status}
              </span>
            </div>

            {post.title && (
              <h4 className="font-semibold mb-2">{post.title}</h4>
            )}

            <p className="text-sm text-gray-600 mb-3 line-clamp-3">{post.content}</p>

            {post.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {post.hashtags.slice(0, 3).map((tag, idx) => (
                  <span key={idx} className="text-xs text-blue-600">#{tag}</span>
                ))}
                {post.hashtags.length > 3 && (
                  <span className="text-xs text-gray-500">+{post.hashtags.length - 3} more</span>
                )}
              </div>
            )}

            {post.status === 'PUBLISHED' && (
              <div className="grid grid-cols-3 gap-4 mb-4 text-center">
                <div>
                  <div className="text-lg font-semibold">{formatNumber(post.likes_count)}</div>
                  <div className="text-xs text-gray-500">Likes</div>
                </div>
                <div>
                  <div className="text-lg font-semibold">{formatNumber(post.comments_count)}</div>
                  <div className="text-xs text-gray-500">Comments</div>
                </div>
                <div>
                  <div className="text-lg font-semibold">{formatNumber(post.shares_count)}</div>
                  <div className="text-xs text-gray-500">Shares</div>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {post.status === 'DRAFT' && (
                <Button size="sm" onClick={() => handlePublishContent(post.id)} className="flex-1">
                  <Send className="w-4 h-4 mr-1" />
                  Publish
                </Button>
              )}
              <Button size="sm" variant="outline">
                <Edit className="w-4 h-4" />
              </Button>
              {post.status === 'PUBLISHED' && (
                <Button size="sm" variant="outline">
                  <ExternalLink className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAnalytics = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Social Media Analytics</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">Total Reach</h4>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <div className="text-2xl font-bold">2.4M</div>
          <div className="text-sm text-green-600">+15% vs last month</div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">Impressions</h4>
            <Eye className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-2xl font-bold">5.8M</div>
          <div className="text-sm text-blue-600">+22% vs last month</div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">Clicks</h4>
            <Target className="w-5 h-5 text-purple-500" />
          </div>
          <div className="text-2xl font-bold">67.2K</div>
          <div className="text-sm text-purple-600">+8% vs last month</div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">Conversions</h4>
            <BarChart3 className="w-5 h-5 text-orange-500" />
          </div>
          <div className="text-2xl font-bold">1.2K</div>
          <div className="text-sm text-orange-600">+12% vs last month</div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 shadow-sm border">
        <h4 className="font-semibold mb-4">Platform Performance</h4>
        <div className="space-y-4">
          {['Facebook', 'Instagram', 'Twitter', 'LinkedIn'].map((platform, idx) => (
            <div key={platform} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getPlatformIcon(platform)}
                <span className="font-medium">{platform}</span>
              </div>
              <div className="text-right">
                <div className="font-semibold">{[8.8, 15.4, 5.7, 12.3][idx]}K</div>
                <div className="text-sm text-gray-500">{[6.8, 4.2, 3.5, 8.9][idx]}% engagement</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen text-black">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Social Media & Marketing</h1>
        <p className="text-gray-600">Manage your social media presence and marketing campaigns</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'accounts', label: 'Social Accounts', icon: Users },
              { id: 'campaigns', label: 'Campaigns', icon: Target },
              { id: 'content', label: 'Content', icon: Edit },
              { id: 'analytics', label: 'Analytics', icon: TrendingUp }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && renderOverview()}
              {activeTab === 'accounts' && renderSocialAccounts()}
              {activeTab === 'campaigns' && renderCampaigns()}
              {activeTab === 'content' && renderContent()}
              {activeTab === 'analytics' && renderAnalytics()}
            </>
          )}
        </div>
      </div>

      {/* Connect Account Modal */}
      <Modal isOpen={showConnectModal} onClose={() => setShowConnectModal(false)} title="Connect Social Account" size="md">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Connect your social accounts via OAuth. For Instagram, make sure you have a Business or Creator account connected to a Facebook Page.
          </p>
          <div className="grid grid-cols-1 gap-3">
            <Button onClick={() => startOAuth('instagram')} className="flex items-center gap-2 justify-center">
              <Instagram className="w-4 h-4" /> Connect Instagram Business
            </Button>
            <Button onClick={() => startOAuth('facebook')} variant="outline" className="flex items-center gap-2 justify-center">
              <Users className="w-4 h-4" /> Connect Facebook Page
            </Button>
            <Button onClick={() => startOAuth('linkedin')} variant="outline" className="flex items-center gap-2 justify-center">
              <Linkedin className="w-4 h-4" /> Connect LinkedIn
            </Button>
          </div>
          <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
            <strong>Requirements:</strong>
            <ul className="mt-1 list-disc list-inside space-y-1">
              <li>Instagram: Business/Creator account linked to a Facebook Page</li>
              <li>Facebook: Page admin permissions</li>
              <li>LinkedIn: Personal or company profile</li>
            </ul>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowConnectModal(false)}>Close</Button>
          </div>
        </div>
      </Modal>

      {/* Create Campaign Modal */}
      <Modal isOpen={showCampaignModal} onClose={() => setShowCampaignModal(false)} title="Create Marketing Campaign" size="lg">
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          <Input
            label="Campaign Name *"
            value={campaignForm.name}
            onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
            required
          />
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-3"
              rows={3}
              value={campaignForm.description}
              onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Campaign Type *"
              value={campaignForm.campaign_type}
              onChange={(e) => setCampaignForm({ ...campaignForm, campaign_type: e.target.value })}
              options={[
                { value: 'AWARENESS', label: 'Brand Awareness' },
                { value: 'ENGAGEMENT', label: 'Engagement' },
                { value: 'CONVERSION', label: 'Conversion' },
                { value: 'TRAFFIC', label: 'Website Traffic' }
              ]}
              required
            />
            <Input
              label="Budget (₹)"
              type="number"
              value={campaignForm.budget}
              onChange={(e) => setCampaignForm({ ...campaignForm, budget: e.target.value })}
              placeholder="50000"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date *"
              type="date"
              value={campaignForm.start_date}
              onChange={(e) => setCampaignForm({ ...campaignForm, start_date: e.target.value })}
              required
            />
            <Input
              label="End Date"
              type="date"
              value={campaignForm.end_date}
              onChange={(e) => setCampaignForm({ ...campaignForm, end_date: e.target.value })}
            />
          </div>
          <Input
            label="Objective"
            value={campaignForm.objective}
            onChange={(e) => setCampaignForm({ ...campaignForm, objective: e.target.value })}
            placeholder="Increase brand awareness for new product line"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowCampaignModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Campaign</Button>
          </div>
        </form>
      </Modal>

      {/* Create Content Modal */}
      <Modal isOpen={showContentModal} onClose={() => setShowContentModal(false)} title="Create Social Content" size="lg">
        <form onSubmit={handleCreateContent} className="space-y-4">
          <Input
            label="Title"
            value={contentForm.title}
            onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })}
            placeholder="Post title (optional)"
          />
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Content *</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-3"
              rows={4}
              value={contentForm.content}
              onChange={(e) => setContentForm({ ...contentForm, content: e.target.value })}
              placeholder="Write your social media post content here..."
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Social Account *"
              value={contentForm.social_account_id}
              onChange={(e) => setContentForm({ ...contentForm, social_account_id: e.target.value })}
              options={[
                { value: '', label: 'Select account' },
                ...socialAccounts.map(acc => ({ 
                  value: acc.id, 
                  label: `${acc.platform_name} (@${acc.username})` 
                }))
              ]}
              required
            />
            <Select
              label="Campaign"
              value={contentForm.campaign_id}
              onChange={(e) => setContentForm({ ...contentForm, campaign_id: e.target.value })}
              options={[
                { value: '', label: 'No campaign' },
                ...campaigns.map(camp => ({ value: camp.id, label: camp.name }))
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Post Type"
              value={contentForm.post_type}
              onChange={(e) => setContentForm({ ...contentForm, post_type: e.target.value })}
              options={[
                { value: 'TEXT', label: 'Text Only' },
                { value: 'IMAGE', label: 'Image' },
                { value: 'VIDEO', label: 'Video' },
                { value: 'CAROUSEL', label: 'Carousel' }
              ]}
            />
            <Input
              label="Schedule For"
              type="datetime-local"
              value={contentForm.scheduled_at}
              onChange={(e) => setContentForm({ ...contentForm, scheduled_at: e.target.value })}
            />
          </div>
          <Input
            label="Hashtags"
            value={contentForm.hashtags.join(', ')}
            onChange={(e) => setContentForm({ 
              ...contentForm, 
              hashtags: e.target.value.split(',').map(tag => tag.trim()).filter(Boolean)
            })}
            placeholder="manufacturing, technology, innovation"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowContentModal(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {contentForm.scheduled_at ? 'Schedule Post' : 'Save as Draft'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Email Campaign Modal */}
      <Modal isOpen={showEmailCampaignModal} onClose={() => setShowEmailCampaignModal(false)} title="Send Email Campaign" size="lg">
        <form onSubmit={handleSendEmailCampaign} className="space-y-4">
          <Select
            label="Campaign *"
            value={emailCampaignForm.campaign_id}
            onChange={(e) => setEmailCampaignForm({ ...emailCampaignForm, campaign_id: e.target.value })}
            options={[
              { value: '', label: 'Select campaign' },
              ...campaigns.map(camp => ({ value: camp.id, label: camp.name }))
            ]}
            required
          />
          <Input
            label="Subject *"
            value={emailCampaignForm.subject}
            onChange={(e) => setEmailCampaignForm({ ...emailCampaignForm, subject: e.target.value })}
            required
          />
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Content *</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-3"
              rows={6}
              value={emailCampaignForm.content}
              onChange={(e) => setEmailCampaignForm({ ...emailCampaignForm, content: e.target.value })}
              placeholder="Email content..."
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Recipients (CSV: name,email,company,phone)</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-3"
              rows={4}
              placeholder="John Doe,john@example.com,ACME Corp,+1234567890&#10;Jane Smith,jane@example.com,XYZ Ltd,+0987654321"
              onChange={(e) => {
                const lines = e.target.value.split('\n').filter(line => line.trim());
                const recipients = lines.map(line => {
                  const [name, email, company, phone] = line.split(',').map(s => s.trim());
                  return { name, email, company, phone };
                }).filter(r => r.email);
                setEmailCampaignForm({ ...emailCampaignForm, recipients });
              }}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowEmailCampaignModal(false)}>Cancel</Button>
            <Button type="submit">Send Email Campaign</Button>
          </div>
        </form>
      </Modal>

      {/* WhatsApp Campaign Modal */}
      <Modal isOpen={showWhatsAppCampaignModal} onClose={() => setShowWhatsAppCampaignModal(false)} title="Send WhatsApp Campaign" size="lg">
        <form onSubmit={handleSendWhatsAppCampaign} className="space-y-4">
          <Select
            label="Campaign *"
            value={whatsappCampaignForm.campaign_id}
            onChange={(e) => setWhatsappCampaignForm({ ...whatsappCampaignForm, campaign_id: e.target.value })}
            options={[
              { value: '', label: 'Select campaign' },
              ...campaigns.map(camp => ({ value: camp.id, label: camp.name }))
            ]}
            required
          />
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Message *</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-3"
              rows={4}
              value={whatsappCampaignForm.message}
              onChange={(e) => setWhatsappCampaignForm({ ...whatsappCampaignForm, message: e.target.value })}
              placeholder="WhatsApp message content..."
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Recipients (CSV: name,phone)</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-3"
              rows={4}
              placeholder="John Doe,+1234567890&#10;Jane Smith,+0987654321"
              onChange={(e) => {
                const lines = e.target.value.split('\n').filter(line => line.trim());
                const recipients = lines.map(line => {
                  const [name, phone] = line.split(',').map(s => s.trim());
                  return { name, phone };
                }).filter(r => r.phone);
                setWhatsappCampaignForm({ ...whatsappCampaignForm, recipients });
              }}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowWhatsAppCampaignModal(false)}>Cancel</Button>
            <Button type="submit">Send WhatsApp Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SocialMediaMarketingPage;
