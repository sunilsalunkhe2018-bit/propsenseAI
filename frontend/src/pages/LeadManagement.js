import React, { useState, useEffect } from 'react';
import {
  Users,
  TrendingUp,
  Target,
  Flame,
  ThermometerSun,
  Snowflake,
  Plus,
  Search,
  Filter,
  RefreshCw,
  MoreVertical,
  Phone,
  Mail,
  MessageSquare,
  Calendar,
  ChevronRight,
  Zap,
  BarChart3,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { useAuth } from '../context/AuthContext';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';
import LeadScoreCard from '../components/LeadScoreCard';
import AddLeadModal from '../components/AddLeadModal';
import LeadDetailModal from '../components/LeadDetailModal';

const LeadManagement = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scoringLead, setScoringLead] = useState(null);

  // Get user ID (could be user_id or id depending on auth method)
  const userId = user?.user_id || user?.id;

  useEffect(() => {
    if (userId) {
      fetchLeads();
      fetchStats();
    } else if (user !== undefined) {
      // User is loaded but no ID - stop loading
      setLoading(false);
    }
  }, [userId, user]);

  const fetchLeads = async () => {
    if (!userId) return;
    try {
      const response = await api.get(`/leads?agent_id=${userId}`);
      setLeads(response.data.leads || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
      toast({
        title: 'Error',
        description: 'Failed to load leads',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!userId) return;
    try {
      const response = await api.get(`/leads/dashboard/stats?agent_id=${userId}`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleScoreLead = async (leadId) => {
    setScoringLead(leadId);
    try {
      const response = await api.post(`/leads/${leadId}/score`);
      if (response.data.success) {
        toast({
          title: 'Lead Scored',
          description: `Score: ${response.data.score.total_score}/100 (${response.data.score.score_label.toUpperCase()})`
        });
        // Refresh lead data
        fetchLeads();
        fetchStats();
      }
    } catch (error) {
      console.error('Error scoring lead:', error);
      toast({
        title: 'Error',
        description: 'Failed to score lead',
        variant: 'destructive'
      });
    } finally {
      setScoringLead(null);
    }
  };

  const handleViewLead = (lead) => {
    setSelectedLead(lead);
    setShowDetailModal(true);
  };

  const handleLeadAdded = () => {
    setShowAddModal(false);
    fetchLeads();
    fetchStats();
  };

  const getScoreColor = (label) => {
    switch (label) {
      case 'hot': return 'text-red-500';
      case 'warm': return 'text-orange-500';
      case 'cold': return 'text-blue-500';
      default: return 'text-gray-500';
    }
  };

  const getScoreBg = (label) => {
    switch (label) {
      case 'hot': return 'bg-red-100';
      case 'warm': return 'bg-orange-100';
      case 'cold': return 'bg-blue-100';
      default: return 'bg-gray-100';
    }
  };

  const getScoreIcon = (label) => {
    switch (label) {
      case 'hot': return <Flame className="w-4 h-4" />;
      case 'warm': return <ThermometerSun className="w-4 h-4" />;
      case 'cold': return <Snowflake className="w-4 h-4" />;
      default: return <Target className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      new: { label: 'New', variant: 'default', className: 'bg-blue-100 text-blue-700' },
      contacted: { label: 'Contacted', variant: 'outline', className: 'bg-yellow-100 text-yellow-700' },
      qualified: { label: 'Qualified', variant: 'default', className: 'bg-green-100 text-green-700' },
      negotiating: { label: 'Negotiating', variant: 'default', className: 'bg-purple-100 text-purple-700' },
      won: { label: 'Won', variant: 'default', className: 'bg-emerald-100 text-emerald-700' },
      lost: { label: 'Lost', variant: 'destructive', className: 'bg-red-100 text-red-700' }
    };
    const config = statusConfig[status] || statusConfig.new;
    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const filteredLeads = leads.filter(lead => {
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesSearch = !searchQuery || 
      lead.buyer?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.buyer?.email?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Zap className="w-6 h-6 text-indigo-600" />
                AI Lead Scoring
              </h1>
              <p className="text-gray-600 mt-1">Prioritize and convert leads with AI-powered insights</p>
            </div>
            <Button onClick={() => setShowAddModal(true)} className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Lead
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Leads</p>
                  <p className="text-2xl font-bold text-gray-900">{stats?.total_leads || 0}</p>
                </div>
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <Users className="w-6 h-6 text-indigo-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Hot Leads</p>
                  <p className="text-2xl font-bold text-red-600">{stats?.by_score?.hot || 0}</p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <Flame className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Warm Leads</p>
                  <p className="text-2xl font-bold text-orange-600">{stats?.by_score?.warm || 0}</p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                  <ThermometerSun className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Conversion Rate</p>
                  <p className="text-2xl font-bold text-green-600">{stats?.conversion_rate || 0}%</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search leads by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                  <SelectItem value="negotiating">Negotiating</SelectItem>
                  <SelectItem value="won">Won</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => { fetchLeads(); fetchStats(); }}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Leads List */}
        <div className="space-y-4">
          {filteredLeads.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Target className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No leads found</h3>
                <p className="text-gray-500 mb-4">Start adding leads to track and score them</p>
                <Button onClick={() => setShowAddModal(true)} className="bg-indigo-600 hover:bg-indigo-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Lead
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredLeads.map((lead) => (
              <Card key={lead.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => handleViewLead(lead)}>
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                        {lead.buyer?.name?.charAt(0)?.toUpperCase() || 'L'}
                      </div>
                      
                      {/* Lead Info */}
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900">{lead.buyer?.name || 'Unknown'}</h3>
                          {getStatusBadge(lead.status)}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {lead.buyer?.email}
                          </span>
                          {lead.buyer?.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {lead.buyer.phone}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {lead.communications?.length || 0} messages
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Score & Actions */}
                    <div className="flex items-center gap-4">
                      {lead.score ? (
                        <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${getScoreBg(lead.score.score_label)}`}>
                          {getScoreIcon(lead.score.score_label)}
                          <span className={`font-bold ${getScoreColor(lead.score.score_label)}`}>
                            {lead.score.total_score}
                          </span>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => { e.stopPropagation(); handleScoreLead(lead.id); }}
                          disabled={scoringLead === lead.id}
                        >
                          {scoringLead === lead.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Zap className="w-4 h-4 mr-1" />
                              Score
                            </>
                          )}
                        </Button>
                      )}
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddLeadModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleLeadAdded}
          agentId={userId}
        />
      )}

      {showDetailModal && selectedLead && (
        <LeadDetailModal
          isOpen={showDetailModal}
          onClose={() => { setShowDetailModal(false); setSelectedLead(null); }}
          lead={selectedLead}
          onScore={handleScoreLead}
          onUpdate={() => { fetchLeads(); fetchStats(); }}
        />
      )}
    </div>
  );
};

export default LeadManagement;
