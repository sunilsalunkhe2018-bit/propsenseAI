import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Building2, Clock, CheckCircle, XCircle, 
  TrendingUp, Shield, Loader2, Eye, UserCog, Trash2
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { useAuth } from '../context/AuthContext';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [pendingProperties, setPendingProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    if (!user || !isAdmin()) {
      navigate('/login', { state: { error: 'Admin access required' } });
      return;
    }
    fetchData();
  }, [user, isAdmin, navigate]);

  const fetchData = async () => {
    try {
      // Fetch dashboard stats
      const statsRes = await fetch(`${API_URL}/api/admin/dashboard`, {
        credentials: 'include',
      });
      if (statsRes.ok) {
        setStats(await statsRes.json());
      }

      // Fetch pending properties
      const pendingRes = await fetch(`${API_URL}/api/admin/properties/pending`, {
        credentials: 'include',
      });
      if (pendingRes.ok) {
        const data = await pendingRes.json();
        setPendingProperties(data.properties || []);
      }

      // Fetch users
      const usersRes = await fetch(`${API_URL}/api/admin/users`, {
        credentials: 'include',
      });
      if (usersRes.ok) {
        const data = await usersRes.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const approveProperty = async (propertyId) => {
    setActionLoading(propertyId);
    try {
      const res = await fetch(`${API_URL}/api/admin/properties/${propertyId}/approve`, {
        method: 'PUT',
        credentials: 'include',
      });
      if (res.ok) {
        setPendingProperties(prev => prev.filter(p => p._id !== propertyId));
        fetchData();
      }
    } catch (error) {
      console.error('Failed to approve property:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const rejectProperty = async (propertyId) => {
    setActionLoading(propertyId);
    try {
      const res = await fetch(`${API_URL}/api/admin/properties/${propertyId}/reject?reason=Does not meet guidelines`, {
        method: 'PUT',
        credentials: 'include',
      });
      if (res.ok) {
        setPendingProperties(prev => prev.filter(p => p._id !== propertyId));
        fetchData();
      }
    } catch (error) {
      console.error('Failed to reject property:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const updateUserRole = async (userId, newRole) => {
    setActionLoading(userId);
    try {
      const res = await fetch(`${API_URL}/api/admin/users/${userId}/role?role=${newRole}`, {
        method: 'PUT',
        credentials: 'include',
      });
      if (res.ok) {
        setUsers(prev => prev.map(u => 
          u.user_id === userId ? { ...u, role: newRole } : u
        ));
      }
    } catch (error) {
      console.error('Failed to update user role:', error);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Shield className="w-8 h-8 text-indigo-600" />
            Admin Dashboard
          </h1>
          <p className="text-gray-600 mt-1">Manage users, properties, and platform settings</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Users</p>
                  <p className="text-3xl font-bold text-gray-900">{stats?.stats?.total_users || 0}</p>
                </div>
                <Users className="w-12 h-12 text-indigo-200" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Properties</p>
                  <p className="text-3xl font-bold text-gray-900">{stats?.stats?.total_properties || 0}</p>
                </div>
                <Building2 className="w-12 h-12 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-amber-700">Pending Approval</p>
                  <p className="text-3xl font-bold text-amber-700">{stats?.stats?.pending_approvals || 0}</p>
                </div>
                <Clock className="w-12 h-12 text-amber-300" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Approved</p>
                  <p className="text-3xl font-bold text-gray-900">{stats?.stats?.approved_properties || 0}</p>
                </div>
                <CheckCircle className="w-12 h-12 text-green-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b">
          {['overview', 'pending', 'users'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 font-medium capitalize transition-colors ${
                activeTab === tab
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'pending' ? 'Pending Approvals' : tab}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Users by Role</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(stats?.users_by_role || {}).map(([role, count]) => (
                    <div key={role} className="flex items-center justify-between">
                      <span className="capitalize text-gray-700">{role}s</span>
                      <span className="font-semibold text-gray-900">{count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Properties</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats?.recent_properties?.slice(0, 5).map((prop, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="truncate text-gray-700">{prop.title}</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        prop.status === 'approved' ? 'bg-green-100 text-green-700' :
                        prop.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {prop.status || 'active'}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Pending Approvals Tab */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            {pendingProperties.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                  <p className="text-gray-600">No pending properties to review</p>
                </CardContent>
              </Card>
            ) : (
              pendingProperties.map((property) => (
                <Card key={property._id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-900">{property.title}</h3>
                        <p className="text-sm text-gray-500">
                          {property.location?.area}, {property.location?.city} • 
                          AED {property.price?.toLocaleString()} • 
                          {property.bedrooms} BR
                        </p>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">{property.description}</p>
                        <p className="text-xs text-gray-400 mt-2">
                          Listed by: {property.listed_by_role} • {property.agent?.name}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(`/property/${property._id}`, '_blank')}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => approveProperty(property._id)}
                          disabled={actionLoading === property._id}
                        >
                          {actionLoading === property._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => rejectProperty(property._id)}
                          disabled={actionLoading === property._id}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <Card>
            <CardContent className="p-0">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {users.map((u) => (
                    <tr key={u.user_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {u.picture ? (
                            <img src={u.picture} alt="" className="w-8 h-8 rounded-full" />
                          ) : (
                            <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                              <span className="text-indigo-600 font-medium">{u.name?.[0]}</span>
                            </div>
                          )}
                          <span className="font-medium text-gray-900">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{u.email}</td>
                      <td className="px-6 py-4">
                        <select
                          value={u.role}
                          onChange={(e) => updateUserRole(u.user_id, e.target.value)}
                          disabled={u.user_id === user?.user_id}
                          className="text-sm border rounded px-2 py-1"
                        >
                          <option value="buyer">Buyer</option>
                          <option value="seller">Seller</option>
                          <option value="agent">Agent</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs ${
                          u.is_active !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {u.is_active !== false ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {u.user_id !== user?.user_id && (
                          <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
