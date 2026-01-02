import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Facebook,
  Instagram,
  Twitter,
  MessageCircle,
  Check,
  RefreshCw,
  Edit3,
  Image,
  Loader2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Settings,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { toast } from '../hooks/use-toast';
import api from '../utils/api';
import { getImageUrl } from '../utils/helpers';

const PLATFORM_ICONS = {
  facebook: Facebook,
  instagram: Instagram,
  twitter: Twitter,
  whatsapp: MessageCircle
};

const PLATFORM_COLORS = {
  facebook: 'bg-blue-600 hover:bg-blue-700',
  instagram: 'bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500',
  twitter: 'bg-black hover:bg-gray-800',
  whatsapp: 'bg-green-500 hover:bg-green-600'
};

const SocialPublishModal = ({ property, isOpen, onClose }) => {
  const [step, setStep] = useState(1); // 1: Platform Selection, 2: Preview & Edit, 3: Publishing
  const [selectedPlatforms, setSelectedPlatforms] = useState(['facebook', 'instagram', 'twitter', 'whatsapp']);
  const [selectedImages, setSelectedImages] = useState([]);
  const [captions, setCaptions] = useState({});
  const [editingPlatform, setEditingPlatform] = useState(null);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishResults, setPublishResults] = useState(null);
  const [autoOverride, setAutoOverride] = useState(false);
  const [expandedPlatform, setExpandedPlatform] = useState('facebook');

  // Initialize selected images when property changes
  useEffect(() => {
    if (property?.images?.length > 0) {
      // Pre-select first 4 images
      setSelectedImages(property.images.slice(0, 4));
    }
  }, [property]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setCaptions({});
      setPublishResults(null);
      setEditingPlatform(null);
    }
  }, [isOpen]);

  const togglePlatform = (platform) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const toggleImage = (image) => {
    setSelectedImages(prev =>
      prev.includes(image)
        ? prev.filter(i => i !== image)
        : [...prev, image]
    );
  };

  const generateCaptions = async () => {
    if (selectedPlatforms.length === 0) {
      toast({
        title: 'No platforms selected',
        description: 'Please select at least one platform',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/social/generate-captions', {
        property_id: property._id,
        platforms: selectedPlatforms
      });

      const captionsData = {};
      Object.entries(response.data.captions).forEach(([platform, data]) => {
        captionsData[platform] = {
          text: data.caption,
          charCount: data.char_count,
          maxChars: data.max_chars,
          platformName: data.platform_name,
          shareLink: data.share_link || null
        };
      });

      setCaptions(captionsData);
      setStep(2);
      toast({
        title: 'Captions generated!',
        description: 'AI has created optimized captions for your selected platforms'
      });
    } catch (error) {
      console.error('Caption generation error:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to generate captions',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const updateCaption = (platform, text) => {
    setCaptions(prev => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        text,
        charCount: text.length
      }
    }));
  };

  const regenerateCaption = async (platform) => {
    setLoading(true);
    try {
      const response = await api.post('/social/generate-captions', {
        property_id: property._id,
        platforms: [platform]
      });

      const data = response.data.captions[platform];
      setCaptions(prev => ({
        ...prev,
        [platform]: {
          text: data.caption,
          charCount: data.char_count,
          maxChars: data.max_chars,
          platformName: data.platform_name,
          shareLink: data.share_link || null
        }
      }));

      toast({
        title: 'Caption regenerated!',
        description: `New ${PLATFORM_ICONS[platform] ? platform : 'platform'} caption created`
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to regenerate caption',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: 'Copied!',
        description: 'Caption copied to clipboard'
      });
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to copy',
        variant: 'destructive'
      });
    }
  };

  const handlePublish = async () => {
    if (selectedImages.length === 0) {
      toast({
        title: 'No images selected',
        description: 'Please select at least one image',
        variant: 'destructive'
      });
      return;
    }

    setPublishing(true);
    setStep(3);

    try {
      const captionsPayload = {};
      Object.entries(captions).forEach(([platform, data]) => {
        captionsPayload[platform] = data.text;
      });

      const response = await api.post('/social/publish', {
        property_id: property._id,
        platforms: selectedPlatforms,
        captions: captionsPayload,
        selected_images: selectedImages
      });

      setPublishResults(response.data.results);
      toast({
        title: 'Publishing complete!',
        description: 'Your property has been shared to selected platforms'
      });
    } catch (error) {
      toast({
        title: 'Publishing failed',
        description: error.response?.data?.detail || 'Failed to publish',
        variant: 'destructive'
      });
      setStep(2);
    } finally {
      setPublishing(false);
    }
  };

  const openWhatsAppShare = (shareLink) => {
    window.open(shareLink, '_blank');
  };

  if (!isOpen) return null;

  const PlatformIcon = ({ platform, className = "w-5 h-5" }) => {
    const Icon = PLATFORM_ICONS[platform];
    return Icon ? <Icon className={className} /> : null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
          <div className="flex items-center gap-3">
            <Share2 className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-bold">Social Publish</h2>
              <p className="text-sm text-indigo-100">Share your listing across platforms</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Platform & Image Selection */}
          {step === 1 && (
            <div className="space-y-6">
              {/* Property Preview */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <img
                      src={getImageUrl(property.images?.[0])}
                      alt={property.title}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{property.title}</h3>
                      <p className="text-sm text-gray-600">
                        {property.location?.area}, {property.location?.city}
                      </p>
                      <p className="text-lg font-bold text-indigo-600 mt-1">
                        AED {property.price?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Platform Selection */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-indigo-600" />
                  Select Platforms
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(PLATFORM_ICONS).map(([platform, Icon]) => (
                    <button
                      key={platform}
                      onClick={() => togglePlatform(platform)}
                      className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                        selectedPlatforms.includes(platform)
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className={`p-3 rounded-full text-white ${PLATFORM_COLORS[platform]}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-medium capitalize">{platform}</span>
                      {selectedPlatforms.includes(platform) && (
                        <Check className="w-4 h-4 text-indigo-600" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Image Selection */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Image className="w-5 h-5 text-indigo-600" />
                  Select Images ({selectedImages.length}/{property.images?.length || 0})
                </h3>
                <p className="text-sm text-gray-500 mb-3">
                  Pre-selected: First 4 images. Click to add or remove.
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {property.images?.map((image, idx) => (
                    <button
                      key={idx}
                      onClick={() => toggleImage(image)}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImages.includes(image)
                          ? 'border-indigo-500 ring-2 ring-indigo-200'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={getImageUrl(image)}
                        alt={`Property ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {selectedImages.includes(image) && (
                        <div className="absolute top-1 right-1 bg-indigo-500 text-white rounded-full p-0.5">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Override Setting */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Settings className="w-5 h-5 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-900">Enable Edit Mode</p>
                    <p className="text-sm text-gray-500">Edit AI captions before publishing</p>
                  </div>
                </div>
                <Switch
                  checked={autoOverride}
                  onCheckedChange={setAutoOverride}
                />
              </div>
            </div>
          )}

          {/* Step 2: Preview & Edit */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  AI-Generated Captions
                </h3>
                <Badge variant="outline" className="text-indigo-600">
                  {selectedPlatforms.length} platforms
                </Badge>
              </div>

              {selectedPlatforms.map((platform) => {
                const caption = captions[platform];
                if (!caption) return null;
                const Icon = PLATFORM_ICONS[platform];
                const isExpanded = expandedPlatform === platform;
                const isEditing = editingPlatform === platform;

                return (
                  <Card key={platform} className="overflow-hidden">
                    <button
                      onClick={() => setExpandedPlatform(isExpanded ? null : platform)}
                      className="w-full"
                    >
                      <CardHeader className="flex flex-row items-center justify-between py-3 px-4 bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full text-white ${PLATFORM_COLORS[platform]}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="font-medium capitalize">{platform}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            caption.charCount <= caption.maxChars
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {caption.charCount}/{caption.maxChars}
                          </span>
                        </div>
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </CardHeader>
                    </button>

                    {isExpanded && (
                      <CardContent className="p-4 space-y-3">
                        {isEditing || autoOverride ? (
                          <Textarea
                            value={caption.text}
                            onChange={(e) => updateCaption(platform, e.target.value)}
                            rows={6}
                            className="font-mono text-sm"
                          />
                        ) : (
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <p className="whitespace-pre-wrap text-sm text-gray-700">
                              {caption.text}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center gap-2 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => regenerateCaption(platform)}
                            disabled={loading}
                          >
                            <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                            Regenerate
                          </Button>
                          
                          {!autoOverride && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingPlatform(isEditing ? null : platform)}
                            >
                              <Edit3 className="w-4 h-4 mr-1" />
                              {isEditing ? 'Done' : 'Edit'}
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(caption.text)}
                          >
                            <Copy className="w-4 h-4 mr-1" />
                            Copy
                          </Button>

                          {platform === 'whatsapp' && caption.shareLink && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openWhatsAppShare(caption.shareLink)}
                              className="text-green-600 border-green-600 hover:bg-green-50"
                            >
                              <ExternalLink className="w-4 h-4 mr-1" />
                              Open WhatsApp
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    )}
                  </Card>
                );
              })}

              {/* Selected Images Preview */}
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Image className="w-4 h-4" />
                    Selected Images ({selectedImages.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {selectedImages.map((image, idx) => (
                      <img
                        key={idx}
                        src={getImageUrl(image)}
                        alt={`Selected ${idx + 1}`}
                        className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 3: Publishing Results */}
          {step === 3 && (
            <div className="space-y-4">
              {publishing ? (
                <div className="text-center py-12">
                  <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900">Publishing your listing...</h3>
                  <p className="text-gray-500">Please wait while we share to your selected platforms</p>
                </div>
              ) : publishResults && (
                <div className="space-y-4">
                  <div className="text-center py-6">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Check className="w-8 h-8 text-green-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Published Successfully!</h3>
                    <p className="text-gray-500">Your property has been shared</p>
                  </div>

                  <div className="space-y-3">
                    {Object.entries(publishResults).map(([platform, result]) => {
                      const Icon = PLATFORM_ICONS[platform];
                      return (
                        <div
                          key={platform}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full text-white ${PLATFORM_COLORS[platform]}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-medium capitalize">{platform}</p>
                              <p className="text-sm text-gray-500">{result.message}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {result.is_mocked && (
                              <Badge variant="outline" className="text-amber-600 border-amber-300">
                                Demo
                              </Badge>
                            )}
                            {result.status === 'success' ? (
                              <Check className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertCircle className="w-5 h-5 text-red-500" />
                            )}
                            {result.share_link && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openWhatsAppShare(result.share_link)}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-amber-800">Demo Mode Active</p>
                      <p className="text-sm text-amber-700">
                        Facebook, Instagram, and Twitter publishing is simulated. 
                        Connect your social accounts in Settings to enable live publishing.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50 flex items-center justify-between">
          {step === 1 && (
            <>
              <p className="text-sm text-gray-500">
                {selectedPlatforms.length} platforms, {selectedImages.length} images selected
              </p>
              <Button
                onClick={generateCaptions}
                disabled={loading || selectedPlatforms.length === 0}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2" /> Generate AI Captions</>
                )}
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                onClick={handlePublish}
                disabled={publishing}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Publish to {selectedPlatforms.length} Platforms
              </Button>
            </>
          )}

          {step === 3 && !publishing && (
            <>
              <div />
              <Button onClick={onClose} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                Done
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SocialPublishModal;
