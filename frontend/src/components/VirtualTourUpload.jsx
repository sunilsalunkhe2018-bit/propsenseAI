import React, { useState } from 'react';
import { Upload, X, Eye, Sparkles, Image as ImageIcon, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { toast } from '../hooks/use-toast';
import { vrService } from '../services/vrService';
import VirtualTourViewer from '../components/VirtualTourViewer';

const VirtualTourUpload = ({ onTourCreated }) => {
  const [images, setImages] = useState([]);
  const [converting, setConverting] = useState(false);
  const [previewTour, setPreviewTour] = useState(null);
  const [showViewer, setShowViewer] = useState(false);

  const handleImageUpload = (files) => {
    const newImages = Array.from(files).map(file => ({
      file,
      preview: URL.createObjectURL(file),
      id: Math.random().toString(36).substr(2, 9),
      title: file.name.replace(/\.[^/.]+$/, '')
    }));
    setImages([...images, ...newImages]);
  };

  const removeImage = (id) => {
    setImages(images.filter(img => img.id !== id));
  };

  const updateTitle = (id, title) => {
    setImages(images.map(img => img.id === id ? { ...img, title } : img));
  };

  const handleConvert = async () => {
    if (images.length === 0) {
      toast({
        title: 'No images',
        description: 'Please upload at least one image',
        variant: 'destructive'
      });
      return;
    }

    setConverting(true);
    try {
      // Convert images to VR tour
      const imageUrls = images.map(img => img.preview);
      const titles = images.map(img => img.title);
      
      const result = await vrService.convertToVR(imageUrls, { titles });
      
      setPreviewTour(result.panoramas);
      
      toast({
        title: 'Virtual Tour Created!',
        description: `Successfully created tour with ${result.panoramas.length} scenes`,
      });
      
      // Callback to parent with tour data
      if (onTourCreated) {
        onTourCreated(result);
      }
    } catch (error) {
      console.error('Error converting to VR:', error);
      toast({
        title: 'Conversion Failed',
        description: 'Failed to create virtual tour. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setConverting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-500" />
            3D Virtual Tour
          </div>
          <Badge className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
            <Sparkles className="w-3 h-3 mr-1" />
            Premium Feature
          </Badge>
        </CardTitle>
        <p className="text-sm text-gray-600">
          Upload 2D images and convert them into an immersive 360° virtual tour
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload Area */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-400 transition-colors">
          <Upload className="w-12 h-12 mx-auto mb-3 text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Upload Property Images
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Upload multiple images for different rooms/views
          </p>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => handleImageUpload(e.target.files)}
            className="hidden"
            id="vr-upload"
          />
          <label htmlFor="vr-upload">
            <Button type="button" className="bg-indigo-500 hover:bg-indigo-600 text-white" asChild>
              <span>Choose Images</span>
            </Button>
          </label>
        </div>

        {/* Image List */}
        {images.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900">Uploaded Images ({images.length})</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <img
                    src={img.preview}
                    alt="Preview"
                    className="w-16 h-16 object-cover rounded"
                  />
                  <Input
                    value={img.title}
                    onChange={(e) => updateTitle(img.id, e.target.value)}
                    placeholder="Scene title"
                    className="flex-1"
                  />
                  <button
                    onClick={() => removeImage(img.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Convert Button */}
        {images.length > 0 && (
          <div className="flex gap-3">
            <Button
              onClick={handleConvert}
              disabled={converting}
              className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white"
            >
              {converting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Converting to VR...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Convert to Virtual Tour
                </>
              )}
            </Button>
            
            {previewTour && (
              <Button
                onClick={() => setShowViewer(true)}
                variant="outline"
                className="border-indigo-500 text-indigo-500 hover:bg-indigo-50"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview Tour
              </Button>
            )}
          </div>
        )}

        {/* Success Message */}
        {previewTour && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-green-800">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Virtual tour created successfully!</span>
            </div>
            <p className="text-sm text-green-700 mt-1">
              {previewTour.length} 360° scenes ready for viewing
            </p>
          </div>
        )}
      </CardContent>

      {/* Virtual Tour Viewer Modal */}
      {showViewer && previewTour && (
        <VirtualTourViewer
          panoramas={previewTour}
          onClose={() => setShowViewer(false)}
        />
      )}
    </Card>
  );
};

export default VirtualTourUpload;
