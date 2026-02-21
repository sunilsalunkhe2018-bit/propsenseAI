import React, { useState, useEffect } from 'react';
import {
  X,
  Zap,
  Phone,
  Mail,
  MessageSquare,
  Calendar,
  DollarSign,
  MapPin,
  Home,
  Clock,
  CheckCircle,
  AlertTriangle,
  Send,
  Plus,
  Loader2,
  ChevronRight,
  Target,
  TrendingUp,
  UserPlus
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';
import LeadScoreCard from './LeadScoreCard';

const LeadDetailModal = ({ isOpen, onClose, lead, onScore, onUpdate }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [leadData, setLeadData] = useState(null);
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);
  const [addingComm, setAddingComm] = useState(false);
  const [newComm, setNewComm] = useState({ type: 'message', content: '', direction: 'outbound' });

  useEffect(() => {
    if (lead?.id) {
      fetchLeadDetails();
    }
  }, [lead]);

  const fetchLeadDetails = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/leads/${lead.id}`);
      setLeadData(response.data.lead);
      setScore(response.data.score);
    } catch (error) {
      console.error('Error fetching lead details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScore = async () => {
    setScoring(true);
    try {
      const response = await api.post(`/leads/${lead.id}/score`);
      if (response.data.success) {
        setScore(response.data.score);
        toast({
          title: 'Lead Scored!',
          description: `Score: ${response.data.score.total_score}/100`
        });
        onUpdate();
      }
    } catch (error) {
      console.error('Error scoring lead:', error);
      toast({
        title: 'Error',
        description: 'Failed to score lead',
        variant: 'destructive'
      });
    } finally {
      setScoring(false);
    }
  };

  const handleAddCommunication = async (e) => {
    e.preventDefault();
    if (!newComm.content) return;

    setAddingComm(true);
    try {
      await api.post(`/leads/${lead.id}/communications`, newComm);
      toast({ title: 'Communication added' });
      setNewComm({ type: 'message', content: '', direction: 'outbound' });
      fetchLeadDetails();
      onUpdate();
    } catch (error) {
      console.error('Error adding communication:', error);
      toast({
        title: 'Error',
        description: 'Failed to add communication',
        variant: 'destructive'
      });
    } finally {
      setAddingComm(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await api.put(`/leads/${lead.id}`, { status: newStatus });
      toast({ title: 'Status updated' });
      fetchLeadDetails();
      onUpdate();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleConvertToTenant = async () => {
    try {
      const response = await api.post(`/leads/${lead.id}/convert-to-tenant?agent_id=${leadData?.agent_id}`);
      if (response.data.success) {
        toast({ 
          title: 'Lead Converted!', 
          description: 'Lead has been converted to tenant. Complete verification to proceed.' 
        });
        onUpdate();
        onClose();
      }
    } catch (error) {
      console.error('Error converting lead:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to convert lead to tenant',
        variant: 'destructive'
      });
    }
  };

  const getPriorityIcon = (priority) => {
    if (priority === 1) return <AlertTriangle className="w-4 h-4 text-red-500" />;
    if (priority === 2) return <Clock className="w-4 h-4 text-orange-500" />;
    return <CheckCircle className="w-4 h-4 text-blue-500" />;
  };

  const getTimingBadge = (timing) => {
    const config = {
      immediate: { label: 'Immediate', className: 'bg-red-100 text-red-700' },
      within_24h: { label: 'Within 24h', className: 'bg-orange-100 text-orange-700' },
      within_week: { label: 'This Week', className: 'bg-blue-100 text-blue-700' }
    };
    const c = config[timing] || config.within_week;
    return <Badge className={c.className}>{c.label}</Badge>;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden m-4">
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-500 to-purple-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center text-white text-xl font-bold">
                {leadData?.buyer?.name?.charAt(0)?.toUpperCase() || 'L'}
              </div>
              <div className="text-white">
                <h2 className="text-xl font-semibold">{leadData?.buyer?.name || 'Loading...'}</h2>
                <p className="text-white/80 text-sm">{leadData?.buyer?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={handleScore}
                disabled={scoring}
                className="bg-white/20 hover:bg-white/30 text-white border-0"
              >
                {scoring ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Zap className="w-4 h-4 mr-2" />
                )}
                {score ? 'Re-Score' : 'Score Lead'}
              </Button>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
          </div>
        ) : (
          <div className="overflow-y-auto max-h-[calc(90vh-100px)]">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="border-b px-6">
                <TabsList className="h-12">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="score">AI Score & Insights</TabsTrigger>
                  <TabsTrigger value="communications">Communications</TabsTrigger>
                  <TabsTrigger value="next-steps">Next Steps</TabsTrigger>
                </TabsList>
              </div>

              {/* Overview Tab */}
              <TabsContent value="overview" className="p-6">
                <div className="grid grid-cols-2 gap-6">
                  {/* Buyer Profile */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Buyer Profile</h3>
                    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                      <InfoRow icon={<Mail />} label="Email" value={leadData?.buyer?.email} />
                      <InfoRow icon={<Phone />} label="Phone" value={leadData?.buyer?.phone || 'Not provided'} />
                      <InfoRow 
                        icon={<DollarSign />} 
                        label="Budget" 
                        value={leadData?.buyer?.budget_max ? 
                          `AED ${leadData.buyer.budget_min?.toLocaleString() || 0} - ${leadData.buyer.budget_max?.toLocaleString()}` :
                          'Not specified'
                        } 
                      />
                      <InfoRow 
                        icon={<Calendar />} 
                        label="Timeline" 
                        value={leadData?.buyer?.investment_timeline || 'Not specified'} 
                      />
                      <InfoRow 
                        icon={<CheckCircle />} 
                        label="Pre-Approved" 
                        value={leadData?.buyer?.pre_approved ? 'Yes' : 'No'} 
                      />
                    </div>
                  </div>

                  {/* Lead Status */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Lead Status</h3>
                    <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                      <div>
                        <label className="text-sm text-gray-500 block mb-2">Current Status</label>
                        <Select value={leadData?.status} onValueChange={handleStatusChange}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="new">New</SelectItem>
                            <SelectItem value="contacted">Contacted</SelectItem>
                            <SelectItem value="qualified">Qualified</SelectItem>
                            <SelectItem value="negotiating">Negotiating</SelectItem>
                            <SelectItem value="won">Won</SelectItem>
                            <SelectItem value="lost">Lost</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Convert to Tenant Button - Show for rental property leads */}
                      {leadData?.status === 'qualified' || leadData?.status === 'negotiating' ? (
                        <div className="pt-2">
                          <Button 
                            onClick={handleConvertToTenant}
                            className="w-full bg-green-600 hover:bg-green-700 text-white"
                            data-testid="convert-to-tenant-btn"
                          >
                            <UserPlus className="w-4 h-4 mr-2" />
                            Convert to Tenant
                          </Button>
                          <p className="text-xs text-gray-500 mt-1 text-center">
                            Create tenant record for lease preparation
                          </p>
                        </div>
                      ) : null}
                      
                      <InfoRow 
                        icon={<Target />} 
                        label="Source" 
                        value={leadData?.source?.replace('_', ' ').toUpperCase()} 
                      />
                      <InfoRow 
                        icon={<Calendar />} 
                        label="Created" 
                        value={new Date(leadData?.created_at).toLocaleDateString()} 
                      />
                      <InfoRow 
                        icon={<MessageSquare />} 
                        label="Communications" 
                        value={`${leadData?.communications?.length || 0} interactions`} 
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Score Tab */}
              <TabsContent value="score" className="p-6">
                {score ? (
                  <LeadScoreCard score={score} />
                ) : (
                  <div className="text-center py-12">
                    <Zap className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Score Yet</h3>
                    <p className="text-gray-500 mb-4">Score this lead to get AI-powered insights</p>
                    <Button onClick={handleScore} disabled={scoring} className="bg-brand-500 hover:bg-brand-600">
                      {scoring ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                      Score Lead Now
                    </Button>
                  </div>
                )}
              </TabsContent>

              {/* Communications Tab */}
              <TabsContent value="communications" className="p-6">
                {/* Add Communication Form */}
                <form onSubmit={handleAddCommunication} className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Add Communication</h4>
                  <div className="flex gap-3">
                    <Select value={newComm.type} onValueChange={(val) => setNewComm({...newComm, type: val})}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="message">Message</SelectItem>
                        <SelectItem value="call">Call</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="meeting">Meeting</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={newComm.direction} onValueChange={(val) => setNewComm({...newComm, direction: val})}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="outbound">Outbound</SelectItem>
                        <SelectItem value="inbound">Inbound</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={newComm.content}
                      onChange={(e) => setNewComm({...newComm, content: e.target.value})}
                      placeholder="Communication details..."
                      className="flex-1"
                    />
                    <Button type="submit" disabled={addingComm || !newComm.content}>
                      {addingComm ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </Button>
                  </div>
                </form>

                {/* Communications List */}
                <div className="space-y-3">
                  {leadData?.communications?.length > 0 ? (
                    leadData.communications.map((comm, idx) => (
                      <div key={idx} className={`p-4 rounded-lg border ${
                        comm.direction === 'inbound' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="capitalize">{comm.type}</Badge>
                            <Badge className={comm.direction === 'inbound' ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-700'}>
                              {comm.direction}
                            </Badge>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(comm.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-gray-700">{comm.content}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No communications yet. Add your first interaction above.
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Next Steps Tab */}
              <TabsContent value="next-steps" className="p-6">
                {score?.next_steps?.length > 0 ? (
                  <div className="space-y-4">
                    {score.next_steps.map((step, idx) => (
                      <div key={idx} className="p-4 bg-white border rounded-lg hover:shadow-md transition-shadow">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">{getPriorityIcon(step.priority)}</div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-gray-900">{step.action}</h4>
                              {getTimingBadge(step.timing)}
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{step.reasoning}</p>
                            {step.script_suggestion && (
                              <div className="bg-brand-50 rounded-lg p-3 border border-brand-100">
                                <p className="text-xs font-medium text-brand-700 mb-1">Suggested Script:</p>
                                <p className="text-sm text-brand-600 italic">"{step.script_suggestion}"</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <TrendingUp className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Recommendations Yet</h3>
                    <p className="text-gray-500 mb-4">Score this lead to get AI-powered next steps</p>
                    <Button onClick={handleScore} disabled={scoring} className="bg-brand-500 hover:bg-brand-600">
                      {scoring ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                      Generate Next Steps
                    </Button>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
};

const InfoRow = ({ icon, label, value }) => (
  <div className="flex items-center gap-3">
    <span className="text-gray-400">{React.cloneElement(icon, { className: 'w-4 h-4' })}</span>
    <span className="text-sm text-gray-500 w-24">{label}</span>
    <span className="text-sm font-medium text-gray-900">{value}</span>
  </div>
);

export default LeadDetailModal;
