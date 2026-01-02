import React, { useEffect, useRef, useState } from 'react';
import { Viewer } from '@photo-sphere-viewer/core';
import '@photo-sphere-viewer/core/index.css';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  ZoomIn, 
  ZoomOut,
  RotateCw,
  Play,
  Pause,
  Loader2,
  Info
} from 'lucide-react';
import { Button } from '../components/ui/button';

const VirtualTourViewer = ({ panoramas, onClose }) => {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [error, setError] = useState(null);
  const [showControls, setShowControls] = useState(true);

  const currentPanorama = panoramas?.[currentIndex];

  // Initialize or update viewer
  useEffect(() => {
    if (!containerRef.current || !currentPanorama?.imageUrl) return;

    setIsLoading(true);
    setError(null);

    // Destroy existing viewer
    if (viewerRef.current) {
      viewerRef.current.destroy();
      viewerRef.current = null;
    }

    try {
      // Create new viewer
      viewerRef.current = new Viewer({
        container: containerRef.current,
        panorama: currentPanorama.imageUrl,
        caption: currentPanorama.title,
        loadingTxt: 'Loading 360° view...',
        defaultZoomLvl: 50,
        minFov: 30,
        maxFov: 90,
        navbar: false,
        touchmoveTwoFingers: false,
        mousewheelCtrlKey: false,
        moveSpeed: 1.5,
        zoomSpeed: 1.5,
        fisheye: false,
        defaultYaw: 0,
        defaultPitch: 0,
      });

      viewerRef.current.addEventListener('ready', () => {
        setIsLoading(false);
      });

      viewerRef.current.addEventListener('load-error', () => {
        setError('Failed to load panorama image');
        setIsLoading(false);
      });

    } catch (err) {
      console.error('Viewer initialization error:', err);
      setError('Failed to initialize 3D viewer');
      setIsLoading(false);
    }

    return () => {
      if (viewerRef.current) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }
    };
  }, [currentIndex, currentPanorama?.imageUrl]);

  // Auto-rotate toggle
  useEffect(() => {
    if (viewerRef.current && !isLoading) {
      if (isAutoRotating) {
        viewerRef.current.startAutoRotate({
          speed: '2rpm',
        });
      } else {
        viewerRef.current.stopAutoRotate();
      }
    }
  }, [isAutoRotating, isLoading]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          handlePrev();
          break;
        case 'ArrowRight':
          handleNext();
          break;
        case ' ':
          e.preventDefault();
          setIsAutoRotating(prev => !prev);
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Hide controls after inactivity
  useEffect(() => {
    let timeout;
    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowControls(false), 3000);
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, []);

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? panoramas.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev === panoramas.length - 1 ? 0 : prev + 1));
  };

  const handleZoomIn = () => {
    if (viewerRef.current) {
      viewerRef.current.zoom(viewerRef.current.getZoomLevel() + 10);
    }
  };

  const handleZoomOut = () => {
    if (viewerRef.current) {
      viewerRef.current.zoom(viewerRef.current.getZoomLevel() - 10);
    }
  };

  const handleReset = () => {
    if (viewerRef.current) {
      viewerRef.current.rotate({ yaw: 0, pitch: 0 });
      viewerRef.current.zoom(50);
    }
  };

  if (!panoramas || panoramas.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
        <div className="text-white text-center">
          <Info className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p className="text-xl mb-2">No panorama images available</p>
          <p className="text-gray-400 mb-4">Upload 360° images to enable virtual tour</p>
          <Button onClick={onClose} variant="outline" className="text-white border-white hover:bg-white/20">
            Close
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Header */}
      <div 
        className={`absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent p-4 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="text-white">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-3 py-1 rounded-full text-sm font-medium">
                360° Virtual Tour
              </div>
            </div>
            <h2 className="text-xl font-bold mt-2">{currentPanorama?.title || 'Virtual Tour'}</h2>
            <p className="text-sm text-gray-300">
              Room {currentIndex + 1} of {panoramas.length} • Click and drag to look around
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-3 text-white hover:bg-white/20 rounded-full transition-colors"
            aria-label="Close virtual tour"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* 3D Panorama Viewer Container */}
      <div 
        ref={containerRef} 
        className="absolute inset-0 w-full h-full"
        style={{ cursor: 'grab' }}
      />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70">
          <div className="text-white text-center">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
            <p className="text-lg">Loading 360° experience...</p>
            <p className="text-sm text-gray-400 mt-2">This may take a moment for high-resolution images</p>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70">
          <div className="text-white text-center">
            <Info className="w-12 h-12 mx-auto mb-4 text-red-400" />
            <p className="text-xl mb-2">{error}</p>
            <p className="text-gray-400 mb-4">The image might not be a valid 360° panorama</p>
            <div className="flex gap-3 justify-center">
              <Button 
                onClick={() => {
                  setError(null);
                  setIsLoading(true);
                }} 
                variant="outline" 
                className="text-white border-white hover:bg-white/20"
              >
                Retry
              </Button>
              <Button onClick={onClose} className="bg-indigo-500 hover:bg-indigo-600">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Arrows */}
      {panoramas.length > 1 && showControls && !isLoading && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all hover:scale-110"
            aria-label="Previous room"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all hover:scale-110"
            aria-label="Next room"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </>
      )}

      {/* Bottom Controls */}
      <div 
        className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-20 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center gap-2 bg-black/70 backdrop-blur-md rounded-full p-2 px-4 shadow-xl">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomOut}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Zoom out"
            disabled={isLoading}
          >
            <ZoomOut className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomIn}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Zoom in"
            disabled={isLoading}
          >
            <ZoomIn className="w-5 h-5" />
          </Button>
          
          <div className="w-px h-6 bg-gray-600 mx-1" />
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsAutoRotating(!isAutoRotating)}
            className={`text-white hover:bg-white/20 h-10 w-10 p-0 ${isAutoRotating ? 'bg-white/20' : ''}`}
            aria-label={isAutoRotating ? 'Stop auto-rotate' : 'Start auto-rotate'}
            disabled={isLoading}
          >
            {isAutoRotating ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Reset view"
            disabled={isLoading}
          >
            <RotateCw className="w-5 h-5" />
          </Button>
          
          <div className="w-px h-6 bg-gray-600 mx-1" />
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen();
              } else {
                document.documentElement.requestFullscreen();
              }
            }}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Toggle fullscreen"
          >
            <Maximize2 className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Room Thumbnails */}
      {panoramas.length > 1 && showControls && (
        <div className="absolute bottom-8 right-8 z-20 flex flex-col gap-2 max-h-[250px] overflow-y-auto bg-black/50 rounded-lg p-2">
          <p className="text-white text-xs text-center mb-1 opacity-70">Rooms</p>
          {panoramas.map((pano, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${
                idx === currentIndex
                  ? 'border-indigo-500 ring-2 ring-indigo-500/50'
                  : 'border-white/20 hover:border-white/60 opacity-60 hover:opacity-100'
              }`}
              aria-label={`View room ${idx + 1}`}
            >
              <img
                src={pano.imageUrl}
                alt={`Room ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Instructions - shown initially */}
      {!isLoading && !error && showControls && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20">
          <div className="bg-black/60 backdrop-blur-sm text-white text-sm px-4 py-2 rounded-full">
            🖱️ Click & drag to look around • 🔍 Scroll to zoom • ⌨️ Space to auto-rotate
          </div>
        </div>
      )}
    </div>
  );
};

export default VirtualTourViewer;
