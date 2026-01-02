import React, { useState, useRef, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, Maximize2, Move, RotateCw, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';

const VirtualTourViewer = ({ panoramas, onClose }) => {
  const [currentPanorama, setCurrentPanorama] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const containerRef = useRef(null);

  const panorama = panoramas?.[currentPanorama];

  // Reset image state when panorama changes
  useEffect(() => {
    setImageLoaded(false);
    setImageError(false);
  }, [currentPanorama]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const deltaX = e.clientX - dragStart.x;
      setRotation(prev => prev + deltaX * 0.5);
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers for mobile
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchMove = (e) => {
    if (isDragging && e.touches.length === 1) {
      const deltaX = e.touches[0].clientX - dragStart.x;
      setRotation(prev => prev + deltaX * 0.5);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => setIsDragging(false);
    document.addEventListener('mouseup', handleGlobalMouseUp);
    document.addEventListener('touchend', handleGlobalMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleGlobalMouseUp);
      document.removeEventListener('touchend', handleGlobalMouseUp);
    };
  }, []);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleReset = () => {
    setRotation(0);
    setZoom(1);
  };

  const handlePrevPanorama = () => {
    setCurrentPanorama(prev => (prev === 0 ? panoramas.length - 1 : prev - 1));
  };

  const handleNextPanorama = () => {
    setCurrentPanorama(prev => (prev === panoramas.length - 1 ? 0 : prev + 1));
  };

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          handlePrevPanorama();
          break;
        case 'ArrowRight':
          handleNextPanorama();
          break;
        case '+':
        case '=':
          handleZoomIn();
          break;
        case '-':
          handleZoomOut();
          break;
        default:
          break;
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!panorama) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
        <div className="text-white text-center">
          <p>No panorama images available</p>
          <Button onClick={onClose} className="mt-4">Close</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-4 z-20">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="text-white">
            <h2 className="text-xl font-bold">{panorama.title || 'Virtual Tour'}</h2>
            <p className="text-sm text-gray-300">
              View {currentPanorama + 1} of {panoramas.length} • Drag to pan, scroll to zoom
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white hover:bg-white/20 rounded-full transition-colors"
            aria-label="Close virtual tour"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* 360° Viewer Container */}
      <div
        ref={containerRef}
        className="absolute inset-0 overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={(e) => {
          e.preventDefault();
          if (e.deltaY < 0) handleZoomIn();
          else handleZoomOut();
        }}
      >
        {/* Loading State */}
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-white text-center">
              <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
              <p>Loading 360° view...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {imageError && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-white text-center">
              <p className="text-xl mb-2">Failed to load image</p>
              <p className="text-gray-400 text-sm mb-4">The panorama image could not be loaded</p>
              <Button onClick={() => setImageError(false)} variant="outline" className="text-white border-white">
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Panorama Image */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            transform: `scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.1s ease-out'
          }}
        >
          <img
            src={panorama.imageUrl}
            alt={panorama.title || 'Panorama view'}
            className={`max-w-none h-full object-cover transition-opacity duration-300 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              transform: `translateX(${-rotation}px)`,
              minWidth: '200%',
              width: 'auto'
            }}
            draggable={false}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        </div>

        {/* Hotspots */}
        {panorama.hotspots?.map((hotspot, idx) => (
          <button
            key={idx}
            className="absolute w-10 h-10 bg-indigo-500/80 rounded-full flex items-center justify-center text-white hover:bg-indigo-600 transition-all hover:scale-110 shadow-lg"
            style={{
              left: `${hotspot.x}%`,
              top: `${hotspot.y}%`,
              transform: 'translate(-50%, -50%)'
            }}
            onClick={(e) => {
              e.stopPropagation();
              hotspot.onClick?.();
            }}
          >
            {hotspot.icon || <span className="text-xl">+</span>}
          </button>
        ))}
      </div>

      {/* Navigation Arrows */}
      {panoramas.length > 1 && (
        <>
          <button
            onClick={handlePrevPanorama}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            aria-label="Previous view"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={handleNextPanorama}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            aria-label="Next view"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      {/* Bottom Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full p-2 px-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleZoomOut}
          className="text-white hover:bg-white/20 h-10 w-10 p-0"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-5 h-5" />
        </Button>
        <span className="text-white text-sm min-w-[50px] text-center">{Math.round(zoom * 100)}%</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleZoomIn}
          className="text-white hover:bg-white/20 h-10 w-10 p-0"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-5 h-5" />
        </Button>
        <div className="w-px h-6 bg-gray-600 mx-2" />
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="text-white hover:bg-white/20 h-10 w-10 p-0"
          aria-label="Reset view"
        >
          <RotateCw className="w-5 h-5" />
        </Button>
        <div className="w-px h-6 bg-gray-600 mx-2" />
        <div className="flex items-center gap-2 text-white text-sm px-2">
          <Move className="w-4 h-4" />
          <span className="hidden sm:inline">Drag to pan</span>
        </div>
      </div>

      {/* Scene Thumbnails */}
      {panoramas.length > 1 && (
        <div className="absolute bottom-8 right-8 z-20 flex flex-col gap-2 max-h-[300px] overflow-y-auto">
          {panoramas.map((pano, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentPanorama(idx)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${
                idx === currentPanorama
                  ? 'border-indigo-500 ring-2 ring-indigo-500/50 scale-110'
                  : 'border-white/30 hover:border-white/60 opacity-70 hover:opacity-100'
              }`}
              aria-label={`View ${idx + 1}`}
            >
              <img
                src={pano.imageUrl}
                alt={`Thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Info Badge */}
      <div className="absolute top-20 right-8 z-20 bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-2 rounded-lg shadow-lg">
        <div className="flex items-center gap-2">
          <Maximize2 className="w-4 h-4" />
          <span className="text-sm font-medium">360° Virtual Tour</span>
        </div>
      </div>

      {/* Keyboard Shortcuts Hint */}
      <div className="absolute bottom-8 left-8 z-20 text-white/50 text-xs hidden lg:block">
        <p>ESC to close • Arrow keys to navigate • +/- to zoom</p>
      </div>
    </div>
  );
};

export default VirtualTourViewer;
