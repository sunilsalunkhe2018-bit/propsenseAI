import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  FileText,
  Calendar,
  DollarSign,
  User,
  Building2,
  CheckCircle,
  Clock,
  Download,
  Printer,
  PenTool,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';
import SignatureCanvas from './SignatureCanvas';

const LeaseViewer = ({ lease, isOpen, onClose, onUpdate }) => {
  const [fullLease, setFullLease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [signerType, setSignerType] = useState(null);
  const leaseContentRef = useRef(null);

  useEffect(() => {
    if (lease?.id) {
      fetchFullLease();
    }
  }, [lease?.id]);

  const fetchFullLease = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/property-management/leases/${lease.id}`);
      setFullLease(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load lease details',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSign = (type) => {
    setSignerType(type);
    setShowSignatureModal(true);
  };

  const handleSignatureComplete = async (signatureData) => {
    setSigning(true);
    try {
      await api.post(`/property-management/leases/${lease.id}/sign`, {
        lease_id: lease.id,
        signature_data: signatureData,
        signer_type: signerType
      });

      toast({
        title: 'Signature recorded!',
        description: `${signerType === 'landlord' ? 'Landlord' : 'Tenant'} signature has been saved.`
      });

      setShowSignatureModal(false);
      fetchFullLease();
      onUpdate?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to save signature',
        variant: 'destructive'
      });
    } finally {
      setSigning(false);
    }
  };

  const handlePrint = () => {
    // The lease_document is now HTML, so we can directly use it for printing
    const leaseHtml = data?.lease_document || '';
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(leaseHtml);
    printWindow.document.close();
    
    // Wait for images to load before printing
    printWindow.onload = function() {
      printWindow.print();
    };
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-700',
      pending_signature: 'bg-yellow-100 text-yellow-700',
      draft: 'bg-gray-100 text-gray-700',
      expired: 'bg-red-100 text-red-700',
      terminated: 'bg-red-100 text-red-700'
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  if (!isOpen) return null;

  const data = fullLease || lease;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-green-500 to-teal-500 text-white">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-bold">Lease Agreement</h2>
              <p className="text-sm text-green-100">
                {data?.tenant?.first_name || data?.tenant?.name || 'Tenant'} - {data?.property?.title || 'Property'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge className={getStatusBadge(data?.status)}>
              {data?.status?.replace('_', ' ')}
            </Badge>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <Tabs defaultValue="document" className="h-full">
              <div className="border-b px-6 pt-4">
                <TabsList>
                  <TabsTrigger value="document">Document</TabsTrigger>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="signatures">Signatures</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="document" className="p-6">
                <div className="flex items-center justify-end gap-2 mb-4">
                  <Button variant="outline" size="sm" onClick={handlePrint}>
                    <Printer className="w-4 h-4 mr-2" />
                    Print / Download
                  </Button>
                </div>
                <div
                  ref={leaseContentRef}
                  className="bg-white border rounded-lg shadow-sm"
                  style={{ maxHeight: '600px', overflow: 'auto' }}
                >
                  {data?.lease_document ? (
                    <iframe 
                      srcDoc={data.lease_document}
                      title="Lease Document"
                      className="w-full border-0"
                      style={{ minHeight: '600px' }}
                    />
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      No lease document generated yet.
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="details" className="p-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Property Info */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-green-600" />
                      Property
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">Title:</span> {data?.property?.title || 'N/A'}</p>
                      <p><span className="text-gray-500">Address:</span> {data?.property?.location?.address}, {data?.property?.location?.area}</p>
                      <p><span className="text-gray-500">Type:</span> {data?.property?.property_type || 'N/A'}</p>
                      <p><span className="text-gray-500">Bedrooms:</span> {data?.property?.bedrooms || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Tenant Info */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4 text-green-600" />
                      Tenant
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">Name:</span> {data?.tenant?.first_name} {data?.tenant?.last_name}</p>
                      <p><span className="text-gray-500">Email:</span> {data?.tenant?.email || 'N/A'}</p>
                      <p><span className="text-gray-500">Phone:</span> {data?.tenant?.phone || 'N/A'}</p>
                      <p><span className="text-gray-500">Emirates ID:</span> {data?.tenant?.emirates_id || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Lease Terms */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-green-600" />
                      Lease Duration
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">Start Date:</span> {formatDate(data?.start_date)}</p>
                      <p><span className="text-gray-500">End Date:</span> {formatDate(data?.end_date)}</p>
                      <p><span className="text-gray-500">Payment Day:</span> {data?.payment_day}th of each month</p>
                    </div>
                  </div>

                  {/* Financial Terms */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      Financial Terms
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">Monthly Rent:</span> AED {(data?.monthly_rent || 0).toLocaleString()}</p>
                      <p><span className="text-gray-500">Security Deposit:</span> AED {(data?.security_deposit || 0).toLocaleString()}</p>
                      <p><span className="text-gray-500">Annual Total:</span> AED {((data?.monthly_rent || 0) * 12).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Additional Terms */}
                  <div className="p-4 bg-gray-50 rounded-lg md:col-span-2">
                    <h3 className="font-semibold text-gray-900 mb-3">Additional Terms</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        {data?.furnished ? <CheckCircle className="w-4 h-4 text-green-600" /> : <X className="w-4 h-4 text-gray-400" />}
                        <span>Furnished</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {data?.parking_included ? <CheckCircle className="w-4 h-4 text-green-600" /> : <X className="w-4 h-4 text-gray-400" />}
                        <span>Parking</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {data?.pets_allowed ? <CheckCircle className="w-4 h-4 text-green-600" /> : <X className="w-4 h-4 text-gray-400" />}
                        <span>Pets Allowed</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Utilities:</span> {data?.utilities_included?.length > 0 ? data.utilities_included.join(', ') : 'Tenant responsibility'}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="signatures" className="p-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Landlord Signature */}
                  <div className="p-6 border rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <PenTool className="w-4 h-4 text-green-600" />
                      Landlord Signature
                    </h3>
                    {data?.landlord_signature ? (
                      <div className="space-y-3">
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <img
                            src={data.landlord_signature}
                            alt="Landlord Signature"
                            className="max-h-24 mx-auto"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-green-600 text-sm">
                          <CheckCircle className="w-4 h-4" />
                          Signed on {formatDate(data.landlord_signed_at)}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="bg-yellow-50 p-4 rounded-lg text-center">
                          <Clock className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                          <p className="text-sm text-yellow-700">Awaiting signature</p>
                        </div>
                        <Button
                          onClick={() => handleSign('landlord')}
                          className="w-full bg-green-600 hover:bg-green-700 text-white"
                        >
                          <PenTool className="w-4 h-4 mr-2" />
                          Sign as Landlord
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Tenant Signature */}
                  <div className="p-6 border rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <PenTool className="w-4 h-4 text-green-600" />
                      Tenant Signature
                    </h3>
                    {data?.tenant_signature ? (
                      <div className="space-y-3">
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <img
                            src={data.tenant_signature}
                            alt="Tenant Signature"
                            className="max-h-24 mx-auto"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-green-600 text-sm">
                          <CheckCircle className="w-4 h-4" />
                          Signed on {formatDate(data.tenant_signed_at)}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="bg-yellow-50 p-4 rounded-lg text-center">
                          <Clock className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                          <p className="text-sm text-yellow-700">Awaiting signature</p>
                        </div>
                        <Button
                          onClick={() => handleSign('tenant')}
                          variant="outline"
                          className="w-full"
                        >
                          <PenTool className="w-4 h-4 mr-2" />
                          Sign as Tenant
                        </Button>
                        <p className="text-xs text-gray-500 text-center">
                          Sign on behalf of tenant (in-person signing)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Message */}
                {data?.status === 'active' && (
                  <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                    <div>
                      <p className="font-semibold text-green-800">Lease Active</p>
                      <p className="text-sm text-green-600">Both parties have signed. This lease is now legally binding.</p>
                    </div>
                  </div>
                )}

                {(data?.status === 'draft' || data?.status === 'pending_signature') && (
                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-3">
                    <AlertCircle className="w-6 h-6 text-yellow-600" />
                    <div>
                      <p className="font-semibold text-yellow-800">Signatures Required</p>
                      <p className="text-sm text-yellow-600">
                        {!data?.landlord_signature && !data?.tenant_signature
                          ? 'Both landlord and tenant signatures are required.'
                          : !data?.landlord_signature
                          ? 'Landlord signature is required.'
                          : 'Tenant signature is required.'}
                      </p>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50 flex items-center justify-end">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>

      {/* Signature Modal */}
      {showSignatureModal && (
        <SignatureCanvas
          isOpen={showSignatureModal}
          onClose={() => setShowSignatureModal(false)}
          onSave={handleSignatureComplete}
          signerType={signerType}
          loading={signing}
        />
      )}
    </div>
  );
};

export default LeaseViewer;
