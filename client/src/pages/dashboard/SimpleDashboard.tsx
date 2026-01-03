import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Activity, BarChart3 } from 'lucide-react';
import api from '../../services/api';

const SimpleDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('Loading dashboard data...');
        const response = await api.get('/analytics/dashboard-metrics');
        console.log('Dashboard data loaded:', response.data);
        setData(response.data);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading Dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center">
              <Activity className="h-8 w-8 mr-3" />
              Welcome back, {user?.name}!
            </h1>
            <p className="text-blue-100 mt-2">
              Manufacturing Operations Dashboard - Real-time insights and quality metrics
            </p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
            <BarChart3 className="h-8 w-8" />
          </div>
        </div>
      </div>

      {/* Debug Info */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Debug Information</h2>
        <div className="space-y-2">
          <div><strong>User:</strong> {user ? JSON.stringify(user, null, 2) : 'Not authenticated'}</div>
          <div><strong>API Data:</strong> {data ? JSON.stringify(data, null, 2) : 'No data loaded'}</div>
          <div><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</div>
        </div>
      </div>

      {/* Simple Stats */}
      {data?.success && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm text-gray-500">Suppliers</h3>
            <p className="text-2xl font-bold text-gray-900">
              {data.data?.metrics?.suppliers?.count || 'N/A'}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm text-gray-500">Orders</h3>
            <p className="text-2xl font-bold text-gray-900">
              {data.data?.metrics?.orders?.count || 'N/A'}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm text-gray-500">Quality Score</h3>
            <p className="text-2xl font-bold text-gray-900">
              {data.data?.metrics?.qualityScore?.score || 'N/A'}%
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm text-gray-500">Stock Items</h3>
            <p className="text-2xl font-bold text-gray-900">
              {data.data?.metrics?.stockItems?.count || 'N/A'}
            </p>
          </div>
        </div>
      )}

      {/* Test Connection Button */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Test API Connections</h2>
        <div className="space-y-2">
          <button
            onClick={async () => {
              try {
                const hrRes = await api.get('/analytics/hr-overview');
                console.log('HR Data:', hrRes.data);
                alert('HR API working! Check console for data.');
              } catch (error) {
                console.error('HR API Error:', error);
                alert('HR API Error: ' + error.message);
              }
            }}
            className="mr-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Test HR API
          </button>
          
          <button
            onClick={async () => {
              try {
                const trainingRes = await api.get('/analytics/training-overview');
                console.log('Training Data:', trainingRes.data);
                alert('Training API working! Check console for data.');
              } catch (error) {
                console.error('Training API Error:', error);
                alert('Training API Error: ' + error.message);
              }
            }}
            className="mr-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Test Training API
          </button>
          
          <button
            onClick={async () => {
              try {
                const qualityRes = await api.get('/analytics/quality-overview');
                console.log('Quality Data:', qualityRes.data);
                alert('Quality API working! Check console for data.');
              } catch (error) {
                console.error('Quality API Error:', error);
                alert('Quality API Error: ' + error.message);
              }
            }}
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Test Quality API
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimpleDashboard;