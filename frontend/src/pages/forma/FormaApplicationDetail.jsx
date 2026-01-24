import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { 
  FileText, ArrowLeft, CheckCircle, Clock, AlertTriangle, 
  Upload, Copy, ExternalLink, Send, Download, Trash2,
  Building, User, DollarSign, Calendar, FileCheck, 
  MessageSquare, Edit, ChevronDown, ChevronUp
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import SignatureCanvas from 'react-signature-canvas';
import { 
  getApplication, updateApplication, uploadDocument, deleteDocument,
  generateNOC, signNOC, markSubmittedToDLD, markOwnerApproved,
  sendOwnerNotification, getDLDCopyData, copyToClipboard,
  getStatusColor, getStatusLabel, formatPrice
} from '../../utils/formaApi';
import { toast } from 'sonner';

export default function FormaApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const sigCanvas = useRef(null);
  
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [dldData, setDldData] = useState(null);
  
  // Modal states
  const [showSignModal, setShowSignModal] = useState(false);
  const [showDLDSubmitModal, setShowDLDSubmitModal] = useState(false);
  const [dldContractNumber, setDldContractNumber] = useState('');
  const [showFinancialModal, setShowFinancialModal] = useState(false);
  const [financialData, setFinancialData] = useState({
    asking_price: '',
    commission_percentage: '',
    is_exclusive: false,
    contract_start_date: '',
    contract_end_date: ''
  });

  useEffect(() => {
    loadApplication();
  }, [id]);

  const loadApplication = async () => {
    try {
      setLoading(true);
      const data = await getApplication(id);
      setApplication(data);
      
      // Pre-fill financial data if exists
      if (data.financial_details) {
        setFinancialData({
          asking_price: data.financial_details.asking_price || '',
          commission_percentage: data.financial_details.commission_percentage || '',
          is_exclusive: data.contract_details?.is_exclusive || false,
          contract_start_date: data.contract_details?.contract_start_date || '',
          contract_end_date: data.contract_details?.contract_end_date || ''
        });
      }
    } catch (error) {
      toast.error('Failed to load application');
      navigate('/forma/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyField = async (text, fieldName) => {
    const success = await copyToClipboard(text);
    if (success) {
      toast.success(`${fieldName} copied!`);
    } else {
      toast.error('Failed to copy');
    }
  };

  const handleLoadDLDData = async () => {
    try {
      const data = await getDLDCopyData(id);
      setDldData(data);
      toast.success('DLD data loaded');
    } catch (error) {
      toast.error('Failed to load DLD data');
    }
  };

  const handleDocumentUpload = async (e, docType) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      await uploadDocument(id, docType, file);
      toast.success('Document uploaded');
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to upload document');
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await deleteDocument(id, docId);
      toast.success('Document deleted');
      loadApplication();
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  const handleGenerateNOC = async () => {
    try {
      const result = await generateNOC(id);
      toast.success('NOC document generated');
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to generate NOC');
    }
  };

  const handleSignNOC = async () => {
    if (sigCanvas.current.isEmpty()) {
      toast.error('Please provide your signature');
      return;
    }

    try {
      const signatureData = sigCanvas.current.toDataURL();
      await signNOC(id, signatureData, 'broker');
      toast.success('NOC signed successfully');
      setShowSignModal(false);
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to sign NOC');
    }
  };

  const handleMarkSubmitted = async () => {
    if (!dldContractNumber.trim()) {
      toast.error('Please enter the DLD contract number');
      return;
    }

    try {
      await markSubmittedToDLD(id, dldContractNumber);
      toast.success('Application marked as submitted');
      setShowDLDSubmitModal(false);
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleMarkOwnerApproved = async () => {
    try {
      await markOwnerApproved(id);
      toast.success('Application marked as active');
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleSendOwnerNotification = async (type) => {
    try {
      await sendOwnerNotification(id, type);
      toast.success(`Notification sent via ${type}`);
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to send notification');
    }
  };

  const handleUpdateFinancials = async () => {
    try {
      await updateApplication(id, {
        financial_details: {
          asking_price: parseFloat(financialData.asking_price) || null,
          commission_percentage: parseFloat(financialData.commission_percentage) || null,
          currency: 'AED'
        },
        contract_details: {
          contract_start_date: financialData.contract_start_date,
          contract_end_date: financialData.contract_end_date,
          is_exclusive: financialData.is_exclusive
        }
      });
      toast.success('Financial details updated');
      setShowFinancialModal(false);
      loadApplication();
    } catch (error) {
      toast.error(error.message || 'Failed to update');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!application) {
    return null;
  }

  const stages = [
    { key: 'draft', label: 'Draft', icon: <Edit className="w-4 h-4" /> },
    { key: 'noc_pending', label: 'NOC', icon: <FileCheck className="w-4 h-4" /> },
    { key: 'ready_for_submission', label: 'Ready', icon: <CheckCircle className="w-4 h-4" /> },
    { key: 'submitted_to_dld', label: 'DLD', icon: <ExternalLink className="w-4 h-4" /> },
    { key: 'active', label: 'Active', icon: <CheckCircle className="w-4 h-4" /> },
  ];

  const currentStageIndex = stages.findIndex(s => s.key === application.status);

  const documentTypes = [
    { type: 'title_deed', label: 'Title Deed Copy' },
    { type: 'emirates_id', label: 'Owner Emirates ID' },
    { type: 'passport', label: 'Passport Copy' },
    { type: 'power_of_attorney', label: 'Power of Attorney' },
    { type: 'other', label: 'Other Documents' },
  ];

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/forma/dashboard" className="text-slate-400 hover:text-white">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="text-lg font-semibold text-white">
                  {application.property_details?.building_name || 'Form A Application'}
                </h1>
                <p className="text-slate-400 text-sm">ID: {application.id.slice(0, 8)}...</p>
              </div>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(application.status)}`}>
              {getStatusLabel(application.status)}
            </span>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-slate-800/50 border-b border-slate-700">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {stages.map((stage, index) => (
              <div key={stage.key} className="flex items-center flex-1">
                <div className={`flex flex-col items-center flex-1 ${
                  index <= currentStageIndex ? 'text-emerald-400' : 'text-slate-500'
                }`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                    index <= currentStageIndex 
                      ? 'border-emerald-400 bg-emerald-400/10' 
                      : 'border-slate-600 bg-slate-800'
                  }`}>
                    {stage.icon}
                  </div>
                  <span className="text-xs mt-2 hidden sm:block">{stage.label}</span>
                </div>
                {index < stages.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-2 ${
                    index < currentStageIndex ? 'bg-emerald-400' : 'bg-slate-700'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Property Details Card */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Building className="w-5 h-5 text-emerald-400" />
                Property Details
              </h2>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Title Deed</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white">{application.property_details?.title_deed_number}</span>
                    <button onClick={() => handleCopyField(application.property_details?.title_deed_number, 'Title Deed')}>
                      <Copy className="w-4 h-4 text-slate-500 hover:text-emerald-400" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Year</span>
                  <span className="text-white">{application.property_details?.title_deed_year}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Type</span>
                  <span className="text-white">{application.property_details?.property_type}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Building</span>
                  <span className="text-white">{application.property_details?.building_name || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Unit</span>
                  <span className="text-white">{application.property_details?.property_number || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Floor</span>
                  <span className="text-white">{application.property_details?.floor_number || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Size</span>
                  <span className="text-white">{application.property_details?.size_sqm ? `${application.property_details.size_sqm} sqm` : 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Freehold</span>
                  <span className="text-white">{application.property_details?.is_freehold ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>

            {/* Owner Details Card */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-400" />
                Owner Information
              </h2>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Full Name</span>
                  <span className="text-white">{application.owner_details?.full_name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Email</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white">{application.owner_details?.email}</span>
                    <button onClick={() => handleCopyField(application.owner_details?.email, 'Email')}>
                      <Copy className="w-4 h-4 text-slate-500 hover:text-emerald-400" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Phone</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white">{application.owner_details?.phone}</span>
                    <button onClick={() => handleCopyField(application.owner_details?.phone, 'Phone')}>
                      <Copy className="w-4 h-4 text-slate-500 hover:text-emerald-400" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Emirates ID</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white">{application.owner_details?.emirates_id || 'N/A'}</span>
                    {application.owner_details?.emirates_id && (
                      <button onClick={() => handleCopyField(application.owner_details?.emirates_id, 'Emirates ID')}>
                        <Copy className="w-4 h-4 text-slate-500 hover:text-emerald-400" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Financial & Contract Details */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                  Financial & Contract
                </h2>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowFinancialModal(true)}
                  className="border-slate-600 text-slate-300"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              </div>
              
              {application.financial_details ? (
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-700">
                    <span className="text-slate-400">Asking Price</span>
                    <span className="text-white">{formatPrice(application.financial_details.asking_price)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-700">
                    <span className="text-slate-400">Commission</span>
                    <span className="text-white">{application.financial_details.commission_percentage}%</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-700">
                    <span className="text-slate-400">Start Date</span>
                    <span className="text-white">{application.contract_details?.contract_start_date || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-700">
                    <span className="text-slate-400">End Date</span>
                    <span className="text-white">{application.contract_details?.contract_end_date || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-700">
                    <span className="text-slate-400">Exclusive</span>
                    <span className="text-white">{application.contract_details?.is_exclusive ? 'Yes' : 'No'}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <DollarSign className="w-10 h-10 mx-auto mb-3 opacity-50" />
                  <p>No financial details added yet</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setShowFinancialModal(true)}
                    className="mt-4 border-slate-600 text-slate-300"
                  >
                    Add Financial Details
                  </Button>
                </div>
              )}
            </div>

            {/* Documents Section */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-400" />
                Documents
              </h2>
              
              <div className="space-y-4">
                {documentTypes.map(docType => {
                  const uploadedDoc = application.documents?.find(d => d.document_type === docType.type);
                  
                  return (
                    <div key={docType.type} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className={`w-5 h-5 ${uploadedDoc ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <div>
                          <p className="text-white text-sm">{docType.label}</p>
                          {uploadedDoc && (
                            <p className="text-slate-500 text-xs">{uploadedDoc.filename}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {uploadedDoc ? (
                          <>
                            <Button variant="ghost" size="sm" className="text-slate-400" asChild>
                              <a href={`${process.env.REACT_APP_BACKEND_URL}${uploadedDoc.file_url}`} target="_blank" rel="noreferrer">
                                <Download className="w-4 h-4" />
                              </a>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-400"
                              onClick={() => handleDeleteDocument(uploadedDoc.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        ) : (
                          <label className="cursor-pointer">
                            <input 
                              type="file" 
                              className="hidden" 
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(e) => handleDocumentUpload(e, docType.type)}
                            />
                            <Button variant="outline" size="sm" className="border-slate-600 text-slate-300" asChild>
                              <span>
                                <Upload className="w-4 h-4 mr-2" />
                                Upload
                              </span>
                            </Button>
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar Actions */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                {/* Stage-specific actions */}
                {application.status === 'draft' && (
                  <Button 
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white"
                    onClick={handleGenerateNOC}
                  >
                    <FileCheck className="w-4 h-4 mr-2" />
                    Generate NOC Document
                  </Button>
                )}

                {application.status === 'noc_pending' && (
                  <>
                    <Button 
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white"
                      onClick={() => setShowSignModal(true)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Sign NOC (Broker)
                    </Button>
                    <Button 
                      variant="outline"
                      className="w-full border-slate-600 text-slate-300"
                      onClick={() => handleSendOwnerNotification('email')}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send to Owner (Email)
                    </Button>
                    <Button 
                      variant="outline"
                      className="w-full border-slate-600 text-slate-300"
                      onClick={() => handleSendOwnerNotification('whatsapp')}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Send to Owner (WhatsApp)
                    </Button>
                  </>
                )}

                {application.status === 'ready_for_submission' && (
                  <>
                    <Button 
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white"
                      onClick={() => {
                        handleLoadDLDData();
                        window.open(application.dld_portal_url, '_blank');
                      }}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open DLD Portal
                    </Button>
                    <Button 
                      variant="outline"
                      className="w-full border-slate-600 text-slate-300"
                      onClick={() => setShowDLDSubmitModal(true)}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      I've Submitted to DLD
                    </Button>
                  </>
                )}

                {application.status === 'submitted_to_dld' && (
                  <Button 
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white"
                    onClick={handleMarkOwnerApproved}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Owner Has Approved
                  </Button>
                )}

                {/* DLD Copy Data */}
                <Button 
                  variant="outline"
                  className="w-full border-slate-600 text-slate-300"
                  onClick={handleLoadDLDData}
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Load DLD Copy Data
                </Button>
              </div>
            </div>

            {/* DLD Copy Data Panel */}
            {dldData && (
              <div className="bg-slate-800 border border-emerald-500/30 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <Copy className="w-4 h-4 text-emerald-400" />
                  Copy to DLD Portal
                </h3>
                <div className="space-y-3 text-sm">
                  {Object.entries(dldData.property || {}).map(([key, value]) => (
                    value && (
                      <div key={key} className="flex items-center justify-between p-2 bg-slate-900/50 rounded">
                        <span className="text-slate-400 capitalize">{key.replace(/_/g, ' ')}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-white text-xs">{String(value).slice(0, 15)}...</span>
                          <button 
                            onClick={() => handleCopyField(String(value), key)}
                            className="text-emerald-400 hover:text-emerald-300"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}

            {/* Activity Log */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4">Activity Log</h3>
              <div className="space-y-4 max-h-64 overflow-y-auto">
                {(application.activity_log || []).slice().reverse().map((log, index) => (
                  <div key={index} className="flex gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-white">{log.description}</p>
                      <p className="text-slate-500 text-xs">
                        {new Date(log.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sign NOC Modal */}
      {showSignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Sign NOC Document</h3>
            <p className="text-slate-400 text-sm mb-4">
              Please sign below to confirm your authorization as broker.
            </p>
            <div className="bg-white rounded-lg mb-4">
              <SignatureCanvas
                ref={sigCanvas}
                canvasProps={{
                  className: 'w-full h-48 rounded-lg'
                }}
              />
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => sigCanvas.current?.clear()}
              >
                Clear
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => setShowSignModal(false)}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white"
                onClick={handleSignNOC}
              >
                Sign & Submit
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* DLD Submit Modal */}
      {showDLDSubmitModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Confirm DLD Submission</h3>
            <p className="text-slate-400 text-sm mb-4">
              Enter the contract number you received from DLD after submission.
            </p>
            <div className="mb-4">
              <Label className="text-slate-300">DLD Contract Number</Label>
              <Input
                value={dldContractNumber}
                onChange={(e) => setDldContractNumber(e.target.value)}
                placeholder="e.g., DLD-2025-XXXXX"
                className="mt-1 bg-slate-900/50 border-slate-600 text-white"
              />
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => setShowDLDSubmitModal(false)}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white"
                onClick={handleMarkSubmitted}
              >
                Confirm Submission
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Financial Details Modal */}
      {showFinancialModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Financial & Contract Details</h3>
            <div className="space-y-4">
              <div>
                <Label className="text-slate-300">Asking Price (AED)</Label>
                <Input
                  type="number"
                  value={financialData.asking_price}
                  onChange={(e) => setFinancialData({...financialData, asking_price: e.target.value})}
                  placeholder="e.g., 2500000"
                  className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Commission (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={financialData.commission_percentage}
                  onChange={(e) => setFinancialData({...financialData, commission_percentage: e.target.value})}
                  placeholder="e.g., 2"
                  className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-300">Start Date</Label>
                  <Input
                    type="date"
                    value={financialData.contract_start_date}
                    onChange={(e) => setFinancialData({...financialData, contract_start_date: e.target.value})}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label className="text-slate-300">End Date</Label>
                  <Input
                    type="date"
                    value={financialData.contract_end_date}
                    onChange={(e) => setFinancialData({...financialData, contract_end_date: e.target.value})}
                    className="mt-1 bg-slate-900/50 border-slate-600 text-white"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="is_exclusive"
                  checked={financialData.is_exclusive}
                  onChange={(e) => setFinancialData({...financialData, is_exclusive: e.target.checked})}
                  className="w-5 h-5 rounded border-slate-600 bg-slate-900/50 text-emerald-500"
                />
                <Label htmlFor="is_exclusive" className="text-slate-300">Exclusive Authorization</Label>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300"
                onClick={() => setShowFinancialModal(false)}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white"
                onClick={handleUpdateFinancials}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
