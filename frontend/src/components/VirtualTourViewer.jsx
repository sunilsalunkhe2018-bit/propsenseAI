import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  Move3D,
  Cuboid
} from 'lucide-react';
import { Button } from '../components/ui/button';

const VirtualTourViewer = ({ panoramas, onClose }) => {
  const containerRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [showControls, setShowControls] = useState(true);
  
  // 3D state
  const [rotationX, setRotationX] = useState(0);
  const [rotationY, setRotationY] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  
  const currentPanorama = panoramas?.[currentIndex];

  // Auto-rotate effect
  useEffect(() => {
    if (!isAutoRotating) return;
    
    const interval = setInterval(() => {
      setRotationY(prev => prev + 0.5);
    }, 30);
    
    return () => clearInterval(interval);
  }, [isAutoRotating]);

  // Mouse/Touch handlers
  const handlePointerDown = useCallback((e) => {
    setIsDragging(true);
    setIsAutoRotating(false);
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setLastPos({ x: clientX, y: clientY });
  }, []);

  const handlePointerMove = useCallback((e) => {
    if (!isDragging) return;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const deltaX = clientX - lastPos.x;
    const deltaY = clientY - lastPos.y;
    
    setRotationY(prev => prev + deltaX * 0.3);
    setRotationX(prev => Math.max(-30, Math.min(30, prev - deltaY * 0.3)));
    
    setLastPos({ x: clientX, y: clientY });
  }, [isDragging, lastPos]);

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Global mouse up handler
  useEffect(() => {
    const handleGlobalUp = () => setIsDragging(false);
    window.addEventListener('mouseup', handleGlobalUp);
    window.addEventListener('touchend', handleGlobalUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalUp);
      window.removeEventListener('touchend', handleGlobalUp);
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          if (e.shiftKey) {
            setRotationY(prev => prev - 15);
          } else {
            handlePrev();
          }
          break;
        case 'ArrowRight':
          if (e.shiftKey) {
            setRotationY(prev => prev + 15);
          } else {
            handleNext();
          }
          break;
        case 'ArrowUp':
          setRotationX(prev => Math.min(30, prev + 10));
          break;
        case 'ArrowDown':
          setRotationX(prev => Math.max(-30, prev - 10));
          break;
        case ' ':
          e.preventDefault();
          setIsAutoRotating(prev => !prev);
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

  // Hide controls after inactivity
  useEffect(() => {
    let timeout;
    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowControls(false), 4000);
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, []);

  // Wheel zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom(prev => Math.min(2.5, prev + 0.1));
    } else {
      setZoom(prev => Math.max(0.5, prev - 0.1));
    }
  }, []);

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? panoramas.length - 1 : prev - 1));
    resetView();
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev === panoramas.length - 1 ? 0 : prev + 1));
    resetView();
  };

  const handleZoomIn = () => setZoom(prev => Math.min(2.5, prev + 0.2));
  const handleZoomOut = () => setZoom(prev => Math.max(0.5, prev - 0.2));
  
  const resetView = () => {
    setRotationX(0);
    setRotationY(0);
    setZoom(1);
  };

  if (!panoramas || panoramas.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
        <div className="text-white text-center">
          <Cuboid className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-xl mb-2">No images available</p>
          <Button onClick={onClose} variant="outline" className="text-white border-white hover:bg-white/20">
            Close
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-gray-900 to-black overflow-hidden">
      {/* Header */}
      <div 
        className={`absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/90 via-black/50 to-transparent p-4 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="text-white">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2">
                <Move3D className="w-4 h-4" />
                3D Virtual Tour
              </div>
              {isAutoRotating && (
                <div className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm">
                  Auto-rotating
                </div>
              )}
            </div>
            <h2 className="text-xl font-bold mt-2">{currentPanorama?.title || 'Virtual Tour'}</h2>
            <p className="text-sm text-gray-300">
              View {currentIndex + 1} of {panoramas.length} • Drag to rotate in 3D
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-3 text-white hover:bg-white/20 rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* 3D Viewer Container */}
      <div 
        ref={containerRef}
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
        style={{ 
          perspective: '1200px',
          cursor: isDragging ? 'grabbing' : 'grab'
        }}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        onWheel={handleWheel}
      >
        {/* 3D Image Container */}
        <div
          className="relative transition-transform duration-75 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `
              rotateX(${rotationX}deg) 
              rotateY(${rotationY}deg) 
              scale(${zoom})
            `,
          }}
        >
          {/* Main Image with 3D effect */}
          <div 
            className="relative rounded-lg overflow-hidden shadow-2xl"
            style={{
              transformStyle: 'preserve-3d',
              transform: 'translateZ(50px)',
            }}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
                <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
              </div>
            )}
            <img
              src={currentPanorama?.imageUrl}
              alt={currentPanorama?.title}
              className="max-w-[85vw] max-h-[75vh] object-contain"
              onLoad={() => setIsLoading(false)}
              onError={() => setIsLoading(false)}
              draggable={false}
            />
            
            {/* Reflection effect */}
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(
                  ${135 + rotationY * 0.5}deg, 
                  rgba(255,255,255,0.1) 0%, 
                  transparent 50%
                )`
              }}
            />
          </div>

          {/* Shadow underneath */}
          <div 
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[80%] h-8 rounded-full blur-xl"
            style={{
              background: 'rgba(0,0,0,0.5)',
              transform: `translateZ(-50px) rotateX(90deg)`,
            }}
          />
        </div>

        {/* Grid floor effect */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            background: `
              linear-gradient(90deg, rgba(99,102,241,0.1) 1px, transparent 1px),
              linear-gradient(rgba(99,102,241,0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
            transform: `
              perspective(500px) 
              rotateX(60deg) 
              translateY(200px)
              translateZ(-100px)
            `,
          }}
        />
      </div>

      {/* Navigation Arrows */}
      {panoramas.length > 1 && showControls && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-4 bg-black/50 hover:bg-indigo-500/70 text-white rounded-full transition-all hover:scale-110 shadow-lg"
            aria-label="Previous"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-4 bg-black/50 hover:bg-indigo-500/70 text-white rounded-full transition-all hover:scale-110 shadow-lg"
            aria-label="Next"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </>
      )}

      {/* Bottom Controls */}
      <div 
        className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-20 transition-all duration-300 ${
          showControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3 bg-black/70 backdrop-blur-md rounded-full p-3 px-6 shadow-xl border border-white/10">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomOut}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-5 h-5" />
          </Button>
          
          <span className="text-white text-sm min-w-[50px] text-center font-mono">
            {Math.round(zoom * 100)}%
          </span>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomIn}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-5 h-5" />
          </Button>
          
          <div className="w-px h-6 bg-white/20 mx-1" />
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsAutoRotating(!isAutoRotating)}
            className={`text-white hover:bg-white/20 h-10 w-10 p-0 ${isAutoRotating ? 'bg-indigo-500/50' : ''}`}
            aria-label={isAutoRotating ? 'Stop' : 'Auto-rotate'}
          >
            {isAutoRotating ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={resetView}
            className="text-white hover:bg-white/20 h-10 w-10 p-0"
            aria-label="Reset"
          >
            <RotateCw className="w-5 h-5" />
          </Button>
          
          <div className="w-px h-6 bg-white/20 mx-1" />
          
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
            aria-label="Fullscreen"
          >
            <Maximize2 className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Thumbnail Strip */}
      {panoramas.length > 1 && showControls && (
        <div className="absolute bottom-8 right-8 z-20 flex flex-col gap-2 max-h-[200px] overflow-y-auto bg-black/50 backdrop-blur-sm rounded-xl p-2 border border-white/10">
          {panoramas.map((pano, idx) => (
            <button
              key={idx}
              onClick={() => {
                setCurrentIndex(idx);
                resetView();
              }}
              className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${
                idx === currentIndex
                  ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={pano.imageUrl}
                alt={`View ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Instructions */}
      {showControls && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20">
          <div className="bg-black/50 backdrop-blur-sm text-white/70 text-xs px-4 py-2 rounded-full">
            Drag to rotate • Scroll to zoom • Space for auto-rotate • ESC to close
          </div>
        </div>
      )}
    </div>
  );
};

export default VirtualTourViewer;
